import { useState, useRef, useEffect } from "react";
import { Camera } from "lucide-react";
import { analyzeColorMatchStream, analyzeProductMatch, fetchProductImage, realisticTryOn } from "../api.js";
import { removeBackgroundAI } from "../utils/bgRemoval.js";
import { getAutoPosition, getBodyKeyPoints, segmentHair } from "../utils/mediapipe.js";
import BrowMapOverlay from "../components/BrowMapOverlay.jsx";

/* ─── Renk yardımcıları ─────────────────────────────────────────────────── */
function hexToRgb(hex){return[parseInt(hex.slice(1,3),16),parseInt(hex.slice(3,5),16),parseInt(hex.slice(5,7),16)];}
function rgbToHsl(r,g,b){r/=255;g/=255;b/=255;const max=Math.max(r,g,b),min=Math.min(r,g,b);let h=0,s=0;const l=(max+min)/2;if(max!==min){const d=max-min;s=l>0.5?d/(2-max-min):d/(max+min);switch(max){case r:h=((g-b)/d+(g<b?6:0))/6;break;case g:h=((b-r)/d+2)/6;break;case b:h=((r-g)/d+4)/6;break;}}return{h:h*360,s,l};}
function hslToRgb(h,s,l){h/=360;if(s===0){const v=Math.round(l*255);return[v,v,v];}const q=l<0.5?l*(1+s):l+s-l*s,p=2*l-q;const f=t=>{if(t<0)t+=1;if(t>1)t-=1;if(t<1/6)return p+(q-p)*6*t;if(t<1/2)return q;if(t<2/3)return p+(q-p)*(2/3-t)*6;return p;};return[Math.round(f(h+1/3)*255),Math.round(f(h)*255),Math.round(f(h-1/3)*255)];}
function hueDist(a,b){const d=Math.abs(a-b)%360;return d>180?360-d:d;}
function hueDiffSigned(f,t){let d=t-f;if(d>180)d-=360;if(d<-180)d+=360;return d;}

function detectDominantHue(data){
  const bins=new Float64Array(360);
  for(let i=0;i<data.length;i+=4){if(data[i+3]<60)continue;const{h,s,l}=rgbToHsl(data[i],data[i+1],data[i+2]);if(s<0.08||l<0.08||l>0.92)continue;bins[Math.round(h)%360]+=s;}
  const sm=new Float64Array(360);for(let i=0;i<360;i++){let sum=0;for(let d=-20;d<=20;d++)sum+=bins[(i+d+360)%360];sm[i]=sum;}
  let mx=0,mh=0;for(let i=0;i<360;i++)if(sm[i]>mx){mx=sm[i];mh=i;}return mx>0?mh:null;
}

function shiftHue(srcData,originHue,targetHue,tolerance=78){
  const out=new Uint8ClampedArray(srcData);const diff=hueDiffSigned(originHue,targetHue);
  for(let i=0;i<out.length;i+=4){if(out[i+3]<60)continue;const{h,s,l}=rgbToHsl(out[i],out[i+1],out[i+2]);if(s<0.06)continue;const dist=hueDist(h,originHue);if(dist>tolerance)continue;const factor=dist<tolerance*0.4?1:1-(dist-tolerance*0.4)/(tolerance*0.6);const newH=((h+diff*factor)%360+360)%360;const[nr,ng,nb]=hslToRgb(newH,Math.min(1,s+0.2*factor),l);out[i]=nr;out[i+1]=ng;out[i+2]=nb;}
  return out;
}

/* Sample mean luminance of a rectangular region in a pixel buffer. */
function sampleBrightness(pixels, imgW, rx, ry, rw, rh) {
  let sum = 0, count = 0;
  const step = Math.max(1, Math.round(Math.min(rw, rh) / 12));
  const x1 = Math.max(0, Math.round(rx)), x2 = Math.min(imgW - 1, Math.round(rx + rw));
  const y1 = Math.max(0, Math.round(ry)), y2 = Math.round(ry + rh);
  for (let py = y1; py < y2; py += step) {
    for (let px = x1; px < x2; px += step) {
      const i = (py * imgW + px) * 4;
      if (pixels[i + 3] < 30) continue;
      sum += pixels[i] * 0.299 + pixels[i + 1] * 0.587 + pixels[i + 2] * 0.114;
      count++;
    }
  }
  return count > 0 ? sum / count : 128;
}

/* ─── Piecewise affine warp yardımcıları ───────────────────────────────── */

/**
 * 3 nokta çiftinden affine matris hesaplar.
 * Kaynak pikseli (sx, sy) → tuval (dx, dy) dönüşümü için ctx.setTransform'a geçilir.
 */
function _computeAffine(sx1,sy1,sx2,sy2,sx3,sy3,dx1,dy1,dx2,dy2,dx3,dy3){
  const denom=(sy1-sy2)*sx3+(sy2-sy3)*sx1+(sy3-sy1)*sx2;
  if(Math.abs(denom)<1e-9)return null;
  const a=((dy1-dy2)*sx3+(dy2-dy3)*sx1+(dy3-dy1)*sx2)/denom;
  const b=((dy1-dy2)*(sy3-sy2)+(dy2-dy3)*(sy1-sy2))/(-denom);
  const c=((dx1-dx2)*sy3+(dx2-dx3)*sy1+(dx3-dx1)*sy2)/denom;
  const d=((dx1-dx2)*(sy3-sy2)+(dx2-dx3)*(sy1-sy2))/(-denom);
  const e=dx1-a*sx1-c*sy1;
  const f=dy1-b*sx1-d*sy1;
  return{a,b,c,d,e,f};
}

/**
 * Kaynak tuvalinden hedef tuvaline tek üçgen affine warp çizer.
 * Hedef üçgen clip bölgesidir; kaynak dönüşümü ctx.setTransform ile uygulanır.
 */
function _drawAffineTriangle(ctx,srcCanvas,sx1,sy1,sx2,sy2,sx3,sy3,dx1,dy1,dx2,dy2,dx3,dy3){
  const M=_computeAffine(sx1,sy1,sx2,sy2,sx3,sy3,dx1,dy1,dx2,dy2,dx3,dy3);
  if(!M)return;
  ctx.save();
  ctx.beginPath();ctx.moveTo(dx1,dy1);ctx.lineTo(dx2,dy2);ctx.lineTo(dx3,dy3);ctx.closePath();ctx.clip();
  ctx.setTransform(M.a,M.b,M.c,M.d,M.e,M.f);
  ctx.drawImage(srcCanvas,0,0);
  ctx.restore();
}

/**
 * Dikdörtgen kaynak görseli hedef dörtgene piecewise affine ile çizer.
 * Dörtgen: TL→TR→BR→BL (saat yönü).
 */
function _warpRectToQuad(ctx,srcCanvas,dtl,dtr,dbr,dbl){
  const sw=srcCanvas.width,sh=srcCanvas.height;
  // Üçgen 1: TL–TR–BL
  _drawAffineTriangle(ctx,srcCanvas, 0,0, sw,0, 0,sh, dtl.x,dtl.y, dtr.x,dtr.y, dbl.x,dbl.y);
  // Üçgen 2: TR–BR–BL
  _drawAffineTriangle(ctx,srcCanvas, sw,0, sw,sh, 0,sh, dtr.x,dtr.y, dbr.x,dbr.y, dbl.x,dbl.y);
}

/** Dörtgenin geometrik olarak geçerli olup olmadığını kontrol eder. */
function _isValidQuad(TL,TR,BR,BL){
  const topY = (TL.y + TR.y) / 2;
  const botY = (BL.y + BR.y) / 2;
  if (botY - topY < 20) return false; // çok kısa
  if (topY >= botY) return false;     // ters dörtgen
  if (TL.x >= TR.x || BL.x >= BR.x) return false; // sol/sağ kenarlar çakışıyor
  return true;
}

/* ─── Renk paleti (kıyafet) ─────────────────────────────────────────────── */
const PALETTE=[
  {grup:"Kırmızı & Pembe",renkler:[{isim:"Yakut",hex:"#B22020"},{isim:"Klasik Kırmızı",hex:"#CC2529"},{isim:"Mercan",hex:"#E05830"},{isim:"Bordo",hex:"#7A1E2A"},{isim:"Fuşya",hex:"#C02868"},{isim:"Gül Kurusu",hex:"#D47888"},{isim:"Blush Pembe",hex:"#E8A8B0"},{isim:"Neon Pembe",hex:"#E8206A"}]},
  {grup:"Mor & Leylak",renkler:[{isim:"Erik",hex:"#6A2860"},{isim:"Mor",hex:"#7A3890"},{isim:"Lila",hex:"#9878C0"},{isim:"Leylak",hex:"#C0A8D8"},{isim:"Lavanta",hex:"#B8A8D8"}]},
  {grup:"Mavi & Yeşil",renkler:[{isim:"Lacivert",hex:"#1A2C5A"},{isim:"Kobalt",hex:"#2848A8"},{isim:"Bebek Mavisi",hex:"#A0C0E8"},{isim:"Turkuaz",hex:"#308898"},{isim:"Zümrüt",hex:"#2A7858"},{isim:"Adaçayı",hex:"#8AA888"},{isim:"Zeytin",hex:"#6A7840"},{isim:"Nane",hex:"#A8D0B0"}]},
  {grup:"Sarı & Turuncu",renkler:[{isim:"Hardal",hex:"#C09020"},{isim:"Bal",hex:"#D0A040"},{isim:"Turuncu",hex:"#D86020"},{isim:"Şeftali",hex:"#F0A880"},{isim:"Terrakota",hex:"#C45038"}]},
  {grup:"Nötr & Toprak",renkler:[{isim:"Deve Tüyü",hex:"#C8A880"},{isim:"Bej",hex:"#E8D0B0"},{isim:"Krem",hex:"#F5E8D0"},{isim:"Kahve",hex:"#6A4830"},{isim:"Çikolata",hex:"#4A2818"}]},
  {grup:"Klasik",renkler:[{isim:"Siyah",hex:"#1A1A1A"},{isim:"Koyu Gri",hex:"#505050"},{isim:"Gri",hex:"#909090"},{isim:"Kırık Beyaz",hex:"#F5F0E8"}]},
];

/* ─── Saç rengi paleti ───────────────────────────────────────────────────── */
const HAIR_PALETTE=[
  {grup:"Siyah & Koyu",renkler:[{isim:"Doğal Siyah",hex:"#1A1008"},{isim:"Venge",hex:"#2D1A0E"},{isim:"Koyu Espresso",hex:"#2A1200"}]},
  {grup:"Kahve & Karamel",renkler:[{isim:"Koyu Kahve",hex:"#3D2010"},{isim:"Orta Kahve",hex:"#6B3A1F"},{isim:"Karamel",hex:"#9B6235"},{isim:"Tarçın",hex:"#7D3D1F"},{isim:"Bal",hex:"#C8893D"}]},
  {grup:"Sarı & Platin",renkler:[{isim:"Bal Sarısı",hex:"#D4A843"},{isim:"Altın Sarısı",hex:"#C8973A"},{isim:"Çilek Sarısı",hex:"#D4903A"},{isim:"Platin",hex:"#E8D8B0"},{isim:"İskandinav Sarısı",hex:"#F0E0C0"}]},
  {grup:"Kızıl & Bakır",renkler:[{isim:"Bakır",hex:"#B85A28"},{isim:"Kızıl",hex:"#A03018"},{isim:"Auburn",hex:"#8B2500"},{isim:"Ateş Kızılı",hex:"#C83010"}]},
  {grup:"Pastel & Fantezi",renkler:[{isim:"Gül",hex:"#F0A8B8"},{isim:"Lila",hex:"#C0A0D8"},{isim:"Buz Mavisi",hex:"#A8C8E8"},{isim:"Nane",hex:"#A8D8B8"},{isim:"Şeftali",hex:"#F0C0A0"},{isim:"Lavanta",hex:"#D0A8E0"}]},
];

