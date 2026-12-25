import { useState, useRef, useEffect, useCallback } from "react";
import { analyzeProductMatch, fetchProductImage } from "../api.js";

/* ─── Renk yardımcıları ─────────────────────────────────────────────────── */
function hexToRgb(hex) {
  return [parseInt(hex.slice(1,3),16), parseInt(hex.slice(3,5),16), parseInt(hex.slice(5,7),16)];
}
function rgbToHsl(r,g,b) {
  r/=255; g/=255; b/=255;
  const max=Math.max(r,g,b), min=Math.min(r,g,b);
  let h=0, s=0;
  const l=(max+min)/2;
  if(max!==min){
    const d=max-min;
    s=l>0.5?d/(2-max-min):d/(max+min);
    switch(max){
      case r: h=((g-b)/d+(g<b?6:0))/6; break;
      case g: h=((b-r)/d+2)/6; break;
      case b: h=((r-g)/d+4)/6; break;
    }
  }
  return {h:h*360,s,l};
}
function hslToRgb(h,s,l){
  h/=360;
  if(s===0){const v=Math.round(l*255);return[v,v,v];}
  const q=l<0.5?l*(1+s):l+s-l*s, p=2*l-q;
  const f=(t)=>{
    if(t<0)t+=1; if(t>1)t-=1;
    if(t<1/6)return p+(q-p)*6*t;
    if(t<1/2)return q;
    if(t<2/3)return p+(q-p)*(2/3-t)*6;
    return p;
  };
  return[Math.round(f(h+1/3)*255),Math.round(f(h)*255),Math.round(f(h-1/3)*255)];
}
function hueDist(a,b){const d=Math.abs(a-b)%360; return d>180?360-d:d;}
function hueDiffSigned(from,to){let d=to-from; if(d>180)d-=360; if(d<-180)d+=360; return d;}

/* Sadece şeffaf olmayan pikselleri kaydırır — arka plan etkilenmez */
function shiftHue(srcData, originHue, targetHue, tolerance){
  const out=new Uint8ClampedArray(srcData);
  const diff=hueDiffSigned(originHue,targetHue);
  for(let i=0;i<out.length;i+=4){
    if(out[i+3]<60) continue;
    const {h,s,l}=rgbToHsl(out[i],out[i+1],out[i+2]);
    if(s<0.06) continue;
    const dist=hueDist(h,originHue);
    if(dist>tolerance) continue;
    const factor=dist<tolerance*0.4?1.0:1.0-(dist-tolerance*0.4)/(tolerance*0.6);
    const newH=((h+diff*factor)%360+360)%360;
    const newS=Math.min(1,s+0.22*factor);
    const[nr,ng,nb]=hslToRgb(newH,newS,l);
    out[i]=nr; out[i+1]=ng; out[i+2]=nb;
  }
  return out;
}

/* Dominant hue tespiti */
function detectDominantHue(pixelData){
  const bins=new Float64Array(360);
  for(let i=0;i<pixelData.length;i+=4){
    if(pixelData[i+3]<60) continue;
    const {h,s,l}=rgbToHsl(pixelData[i],pixelData[i+1],pixelData[i+2]);
    if(s<0.08||l<0.08||l>0.92) continue;
    bins[Math.round(h)%360]+=s;
  }
  const sm=new Float64Array(360);
  for(let i=0;i<360;i++){let sum=0; for(let d=-20;d<=20;d++)sum+=bins[(i+d+360)%360]; sm[i]=sum;}
  let mx=0,mh=0;
  for(let i=0;i<360;i++) if(sm[i]>mx){mx=sm[i];mh=i;}
  return mx>0?mh:null;
}

/* Arka plan silici — geliştirilmiş */
function removeBackground(srcData, width, height){
  const data=new Uint8ClampedArray(srcData);
  const pts=[[0,0],[width-1,0],[0,height-1],[width-1,height-1],
    [Math.floor(width/2),0],[Math.floor(width/2),height-1],
    [0,Math.floor(height/2)],[width-1,Math.floor(height/2)]];
  for(let x=0;x<width;x+=Math.max(1,Math.floor(width/12))){pts.push([x,0],[x,height-1]);}
  for(let y=0;y<height;y+=Math.max(1,Math.floor(height/12))){pts.push([0,y],[width-1,y]);}

  let bgR=0,bgG=0,bgB=0;
  pts.forEach(([x,y])=>{const pi=(y*width+x)*4; bgR+=srcData[pi]; bgG+=srcData[pi+1]; bgB+=srcData[pi+2];});
  bgR/=pts.length; bgG/=pts.length; bgB/=pts.length;

  const bgHsl=rgbToHsl(bgR,bgG,bgB);
  const THRESHOLD=bgHsl.l>0.75?85:bgHsl.l>0.6?70:58;

  const isTransparent=new Uint8Array(width*height);
  const visited=new Uint8Array(width*height);
  const stack=[];
  for(let x=0;x<width;x++){stack.push(x,0,x,height-1);}
  for(let y=1;y<height-1;y++){stack.push(0,y,width-1,y);}

  while(stack.length){
    const y=stack.pop(), x=stack.pop();
    if(x<0||x>=width||y<0||y>=height) continue;
    const idx=y*width+x;
    if(visited[idx]) continue;
    visited[idx]=1;
    const pi=idx*4;
    const dr=data[pi]-bgR, dg=data[pi+1]-bgG, db=data[pi+2]-bgB;
    if(Math.sqrt(dr*dr+dg*dg+db*db)<THRESHOLD){
      data[pi+3]=0; isTransparent[idx]=1;
      stack.push(x+1,y,x-1,y,x,y+1,x,y-1);
    }
  }

  // Bağlı bileşen — küçük gürültüleri kaldır
  const labeled=new Int32Array(width*height).fill(-1);
  const compSizes=[], compPixels=[];
  let cid=0;
  for(let sy=0;sy<height;sy++){
    for(let sx=0;sx<width;sx++){
      const si=sy*width+sx;
      if(isTransparent[si]||labeled[si]!==-1) continue;
      const pxList=[], bfs=[sx,sy]; let qi=0;
      labeled[si]=cid; pxList.push(si);
      while(qi<bfs.length){
        const cx=bfs[qi++], cy=bfs[qi++];
        for(let d=0;d<4;d++){
          const nx=cx+(d===0?1:d===1?-1:0), ny=cy+(d===2?1:d===3?-1:0);
          if(nx<0||nx>=width||ny<0||ny>=height) continue;
          const ni=ny*width+nx;
          if(isTransparent[ni]||labeled[ni]!==-1) continue;
          labeled[ni]=cid; pxList.push(ni); bfs.push(nx,ny);
        }
      }
      compSizes.push(pxList.length); compPixels.push(pxList); cid++;
    }
  }
  if(compSizes.length>1){
    const maxSz=Math.max(...compSizes);
    for(let c=0;c<compSizes.length;c++){
      if(compSizes[c]<maxSz*0.08) for(const idx of compPixels[c]) data[idx*4+3]=0;
    }
  }

  // Kenar erozyonu — 1px iç çek, fringe piksellerini temizle
  const eroded=new Uint8ClampedArray(data);
  for(let y=0;y<height;y++){
    for(let x=0;x<width;x++){
      const idx=(y*width+x)*4;
      if(data[idx+3]===0) continue;
      let hasTransNeighbor=false;
      for(let dy=-1;dy<=1&&!hasTransNeighbor;dy++){
        for(let dx=-1;dx<=1&&!hasTransNeighbor;dx++){
          if(dx===0&&dy===0) continue;
          const ny2=y+dy, nx2=x+dx;
          if(ny2<0||ny2>=height||nx2<0||nx2>=width){hasTransNeighbor=true; break;}
          if(data[(ny2*width+nx2)*4+3]===0) hasTransNeighbor=true;
        }
      }
      if(hasTransNeighbor) eroded[idx+3]=0;
    }
  }
  return eroded;
}

/* ─── Renk paleti ───────────────────────────────────────────────────────── */
const PALETTE=[
  {grup:"Kırmızı & Pembe",renkler:[
    {isim:"Yakut",hex:"#B22020"},{isim:"Klasik Kırmızı",hex:"#CC2529"},
    {isim:"Mercan",hex:"#E05830"},{isim:"Bordo",hex:"#7A1E2A"},
    {isim:"Fuşya",hex:"#C02868"},{isim:"Gül Kurusu",hex:"#D47888"},
    {isim:"Blush Pembe",hex:"#E8A8B0"},{isim:"Neon Pembe",hex:"#E8206A"},
  ]},
  {grup:"Mor & Leylak",renkler:[
    {isim:"Erik",hex:"#6A2860"},{isim:"Mor",hex:"#7A3890"},
    {isim:"Lila",hex:"#9878C0"},{isim:"Leylak",hex:"#C0A8D8"},
    {isim:"Lavanta",hex:"#B8A8D8"},
  ]},
  {grup:"Mavi & Yeşil",renkler:[
    {isim:"Lacivert",hex:"#1A2C5A"},{isim:"Kobalt",hex:"#2848A8"},
    {isim:"Bebek Mavisi",hex:"#A0C0E8"},{isim:"Turkuaz",hex:"#308898"},
    {isim:"Zümrüt",hex:"#2A7858"},{isim:"Adaçayı",hex:"#8AA888"},
    {isim:"Zeytin",hex:"#6A7840"},{isim:"Nane",hex:"#A8D0B0"},
  ]},
  {grup:"Sarı & Turuncu",renkler:[
    {isim:"Hardal",hex:"#C09020"},{isim:"Bal",hex:"#D0A040"},
    {isim:"Turuncu",hex:"#D86020"},{isim:"Şeftali",hex:"#F0A880"},
    {isim:"Terrakota",hex:"#C45038"},
  ]},
  {grup:"Nötr & Toprak",renkler:[
    {isim:"Deve Tüyü",hex:"#C8A880"},{isim:"Bej",hex:"#E8D0B0"},
    {isim:"Krem",hex:"#F5E8D0"},{isim:"Kahve",hex:"#6A4830"},
    {isim:"Çikolata",hex:"#4A2818"},
  ]},
  {grup:"Klasik",renkler:[
    {isim:"Siyah",hex:"#1A1A1A"},{isim:"Koyu Gri",hex:"#505050"},
    {isim:"Gri",hex:"#909090"},{isim:"Kırık Beyaz",hex:"#F5F0E8"},
  ]},
];