/* ─── TryOnCanvas — interaktif, perspektif kıyafet yerleştirme ─────────── */
const HANDLE_R=8, ROT_OFF=36;

function canvasPoint(e,cv){
  const r=cv.getBoundingClientRect(),sx=cv.width/r.width,sy=cv.height/r.height;
  const src=e.touches?e.touches[0]:e;
  return{x:(src.clientX-r.left)*sx,y:(src.clientY-r.top)*sy};
}

function friendlyError(msg){
  if(!msg)return"Bir hata oluştu.";
  if(/429|rate.?limit|too.?many|yoğunluk|sıradasın/i.test(msg))return msg.includes("Sıradasın")?msg:"Şu an yoğunluk var, lütfen 1 dakika sonra tekrar dene.";
  if(/groq|openai|api.?key|çağrısı başarısız|exception/i.test(msg))return"Şu an yoğunluk var, lütfen 1 dakika sonra tekrar dene.";
  return msg;
}

function isImageUrl(url){return/\.(jpg|jpeg|png|webp|gif)(\?|$|\/)/i.test(url)||url.includes("cdn.dsmcdn.com");}

function TryOnCanvas({productPng,selfieUrl,selectedColor,productKind}){
  const cvRef=useRef(null);
  const[selfieImg,setSelfieImg]=useState(null);
  const[productImg,setProductImg]=useState(null);
  const[domHue,setDomHue]=useState(null);
  const origPxRef=useRef(null);
  const origDimRef=useRef({w:0,h:0});
  const[transform,setTransform]=useState(null);
  const[autoPositionFailed,setAutoPositionFailed]=useState(null);
  const[hairMask,setHairMask]=useState(null);
  const[bodyKP,setBodyKP]=useState(null); // {landmarks, faceLandmarks}
  const[showHandles,setShowHandles]=useState(false);
  const autoTransRef=useRef(null);
  const dragRef=useRef(null);
  const pinchRef=useRef(null);

  useEffect(()=>{if(!selfieUrl){setSelfieImg(null);return;}const img=new Image();img.onload=()=>setSelfieImg(img);img.src=selfieUrl;},[selfieUrl]);
  useEffect(()=>{
    if(!selfieImg){setHairMask(null);setBodyKP(null);return;}
    segmentHair(selfieImg).then(r=>setHairMask(r)).catch(()=>{});
    getBodyKeyPoints(selfieImg).then(kp=>setBodyKP(kp)).catch(()=>{});
  },[selfieImg]);

  useEffect(()=>{if(productPng)setShowHandles(false);},[productPng]);
  useEffect(()=>{
    if(!productPng){setProductImg(null);origPxRef.current=null;return;}
    const img=new Image();
    img.onload=()=>{
      setProductImg(img);
      const cv=document.createElement("canvas");cv.width=img.width;cv.height=img.height;
      cv.getContext("2d").drawImage(img,0,0);
      const id=cv.getContext("2d").getImageData(0,0,img.width,img.height);
      origPxRef.current=id.data;origDimRef.current={w:img.width,h:img.height};
      setDomHue(detectDominantHue(id.data));
    };
    img.src=productPng;
  },[productPng]);

  useEffect(()=>{
    const cv=cvRef.current;if(!cv||!selfieImg||!productImg)return;
    setAutoPositionFailed(null);
    const W=cv.width||640,H=cv.height||640;
    const aspect=productImg.height/productImg.width;
    getAutoPosition(selfieImg,aspect,productKind,W,H).then(({pos,reason})=>{
      if(pos){autoTransRef.current=pos;setTransform(pos);}
      else{
        const pw=Math.round(W*0.6),ph=Math.round(pw*aspect);
        const fallback={x:(W-pw)/2,y:(H-ph)/2,w:pw,h:ph,angle:0,skewX:0};
        autoTransRef.current=fallback;setTransform(fallback);
        setAutoPositionFailed(reason||"Otomatik yerleştirilemedi — ürünü sürükleyip ayarlayabilirsin");
      }
    });
  },[selfieImg,productImg,productKind]);

  useEffect(()=>{
    if(!productImg||selfieImg)return;
    const cv=cvRef.current;if(!cv)return;
    const W=cv.width||400,H=cv.height||480;
    const pw=Math.round(W*0.86),ph=Math.round(pw*(productImg.height/productImg.width));
    const def={x:(W-pw)/2,y:(H-ph)/2,w:pw,h:ph,angle:0,skewX:0};
    autoTransRef.current=def;setTransform(def);
  },[productImg,selfieImg]);

  /* ─── Canvas çizimi ─────────────────────────────────────────────────── */
  useEffect(()=>{
    const cv=cvRef.current;if(!cv)return;
    if(!selfieImg&&!productImg)return;
    if(selfieImg){
      const MAX=640,s=Math.min(1,MAX/Math.max(selfieImg.width,selfieImg.height));
      cv.width=Math.round(selfieImg.width*s);cv.height=Math.round(selfieImg.height*s);
    }else{
      const s=Math.min(1,400/Math.max(productImg.width,productImg.height));
      cv.width=Math.round(productImg.width*s+40);cv.height=Math.round(productImg.height*s+40);
    }
    const ctx=cv.getContext("2d");
    ctx.clearRect(0,0,cv.width,cv.height);
    if(selfieImg)ctx.drawImage(selfieImg,0,0,cv.width,cv.height);
    else{ctx.fillStyle="#F5EFE9";ctx.fillRect(0,0,cv.width,cv.height);}

    // Capture selfie pixels before product draw (for hair restoration + lighting)
    let selfiePixels=null;
    if(selfieImg&&hairMask)selfiePixels=ctx.getImageData(0,0,cv.width,cv.height).data.slice();

    if(!transform||!origPxRef.current)return;
    let px=origPxRef.current;
    if(selectedColor&&domHue!==null){
      const[tr,tg,tb]=hexToRgb(selectedColor.hex);const{h:th}=rgbToHsl(tr,tg,tb);
      px=shiftHue(origPxRef.current,domHue,th);
    }
    const{w:ow,h:oh}=origDimRef.current;
    const tmp=document.createElement("canvas");tmp.width=ow;tmp.height=oh;
    tmp.getContext("2d").putImageData(new ImageData(new Uint8ClampedArray(px),ow,oh),0,0);

    const{x,y,w,h,angle,skewX=0}=transform;
    const cx=x+w/2, cy=y+h/2;

    const W=cv.width,H=cv.height;
    let usedWarp=false;

    // Piecewise affine quad warp: kıyafet + omuzlar yeterince geniş görünüyorsa
    if(productKind==="clothing" && !showHandles && bodyKP?.landmarks){
      const lms=bodyKP.landmarks;
      const ls=lms[11],rs=lms[12];
      const lsVis=(ls?.visibility??1)>=0.5, rsVis=(rs?.visibility??1)>=0.5;
      const lsX=ls?.x*W??x, lsY=ls?.y*H??y;
      const rsX=rs?.x*W??x+w, rsY=rs?.y*H??y;
      const shoulderW=Math.abs(rsX-lsX);
      const shoulderCx=(lsX+rsX)/2;
      const shoulderMidY=(lsY+rsY)/2;

      // Kalite kapısı: iki omuz da görünmeli ve yeterli genişlikte
      if(lsVis && rsVis && shoulderW>=W*0.14){
        const lh=lms[23],rh=lms[24];
        const lhVis=(lh?.visibility??0)>=0.5, rhVis=(rh?.visibility??0)>=0.5;
        const hipsInFrame=lhVis&&rhVis&&lh.y<1.0&&rh.y<1.0;

        const TL={x, y};
        const TR={x:x+w, y};
        let BL,BR;

        if(hipsInFrame){
          const hipLX=lh.x*W, hipLY=lh.y*H;
          const hipRX=rh.x*W, hipRY=rh.y*H;
          const hipWidth=Math.abs(hipRX-hipLX);
          const hipMidX=(hipLX+hipRX)/2;
          const hipMidY=(hipLY+hipRY)/2;
          const ratio=Math.max(0.75,Math.min(1.35,hipWidth/(shoulderW||1)));
          const bottomW=w*ratio;
          BL={x:hipMidX-bottomW/2, y:hipMidY};
          BR={x:hipMidX+bottomW/2, y:hipMidY};
        } else {
          // Kalça yok — omuz genişliği × 1.3 aşağısını tahmin et
          const estHipY=Math.min(shoulderMidY+shoulderW*1.3, H+h*0.3);
          BL={x:shoulderCx-w/2, y:estHipY};
          BR={x:shoulderCx+w/2, y:estHipY};
        }

        if(_isValidQuad(TL,TR,BR,BL)){
          if(productKind==="makeup"){ctx.globalAlpha=0.72;ctx.globalCompositeOperation="multiply";}
          _warpRectToQuad(ctx,tmp,TL,TR,BR,BL);
          ctx.globalAlpha=1;ctx.globalCompositeOperation="source-over";

          // Yönlü ışıklandırma
          if(selfiePixels){
            const bx=Math.min(TL.x,BL.x),bw=Math.max(TR.x,BR.x)-bx;
            const by=Math.min(TL.y,TR.y),bh=Math.max(BL.y,BR.y)-by;
            const lBright=sampleBrightness(selfiePixels,W,bx,by,bw/2,bh);
            const rBright=sampleBrightness(selfiePixels,W,bx+bw/2,by,bw/2,bh);
            const diff=(lBright-rBright)/255;
            if(Math.abs(diff)>0.04){
              const lo=Math.min(0.11,Math.abs(diff)*0.45);
              ctx.save();
              ctx.beginPath();ctx.moveTo(TL.x,TL.y);ctx.lineTo(TR.x,TR.y);ctx.lineTo(BR.x,BR.y);ctx.lineTo(BL.x,BL.y);ctx.closePath();ctx.clip();
              const grad=ctx.createLinearGradient(bx,0,bx+bw,0);
              if(diff>0){grad.addColorStop(0,`rgba(255,255,255,${lo})`);grad.addColorStop(1,`rgba(0,0,0,${lo*0.65})`);}
              else{grad.addColorStop(0,`rgba(0,0,0,${lo*0.65})`);grad.addColorStop(1,`rgba(255,255,255,${lo})`);}
              ctx.globalCompositeOperation="soft-light";ctx.globalAlpha=0.6;
              ctx.fillStyle=grad;ctx.fillRect(bx,by,bw,bh);
              ctx.globalAlpha=1;ctx.globalCompositeOperation="source-over";
              ctx.restore();
            }
          }
          usedWarp=true;
        }
      }
    }

    if(!usedWarp){
      // Orijinal dikdörtgen çizim
      ctx.save();
      ctx.translate(cx,cy);
      ctx.rotate(angle);
      if(skewX!==0)ctx.transform(1,0,skewX,1,0,0);
      if(productKind==="makeup"){ctx.globalAlpha=0.72;ctx.globalCompositeOperation="multiply";}
      ctx.drawImage(tmp,-w/2,-h/2,w,h);
      ctx.globalAlpha=1;ctx.globalCompositeOperation="source-over";

      // Yönlü ışıklandırma
      if(productKind==="clothing"&&selfiePixels){
        const lBright=sampleBrightness(selfiePixels,cv.width,x,y,w/2,h);
        const rBright=sampleBrightness(selfiePixels,cv.width,x+w/2,y,w/2,h);
        const diff=(lBright-rBright)/255;
        if(Math.abs(diff)>0.04){
          const grad=ctx.createLinearGradient(-w/2,0,w/2,0);
          const lo=Math.min(0.11,Math.abs(diff)*0.45);
          if(diff>0){grad.addColorStop(0,`rgba(255,255,255,${lo})`);grad.addColorStop(1,`rgba(0,0,0,${lo*0.65})`);}
          else{grad.addColorStop(0,`rgba(0,0,0,${lo*0.65})`);grad.addColorStop(1,`rgba(255,255,255,${lo})`);}
          ctx.globalCompositeOperation="soft-light";ctx.globalAlpha=0.6;
          ctx.fillStyle=grad;ctx.fillRect(-w/2,-h/2,w,h);
          ctx.globalAlpha=1;ctx.globalCompositeOperation="source-over";
        }
      }
      ctx.restore();
    }

    // Saç piksellerini kıyafet katmanının üstüne geri getir
    if(selfiePixels&&hairMask){
      const{mask,width:mw,height:mh}=hairMask;
      const imgData=ctx.getImageData(0,0,cv.width,cv.height);
      for(let iy=0;iy<cv.height;iy++){for(let ix=0;ix<cv.width;ix++){
        const mx=Math.min(mw-1,Math.round(ix*(mw/cv.width)));
        const my=Math.min(mh-1,Math.round(iy*(mh/cv.height)));
        if(mask[my*mw+mx]!==1)continue;
        const i=(iy*cv.width+ix)*4;
        imgData.data[i]=selfiePixels[i];imgData.data[i+1]=selfiePixels[i+1];imgData.data[i+2]=selfiePixels[i+2];imgData.data[i+3]=selfiePixels[i+3];
      }}
      ctx.putImageData(imgData,0,0);
    }
    if(showHandles)_drawHandles(ctx,transform);
  },[selfieImg,productImg,transform,selectedColor,domHue,productKind,hairMask,showHandles,bodyKP]);

  function _drawHandles(ctx,t){
    if(!t)return;
    const{x,y,w,h,angle,skewX=0}=t;const cx=x+w/2,cy=y+h/2;
    ctx.save();ctx.translate(cx,cy);ctx.rotate(angle);
    if(skewX!==0)ctx.transform(1,0,skewX,1,0,0);
    ctx.strokeStyle="rgba(185,60,80,0.6)";ctx.lineWidth=1.5;ctx.setLineDash([5,4]);
    ctx.strokeRect(-w/2,-h/2,w,h);ctx.setLineDash([]);
    for(const[hx,hy]of[[-w/2,-h/2],[w/2,-h/2],[w/2,h/2],[-w/2,h/2]]){
      ctx.beginPath();ctx.arc(hx,hy,HANDLE_R,0,Math.PI*2);
      ctx.fillStyle="white";ctx.fill();ctx.strokeStyle="#b93c50";ctx.lineWidth=1.5;ctx.stroke();
    }
    ctx.beginPath();ctx.moveTo(0,-h/2);ctx.lineTo(0,-h/2-ROT_OFF);ctx.strokeStyle="rgba(185,60,80,0.6)";ctx.lineWidth=1.2;ctx.stroke();
    ctx.beginPath();ctx.arc(0,-h/2-ROT_OFF,HANDLE_R,0,Math.PI*2);ctx.fillStyle="#b93c50";ctx.fill();
    ctx.restore();
  }

  function _hit(px,py,t){
    if(!t)return null;
    const{x,y,w,h,angle}=t;const cx=x+w/2,cy=y+h/2;
    const cos=Math.cos(-angle),sin=Math.sin(-angle);
    const lx=cos*(px-cx)-sin*(py-cy),ly=sin*(px-cx)+cos*(py-cy);
    if(Math.hypot(lx,ly+h/2+ROT_OFF)<HANDLE_R+8)return"rotate";
    for(const[id,hx,hy]of[["nw",-w/2,-h/2],["ne",w/2,-h/2],["se",w/2,h/2],["sw",-w/2,h/2]])
      if(Math.hypot(lx-hx,ly-hy)<HANDLE_R+8)return id;
    if(Math.abs(lx)<w/2&&Math.abs(ly)<h/2)return"move";
    return null;
  }

  function onPD(e){
    if(!transform||!showHandles)return;
    const cv=cvRef.current;if(!cv)return;
    e.preventDefault();
    const{x,y}=canvasPoint(e,cv);const hit=_hit(x,y,transform);if(!hit)return;
    const{x:tx,y:ty,w:tw,h:th,angle:ta,skewX:sk=0}=transform;
    dragRef.current={hit,sx:x,sy:y,st:{x:tx,y:ty,w:tw,h:th,angle:ta,skewX:sk},cx:tx+tw/2,cy:ty+th/2};
    cv.style.cursor=hit==="rotate"?"crosshair":hit==="move"?"grabbing":"nwse-resize";
    window.addEventListener("pointermove",onPM,{passive:false});
    window.addEventListener("pointerup",onPU);
  }
  function onPM(e){
    e.preventDefault();const cv=cvRef.current;if(!cv||!dragRef.current)return;
    const{x,y}=canvasPoint(e,cv);const{hit,sx,sy,st,cx,cy}=dragRef.current;
    const dx=x-sx,dy=y-sy;
    if(hit==="move"){setTransform(t=>({...t,x:st.x+dx,y:st.y+dy}));}
    else if(hit==="rotate"){setTransform(t=>({...t,angle:Math.atan2(y-cy,x-cx)+Math.PI/2}));}
    else{
      const od=Math.hypot(sx-cx,sy-cy),nd=Math.hypot(x-cx,y-cy);
      if(od===0)return;const sc=nd/od;
      const nw=Math.max(40,st.w*sc),nh=Math.max(40,st.h*sc);
      setTransform(t=>({...t,x:cx-nw/2,y:cy-nh/2,w:nw,h:nh}));
    }
  }
  function onPU(){dragRef.current=null;if(cvRef.current)cvRef.current.style.cursor="default";window.removeEventListener("pointermove",onPM);window.removeEventListener("pointerup",onPU);}

  function onTS(e){if(e.touches.length===2){e.preventDefault();const[t1,t2]=e.touches;pinchRef.current={dist:Math.hypot(t1.clientX-t2.clientX,t1.clientY-t2.clientY),angle:Math.atan2(t2.clientY-t1.clientY,t2.clientX-t1.clientX),transform:{...transform}};}}
  function onTM(e){if(e.touches.length===2&&pinchRef.current){e.preventDefault();const[t1,t2]=e.touches;const nd=Math.hypot(t1.clientX-t2.clientX,t1.clientY-t2.clientY);const na=Math.atan2(t2.clientY-t1.clientY,t2.clientX-t1.clientX);const{dist,angle:sa,transform:st}=pinchRef.current;const sc=nd/dist,da=na-sa;const nw=Math.max(40,st.w*sc),nh=Math.max(40,st.h*sc);const ocx=st.x+st.w/2,ocy=st.y+st.h/2;setTransform(t=>({...t,x:ocx-nw/2,y:ocy-nh/2,w:nw,h:nh,angle:st.angle+da}));}}
  function onTE(e){if(e.touches.length<2)pinchRef.current=null;}

  function download(){const cv=cvRef.current;if(!cv)return;const a=document.createElement("a");a.download="tenlab-prova.jpg";a.href=cv.toDataURL("image/jpeg",0.92);a.click();}

  if(!productPng&&!selfieUrl)return null;
  return(
    <div className="mt-6 space-y-3 animate-fade-up">
      <div className="relative overflow-hidden rounded-xl ring-1 ring-slate-200 bg-slate-50">
        <canvas ref={cvRef} className="w-full block touch-none select-none" style={{cursor:"default"}}
          onPointerDown={onPD} onTouchStart={onTS} onTouchMove={onTM} onTouchEnd={onTE}/>
        {!productPng&&(<div className="absolute inset-0 flex items-center justify-center"><p className="text-xs text-slate-400">Ürün yükleniyor…</p></div>)}
      </div>
      {transform&&productPng&&(
        <div className="flex items-center gap-2 flex-wrap">
          <button onClick={()=>setShowHandles(v=>!v)}
            className={`text-xs px-3 py-1.5 rounded-lg transition ${showHandles?"bg-blush-100 text-blush-700 ring-1 ring-blush-200":"btn-secondary"}`}>
            {showHandles?"Ayarı Kapat":"İnce Ayar"}
          </button>
          {showHandles&&(
            <button onClick={()=>autoTransRef.current&&setTransform({...autoTransRef.current})} className="btn-secondary text-xs px-3 py-1.5">Sıfırla</button>
          )}
          <button onClick={download} className="btn-primary text-xs px-4 py-1.5 ml-auto">İndir</button>
        </div>
      )}
      {showHandles&&<p className="text-xs text-slate-400">Sürükle · köşelerden büyüt · döndür</p>}
      {autoPositionFailed&&productPng&&selfieUrl&&(
        <p className="text-xs text-amber-600 mt-1 bg-amber-50 px-3 py-1.5 rounded-lg">{autoPositionFailed}</p>
      )}
    </div>
  );
}

/* ─── HairCanvas — saç rengi dönüşümü ───────────────────────────────────── */
function HairCanvas({selfieUrl,selectedColor,intensity,showOriginal}){
  const cvRef=useRef(null);
  const[selfieImg,setSelfieImg]=useState(null);
  const[hairMask,setHairMask]=useState(null);
  const[segLoading,setSegLoading]=useState(false);
  const[segError,setSegError]=useState(null);
  const[showDebugMask,setShowDebugMask]=useState(false);

  useEffect(()=>{if(!selfieUrl){setSelfieImg(null);setHairMask(null);return;}const img=new Image();img.onload=()=>setSelfieImg(img);img.src=selfieUrl;},[selfieUrl]);
  useEffect(()=>{
    if(!selfieImg)return;
    setSegLoading(true);setSegError(null);
    segmentHair(selfieImg).then(result=>{
      setHairMask(result);
      setSegLoading(false);
      if(!result)setSegError("Saç algılanamadı — fotoğrafta saç net görünmüyor olabilir");
    }).catch(()=>{setSegError("Saç algılanamadı — fotoğrafta saç net görünmüyor olabilir");setSegLoading(false);});
  },[selfieImg]);

  useEffect(()=>{
    const cv=cvRef.current;if(!cv||!selfieImg)return;
    const MAX=640,s=Math.min(1,MAX/Math.max(selfieImg.width,selfieImg.height));
    cv.width=Math.round(selfieImg.width*s);cv.height=Math.round(selfieImg.height*s);
    const ctx=cv.getContext("2d");
    ctx.drawImage(selfieImg,0,0,cv.width,cv.height);
    if(!hairMask)return;

    const{mask,confMask,width:mw,height:mh}=hairMask;

    // Debug mode: show hair mask as red overlay and return early
    if(showDebugMask){
      const imgData=ctx.getImageData(0,0,cv.width,cv.height);
      for(let py=0;py<cv.height;py++){for(let px2=0;px2<cv.width;px2++){
        const mx=Math.min(mw-1,Math.round(px2*(mw/cv.width)));
        const my=Math.min(mh-1,Math.round(py*(mh/cv.height)));
        const maskAlpha=confMask?confMask[my*mw+mx]:(mask[my*mw+mx]===1?1:0);
        if(maskAlpha<0.1)continue;
        const i=(py*cv.width+px2)*4;
        imgData.data[i]=Math.min(255,Math.round(imgData.data[i]*0.3+200*maskAlpha));
        imgData.data[i+1]=Math.round(imgData.data[i+1]*0.3);
        imgData.data[i+2]=Math.round(imgData.data[i+2]*0.3);
      }}
      ctx.putImageData(imgData,0,0);
      return;
    }

    if(!selectedColor||showOriginal)return;

    const imgData=ctx.getImageData(0,0,cv.width,cv.height);
    const[tr,tg,tb]=hexToRgb(selectedColor.hex);
    const{h:th,s:ts,l:tl}=rgbToHsl(tr,tg,tb);
    const alpha=intensity/100;
    // Lift factor: hedef renk ne kadar aydınlıksa o kadar agresif yukarı çeker
    const baseLift=tl>0.55?0.95:tl>0.4?0.90:tl>0.25?0.82:0.70;
    for(let py=0;py<cv.height;py++){for(let px2=0;px2<cv.width;px2++){
      const mx=Math.min(mw-1,Math.round(px2*(mw/cv.width)));
      const my=Math.min(mh-1,Math.round(py*(mh/cv.height)));
      const maskAlpha=confMask?confMask[my*mw+mx]:(mask[my*mw+mx]===1?1:0);
      if(maskAlpha<0.1)continue;
      const i=(py*cv.width+px2)*4;
      if(imgData.data[i+3]<30)continue;
      const{h:oh,s:os,l:ol}=rgbToHsl(imgData.data[i],imgData.data[i+1],imgData.data[i+2]);
      const newH=((oh+hueDiffSigned(oh,th))%360+360)%360;
      const newS=Math.min(1,Math.max(0,os+(ts-os)*0.95));
      // Çok koyu pikseller için ek aydınlatma (koyu saçta renk görünürlüğü)
      const darkBoost=ol<0.18?(0.18-ol)*0.6:0;
      const newL=Math.min(0.96,Math.max(0,ol+(tl-ol)*baseLift+darkBoost));
      const[nr,ng,nb]=hslToRgb(newH,newS,newL);
      const blend=maskAlpha*alpha;
      imgData.data[i]=Math.round(imgData.data[i]*(1-blend)+nr*blend);
      imgData.data[i+1]=Math.round(imgData.data[i+1]*(1-blend)+ng*blend);
      imgData.data[i+2]=Math.round(imgData.data[i+2]*(1-blend)+nb*blend);
    }}
    ctx.putImageData(imgData,0,0);
  },[selfieImg,hairMask,selectedColor,intensity,showOriginal,showDebugMask]);

  if(!selfieUrl)return null;
  return(
    <div className="mt-6 space-y-3 animate-fade-up">
      <div className="relative overflow-hidden rounded-xl ring-1 ring-slate-200 bg-slate-50">
        <canvas ref={cvRef} className="w-full block"/>
        {segLoading&&(
          <div className="absolute inset-0 flex items-center justify-center bg-white/60 backdrop-blur-sm">
            <div className="text-center">
              <div className="flex gap-1 justify-center mb-2">{[0,120,240].map(d=><span key={d} className="h-2 w-2 rounded-full bg-blush-400 animate-bounce" style={{animationDelay:`${d}ms`}}/>)}</div>
              <p className="text-xs text-blush-600">Saç algılanıyor…</p>
            </div>
          </div>
        )}
        {!segLoading&&hairMask&&(
          <button onClick={()=>setShowDebugMask(v=>!v)}
            className={`absolute bottom-2 right-2 rounded px-1.5 py-0.5 text-[10px] font-mono transition opacity-20 hover:opacity-80 ${showDebugMask?"bg-red-500 text-white opacity-80":"bg-slate-700 text-white"}`}>
            {showDebugMask?"mask":"dbg"}
          </button>
        )}
      </div>
      {segError&&<p className="text-xs text-amber-600 bg-amber-50 px-3 py-1.5 rounded-lg">{segError}</p>}
    </div>
  );
}