/* ─── TryOnCanvas — tek bileşen, hem preview hem try-on ────────────────── */
function TryOnCanvas({ productDataUrl, userDataUrl, selectedColor }){
  const canvasRef=useRef(null);
  const [userImg,setUserImg]=useState(null);
  const [originalPixels,setOriginalPixels]=useState(null);
  const [productDims,setProductDims]=useState({w:0,h:0});
  const [productAspect,setProductAspect]=useState(1);
  const [dominantHue,setDominantHue]=useState(null);
  const [loading,setLoading]=useState(false);
  const [yOffset,setYOffset]=useState(0);

  useEffect(()=>{
    if(!userDataUrl){setUserImg(null); return;}
    const img=new Image();
    img.onload=()=>setUserImg(img);
    img.src=userDataUrl;
  },[userDataUrl]);

  useEffect(()=>{
    if(!productDataUrl){setOriginalPixels(null); setLoading(false); return;}
    setLoading(true); setOriginalPixels(null); setYOffset(0);
    function process(img){
      const MAX=480;
      const s=Math.min(1,MAX/Math.max(img.width,img.height));
      const w=Math.round(img.width*s), h=Math.round(img.height*s);
      setProductAspect(h/w); setProductDims({w,h});
      const cv=document.createElement("canvas");
      cv.width=w; cv.height=h;
      cv.getContext("2d").drawImage(img,0,0,w,h);
      const id=cv.getContext("2d").getImageData(0,0,w,h);
      const processed=removeBackground(id.data,w,h);
      setDominantHue(detectDominantHue(processed));
      setOriginalPixels(processed);
      setLoading(false);
    }
    const img=new Image();
    img.crossOrigin="anonymous";
    img.onload=()=>process(img);
    img.onerror=()=>{const img2=new Image(); img2.onload=()=>process(img2); img2.src=productDataUrl;};
    img.src=productDataUrl;
  },[productDataUrl]);

  useEffect(()=>{
    const cv=canvasRef.current;
    if(!cv||!originalPixels||productDims.w===0) return;

    let W,H;
    if(userImg){
      const MAX=640;
      const s=Math.min(1,MAX/Math.max(userImg.width,userImg.height));
      W=Math.round(userImg.width*s); H=Math.round(userImg.height*s);
    } else {
      W=380; H=Math.round(380*Math.max(productAspect,0.8)+60);
    }
    cv.width=W; cv.height=H;
    const ctx=cv.getContext("2d");
    ctx.clearRect(0,0,W,H);

    if(userImg){
      ctx.drawImage(userImg,0,0,W,H);
    } else {
      ctx.fillStyle="#F5EFE9";
      ctx.fillRect(0,0,W,H);
    }

    // Renk uygula (sadece şeffaf olmayan ürün pikselleri değişir)
    let pixels=originalPixels;
    if(selectedColor&&dominantHue!==null){
      const[tr,tg,tb]=hexToRgb(selectedColor.hex);
      const{h:targetHue}=rgbToHsl(tr,tg,tb);
      pixels=shiftHue(originalPixels,dominantHue,targetHue,78);
    }

    const tmpCv=document.createElement("canvas");
    tmpCv.width=productDims.w; tmpCv.height=productDims.h;
    tmpCv.getContext("2d").putImageData(
      new ImageData(new Uint8ClampedArray(pixels),productDims.w,productDims.h),0,0
    );

    // Otomatik boyut ve konum
    let pw=Math.round(W*(userImg?0.78:0.88));
    let ph=Math.round(pw*productAspect);
    const maxH=Math.round(H*(userImg?0.70:0.90));
    if(ph>maxH){ph=maxH; pw=Math.round(ph/productAspect);}
    const px=Math.round((W-pw)/2);
    const baseY=userImg?Math.round(H*0.20):Math.round((H-ph)/2);
    const py=Math.round(baseY+yOffset*H);
    ctx.drawImage(tmpCv,px,py,pw,ph);
  },[userImg,originalPixels,productDims,productAspect,selectedColor,dominantHue,yOffset]);

  function download(){
    const a=document.createElement("a");
    a.download="tenlab-prova.jpg";
    a.href=canvasRef.current.toDataURL("image/jpeg",0.92);
    a.click();
  }

  if(!productDataUrl) return null;

  return(
    <div className="mt-6 space-y-4 animate-fade-up">
      {loading&&(
        <div className="flex items-center gap-3 rounded-xl bg-blush-50/80 px-4 py-2.5 ring-1 ring-blush-100">
          <span className="text-xs font-medium text-blush-700">Arka plan temizleniyor…</span>
          <div className="ml-auto flex gap-1">
            {[0,120,240].map(d=><span key={d} className="h-2 w-2 rounded-full bg-blush-400 animate-bounce" style={{animationDelay:`${d}ms`}}/>)}
          </div>
        </div>
      )}
      {!loading&&originalPixels&&!userDataUrl&&(
        <div className="rounded-xl bg-blush-50/70 px-4 py-2.5 text-xs text-blush-700 ring-1 ring-blush-100">
          💡 Selfie yükle — ürün üzerine giydirilerek gösterilsin
        </div>
      )}

      <div className="relative overflow-hidden rounded-2xl ring-2 ring-blush-100 shadow-glow bg-slate-50">
        <canvas ref={canvasRef} className="w-full block"/>
        {loading&&(
          <div className="absolute inset-0 flex items-center justify-center bg-white/60 backdrop-blur-sm">
            <div className="flex gap-1.5">
              {[0,150,300].map(d=><span key={d} className="h-3 w-3 rounded-full bg-blush-400 animate-bounce" style={{animationDelay:`${d}ms`}}/>)}
            </div>
          </div>
        )}
      </div>

      {!loading&&originalPixels&&userImg&&(
        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="text-xs font-semibold text-slate-500">Ürün pozisyonu ↑ ↓</label>
            <button onClick={()=>setYOffset(0)} className="text-xs text-slate-400 hover:text-blush-500 transition">Sıfırla</button>
          </div>
          <input type="range" min="-0.25" max="0.35" step="0.02" value={yOffset}
            onChange={e=>setYOffset(parseFloat(e.target.value))}
            className="w-full accent-blush-500"/>
        </div>
      )}

      {!loading&&originalPixels&&(
        <button onClick={download}
          className="btn-shine rounded-xl px-5 py-2 text-sm font-semibold shadow-glow">
          İndir
        </button>
      )}
    </div>
  );
}

/* ─── Skor çubuğu ───────────────────────────────────────────────────────── */
function ScoreBar({score}){
  const pct=(score/10)*100;
  const color=score>=8?"#10b981":score>=6?"#f59e0b":"#ef4444";
  return(
    <div className="mt-3">
      <div className="mb-1 flex items-center justify-between">
        <span className="text-xs text-slate-500">Uyum Skoru</span>
        <span className="font-display text-2xl font-semibold" style={{color}}>{score}/10</span>
      </div>
      <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
        <div className="h-full rounded-full transition-all duration-700" style={{width:`${pct}%`,backgroundColor:color}}/>
      </div>
    </div>
  );
}

/* ─── Analiz sonuç kartı ─────────────────────────────────────────────────── */
function ResultCard({result}){
  if(!result) return null;
  const{uyum_skoru,genel_yorum,nasil_durur,renk_uyumu,stil_ipuclari,benzer_oneriler,samimi_yorum}=result;
  return(
    <div className="mt-6 space-y-5 animate-fade-in">
      <div className="rounded-2xl glass p-5 shadow-glow animate-scale-in">
        <ScoreBar score={uyum_skoru??0}/>
        {genel_yorum&&<p className="mt-3 text-sm text-slate-700 leading-relaxed">{genel_yorum}</p>}
      </div>
      {nasil_durur&&(
        <div className="rounded-2xl bg-white/70 p-5 ring-1 ring-slate-100 animate-fade-up">
          <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-blush-500">Nasıl Durur?</p>
          <p className="text-sm text-slate-700 leading-relaxed">{nasil_durur}</p>
        </div>
      )}
      {renk_uyumu&&(
        <div className="rounded-2xl bg-white/70 p-5 ring-1 ring-slate-100 animate-fade-up">
          <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-blush-500">Renk Uyumu</p>
          <p className="text-sm text-slate-700 leading-relaxed">{renk_uyumu}</p>
        </div>
      )}
      {stil_ipuclari?.length>0&&(
        <div className="rounded-2xl bg-white/70 p-5 ring-1 ring-slate-100 animate-fade-up">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-blush-500">Stil İpuçları</p>
          <ul className="space-y-1.5">
            {stil_ipuclari.map((tip,i)=>(
              <li key={i} className="flex gap-2 text-sm text-slate-700">
                <span className="mt-0.5 flex-shrink-0 text-blush-400">✦</span>{tip}
              </li>
            ))}
          </ul>
        </div>
      )}
      {benzer_oneriler?.length>0&&(
        <div className="rounded-2xl bg-white/70 p-5 ring-1 ring-slate-100 animate-fade-up">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-blush-500">Benzer Öneriler</p>
          <div className="flex flex-wrap gap-2">
            {benzer_oneriler.map((o,i)=>(
              <span key={i} className="rounded-full bg-blush-50 px-3 py-1 text-xs font-medium text-blush-700 ring-1 ring-blush-100">{o}</span>
            ))}
          </div>
        </div>
      )}
      {samimi_yorum&&(
        <div className="relative overflow-hidden rounded-2xl border border-blush-200 bg-gradient-to-br from-blush-50 to-purple-50 p-5 shadow-glow animate-fade-up">
          <span className="absolute -right-6 -top-6 h-20 w-20 rounded-full bg-gradient-brand opacity-10 blur-2xl"/>
          <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-blush-500">✦ TenLab Diyor ki…</p>
          <p className="text-sm font-medium leading-relaxed text-slate-700 italic">"{samimi_yorum}"</p>
        </div>
      )}
    </div>
  );
}