/* ─── Mevsimsel saç rengi önerileri ────────────────────────────────────── */
function getSuggestedHairColors(skinAnalysis) {
  const mevsim = (
    skinAnalysis?.mevsimsel_renk_analizi?.alt_tip ||
    skinAnalysis?.mevsimsel_renk_analizi?.mevsim ||
    ""
  ).toLowerCase();
  if (/bahar|spring/.test(mevsim))
    return [{isim:"Bal",hex:"#C8893D"},{isim:"Karamel",hex:"#9B6235"},{isim:"Bal Sarısı",hex:"#D4A843"},{isim:"Tarçın",hex:"#7D3D1F"},{isim:"Orta Kahve",hex:"#6B3A1F"}];
  if (/yaz|summer/.test(mevsim))
    return [{isim:"Orta Kahve",hex:"#6B3A1F"},{isim:"Platin",hex:"#E8D8B0"},{isim:"Lila",hex:"#C0A0D8"},{isim:"Buz Mavisi",hex:"#A8C8E8"},{isim:"İskandinav Sarısı",hex:"#F0E0C0"}];
  if (/sonbahar|autumn|fall/.test(mevsim))
    return [{isim:"Auburn",hex:"#8B2500"},{isim:"Kızıl",hex:"#A03018"},{isim:"Bakır",hex:"#B85A28"},{isim:"Tarçın",hex:"#7D3D1F"},{isim:"Koyu Kahve",hex:"#3D2010"}];
  if (/kış|winter/.test(mevsim))
    return [{isim:"Doğal Siyah",hex:"#1A1008"},{isim:"Venge",hex:"#2D1A0E"},{isim:"Platin",hex:"#E8D8B0"},{isim:"Gül",hex:"#F0A8B8"},{isim:"Lila",hex:"#C0A0D8"}];
  return [{isim:"Orta Kahve",hex:"#6B3A1F"},{isim:"Karamel",hex:"#9B6235"},{isim:"Bakır",hex:"#B85A28"},{isim:"Bal Sarısı",hex:"#D4A843"},{isim:"Platin",hex:"#E8D8B0"}];
}

/* ─── BG removal progress ───────────────────────────────────────────────── */
function BgProgress({status,pct}){
  if(status==="idle"||status==="done")return null;
  return(
    <div className="mt-4 rounded-xl bg-slate-50 px-4 py-2.5 text-xs ring-1 ring-slate-100 animate-fade-up">
      {status==="downloading"?(
        <>
          <div className="flex justify-between mb-1"><span className="text-slate-600">Model indiriliyor (ilk açılış, önbelleğe alınacak)…</span><span className="text-blush-600 font-semibold">{pct}%</span></div>
          <div className="h-1.5 w-full rounded-full bg-slate-100"><div className="h-full rounded-full bg-blush-400 transition-all duration-500" style={{width:`${pct}%`}}/></div>
        </>
      ):(
        <div className="flex items-center gap-2"><span className="text-slate-600">{status==="loading"?"Model hazırlanıyor…":"Arka plan siliniyor…"}</span>
          <div className="ml-auto flex gap-1">{[0,120,240].map(d=><span key={d} className="h-2 w-2 rounded-full bg-blush-400 animate-bounce" style={{animationDelay:`${d}ms`}}/>)}</div>
        </div>
      )}
    </div>
  );
}

/* ─── Skor + ResultCard ─────────────────────────────────────────────────── */
function ScoreBar({score}){const pct=(score/10)*100;const color=score>=8?"#10b981":score>=6?"#f59e0b":"#ef4444";return(<div className="mt-3"><div className="mb-1 flex items-center justify-between"><span className="text-xs text-slate-500">Uyum Skoru</span><span className="font-display text-2xl font-semibold" style={{color}}>{score}/10</span></div><div className="h-2 w-full overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full transition-all duration-700" style={{width:`${pct}%`,backgroundColor:color}}/></div></div>);}