/* ─── Kamera bileşeni ───────────────────────────────────────────────────── */
function CameraCapture({onCapture,onCancel}){
  const videoRef=useRef(null);
  const streamRef=useRef(null);
  const[ready,setReady]=useState(false);
  useEffect(()=>{
    navigator.mediaDevices.getUserMedia({video:{facingMode:"user"},audio:false})
      .then(stream=>{streamRef.current=stream; if(videoRef.current)videoRef.current.srcObject=stream; setReady(true);})
      .catch(err=>{onCancel?.(); alert("Kamera açılamadı: "+err.message);});
    return()=>streamRef.current?.getTracks().forEach(t=>t.stop());
  },[]);
  function capture(){
    const v=videoRef.current;
    const c=document.createElement("canvas");
    c.width=v.videoWidth; c.height=v.videoHeight;
    c.getContext("2d").drawImage(v,0,0);
    streamRef.current?.getTracks().forEach(t=>t.stop());
    onCapture(c.toDataURL("image/jpeg",0.9),"image/jpeg");
  }
  return(
    <div className="flex flex-col items-center gap-3 p-3">
      <div className="relative w-full overflow-hidden rounded-2xl bg-black" style={{aspectRatio:"4/3"}}>
        <video ref={videoRef} autoPlay playsInline muted className="h-full w-full object-cover"/>
        {!ready&&<div className="absolute inset-0 flex items-center justify-center text-xs text-white/70">Kamera açılıyor…</div>}
      </div>
      <div className="flex gap-2">
        <button type="button" onClick={capture} disabled={!ready}
          className="btn-shine rounded-xl px-5 py-2 text-sm font-semibold shadow-glow disabled:opacity-50">Çek</button>
        <button type="button" onClick={onCancel}
          className="rounded-xl border border-slate-200 bg-white/70 px-4 py-2 text-sm text-slate-600 transition hover:bg-slate-50">İptal</button>
      </div>
    </div>
  );
}

/* ─── Selfie upload zone ─────────────────────────────────────────────────── */
function UploadZone({label,hint,onFile,preview,required}){
  const inputRef=useRef();
  const[dragging,setDragging]=useState(false);
  const[cameraOpen,setCameraOpen]=useState(false);
  function handleFile(file){
    if(!file) return;
    const reader=new FileReader();
    reader.onload=e=>onFile(e.target.result,file.type);
    reader.readAsDataURL(file);
  }
  if(cameraOpen){
    return(
      <div className="flex flex-col gap-2">
        <label className="text-sm font-semibold text-slate-700">{label}</label>
        <div className="rounded-2xl border-2 border-blush-200 bg-blush-50/40">
          <CameraCapture
            onCapture={(dataUrl,type)=>{onFile(dataUrl,type); setCameraOpen(false);}}
            onCancel={()=>setCameraOpen(false)}/>
        </div>
      </div>
    );
  }
  return(
    <div className="flex flex-col gap-2">
      <label className="text-sm font-semibold text-slate-700">
        {label}{required&&<span className="ml-1 text-blush-500">*</span>}
      </label>
      <div
        onClick={()=>inputRef.current?.click()}
        onDragOver={e=>{e.preventDefault(); setDragging(true);}}
        onDragLeave={()=>setDragging(false)}
        onDrop={e=>{e.preventDefault(); setDragging(false); handleFile(e.dataTransfer.files[0]);}}
        className={"relative flex min-h-[140px] cursor-pointer flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed transition-all duration-300 "+
          (dragging?"border-blush-400 bg-blush-50/60 scale-[1.01]":
           preview?"border-blush-300 bg-white/60":
           "border-slate-200 bg-white/40 hover:border-blush-300 hover:bg-blush-50/30")}
      >
        {preview?(
          <img src={preview} alt={label} className="max-h-32 max-w-full rounded-xl object-contain"/>
        ):(
          <>
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-blush-50 text-xl">🤳</div>
            <div className="text-center">
              <p className="text-sm font-medium text-slate-600">Tıkla veya sürükle</p>
              <p className="mt-0.5 text-xs text-slate-400">{hint}</p>
            </div>
          </>
        )}
      </div>
      <input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden"
        onChange={e=>handleFile(e.target.files[0])}/>
      <div className="flex items-center justify-between">
        <button type="button" onClick={e=>{e.stopPropagation(); setCameraOpen(true);}}
          className="text-xs font-semibold text-blush-600 hover:text-blush-700 transition">
          📷 Selfie Çek
        </button>
        {preview&&<button onClick={()=>onFile(null,null)} className="text-xs text-slate-400 hover:text-blush-500 transition">Kaldır</button>}
      </div>
    </div>
  );
}

/* ─── Ürün upload zone ───────────────────────────────────────────────────── */
function ProductInputZone({onLoad,preview,required}){
  const inputRef=useRef();
  const[dragging,setDragging]=useState(false);
  const[inputMode,setInputMode]=useState("file");
  const[urlValue,setUrlValue]=useState("");
  const[urlLoading,setUrlLoading]=useState(false);
  const[urlError,setUrlError]=useState(null);

  function handleFile(file){
    if(!file) return;
    const reader=new FileReader();
    reader.onload=e=>onLoad(e.target.result,file.type);
    reader.readAsDataURL(file);
  }

  async function handleUrlLoad(){
    const url=urlValue.trim();
    if(!url) return;
    setUrlLoading(true); setUrlError(null);
    try{
      const data=await fetchProductImage(url);
      onLoad(`data:${data.media_type};base64,${data.image_base64}`,data.media_type);
    }catch(err){
      const isTrendyol=/trendyol|dsmcdn/i.test(url);
      setUrlError(isTrendyol
        ?"Trendyol görseli doğrudan çekilemiyor. Ürün fotoğrafına uzun bas (mobil) veya sağ tıkla → 'Görüntüyü kaydet' → Fotoğraf sekmesinden yükle."
        :err.message);
    }finally{setUrlLoading(false);}
  }

  return(
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <label className="text-sm font-semibold text-slate-700">
          Ürün Fotoğrafı{required&&<span className="ml-1 text-blush-500">*</span>}
        </label>
        <div className="flex gap-0.5 rounded-full bg-slate-100 p-0.5 text-xs">
          <button onClick={()=>setInputMode("file")}
            className={`rounded-full px-2.5 py-1 transition ${inputMode==="file"?"bg-white font-semibold text-blush-600 shadow-sm":"text-slate-500"}`}>
            Fotoğraf</button>
          <button onClick={()=>setInputMode("url")}
            className={`rounded-full px-2.5 py-1 transition ${inputMode==="url"?"bg-white font-semibold text-blush-600 shadow-sm":"text-slate-500"}`}>
            Link</button>
        </div>
      </div>

      {inputMode==="url"?(
        <div className="flex flex-col gap-2">
          <div className="flex gap-2">
            <input type="url" value={urlValue} onChange={e=>setUrlValue(e.target.value)}
              onKeyDown={e=>e.key==="Enter"&&handleUrlLoad()}
              placeholder="https://...ürün-görseli.jpg"
              className="flex-1 rounded-xl border border-slate-200 bg-white/70 px-3 py-2 text-sm text-slate-700 placeholder-slate-400 focus:border-blush-400 focus:outline-none focus:ring-2 focus:ring-blush-100"/>
            <button onClick={handleUrlLoad} disabled={urlLoading||!urlValue.trim()}
              className="rounded-xl bg-gradient-to-r from-blush-500 to-plum-500 px-4 py-2 text-sm font-semibold text-white shadow-glow transition hover:shadow-glow-lg disabled:opacity-50">
              {urlLoading?"…":"Yükle"}</button>
          </div>
          {urlError&&<p className="text-xs text-amber-600 bg-amber-50 px-3 py-1.5 rounded-lg">{urlError}</p>}
          {preview&&(
            <div className="relative overflow-hidden rounded-xl">
              <img src={preview} alt="Ürün önizleme" className="max-h-36 w-full object-contain rounded-xl bg-slate-50"/>
              <button onClick={()=>{onLoad(null,null); setUrlValue("");}}
                className="absolute right-2 top-2 rounded-full bg-white/90 px-2 py-0.5 text-xs text-slate-500 shadow hover:text-blush-500">✕</button>
            </div>
          )}
        </div>
      ):(
        <>
          <div
            onClick={()=>inputRef.current?.click()}
            onDragOver={e=>{e.preventDefault(); setDragging(true);}}
            onDragLeave={()=>setDragging(false)}
            onDrop={e=>{e.preventDefault(); setDragging(false); handleFile(e.dataTransfer.files[0]);}}
            className={"relative flex min-h-[160px] cursor-pointer flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed transition-all duration-300 "+
              (dragging?"border-blush-400 bg-blush-50/60 scale-[1.01]":
               preview?"border-blush-300 bg-white/60":
               "border-slate-200 bg-white/40 hover:border-blush-300 hover:bg-blush-50/30")}
          >
            {preview?(
              <img src={preview} alt="Ürün" className="max-h-36 max-w-full rounded-xl object-contain"/>
            ):(
              <>
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blush-50 text-2xl">📸</div>
                <div className="text-center">
                  <p className="text-sm font-medium text-slate-600">Tıkla veya sürükle</p>
                  <p className="mt-0.5 text-xs text-slate-400">Kıyafet, ruj, göz farı, aksesuar…</p>
                </div>
              </>
            )}
          </div>
          <input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden"
            onChange={e=>handleFile(e.target.files[0])}/>
          {preview&&<button onClick={()=>onLoad(null,null)} className="self-end text-xs text-slate-400 hover:text-blush-500 transition">Kaldır</button>}
        </>
      )}
    </div>
  );
}