function ResultCard({result}){
  if(!result)return null;
  const{uyum_skoru,genel_yorum,nasil_durur,renk_uyumu,stil_ipuclari,benzer_oneriler,samimi_yorum}=result;
  return(
    <div className="mt-4 space-y-3 animate-fade-in">
      <div className="card p-5 shadow-sm animate-scale-in"><ScoreBar score={uyum_skoru??0}/>{genel_yorum&&<p className="mt-3 text-sm text-slate-700 leading-relaxed">{genel_yorum}</p>}</div>
      {nasil_durur&&(<div className="card p-5"><p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-blush-500">Nasıl Durur?</p><p className="text-sm text-slate-700 leading-relaxed">{nasil_durur}</p></div>)}
      {renk_uyumu&&(<div className="card p-5"><p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-blush-500">Renk Uyumu</p><p className="text-sm text-slate-700 leading-relaxed">{renk_uyumu}</p></div>)}
      {stil_ipuclari?.length>0&&(<div className="card p-5"><p className="mb-2 text-xs font-semibold uppercase tracking-wide text-blush-500">Stil İpuçları</p><ul className="space-y-1.5">{stil_ipuclari.map((tip,i)=>(<li key={i} className="flex gap-2 text-sm text-slate-700"><span className="mt-0.5 flex-shrink-0 h-1.5 w-1.5 rounded-full bg-blush-400 mt-2"/>{tip}</li>))}</ul></div>)}
      {benzer_oneriler?.length>0&&(<div className="card p-5"><p className="mb-2 text-xs font-semibold uppercase tracking-wide text-blush-500">Benzer Öneriler</p><div className="flex flex-wrap gap-2">{benzer_oneriler.map((o,i)=>(<span key={i} className="rounded-full bg-blush-50 px-3 py-1 text-xs font-medium text-blush-700 ring-1 ring-blush-100">{o}</span>))}</div></div>)}
      {samimi_yorum&&(<div className="card border-blush-200 p-5"><p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-blush-500">TenLab Diyor ki…</p><p className="text-sm font-medium leading-relaxed text-slate-700 italic">"{samimi_yorum}"</p></div>)}
    </div>
  );
}

function ColorYorumCard({yorum,colorName,loading,error}){
  const[slowLoad,setSlowLoad]=useState(false);
  useEffect(()=>{
    if(!loading){setSlowLoad(false);return;}
    const t=setTimeout(()=>setSlowLoad(true),3500);
    return()=>clearTimeout(t);
  },[loading]);

  if(!loading&&!yorum&&!error)return null;
  const isQueue=error?.toLowerCase().includes("sıradasın");
  return(
    <div className="mt-3 card p-4 animate-fade-up">
      <div className="flex items-center gap-2 mb-2">
        <p className="text-xs font-semibold uppercase tracking-wide text-blush-500">Renk Yorumu{colorName?` · ${colorName}`:""}</p>
        {loading&&<div className="ml-auto flex gap-1">{[0,120,240].map(d=><span key={d} className="h-2 w-2 rounded-full bg-blush-400 animate-bounce" style={{animationDelay:`${d}ms`}}/>)}</div>}
      </div>
      {loading&&slowLoad&&<p className="text-xs text-amber-600 mb-1">Sıradasın, birkaç saniye…</p>}
      {error&&<p className={`text-xs ${isQueue?"text-amber-600":"text-red-500"}`}>{error}</p>}
      {yorum&&<p className="text-sm text-slate-700 leading-relaxed">{yorum}</p>}
    </div>
  );
}

/* ─── Kamera ────────────────────────────────────────────────────────────── */
function CameraCapture({onCapture,onCancel}){
  const videoRef=useRef(null);const streamRef=useRef(null);const[ready,setReady]=useState(false);
  useEffect(()=>{navigator.mediaDevices.getUserMedia({video:{facingMode:"user"},audio:false}).then(stream=>{streamRef.current=stream;if(videoRef.current)videoRef.current.srcObject=stream;setReady(true);}).catch(err=>{onCancel?.();alert("Kamera açılamadı: "+err.message);});return()=>streamRef.current?.getTracks().forEach(t=>t.stop());},[]);
  function capture(){
    const v=videoRef.current;const c=document.createElement("canvas");
    c.width=v.videoWidth;c.height=v.videoHeight;
    c.getContext("2d").drawImage(v,0,0);
    streamRef.current?.getTracks().forEach(t=>t.stop());
    onCapture(c.toDataURL("image/jpeg",0.9),"image/jpeg");
  }
  return(<div className="flex flex-col items-center gap-3 p-3"><div className="relative w-full overflow-hidden rounded-xl bg-black" style={{aspectRatio:"4/3"}}>
    <video ref={videoRef} autoPlay playsInline muted className="h-full w-full object-cover"/>
    {!ready&&<div className="absolute inset-0 flex items-center justify-center text-xs text-white/70">Kamera açılıyor…</div>}</div><div className="flex gap-2"><button onClick={capture} disabled={!ready} className="btn-primary disabled:opacity-50">Çek</button><button onClick={onCancel} className="btn-secondary">İptal</button></div></div>);
}

/* ─── Selfie upload ──────────────────────────────────────────────────────── */
function UploadZone({label,hint,onFile,preview,tip}){
  const inputRef=useRef();const[dragging,setDragging]=useState(false);const[camOpen,setCamOpen]=useState(false);
  function handleFile(file){if(!file)return;const r=new FileReader();r.onload=e=>onFile(e.target.result,file.type);r.readAsDataURL(file);}
  if(camOpen)return(<div className="flex flex-col gap-2"><label className="text-sm font-semibold text-slate-700">{label}</label><div className="rounded-xl border-2 border-blush-200 bg-slate-50"><CameraCapture onCapture={(url,type)=>{onFile(url,type);setCamOpen(false);}} onCancel={()=>setCamOpen(false)}/></div></div>);
  return(
    <div className="flex flex-col gap-2">
      <label className="text-sm font-semibold text-slate-700">{label}</label>
      <div onClick={()=>inputRef.current?.click()} onDragOver={e=>{e.preventDefault();setDragging(true);}} onDragLeave={()=>setDragging(false)} onDrop={e=>{e.preventDefault();setDragging(false);handleFile(e.dataTransfer.files[0]);}}
        className={`relative flex min-h-[140px] cursor-pointer flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed transition-all duration-200 ${dragging?"border-blush-400 bg-blush-50/60":preview?"border-blush-200 bg-white":"border-slate-200 bg-slate-50 hover:border-blush-300 hover:bg-blush-50/30"}`}>
        {preview?(<img src={preview} alt={label} className="max-h-32 max-w-full rounded-lg object-contain"/>):(<><div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white ring-1 ring-slate-100"><Camera className="h-5 w-5 text-slate-400" strokeWidth={1.5}/></div><div className="text-center"><p className="text-sm font-medium text-slate-600">Tıkla veya sürükle</p><p className="mt-0.5 text-xs text-slate-400">{hint}</p></div></>)}
      </div>
      <input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={e=>handleFile(e.target.files[0])}/>
      <div className="flex items-center justify-between">
        <button type="button" onClick={e=>{e.stopPropagation();setCamOpen(true);}} className="flex items-center gap-1 text-xs font-semibold text-blush-600 hover:text-blush-700 transition">
          <Camera className="h-3.5 w-3.5" strokeWidth={1.5}/>Selfie Çek
        </button>
        {preview&&<button onClick={()=>onFile(null,null)} className="text-xs text-slate-400 hover:text-blush-500 transition">Kaldır</button>}
      </div>
      {!preview&&(tip?(
        <p className="mt-1 text-[11px] text-slate-400 leading-relaxed">{tip}</p>
      ):(hint&&hint.includes("Selfie")&&(
        <p className="mt-1 text-[11px] text-slate-400 leading-relaxed">
          İyi bir selfie için: bol ışıklı ortam, kameraya dik bakış, omuzdan yukarısı görünür olsun.
        </p>
      )))}
    </div>
  );
}

/* ─── Örnek kıyafetler (SVG tabanlı) ───────────────────────────────────── */
const SAMPLE_CLOTHES=[
  {id:"bluz",label:"Bluz",hex:"#E8C8D0",svg:'<svg viewBox="0 0 120 140" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M30 20 Q60 10 90 20 L105 55 Q90 50 90 55 L90 130 Q75 135 60 135 Q45 135 30 130 L30 55 Q30 50 15 55 Z" fill="{hex}"/><path d="M30 20 Q40 5 60 2 Q80 5 90 20" fill="{hex}" stroke="{hex}" stroke-width="1"/></svg>'},
  {id:"tshirt",label:"T-Shirt",hex:"#B0C8D8",svg:'<svg viewBox="0 0 120 130" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M35 15 Q60 8 85 15 L105 50 L90 55 L90 125 L30 125 L30 55 L15 50 Z" fill="{hex}"/></svg>'},
  {id:"elbise",label:"Elbise",hex:"#D8B0C8",svg:'<svg viewBox="0 0 120 180" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M40 15 Q60 8 80 15 L95 45 Q80 42 80 50 L90 175 Q70 180 60 180 Q50 180 30 175 L40 50 Q40 42 25 45 Z" fill="{hex}"/></svg>'},
  {id:"ceket",label:"Ceket",hex:"#8090A8",svg:'<svg viewBox="0 0 120 150" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M28 18 Q50 8 60 10 Q70 8 92 18 L108 55 Q92 50 92 56 L92 140 L28 140 L28 56 Q28 50 12 55 Z" fill="{hex}"/><path d="M60 10 L60 140" stroke="white" stroke-width="2" stroke-dasharray="4 2"/><path d="M60 10 L45 30 Q50 60 55 70" stroke="white" stroke-width="1.5" fill="none"/><path d="M60 10 L75 30 Q70 60 65 70" stroke="white" stroke-width="1.5" fill="none"/></svg>'},
  {id:"kazak",label:"Kazak",hex:"#A0785A",svg:'<svg viewBox="0 0 120 140" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M30 25 Q45 10 60 10 Q75 10 90 25 L106 55 Q90 50 90 56 L90 132 Q75 136 60 136 Q45 136 30 132 L30 56 Q30 50 14 55 Z" fill="{hex}"/><path d="M44 10 Q52 18 60 10 Q68 18 76 10" fill="none" stroke="{hex}" stroke-width="6" stroke-linecap="round"/></svg>'},
  {id:"sort",label:"Şort",hex:"#607890",svg:'<svg viewBox="0 0 120 110" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M18 10 L40 10 L60 60 L80 10 L102 10 L102 105 L64 105 L60 75 L56 105 L18 105 Z" fill="{hex}"/></svg>'},
];

function _sampleClothCanvas(sample) {
  const cv = document.createElement("canvas");
  cv.width = 400; cv.height = 500;
  const ctx = cv.getContext("2d");
  ctx.fillStyle = "white";
  ctx.fillRect(0, 0, 400, 500);
  const svgStr = sample.svg.replace(/\{hex\}/g, sample.hex);
  const img = new Image();
  img.width = 400; img.height = 500;
  const blob = new Blob([svgStr], {type:"image/svg+xml"});
  const url = URL.createObjectURL(blob);
  return new Promise((resolve) => {
    img.onload = () => {
      ctx.drawImage(img, 0, 0, 400, 500);
      URL.revokeObjectURL(url);
      resolve(cv.toDataURL("image/png"));
    };
    img.onerror = () => { URL.revokeObjectURL(url); resolve(null); };
    img.src = url;
  });
}

/* ─── Ürün upload ────────────────────────────────────────────────────────── */
const _ERR_LINK_MSG="Bu linkten görsel yüklenemedi. Görseli doğrudan bu kutuya sürükleyebilir veya 'Fotoğraf' sekmesinden yükleyebilirsiniz.";

function ProductInputZone({onLoad,preview,productKind}){
  const inputRef=useRef();
  const[dragging,setDragging]=useState(false);
  const[mode,setMode]=useState("file");
  const[urlVal,setUrlVal]=useState("");
  const[urlLoading,setUrlLoading]=useState(false);
  const[urlErr,setUrlErr]=useState(null);
  const[sampleLoading,setSampleLoading]=useState(null);

  function handleFile(file){if(!file)return;const r=new FileReader();r.onload=e=>onLoad(e.target.result,file.type);r.readAsDataURL(file);}

  async function loadFromUrl(url){
    const trimmed=url.trim();if(!trimmed)return;
    setUrlLoading(true);setUrlErr(null);
    try{const d=await fetchProductImage(trimmed);onLoad(`data:${d.media_type};base64,${d.image_base64}`,d.media_type);}
    catch(err){setUrlErr(_ERR_LINK_MSG);}
    finally{setUrlLoading(false);}
  }

  async function loadUrl(){await loadFromUrl(urlVal);}

  async function handleDrop(e){
    e.preventDefault();setDragging(false);
    const file=e.dataTransfer.files[0];
    if(file){handleFile(file);return;}
    const url=(e.dataTransfer.getData("text/uri-list")||e.dataTransfer.getData("text/plain")||"").trim();
    if(url&&isImageUrl(url)){await loadFromUrl(url);return;}
    const html=e.dataTransfer.getData("text/html")||"";
    const imgM=html.match(/src=["']([^"']+)/);
    if(imgM&&isImageUrl(imgM[1])){await loadFromUrl(imgM[1]);}
  }

  useEffect(()=>{
    async function onPaste(e){
      const items=Array.from(e.clipboardData?.items||[]);
      for(const item of items){
        if(item.kind==="file"&&item.type.startsWith("image/")){const f=item.getAsFile();if(f)handleFile(f);return;}
      }
      for(const item of items){
        if(item.kind==="string"&&item.type==="text/plain"){
          item.getAsString(async text=>{if(isImageUrl(text.trim()))await loadFromUrl(text.trim());});
          return;
        }
      }
    }
    window.addEventListener("paste",onPaste);
    return()=>window.removeEventListener("paste",onPaste);
  },[onLoad]);

  return(
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <label className="text-sm font-semibold text-slate-700">Ürün Fotoğrafı <span className="text-blush-500">*</span></label>
        <div className="flex gap-0.5 rounded-full bg-slate-100 p-0.5 text-xs">
          <button onClick={()=>setMode("file")} className={`rounded-full px-2.5 py-1 transition ${mode==="file"?"bg-white font-semibold text-blush-600 shadow-sm":"text-slate-500"}`}>Fotoğraf</button>
          <button onClick={()=>setMode("url")} className={`rounded-full px-2.5 py-1 transition ${mode==="url"?"bg-white font-semibold text-blush-600 shadow-sm":"text-slate-500"}`}>Link</button>
          {productKind==="clothing"&&<button onClick={()=>setMode("sample")} className={`rounded-full px-2.5 py-1 transition ${mode==="sample"?"bg-white font-semibold text-blush-600 shadow-sm":"text-slate-500"}`}>Örnek</button>}
        </div>
      </div>
      {mode==="url"?(
        <div className="flex flex-col gap-2">
          <div className="flex gap-2">
            <input type="url" value={urlVal} onChange={e=>setUrlVal(e.target.value)} onKeyDown={e=>e.key==="Enter"&&loadUrl()} placeholder="ty.gl/... veya cdn.dsmcdn.com/..." className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 placeholder-slate-400 focus:border-blush-400 focus:outline-none focus:ring-2 focus:ring-blush-100"/>
            <button onClick={loadUrl} disabled={urlLoading||!urlVal.trim()} className="btn-primary px-4 py-2 text-sm disabled:opacity-50">{urlLoading?"…":"Yükle"}</button>
          </div>
          {urlErr&&<p className="text-xs text-amber-600 bg-amber-50 px-3 py-1.5 rounded-lg">{urlErr}</p>}
          {preview&&(<div className="relative overflow-hidden rounded-xl"><img src={preview} alt="Ürün önizleme" className="max-h-36 w-full object-contain rounded-xl bg-slate-50"/><button onClick={()=>{onLoad(null,null);setUrlVal("");}} className="absolute right-2 top-2 rounded-full bg-white/90 px-2 py-0.5 text-xs text-slate-500 shadow hover:text-blush-500">x</button></div>)}
        </div>
      ):mode==="sample"?(
        <div className="grid grid-cols-3 gap-2">
          {SAMPLE_CLOTHES.map(s=>(
            <button key={s.id} onClick={async()=>{
              setSampleLoading(s.id);
              const url=await _sampleClothCanvas(s);
              setSampleLoading(null);
              if(url)onLoad(url,"image/png");
            }} className={`flex flex-col items-center gap-1 rounded-xl border-2 p-2 transition ${sampleLoading===s.id?"border-blush-300 bg-blush-50":"border-slate-200 bg-white hover:border-blush-300"}`}>
              <div className="h-14 w-10 flex items-center justify-center" dangerouslySetInnerHTML={{__html:s.svg.replace(/\{hex\}/g,s.hex)}}/>
              <span className="text-[10px] font-medium text-slate-600">{s.label}</span>
            </button>
          ))}
        </div>
      ):(
        <>
          <div onClick={()=>inputRef.current?.click()} onDragOver={e=>{e.preventDefault();setDragging(true);}} onDragLeave={()=>setDragging(false)} onDrop={handleDrop}
            className={`relative flex min-h-[160px] cursor-pointer flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed transition-all duration-200 ${dragging?"border-blush-400 bg-blush-50/60":preview?"border-blush-200 bg-white":"border-slate-200 bg-slate-50 hover:border-blush-300 hover:bg-blush-50/30"}`}>
            {preview?(<img src={preview} alt="Ürün" className="max-h-36 max-w-full rounded-lg object-contain"/>):(<><div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white ring-1 ring-slate-100"><Camera className="h-6 w-6 text-slate-400" strokeWidth={1.5}/></div><div className="text-center"><p className="text-sm font-medium text-slate-600">Tıkla, sürükle veya yapıştır</p><p className="mt-0.5 text-xs text-slate-400">Kıyafet, ruj, göz farı, aksesuar…</p></div></>)}
          </div>
          {urlLoading&&<p className="text-xs text-blush-500 animate-pulse">Görsel indiriliyor…</p>}
          {urlErr&&<p className="text-xs text-amber-600 bg-amber-50 px-3 py-1.5 rounded-lg">{urlErr}</p>}
          <input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={e=>handleFile(e.target.files[0])}/>
          {preview&&<button onClick={()=>onLoad(null,null)} className="self-end text-xs text-slate-400 hover:text-blush-500 transition">Kaldır</button>}
        </>
      )}
    </div>
  );
}

/* ─── Önce/Sonra slider ─────────────────────────────────────────────────── */
function BeforeAfterSlider({before, after}){
  const [pos, setPos] = useState(50);
  const ref = useRef();
  const dragging = useRef(false);

  function clamp(e){
    const r = ref.current.getBoundingClientRect();
    const x = (e.touches?.[0]?.clientX) ?? (e.clientX ?? 0);
    return Math.max(0, Math.min(100, ((x - r.left) / r.width) * 100));
  }

  return (
    <div ref={ref} className="relative overflow-hidden rounded-xl ring-1 ring-slate-200"
      style={{touchAction:"none",cursor:"ew-resize",userSelect:"none"}}
      onPointerDown={e=>{dragging.current=true;ref.current.setPointerCapture(e.pointerId);setPos(clamp(e));}}
      onPointerMove={e=>{if(dragging.current)setPos(clamp(e));}}
      onPointerUp={()=>{dragging.current=false;}}
      onPointerCancel={()=>{dragging.current=false;}}
    >
      <img src={after} alt="Sonra" className="w-full block" draggable={false}/>
      <div className="absolute inset-0 overflow-hidden" style={{width:`${pos}%`}}>
        <img src={before} alt="Önce" draggable={false}
          className="absolute inset-0 w-full h-full object-cover object-top"/>
      </div>
      <div className="absolute top-0 bottom-0 w-px bg-white/90 shadow-sm" style={{left:`${pos}%`,transform:"translateX(-50%)"}}/>
      <div className="absolute top-1/2 h-8 w-8 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/95 shadow-md flex items-center justify-center ring-1 ring-slate-100"
        style={{left:`${pos}%`}}>
        <span className="text-[8px] font-bold text-slate-500 tracking-tighter">◀▶</span>
      </div>
      <span className="pointer-events-none absolute top-2 left-2 rounded-full bg-black/50 px-2 py-0.5 text-[10px] font-semibold text-white">Önce</span>
      <span className="pointer-events-none absolute top-2 right-2 rounded-full bg-blush-600 px-2 py-0.5 text-[10px] font-semibold text-white">Sonra</span>
    </div>
  );
}

async function _downloadWithWatermark(dataUrl, filename){
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const cv = document.createElement("canvas");
      cv.width = img.naturalWidth; cv.height = img.naturalHeight;
      const ctx = cv.getContext("2d");
      ctx.drawImage(img, 0, 0);
      const fontSize = Math.max(14, Math.round(cv.width / 32));
      ctx.font = `600 ${fontSize}px serif`;
      const text = "TenLab";
      const tw = ctx.measureText(text).width;
      const pad = fontSize * 0.75;
      ctx.fillStyle = "rgba(0,0,0,0.35)";
      ctx.fillText(text, cv.width - tw - pad + 1, cv.height - pad + 1);
      ctx.fillStyle = "rgba(255,255,255,0.80)";
      ctx.fillText(text, cv.width - tw - pad, cv.height - pad);
      const a = document.createElement("a");
      a.href = cv.toDataURL("image/jpeg", 0.92);
      a.download = filename;
      a.click();
      resolve();
    };
    img.onerror = () => {
      const a = document.createElement("a");
      a.href = dataUrl; a.download = filename; a.click();
      resolve();
    };
    img.src = dataUrl;
  });
}

/* ─── Ana sayfa ─────────────────────────────────────────────────────────── */
export default function TryOnPage(){
  const[productDataUrl,setProductDataUrl]=useState(null);
  const[productType,setProductType]=useState(null);
  const[productPng,setProductPng]=useState(null);
  const[productKind,setProductKind]=useState("clothing");
  const[selfieUrl,setSelfieUrl]=useState(null);
  const[selectedColor,setSelectedColor]=useState(null);
  const[colorYorum,setColorYorum]=useState(null);
  const[colorYorumLoading,setColorYorumLoading]=useState(false);
  const[colorYorumError,setColorYorumError]=useState(null);
  const[fullAnalysis,setFullAnalysis]=useState(null);
  const[fullAnalysisLoading,setFullAnalysisLoading]=useState(false);
  const[fullAnalysisError,setFullAnalysisError]=useState(null);
  const[skinAnalysis,setSkinAnalysis]=useState(null);
  const[bgStatus,setBgStatus]=useState("idle");
  const[bgPct,setBgPct]=useState(0);
  const[hairColor,setHairColor]=useState(null);
  const[hairIntensity,setHairIntensity]=useState(70);
  const[hairShowOriginal,setHairShowOriginal]=useState(false);
  const[hairYorum,setHairYorum]=useState(null);
  const[hairYorumLoading,setHairYorumLoading]=useState(false);
  const[hairYorumError,setHairYorumError]=useState(null);
  const[realisticResult,setRealisticResult]=useState(null);
  const[realisticLoading,setRealisticLoading]=useState(false);
  const[realisticStage,setRealisticStage]=useState("");
  const[realisticErrorType,setRealisticErrorType]=useState(null); // "quota"|"timeout"|"unavailable"|null

  const colorDebRef=useRef(null);
  const colorCacheRef=useRef({});
  const analysisRef=useRef(null);
  const lastFullAnalysisRef=useRef(0);
  const autoTriggeredRef=useRef(false);

  useEffect(()=>{
    try{const s=localStorage.getItem("skin_analysis");if(s)setSkinAnalysis(JSON.parse(s));}catch(_){}
    try{
      const pUrl=sessionStorage.getItem("prova_product_url");
      if(pUrl){setProductDataUrl(pUrl);setProductType("image/png");sessionStorage.removeItem("prova_product_url");sessionStorage.removeItem("prova_product_name");}
    }catch(_){}
  },[]);

  useEffect(()=>{autoTriggeredRef.current=false;setRealisticResult(null);setRealisticErrorType(null);},[productDataUrl,selfieUrl]);

  useEffect(()=>{
    if(!productDataUrl){setProductPng(null);setBgStatus("idle");return;}
    setBgStatus("loading");setProductPng(null);setSelectedColor(null);setColorYorum(null);setFullAnalysis(null);colorCacheRef.current={};
    removeBackgroundAI(productDataUrl,(info)=>{
      if(info.status==="download"){setBgStatus("downloading");if(info.total)setBgPct(Math.round((info.loaded/info.total)*100));}
      else if(info.status==="ready")setBgStatus("processing");
    }, productKind).then(png=>{setProductPng(png);setBgStatus("done");}).catch(err=>{console.error("BG removal:",err);setProductPng(productDataUrl);setBgStatus("done");});
  },[productDataUrl]);

  useEffect(()=>{
    if(!productPng||!selfieUrl||productKind==="hair")return;
    if(autoTriggeredRef.current||fullAnalysis||fullAnalysisLoading)return;
    autoTriggeredRef.current=true;
    const t=setTimeout(()=>runFullAnalysis(),2500);
    return()=>clearTimeout(t);
  },[productPng,selfieUrl,productKind]);

  function getSkinSummary(){
    if(!skinAnalysis)return"";
    return[
      (skinAnalysis.cilt_analizi?.ton||skinAnalysis.cilt_tonu)?`Cilt tonu: ${skinAnalysis.cilt_analizi?.ton||skinAnalysis.cilt_tonu}`:"",
      (skinAnalysis.cilt_analizi?.undertone||skinAnalysis.undertone||skinAnalysis.renk_paleti?.undertone)?`Undertone: ${skinAnalysis.cilt_analizi?.undertone||skinAnalysis.undertone||skinAnalysis.renk_paleti?.undertone}`:"",
      skinAnalysis.mevsimsel_renk_analizi?.alt_tip?`Mevsimsel tip: ${skinAnalysis.mevsimsel_renk_analizi.alt_tip}`:(skinAnalysis.mevsimsel_renk_analizi?.mevsim?`Mevsim: ${skinAnalysis.mevsimsel_renk_analizi.mevsim}`:""),
      skinAnalysis.mevsimsel_renk_analizi?.uyumlu_renkler?.length?`Önerilen renkler: ${skinAnalysis.mevsimsel_renk_analizi.uyumlu_renkler.slice(0,5).map(r=>r.isim).join(", ")}`:"",
    ].filter(Boolean).join("; ");
  }

  async function runColorYorum(color){
    const key=color.hex;
    if(colorCacheRef.current[key]){setColorYorum(colorCacheRef.current[key]);return;}
    setColorYorumLoading(true);setColorYorumError(null);setColorYorum(null);
    const skinSummary=getSkinSummary();
    let fullText="";
    try{
      await analyzeColorMatchStream(
        {productType:productKind==="makeup"?"makyaj ürünü":"kıyafet",productName:"",colorName:color.isim,colorHex:color.hex,skinSummary},
        (chunk)=>{fullText+=chunk;setColorYorum(fullText);}
      );
      if(fullText)colorCacheRef.current[key]=fullText;
    }catch(err){
      setColorYorumError(friendlyError(err.message));
    }finally{setColorYorumLoading(false);}
  }

  async function runHairYorum(color){
    setHairYorumLoading(true);setHairYorumError(null);setHairYorum(null);
    const skinSummary=getSkinSummary();
    let fullText="";
    try{
      await analyzeColorMatchStream(
        {productType:"saç rengi",productName:"",colorName:color.isim,colorHex:color.hex,skinSummary},
        (chunk)=>{fullText+=chunk;setHairYorum(fullText);}
      );
    }catch(err){
      setHairYorumError(friendlyError(err.message));
    }finally{setHairYorumLoading(false);}
  }

  function handleColorSelect(color){
    setSelectedColor(color);setColorYorum(null);setColorYorumError(null);
    clearTimeout(colorDebRef.current);
    colorDebRef.current=setTimeout(()=>runColorYorum(color),1000);
  }

  function handleHairColorSelect(color){
    setHairColor(color);setHairYorum(null);setHairYorumError(null);setHairShowOriginal(false);
    clearTimeout(colorDebRef.current);
    colorDebRef.current=setTimeout(()=>runHairYorum(color),1000);
  }

  async function runRealisticTryOn(){
    if(!selfieUrl||!productDataUrl)return;
    setRealisticLoading(true);setRealisticResult(null);setRealisticErrorType(null);setRealisticStage("İşleniyor…");
    const selfieB64=selfieUrl.includes(",")?selfieUrl.split(",")[1]:selfieUrl;
    const garmentB64=productDataUrl.includes(",")?productDataUrl.split(",")[1]:productDataUrl;
    const garmentDesc=selectedColor?`${selectedColor.isim} garment`:"casual garment";
    const{result,errorType}=await realisticTryOn(selfieB64,garmentB64,setRealisticStage,garmentDesc);
    if(result){
      setRealisticResult(result);
      setRealisticErrorType(null);
    }else{
      setRealisticErrorType(errorType||"unavailable");
    }
    setRealisticLoading(false);setRealisticStage("");
  }

  async function runFullAnalysis(){
    if(!productDataUrl)return;
    const now=Date.now();
    if(now-lastFullAnalysisRef.current<60000){
      const remaining=Math.ceil((60000-(now-lastFullAnalysisRef.current))/1000);
      setFullAnalysisError(`Lütfen ${remaining} saniye bekleyip tekrar dene.`);
      return;
    }
    lastFullAnalysisRef.current=now;
    setFullAnalysisLoading(true);setFullAnalysisError(null);setFullAnalysis(null);
    try{
      const b64=productDataUrl.includes(",")?productDataUrl.split(",")[1]:productDataUrl;
      const uB64=selfieUrl?.includes(",")?selfieUrl.split(",")[1]:null;
      const d=await analyzeProductMatch({productImageBase64:b64,productMediaType:productType||"image/jpeg",userPhotoBase64:uB64||null,userPhotoMediaType:"image/jpeg",skinAnalysis:skinAnalysis||{},selectedColorName:selectedColor?.isim||null,selectedColorHex:selectedColor?.hex||null});
      setFullAnalysis(d);setTimeout(()=>analysisRef.current?.scrollIntoView({behavior:"smooth",block:"start"}),200);
    }catch(err){setFullAnalysisError(friendlyError(err.message));}finally{setFullAnalysisLoading(false);}
  }

  const isHairMode=productKind==="hair";

  return(
    <div className="mx-auto max-w-2xl px-1 py-2">
      <div className="mb-8 animate-fade-up">
        <h1 className="font-display text-4xl font-semibold text-slate-800">Ürün <span className="text-blush-600">Prova</span></h1>
        <p className="mt-2 text-slate-500 leading-relaxed">Ürün yükle, selfie ekle — farklı renkleri üzerine giydirerek gör, her renk için otomatik stil yorumu al.</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {skinAnalysis?(
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-600 ring-1 ring-emerald-100">Cilt analizin bağlı</span>
          ):(
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-xs font-medium text-amber-600 ring-1 ring-amber-100">Cilt analizi yok — Analiz sayfasından önce analiz yaptır</span>
          )}
        </div>
      </div>

      {/* Mod seçici */}
      <div className="mb-5 flex gap-2 flex-wrap animate-fade-up">
        {[{k:"clothing",label:"Kıyafet / Aksesuar"},{k:"makeup",label:"Ruj / Makyaj"},{k:"hair",label:"Saç Rengi"}].map(({k,label})=>(
          <button key={k} onClick={()=>{setProductKind(k);setSelectedColor(null);setColorYorum(null);setFullAnalysis(null);}}
            className={`rounded-full px-3 py-1.5 text-xs font-medium transition ${productKind===k?"bg-blush-600 text-white":"bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-blush-50"}`}>{label}</button>
        ))}
      </div>

      {/* Upload alanı */}
      {!isHairMode?(
        <div className="grid gap-5 sm:grid-cols-2 animate-fade-up delay-75">
          <ProductInputZone preview={productDataUrl} onLoad={(url,type)=>{setProductDataUrl(url);setProductType(type);}} productKind={productKind}/>
          <div>
            <UploadZone label="Senin Fotoğrafın (opsiyonel)" hint="Selfie ekle, üzerine giydirip dene" preview={selfieUrl} onFile={url=>setSelfieUrl(url)}
              tip={productKind==="clothing"?"İyi bir sonuç için: bol ışık, kameraya düz bakış, omuzlardan bele kadar görünen bir fotoğraf.":null}/>
            {selfieUrl&&productKind==="clothing"&&(
              <p className="mt-1.5 text-[11px] text-slate-400 leading-relaxed">En iyi sonuç için omuzlarından beline kadar görünen, önden bir fotoğraf kullan.</p>
            )}
          </div>
        </div>
      ):(
        <div className="animate-fade-up delay-75">
          <UploadZone label="Senin Fotoğrafın" hint="Saç rengi denemek için selfie ekle" preview={selfieUrl} onFile={url=>{setSelfieUrl(url);setHairColor(null);setHairYorum(null);}}/>
        </div>
      )}

      {!isHairMode&&<BgProgress status={bgStatus} pct={bgPct}/>}

      {isHairMode?(
        <HairCanvas selfieUrl={selfieUrl} selectedColor={hairColor} intensity={hairIntensity} showOriginal={hairShowOriginal}/>
      ):(
        <>
          {/* Hızlı önizleme canvas */}
          {(productPng||selfieUrl)&&!realisticResult&&(
            <TryOnCanvas productPng={productPng} selfieUrl={selfieUrl} selectedColor={selectedColor} productKind={productKind}/>
          )}
          {/* Gerçekçi prova sonucu */}
          {realisticResult&&(
            <div className="mt-6 space-y-3 animate-fade-up">
              {selfieUrl?(
                <BeforeAfterSlider before={selfieUrl} after={realisticResult}/>
              ):(
                <div className="relative overflow-hidden rounded-xl ring-1 ring-slate-200 bg-slate-50">
                  <img src={realisticResult} alt="Gerçekçi prova sonucu" className="w-full block"/>
                  <span className="absolute top-2 right-2 rounded-full bg-blush-600 text-white text-[10px] font-semibold px-2 py-0.5">IDM-VTON</span>
                </div>
              )}
              <div className="flex gap-2 flex-wrap">
                <button onClick={()=>{setRealisticResult(null);}} className="btn-secondary text-xs px-3 py-1.5">Hızlı Önizlemeye Dön</button>
                <button onClick={()=>_downloadWithWatermark(realisticResult,"tenlab-prova.jpg")} className="btn-primary text-xs px-4 py-1.5 ml-auto">İndir</button>
                {typeof navigator!=="undefined"&&typeof navigator.share==="function"&&(
                  <button onClick={async()=>{
                    try{
                      const res=await fetch(realisticResult);
                      const blob=await res.blob();
                      const file=new File([blob],"tenlab-prova.jpg",{type:"image/jpeg"});
                      if(navigator.canShare?.({files:[file]})){
                        await navigator.share({files:[file],title:"TenLab Prova",text:"TenLab ile gerçekçi prova yaptım!"});
                      }else{
                        await navigator.share({title:"TenLab Prova",text:"TenLab ile gerçekçi prova yaptım! tenlab.vercel.app"});
                      }
                    }catch(_){}
                  }} className="btn-secondary text-xs px-4 py-1.5">Paylaş</button>
                )}
              </div>
            </div>
          )}
          {/* Gerçekçi prova butonu + yükleme */}
          {productKind==="clothing"&&selfieUrl&&productDataUrl&&!isHairMode&&(
            <div className="mt-4 animate-fade-up">
              {realisticErrorType==="quota"&&(
                <p className="text-xs text-amber-600 bg-amber-50 px-3 py-1.5 rounded-lg mb-2">
                  Bugünkü ücretsiz gerçekçi prova hakkı doldu, hızlı önizleme gösteriliyor.
                </p>
              )}
              {realisticErrorType==="timeout"&&(
                <p className="text-xs text-amber-600 bg-amber-50 px-3 py-1.5 rounded-lg mb-2">
                  Gerçekçi prova zaman aşımına uğradı, hızlı önizleme gösteriliyor.
                </p>
              )}
              {realisticErrorType&&realisticErrorType!=="quota"&&realisticErrorType!=="timeout"&&(
                <p className="text-xs text-amber-600 bg-amber-50 px-3 py-1.5 rounded-lg mb-2">
                  Gerçekçi prova şu an kullanılamıyor, hızlı önizleme gösteriliyor.
                </p>
              )}
              {realisticLoading?(
                <div className="space-y-2">
                  {/* Aşama adımları */}
                  <div className="flex gap-2 text-[11px]">
                    {[["Sıraya alındı","queued"],["Hazırlanıyor","processing"],["Tamamlanıyor","done"]].map(([lbl,key])=>{
                      const active=realisticStage?.includes(lbl.split(" ")[0])||
                        (key==="queued"&&realisticStage?.includes("Sıra"))||
                        (key==="processing"&&(realisticStage?.includes("Hazır")||realisticStage?.includes("Tamamlan")||realisticStage?.includes("Son")))||
                        (key==="done"&&false);
                      return(
                        <span key={key} className={`px-2 py-0.5 rounded-full border transition ${active?"bg-blush-100 border-blush-400 text-blush-700 font-medium":"border-slate-200 text-slate-400"}`}>
                          {lbl}
                        </span>
                      );
                    })}
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                    <div className="h-full bg-blush-400 rounded-full animate-pulse" style={{width: realisticStage?.includes("Son")||realisticStage?.includes("Tamamlan")?"85%":realisticStage?.includes("Hazır")?"50%":"20%", transition:"width 1s"}}/>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <div className="flex gap-1">{[0,120,240].map(d=><span key={d} className="h-1.5 w-1.5 rounded-full bg-blush-400 animate-bounce" style={{animationDelay:`${d}ms`}}/>)}</div>
                    <span>{realisticStage||"İşleniyor…"} · tahmini 1-3 dk</span>
                  </div>
                </div>
              ):(
                <button onClick={runRealisticTryOn} disabled={realisticLoading||bgStatus!=="done"}
                  className="btn-secondary text-xs px-4 py-2 disabled:opacity-50">
                  Gerçekçi Prova (IDM-VTON)
                </button>
              )}
            </div>
          )}
          {/* Kaş Haritası — kıyafet/makyaj modlarında selfie yüklenince */}
          {selfieUrl&&(productKind==="clothing"||productKind==="makeup")&&(
            <BrowMapOverlay selfieUrl={selfieUrl}/>
          )}
        </>
      )}

      {/* Saç rengi paleti */}
      {isHairMode&&selfieUrl&&(
        <div className="mt-8 animate-fade-up">
          {(()=>{
            const suggested=getSuggestedHairColors(skinAnalysis);
            if(!suggested.length)return null;
            return(
              <div className="mb-4 card p-4">
                <p className="text-xs font-semibold text-blush-600 mb-3">
                  {skinAnalysis?.mevsimsel_renk_analizi ? "Mevsimsel tipine göre önerilen renkler" : "Önerilen saç renkleri"}
                </p>
                <div className="flex flex-wrap gap-2">
                  {suggested.map(r=>(
                    <button key={r.hex} title={r.isim} onClick={()=>handleHairColorSelect(r)}
                      className={`flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium transition ring-1 ${hairColor?.hex===r.hex?"bg-blush-600 text-white ring-blush-500":"bg-white text-slate-600 ring-slate-200 hover:bg-blush-50"}`}>
                      <span className="h-3.5 w-3.5 rounded-full ring-1 ring-white/50 flex-shrink-0" style={{backgroundColor:r.hex}}/>
                      {r.isim}
                    </button>
                  ))}
                </div>
              </div>
            );
          })()}

          <div className="mb-4">
            <p className="text-sm font-semibold text-slate-700">Saç Rengi Seç</p>
            <p className="mt-0.5 text-xs text-slate-400">{hairColor?`"${hairColor.isim}" seçildi — sonuç anlık güncellenir`:"Renk seç → önizlemeyi gör"}</p>
          </div>

          {hairColor&&(
            <div className="mb-4 flex items-center gap-3 flex-wrap">
              <div className="inline-flex items-center gap-2 rounded-full bg-blush-50 px-3 py-1.5 text-xs font-semibold text-blush-700 ring-1 ring-blush-200">
                <span className="h-4 w-4 rounded-full ring-1 ring-white/80" style={{backgroundColor:hairColor.hex}}/>
                {hairColor.isim}
                <button onClick={()=>{setHairColor(null);setHairYorum(null);}} className="ml-1 text-blush-400 hover:text-blush-600 transition">x</button>
              </div>
              <div className="inline-flex rounded-full ring-1 ring-slate-200 bg-white overflow-hidden text-xs font-medium">
                <button onClick={()=>setHairShowOriginal(true)} className={`px-3 py-1.5 transition ${hairShowOriginal?"bg-slate-700 text-white":"text-slate-500 hover:bg-slate-50"}`}>Önce</button>
                <button onClick={()=>setHairShowOriginal(false)} className={`px-3 py-1.5 transition ${!hairShowOriginal?"bg-blush-600 text-white":"text-slate-500 hover:bg-blush-50"}`}>Sonra</button>
              </div>
            </div>
          )}

          {hairColor&&(
            <div className="mb-4">
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs text-slate-500">Yoğunluk</label>
                <span className="text-xs font-semibold text-blush-600">%{hairIntensity}</span>
              </div>
              <input type="range" min={10} max={100} step={5} value={hairIntensity} onChange={e=>setHairIntensity(Number(e.target.value))} className="w-full accent-blush-500"/>
            </div>
          )}

          <div className="space-y-3">
            {HAIR_PALETTE.map(grup=>(
              <div key={grup.grup}>
                <p className="mb-1.5 text-xs text-slate-400">{grup.grup}</p>
                <div className="flex flex-wrap gap-2">
                  {grup.renkler.map(r=>(
                    <button key={r.hex} title={r.isim} onClick={()=>handleHairColorSelect(r)}
                      className={`h-9 w-9 rounded-full ring-2 transition-all duration-200 hover:scale-110 ${hairColor?.hex===r.hex?"ring-blush-500 scale-110":"ring-white/80 shadow-sm"}`}
                      style={{backgroundColor:r.hex}}/>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <ColorYorumCard yorum={hairYorum} colorName={hairColor?.isim} loading={hairYorumLoading} error={hairYorumError}/>
        </div>
      )}

      {/* Kıyafet/makyaj renk paleti */}
      {!isHairMode&&productPng&&(
        <div className="mt-8 animate-fade-up">
          <div className="mb-4">
            <p className="text-sm font-semibold text-slate-700">Renk Seç</p>
            <p className="mt-0.5 text-xs text-slate-400">{selectedColor?`"${selectedColor.isim}" seçildi`:"Renk seç → ürün rengi değişsin, hızlı yorum gelsin"}</p>
          </div>

          <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-blush-50 px-3 py-1.5 text-xs font-semibold text-blush-700 ring-1 ring-blush-200">
            {selectedColor?(
              <>
                <span className="h-4 w-4 rounded-full ring-1 ring-white/80" style={{backgroundColor:selectedColor.hex}}/>
                {selectedColor.isim}
                <button onClick={()=>{setSelectedColor(null);setColorYorum(null);setColorYorumError(null);clearTimeout(colorDebRef.current);}} className="ml-1 text-blush-400 hover:text-blush-600 transition">x</button>
              </>
            ):(
              <span className="text-slate-500 font-normal">Orijinal renk</span>
            )}
          </div>

          <div className="space-y-3">
            {PALETTE.map(grup=>(
              <div key={grup.grup}>
                <p className="mb-1.5 text-xs text-slate-400">{grup.grup}</p>
                <div className="flex flex-wrap gap-2">
                  {grup.renkler.map(r=>(
                    <button key={r.hex} title={r.isim} onClick={()=>handleColorSelect(r)}
                      className={`h-9 w-9 rounded-full ring-2 transition-all duration-200 hover:scale-110 ${selectedColor?.hex===r.hex?"ring-blush-500 scale-110":"ring-white/80 shadow-sm"}`}
                      style={{backgroundColor:r.hex}}/>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <ColorYorumCard yorum={colorYorum} colorName={selectedColor?.isim} loading={colorYorumLoading} error={colorYorumError}/>

          <div className="mt-6">
            <button onClick={runFullAnalysis} disabled={fullAnalysisLoading} className="btn-primary disabled:opacity-60">
              {fullAnalysisLoading?"Analiz yapılıyor…":"Görsel Stil Analizi Yap"}
            </button>
            <p className="mt-1.5 text-xs text-slate-400">
              {selfieUrl&&productPng?"Otomatik başlatıldı — tekrar çalıştırmak için tıkla":"Fotoğraflarla derin analiz — biraz daha uzun sürer"}
            </p>
          </div>
        </div>
      )}

      {/* Tam analiz sonucu */}
      {!isHairMode&&(fullAnalysisLoading||fullAnalysis||fullAnalysisError)&&(
        <div ref={analysisRef} className="mt-8 scroll-mt-6">
          <div className="mb-2 flex items-center gap-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-blush-500">Stil Analizi{selectedColor?` · ${selectedColor.isim}`:""}</p>
            {fullAnalysisLoading&&<div className="ml-auto flex gap-1">{[0,120,240].map(d=><span key={d} className="h-2 w-2 rounded-full bg-blush-400 animate-bounce" style={{animationDelay:`${d}ms`}}/>)}</div>}
          </div>
          {fullAnalysisError&&<div className="card bg-red-50 border-red-100 p-4 text-sm text-red-700 animate-fade-up">{fullAnalysisError}</div>}
          <ResultCard result={fullAnalysis}/>
        </div>
      )}
    </div>
  );
}