/* ─── Ana sayfa ─────────────────────────────────────────────────────────── */
export default function TryOnPage(){
  const[productDataUrl,setProductDataUrl]=useState(null);
  const[productType,setProductType]=useState(null);
  const[productName,setProductName]=useState(null);
  const[userDataUrl,setUserDataUrl]=useState(null);
  const[userType,setUserType]=useState(null);
  const[selectedColor,setSelectedColor]=useState(null);
  const[styleResult,setStyleResult]=useState(null);
  const[styleLoading,setStyleLoading]=useState(false);
  const[styleError,setStyleError]=useState(null);
  const[skinAnalysis,setSkinAnalysis]=useState(null);
  const analysisRef=useRef(null);

  useEffect(()=>{
    try{const saved=localStorage.getItem("skin_analysis"); if(saved)setSkinAnalysis(JSON.parse(saved));}catch(_){}
    try{
      const provaUrl=sessionStorage.getItem("prova_product_url");
      const provaName=sessionStorage.getItem("prova_product_name");
      if(provaUrl){
        setProductDataUrl(provaUrl); setProductType("image/png"); setProductName(provaName||null);
        sessionStorage.removeItem("prova_product_url"); sessionStorage.removeItem("prova_product_name");
      }
    }catch(_){}
  },[]);

  async function runAnalysis(color){
    if(!productDataUrl) return;
    setStyleLoading(true); setStyleError(null); setStyleResult(null);
    try{
      const b64=productDataUrl.includes(",")?productDataUrl.split(",")[1]:productDataUrl;
      const userB64=userDataUrl?.includes(",")?userDataUrl.split(",")[1]:null;
      const data=await analyzeProductMatch({
        productImageBase64:b64,
        productMediaType:productType||"image/jpeg",
        userPhotoBase64:userB64||null,
        userPhotoMediaType:userType||null,
        skinAnalysis:skinAnalysis||{},
        selectedColorName:color?.isim||null,
        selectedColorHex:color?.hex||null,
      });
      setStyleResult(data);
      setTimeout(()=>analysisRef.current?.scrollIntoView({behavior:"smooth",block:"start"}),200);
    }catch(err){
      setStyleError(err.message);
    }finally{
      setStyleLoading(false);
    }
  }

  function handleColorSelect(color){
    setSelectedColor(color);
    setStyleResult(null);
    runAnalysis(color);
  }

  function handleProductLoad(url,type){
    setProductDataUrl(url); setProductType(type);
    setSelectedColor(null); setStyleResult(null); setStyleError(null);
  }

  return(
    <div className="mx-auto max-w-2xl px-1 py-2">
      {/* Başlık */}
      <div className="mb-8 animate-fade-up">
        <h1 className="font-display text-4xl font-semibold text-slate-800">
          Ürün <span className="text-gradient">Prova</span>
        </h1>
        <p className="mt-2 text-slate-500 leading-relaxed">
          Ürün fotoğrafını yükle, selfie ekle — farklı renkleri üzerine giydirerek gör, her renk için otomatik stil analizi al.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          {productName&&(
            <span className="inline-flex items-center gap-1.5 rounded-full bg-blush-50 px-3 py-1 text-xs font-medium text-blush-700 ring-1 ring-blush-200 animate-scale-in">
              🎨 {productName} yüklendi
            </span>
          )}
          {skinAnalysis?(
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-600 ring-1 ring-emerald-100">
              ✓ Cilt analizin bağlı
            </span>
          ):(
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-xs font-medium text-amber-600 ring-1 ring-amber-100">
              ⚠ Cilt analizi yok — Analiz sayfasında önce analiz yaptır
            </span>
          )}
        </div>
      </div>

      {/* Upload alanları */}
      <div className="grid gap-5 sm:grid-cols-2 animate-fade-up delay-75">
        <ProductInputZone required preview={productDataUrl} onLoad={handleProductLoad}/>
        <UploadZone
          label="Senin Fotoğrafın (opsiyonel)"
          hint="Selfie ekle, üzerine giydirip dene"
          preview={userDataUrl}
          onFile={(url,type)=>{setUserDataUrl(url); setUserType(type);}}
        />
      </div>

      {/* Try-on canvas — ürün yüklenince otomatik gösterilir */}
      {productDataUrl&&(
        <TryOnCanvas
          productDataUrl={productDataUrl}
          userDataUrl={userDataUrl}
          selectedColor={selectedColor}
        />
      )}

      {/* Renk paleti */}
      {productDataUrl&&(
        <div className="mt-8 animate-fade-up">
          <div className="mb-4">
            <p className="text-sm font-semibold text-slate-700">Renk Seç</p>
            <p className="mt-0.5 text-xs text-slate-400">
              {selectedColor
                ?`"${selectedColor.isim}" seçildi — stil analizi hazırlanıyor…`
                :"Renk seç → ürün rengi değişsin, stil analizi otomatik gelsin"}
            </p>
          </div>

          {selectedColor&&(
            <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-blush-50 px-3 py-1.5 text-xs font-semibold text-blush-700 ring-1 ring-blush-200">
              <span className="h-4 w-4 rounded-full ring-1 ring-white/80" style={{backgroundColor:selectedColor.hex}}/>
              {selectedColor.isim}
              <button onClick={()=>{setSelectedColor(null); setStyleResult(null); setStyleError(null);}}
                className="ml-1 text-blush-400 hover:text-blush-600 transition">✕</button>
            </div>
          )}

          <div className="space-y-3">
            {PALETTE.map(grup=>(
              <div key={grup.grup}>
                <p className="mb-1.5 text-xs text-slate-400">{grup.grup}</p>
                <div className="flex flex-wrap gap-2">
                  {grup.renkler.map(r=>(
                    <button
                      key={r.hex}
                      title={r.isim}
                      onClick={()=>handleColorSelect(r)}
                      className={`h-9 w-9 rounded-full ring-2 transition-all duration-200 hover:scale-110 ${
                        selectedColor?.hex===r.hex?"ring-blush-500 scale-110 shadow-glow":"ring-white/80 shadow-sm"
                      }`}
                      style={{backgroundColor:r.hex}}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Stil analizi — renk seçiminde otomatik */}
      {(styleLoading||styleResult||styleError)&&(
        <div ref={analysisRef} className="mt-8 scroll-mt-6">
          <div className="mb-2 flex items-center gap-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-blush-500">
              ✦ Stil Analizi{selectedColor?` · ${selectedColor.isim}`:""}
            </p>
            {styleLoading&&(
              <div className="ml-auto flex gap-1">
                {[0,120,240].map(d=><span key={d} className="h-2 w-2 rounded-full bg-blush-400 animate-bounce" style={{animationDelay:`${d}ms`}}/>)}
              </div>
            )}
          </div>
          {styleError&&(
            <div className="rounded-2xl bg-red-50 p-4 text-sm text-red-700 ring-1 ring-red-100 animate-fade-up">
              {styleError}
            </div>
          )}
          <ResultCard result={styleResult}/>
        </div>
      )}
    </div>
  );
}
