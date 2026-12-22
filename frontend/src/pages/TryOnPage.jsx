import { useState, useRef, useEffect, useCallback } from "react";
import { analyzeProductMatch, fetchProductImage } from "../api.js";
import allProducts from "../data/products.json";

/* ─── Renk yardımcıları ─────────────────────────────────────────────────── */
function hexToRgb(hex) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return [r, g, b];
}

function rgbToHsl(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h = 0, s = 0;
  const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r: h = ((g - b) / d + (g < b ? 6 : 0)) / 6; break;
      case g: h = ((b - r) / d + 2) / 6; break;
      case b: h = ((r - g) / d + 4) / 6; break;
    }
  }
  return { h: h * 360, s, l };
}

function hslToRgb(h, s, l) {
  h /= 360;
  if (s === 0) { const v = Math.round(l * 255); return [v, v, v]; }
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const hue2rgb = (t) => {
    if (t < 0) t += 1; if (t > 1) t -= 1;
    if (t < 1 / 6) return p + (q - p) * 6 * t;
    if (t < 1 / 2) return q;
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
    return p;
  };
  return [Math.round(hue2rgb(h + 1/3) * 255), Math.round(hue2rgb(h) * 255), Math.round(hue2rgb(h - 1/3) * 255)];
}

function hueDist(a, b) {
  const d = Math.abs(a - b) % 360;
  return d > 180 ? 360 - d : d;
}

/* Dairesel hue farkı — yönlü (negatif olabilir) */
function hueDiffSigned(from, to) {
  let d = to - from;
  if (d > 180) d -= 360;
  if (d < -180) d += 360;
  return d;
}


/**
 * Baskın tonu agresif biçimde hedef tona değiştir.
 * Tolerance içindeki pikseller tam değişir, edge pikseller kısmen değişir.
 * Satürasyon da hedef renge yaklaştırılır — soluk görünmez.
 */
/**
 * Baskın tonu agresif biçimde hedef tona değiştir.
 * Tolerance içindeki pikseller tam değişir, kenar pikseller doğrusal geçiş yapar.
 * Satürasyon da artırılır — soluk/donuk görünmez.
 */
function shiftHue(srcData, originHue, targetHue, tolerance) {
  const out = new Uint8ClampedArray(srcData);
  const diff = hueDiffSigned(originHue, targetHue);
  for (let i = 0; i < out.length; i += 4) {
    if (out[i + 3] < 60) continue;
    const { h, s, l } = rgbToHsl(out[i], out[i + 1], out[i + 2]);
    if (s < 0.06) continue; // beyaz/siyah/gri dokuyu koru
    const dist = hueDist(h, originHue);
    if (dist > tolerance) continue;
    // %40'a kadar tam etki, sonrasında doğrusal azalma
    const factor = dist < tolerance * 0.4
      ? 1.0
      : 1.0 - (dist - tolerance * 0.4) / (tolerance * 0.6);
    const newH = ((h + diff * factor) % 360 + 360) % 360;
    // Satürasyonu canlı tut — hedef renge doğru çek
    const newS = Math.min(1, s + 0.22 * factor);
    const [nr, ng, nb] = hslToRgb(newH, newS, l);
    out[i] = nr; out[i + 1] = ng; out[i + 2] = nb;
  }
  return out;
}

/* ─── Arka plan temizleyici ─────────────────────────────────────────────── */
function removeBackground(srcData, width, height) {
  const data = new Uint8ClampedArray(srcData);

  // 1. Köşelerden arka plan rengini otomatik tespit et
  const pts = [
    [0, 0], [width - 1, 0], [0, height - 1], [width - 1, height - 1],
    [Math.floor(width / 2), 0], [Math.floor(width / 2), height - 1],
    [0, Math.floor(height / 2)], [width - 1, Math.floor(height / 2)],
  ];
  let bgR = 0, bgG = 0, bgB = 0;
  pts.forEach(([x, y]) => {
    const pi = (y * width + x) * 4;
    bgR += srcData[pi]; bgG += srcData[pi + 1]; bgB += srcData[pi + 2];
  });
  bgR /= pts.length; bgG /= pts.length; bgB /= pts.length;

  // 2. Kenardan flood-fill — arka plan rengine yakın pikselleri say
  const isTransparent = new Uint8Array(width * height);
  const visited = new Uint8Array(width * height);
  const stack = [];
  for (let x = 0; x < width; x++) { stack.push(x, 0, x, height - 1); }
  for (let y = 1; y < height - 1; y++) { stack.push(0, y, width - 1, y); }

  const THRESHOLD = 60;
  while (stack.length) {
    const y = stack.pop(), x = stack.pop();
    if (x < 0 || x >= width || y < 0 || y >= height) continue;
    const idx = y * width + x;
    if (visited[idx]) continue;
    visited[idx] = 1;
    const pi = idx * 4;
    const dr = data[pi] - bgR, dg = data[pi + 1] - bgG, db = data[pi + 2] - bgB;
    if (Math.sqrt(dr * dr + dg * dg + db * db) < THRESHOLD) {
      data[pi + 3] = 0;
      isTransparent[idx] = 1;
      stack.push(x + 1, y, x - 1, y, x, y + 1, x, y - 1);
    }
  }

  // 3. Bağlı bileşen analizi: en büyük opak bölge = ürün,
  //    küçük izole parçalar (aksesuarlar) = sil
  const labeled = new Int32Array(width * height).fill(-1);
  const compSizes = [];
  const compPixels = [];
  let cid = 0;

  for (let sy = 0; sy < height; sy++) {
    for (let sx = 0; sx < width; sx++) {
      const si = sy * width + sx;
      if (isTransparent[si] || labeled[si] !== -1) continue;
      const pxList = [];
      const bfs = [sx, sy];
      let qi = 0;
      labeled[si] = cid;
      pxList.push(si);
      while (qi < bfs.length) {
        const cx = bfs[qi++], cy = bfs[qi++];
        for (let d = 0; d < 4; d++) {
          const nx = cx + (d === 0 ? 1 : d === 1 ? -1 : 0);
          const ny = cy + (d === 2 ? 1 : d === 3 ? -1 : 0);
          if (nx < 0 || nx >= width || ny < 0 || ny >= height) continue;
          const ni = ny * width + nx;
          if (isTransparent[ni] || labeled[ni] !== -1) continue;
          labeled[ni] = cid;
          pxList.push(ni);
          bfs.push(nx, ny);
        }
      }
      compSizes.push(pxList.length);
      compPixels.push(pxList);
      cid++;
    }
  }

  if (compSizes.length > 1) {
    const maxSz = Math.max(...compSizes);
    for (let c = 0; c < compSizes.length; c++) {
      // %8'den küçük bileşenleri kaldır (aksesuarlar)
      if (compSizes[c] < maxSz * 0.08) {
        for (const idx of compPixels[c]) data[idx * 4 + 3] = 0;
      }
    }
  }

  return data;
}

/** RGB uzaklığı (renk karşılaştırmak için) */
function colorDist(h1, h2) {
  const [r1, g1, b1] = hexToRgb(h1);
  const [r2, g2, b2] = hexToRgb(h2);
  return Math.sqrt((r1 - r2) ** 2 + (g1 - g2) ** 2 + (b1 - b2) ** 2);
}

/* ─── Renk paleti ───────────────────────────────────────────────────────── */
const PALETTE = [
  { grup: "Kırmızı & Pembe", renkler: [
    { isim: "Yakut", hex: "#B22020" },
    { isim: "Klasik Kırmızı", hex: "#CC2529" },
    { isim: "Mercan", hex: "#E05830" },
    { isim: "Bordo", hex: "#7A1E2A" },
    { isim: "Fuşya", hex: "#C02868" },
    { isim: "Gül Kurusu", hex: "#D47888" },
    { isim: "Blush Pembe", hex: "#E8A8B0" },
    { isim: "Neon Pembe", hex: "#E8206A" },
  ]},
  { grup: "Mor & Leylak", renkler: [
    { isim: "Erik", hex: "#6A2860" },
    { isim: "Mor", hex: "#7A3890" },
    { isim: "Lila", hex: "#9878C0" },
    { isim: "Leylak", hex: "#C0A8D8" },
    { isim: "Lavanta", hex: "#B8A8D8" },
  ]},
  { grup: "Mavi & Yeşil", renkler: [
    { isim: "Lacivert", hex: "#1A2C5A" },
    { isim: "Kobalt", hex: "#2848A8" },
    { isim: "Bebek Mavisi", hex: "#A0C0E8" },
    { isim: "Turkuaz", hex: "#308898" },
    { isim: "Zümrüt", hex: "#2A7858" },
    { isim: "Adaçayı", hex: "#8AA888" },
    { isim: "Zeytin", hex: "#6A7840" },
    { isim: "Nane", hex: "#A8D0B0" },
  ]},
  { grup: "Sarı & Turuncu", renkler: [
    { isim: "Hardal", hex: "#C09020" },
    { isim: "Bal", hex: "#D0A040" },
    { isim: "Turuncu", hex: "#D86020" },
    { isim: "Şeftali", hex: "#F0A880" },
    { isim: "Terrakota", hex: "#C45038" },
  ]},
  { grup: "Nötr & Toprak", renkler: [
    { isim: "Deve Tüyü", hex: "#C8A880" },
    { isim: "Bej", hex: "#E8D0B0" },
    { isim: "Krem", hex: "#F5E8D0" },
    { isim: "Kahve", hex: "#6A4830" },
    { isim: "Çikolata", hex: "#4A2818" },
  ]},
  { grup: "Klasik", renkler: [
    { isim: "Siyah", hex: "#1A1A1A" },
    { isim: "Koyu Gri", hex: "#505050" },
    { isim: "Gri", hex: "#909090" },
    { isim: "Kırık Beyaz", hex: "#F5F0E8" },
  ]},
];

/* ─── Renge en yakın ürünleri bul ──────────────────────────────────────── */
function findMatchingProducts(targetHex, limit = 5) {
  return allProducts
    .map((p) => ({ ...p, _dist: colorDist(p.hex, targetHex) }))
    .sort((a, b) => a._dist - b._dist)
    .slice(0, limit);
}

/* ─── Canvas renk değiştirici (tıkla→seç→değiştir) ─────────────────────── */
function ColorChanger({ dataUrl }) {
  const hiddenCanvas = useRef(null);
  const imgRef = useRef(null);
  const [originalPixels, setOriginalPixels] = useState(null);
  const [imgSize, setImgSize] = useState({ w: 0, h: 0 });
  const [outputUrl, setOutputUrl] = useState(dataUrl);
  const [selected, setSelected] = useState(null);
  const [matches, setMatches] = useState([]);
  const [processing, setProcessing] = useState(false);
  const [pickMode, setPickMode] = useState(true);
  const [sourceHue, setSourceHue] = useState(null);
  const [sourceColor, setSourceColor] = useState(null);

  useEffect(() => {
    if (!dataUrl) return;
    setOutputUrl(dataUrl);
    setSelected(null);
    setMatches([]);
    setPickMode(true);
    setSourceHue(null);
    setSourceColor(null);
    const img = new Image();
    img.onload = () => {
      const MAX = 600;
      const scale = Math.min(1, MAX / Math.max(img.width, img.height));
      const w = Math.round(img.width * scale);
      const h = Math.round(img.height * scale);
      const cv = hiddenCanvas.current;
      cv.width = w; cv.height = h;
      cv.getContext("2d").drawImage(img, 0, 0, w, h);
      const id = cv.getContext("2d").getImageData(0, 0, w, h);
      setOriginalPixels(id.data);
      setImgSize({ w, h });
    };
    img.src = dataUrl;
  }, [dataUrl]);

  /* Kullanıcı görsele tıklayınca o noktanın rengini kaynak olarak al */
  const handleImgClick = useCallback((e) => {
    if (!pickMode || !originalPixels || !imgRef.current) return;
    const rect = imgRef.current.getBoundingClientRect();
    const scaleX = imgSize.w / rect.width;
    const scaleY = imgSize.h / rect.height;
    const x = Math.min(imgSize.w - 1, Math.max(0, Math.round((e.clientX - rect.left) * scaleX)));
    const y = Math.min(imgSize.h - 1, Math.max(0, Math.round((e.clientY - rect.top) * scaleY)));
    const pixel = hiddenCanvas.current.getContext("2d").getImageData(x, y, 1, 1).data;
    const { h } = rgbToHsl(pixel[0], pixel[1], pixel[2]);
    setSourceHue(h);
    setSourceColor(`rgb(${pixel[0]},${pixel[1]},${pixel[2]})`);
    setPickMode(false);
  }, [pickMode, originalPixels, imgSize]);

  const applyColor = useCallback((renk) => {
    if (sourceHue === null || !originalPixels) return;
    setProcessing(true);
    setSelected(renk);
    setMatches(findMatchingProducts(renk.hex));
    requestAnimationFrame(() => {
      const [tr, tg, tb] = hexToRgb(renk.hex);
      const { h: targetHue } = rgbToHsl(tr, tg, tb);
      const cv = hiddenCanvas.current;
      const shifted = shiftHue(originalPixels, sourceHue, targetHue, 65);
      const id = new ImageData(new Uint8ClampedArray(shifted), imgSize.w, imgSize.h);
      cv.getContext("2d").putImageData(id, 0, 0);
      setOutputUrl(cv.toDataURL("image/jpeg", 0.92));
      setProcessing(false);
    });
  }, [sourceHue, originalPixels, imgSize]);

  const reset = useCallback(() => {
    setSelected(null);
    setPickMode(true);
    setSourceHue(null);
    setSourceColor(null);
    setMatches([]);
    setOutputUrl(dataUrl);
  }, [dataUrl]);

  return (
    <div className="mt-6 space-y-5 animate-fade-up">
      <canvas ref={hiddenCanvas} className="hidden" />

      {/* Durum çubuğu */}
      <div className="flex items-center gap-3 rounded-xl bg-blush-50/80 px-4 py-2.5 ring-1 ring-blush-100">
        {pickMode ? (
          <>
            <span className="flex-shrink-0 text-lg">👆</span>
            <span className="text-xs font-medium text-blush-700">
              Görselde rengi değiştirmek istediğin alana tıkla
            </span>
          </>
        ) : (
          <>
            <span className="h-5 w-5 flex-shrink-0 rounded-full ring-2 ring-white shadow" style={{ backgroundColor: sourceColor }} />
            <span className="flex-1 text-xs text-slate-600">Renk seçildi — aşağıdan hedef rengi belirle</span>
            <button onClick={reset} className="flex-shrink-0 text-xs text-slate-400 hover:text-blush-500 transition">
              ↺ Yeniden seç
            </button>
          </>
        )}
      </div>

      {/* Görsel önizleme */}
      <div className="relative flex justify-center overflow-hidden rounded-2xl bg-slate-50/60 ring-2 ring-blush-100 shadow-glow">
        <img
          ref={imgRef}
          src={outputUrl}
          alt="Renk önizleme"
          onClick={handleImgClick}
          className={`block max-h-72 max-w-full transition-opacity duration-200 select-none ${processing ? "opacity-60" : ""}`}
          style={{ cursor: pickMode ? "crosshair" : "default" }}
        />
        {processing && (
          <div className="absolute inset-0 flex items-center justify-center bg-white/30 backdrop-blur-sm">
            <div className="flex gap-1">
              {[0, 120, 240].map((d) => (
                <span key={d} className="h-2.5 w-2.5 rounded-full bg-blush-400 animate-bounce" style={{ animationDelay: `${d}ms` }} />
              ))}
            </div>
          </div>
        )}
        {selected && !pickMode && (
          <div className="absolute bottom-3 left-3 flex items-center gap-2 rounded-full bg-white/90 px-3 py-1 text-xs font-semibold text-slate-700 shadow backdrop-blur-sm">
            <span className="h-3.5 w-3.5 rounded-full ring-1 ring-slate-200" style={{ backgroundColor: selected.hex }} />
            {selected.isim}
            <button onClick={reset} className="ml-1 text-slate-400 hover:text-blush-500">✕</button>
          </div>
        )}
      </div>

      {/* Renk paleti — kaynak seçildikten sonra göster */}
      {!pickMode && sourceHue !== null && (
        <div>
          <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-500">Hedef Renk</p>
          <div className="space-y-3">
            {PALETTE.map((grup) => (
              <div key={grup.grup}>
                <p className="mb-1.5 text-xs text-slate-400">{grup.grup}</p>
                <div className="flex flex-wrap gap-2">
                  {grup.renkler.map((r) => (
                    <button
                      key={r.hex}
                      title={r.isim}
                      onClick={() => applyColor(r)}
                      className={`h-8 w-8 rounded-full ring-2 transition-all duration-150 hover:scale-110 ${
                        selected?.hex === r.hex ? "ring-blush-500 scale-110 shadow-glow" : "ring-white/80 shadow-sm"
                      }`}
                      style={{ backgroundColor: r.hex }}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Renge yakın ürünler */}
      {matches.length > 0 && (
        <div className="rounded-2xl bg-white/70 p-4 ring-1 ring-slate-100 animate-fade-up">
          <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-blush-500">Bu Renkte Ürünler</p>
          <div className="flex flex-col gap-2">
            {matches.map((p) => (
              <div key={p.id} className="flex items-center gap-3 rounded-xl bg-white/80 px-3 py-2 ring-1 ring-slate-100">
                <span className="h-7 w-7 flex-shrink-0 rounded-lg ring-1 ring-slate-200" style={{ backgroundColor: p.hex }} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-semibold text-slate-700">{p.marka} · {p.isim}</p>
                  <p className="text-xs text-slate-400">{p.renk_adi} · {p.finish}</p>
                </div>
                {p.yorum && (
                  <p className="hidden sm:block max-w-[160px] flex-shrink-0 text-xs italic text-blush-500 leading-relaxed">
                    "{p.yorum}"
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/* ─── Canvas üzerine giydirme (drag + scale + opacity) ─────────────────── */
function CanvasTryOn({ productDataUrl, userDataUrl }) {
  const canvasRef = useRef(null);
  const [userImg, setUserImg] = useState(null);
  const [productImg, setProductImg] = useState(null);
  const [productAspect, setProductAspect] = useState(1);
  const [cvDims, setCvDims] = useState({ w: 1, h: 1 });
  const [pos, setPos] = useState({ x: 0.05, y: 0.28, scale: 0.88, opacity: 0.95 });
  const [isDragging, setIsDragging] = useState(false);
  const [bgProcessed, setBgProcessed] = useState(false);
  const dragRef = useRef({ offsetX: 0, offsetY: 0 });

  /* Kullanıcı fotoğrafını yükle */
  useEffect(() => {
    if (!userDataUrl) { setUserImg(null); return; }
    const img = new Image();
    img.onload = () => setUserImg(img);
    img.src = userDataUrl;
  }, [userDataUrl]);

  /* Ürün görselini yükle + arka planı temizle */
  useEffect(() => {
    if (!productDataUrl) { setProductImg(null); setBgProcessed(false); return; }
    setProductImg(null);
    setBgProcessed(false);

    function processImg(img) {
      const MAX = 480;
      const s = Math.min(1, MAX / Math.max(img.width || 1, img.height || 1));
      const w = Math.round((img.width || 480) * s);
      const h = Math.round((img.height || 480) * s);
      setProductAspect(h / w);
      const cv = document.createElement("canvas");
      cv.width = w; cv.height = h;
      const ctx = cv.getContext("2d");
      let cleaned = false;
      try {
        ctx.drawImage(img, 0, 0, w, h);
        const id = ctx.getImageData(0, 0, w, h);
        const processed = removeBackground(id.data, w, h);
        ctx.putImageData(new ImageData(processed, w, h), 0, 0);
        cleaned = true;
      } catch {
        ctx.drawImage(img, 0, 0, w, h);
      }
      const result = new Image();
      result.onload = () => { setProductImg(result); setBgProcessed(cleaned); };
      result.src = cv.toDataURL("image/png");
    }

    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => processImg(img);
    img.onerror = () => {
      const img2 = new Image();
      img2.onload = () => processImg(img2);
      img2.src = productDataUrl;
    };
    img.src = productDataUrl;
  }, [productDataUrl]);

  /* Canvas'ı her state değişiminde yeniden çiz */
  useEffect(() => {
    const cv = canvasRef.current;
    if (!cv || !userImg) return;
    const MAX = 640;
    const s = Math.min(1, MAX / Math.max(userImg.width || 1, userImg.height || 1));
    const W = Math.round((userImg.width || 640) * s);
    const H = Math.round((userImg.height || 640) * s);
    if (cv.width !== W || cv.height !== H) {
      cv.width = W; cv.height = H;
      setCvDims({ w: W, h: H });
    }
    const ctx = cv.getContext("2d");
    ctx.clearRect(0, 0, W, H);
    ctx.drawImage(userImg, 0, 0, W, H);
    if (productImg) {
      const pw = Math.round(W * pos.scale);
      const ph = Math.round(pw * productAspect);
      ctx.globalAlpha = pos.opacity;
      ctx.drawImage(productImg, Math.round(pos.x * W), Math.round(pos.y * H), pw, ph);
      ctx.globalAlpha = 1;
    }
  }, [userImg, productImg, pos, productAspect]);

  function getRelCoords(e, cv) {
    const rect = cv.getBoundingClientRect();
    const c = e.touches ? e.touches[0] : e;
    return {
      x: (c.clientX - rect.left) / rect.width,
      y: (c.clientY - rect.top) / rect.height,
    };
  }

  const onDragStart = useCallback((e) => {
    e.preventDefault();
    if (!productImg) return;
    const cv = canvasRef.current;
    const { x, y } = getRelCoords(e, cv);
    if (x >= pos.x && x <= pos.x + pos.scale && y >= pos.y && y <= pos.y + pos.scale * productAspect) {
      dragRef.current = { offsetX: x - pos.x, offsetY: y - pos.y };
      setIsDragging(true);
    }
  }, [productImg, pos, productAspect]);

  const onDragMove = useCallback((e) => {
    e.preventDefault();
    if (!isDragging) return;
    const { x, y } = getRelCoords(e, canvasRef.current);
    setPos(p => ({ ...p, x: x - dragRef.current.offsetX, y: y - dragRef.current.offsetY }));
  }, [isDragging]);

  const onDragEnd = useCallback(() => setIsDragging(false), []);

  function download() {
    const cv = canvasRef.current;
    if (!cv) return;
    const a = document.createElement("a");
    a.download = "cildimibul-prova.jpg";
    a.href = cv.toDataURL("image/jpeg", 0.92);
    a.click();
  }

  if (!userDataUrl) {
    return (
      <div className="mt-6 flex flex-col items-center gap-3 rounded-2xl border-2 border-dashed border-blush-100 bg-white/40 p-10 text-center animate-fade-up">
        <span className="text-4xl opacity-50">🤳</span>
        <p className="text-sm font-medium text-slate-600">Sağ taraftaki alana selfie yükle</p>
        <p className="text-xs text-slate-400">Ürünü üzerine giydirmek için fotoğrafın gerekli</p>
      </div>
    );
  }

  return (
    <div className="mt-6 space-y-4 animate-fade-up">
      {/* Durum bandı */}
      <div className="flex items-center gap-3 rounded-xl bg-blush-50/80 px-4 py-2.5 ring-1 ring-blush-100">
        {!productImg ? (
          <>
            <span className="flex-shrink-0 text-lg">⏳</span>
            <span className="text-xs font-medium text-blush-700">Ürün hazırlanıyor (arka plan temizleniyor)…</span>
          </>
        ) : (
          <>
            <span className="flex-shrink-0 text-lg">✋</span>
            <span className="text-xs font-medium text-blush-700">Ürünü tutup sürükle — konumunu ve boyutunu ayarla</span>
            {bgProcessed && <span className="ml-auto flex-shrink-0 text-xs text-emerald-500">Arka plan temizlendi ✓</span>}
          </>
        )}
      </div>

      {/* Canvas */}
      <div
        className="relative overflow-hidden rounded-2xl ring-2 ring-blush-100 shadow-glow bg-slate-100"
        style={{ aspectRatio: cvDims.w && cvDims.h ? `${cvDims.w} / ${cvDims.h}` : undefined }}
      >
        <canvas
          ref={canvasRef}
          className="absolute inset-0 h-full w-full"
          style={{ cursor: isDragging ? "grabbing" : productImg ? "grab" : "default" }}
          onMouseDown={onDragStart}
          onMouseMove={onDragMove}
          onMouseUp={onDragEnd}
          onMouseLeave={onDragEnd}
          onTouchStart={onDragStart}
          onTouchMove={onDragMove}
          onTouchEnd={onDragEnd}
        />
        {!productImg && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/10 backdrop-blur-sm">
            <div className="flex gap-1.5">
              {[0, 150, 300].map((d) => (
                <span key={d} className="h-3 w-3 rounded-full bg-blush-400 animate-bounce" style={{ animationDelay: `${d}ms` }} />
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Kontroller */}
      {productImg && (
        <>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-500">Boyut</label>
              <input type="range" min="0.05" max="0.95" step="0.05" value={pos.scale}
                onChange={e => setPos(p => ({ ...p, scale: parseFloat(e.target.value) }))}
                className="w-full accent-blush-500" />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-500">Saydamlık</label>
              <input type="range" min="0.3" max="1.0" step="0.05" value={pos.opacity}
                onChange={e => setPos(p => ({ ...p, opacity: parseFloat(e.target.value) }))}
                className="w-full accent-blush-500" />
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button onClick={download}
              className="btn-shine rounded-xl px-5 py-2 text-sm font-semibold shadow-glow">
              İndir
            </button>
            <button
              onClick={() => setPos({ x: 0.05, y: 0.28, scale: 0.88, opacity: 0.95 })}
              className="rounded-xl border border-slate-200 bg-white/60 px-4 py-2 text-sm text-slate-600 transition hover:bg-slate-50"
            >
              Sıfırla
            </button>
          </div>
        </>
      )}
    </div>
  );
}

/* ─── Skor çubuğu ───────────────────────────────────────────────────────── */
function ScoreBar({ score }) {
  const pct = (score / 10) * 100;
  const color = score >= 8 ? "#10b981" : score >= 6 ? "#f59e0b" : "#ef4444";
  return (
    <div className="mt-3">
      <div className="mb-1 flex items-center justify-between">
        <span className="text-xs text-slate-500">Uyum Skoru</span>
        <span className="font-display text-2xl font-semibold" style={{ color }}>{score}/10</span>
      </div>
      <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
        <div className="h-full rounded-full transition-all duration-700" style={{ width: `${pct}%`, backgroundColor: color }} />
      </div>
    </div>
  );
}

/* ─── Analiz sonucu ─────────────────────────────────────────────────────── */
function ResultCard({ result }) {
  if (!result) return null;
  const { uyum_skoru, genel_yorum, nasil_durur, renk_uyumu, stil_ipuclari, benzer_oneriler, samimi_yorum } = result;
  return (
    <div className="mt-8 space-y-5 animate-fade-in">
      <div className="rounded-2xl glass p-5 shadow-glow animate-scale-in">
        <ScoreBar score={uyum_skoru ?? 0} />
        {genel_yorum && <p className="mt-3 text-sm text-slate-700 leading-relaxed">{genel_yorum}</p>}
      </div>

      {nasil_durur && (
        <div className="rounded-2xl bg-white/70 p-5 ring-1 ring-slate-100 animate-fade-up">
          <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-blush-500">Nasıl Durur?</p>
          <p className="text-sm text-slate-700 leading-relaxed">{nasil_durur}</p>
        </div>
      )}

      {renk_uyumu && (
        <div className="rounded-2xl bg-white/70 p-5 ring-1 ring-slate-100 animate-fade-up">
          <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-blush-500">Renk Uyumu</p>
          <p className="text-sm text-slate-700 leading-relaxed">{renk_uyumu}</p>
        </div>
      )}

      {stil_ipuclari?.length > 0 && (
        <div className="rounded-2xl bg-white/70 p-5 ring-1 ring-slate-100 animate-fade-up">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-blush-500">Stil İpuçları</p>
          <ul className="space-y-1.5">
            {stil_ipuclari.map((tip, i) => (
              <li key={i} className="flex gap-2 text-sm text-slate-700">
                <span className="mt-0.5 flex-shrink-0 text-blush-400">✦</span>{tip}
              </li>
            ))}
          </ul>
        </div>
      )}

      {benzer_oneriler?.length > 0 && (
        <div className="rounded-2xl bg-white/70 p-5 ring-1 ring-slate-100 animate-fade-up">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-blush-500">Benzer Öneriler</p>
          <div className="flex flex-wrap gap-2">
            {benzer_oneriler.map((o, i) => (
              <span key={i} className="rounded-full bg-blush-50 px-3 py-1 text-xs font-medium text-blush-700 ring-1 ring-blush-100">{o}</span>
            ))}
          </div>
        </div>
      )}

      {samimi_yorum && (
        <div className="relative overflow-hidden rounded-2xl border border-blush-200 bg-gradient-to-br from-blush-50 to-purple-50 p-5 shadow-glow animate-fade-up">
          <span className="absolute -right-6 -top-6 h-20 w-20 rounded-full bg-gradient-brand opacity-10 blur-2xl" />
          <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-blush-500">✦ Cildimi Bul Diyor ki…</p>
          <p className="text-sm font-medium leading-relaxed text-slate-700 italic">"{samimi_yorum}"</p>
        </div>
      )}
    </div>
  );
}

/* ─── Kamera bileşeni ───────────────────────────────────────────────────── */
function CameraCapture({ onCapture, onCancel }) {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: "user" }, audio: false })
      .then((stream) => {
        streamRef.current = stream;
        if (videoRef.current) videoRef.current.srcObject = stream;
        setReady(true);
      })
      .catch((err) => {
        onCancel?.();
        alert("Kamera açılamadı: " + err.message);
      });
    return () => streamRef.current?.getTracks().forEach((t) => t.stop());
  }, []);

  function capture() {
    const v = videoRef.current;
    const c = document.createElement("canvas");
    c.width = v.videoWidth;
    c.height = v.videoHeight;
    c.getContext("2d").drawImage(v, 0, 0);
    streamRef.current?.getTracks().forEach((t) => t.stop());
    onCapture(c.toDataURL("image/jpeg", 0.9), "image/jpeg");
  }

  return (
    <div className="flex flex-col items-center gap-3 p-3">
      <div className="relative w-full overflow-hidden rounded-2xl bg-black" style={{ aspectRatio: "4/3" }}>
        <video ref={videoRef} autoPlay playsInline muted className="h-full w-full object-cover" />
        {!ready && (
          <div className="absolute inset-0 flex items-center justify-center text-xs text-white/70">Kamera açılıyor…</div>
        )}
      </div>
      <div className="flex gap-2">
        <button type="button" onClick={capture} disabled={!ready}
          className="btn-shine rounded-xl px-5 py-2 text-sm font-semibold shadow-glow disabled:opacity-50">
          Çek
        </button>
        <button type="button" onClick={onCancel}
          className="rounded-xl border border-slate-200 bg-white/70 px-4 py-2 text-sm text-slate-600 transition hover:bg-slate-50">
          İptal
        </button>
      </div>
    </div>
  );
}

/* ─── Selfie upload zone (dosya + kamera) ───────────────────────────────── */
function UploadZone({ label, hint, onFile, preview, required }) {
  const inputRef = useRef();
  const [dragging, setDragging] = useState(false);
  const [cameraOpen, setCameraOpen] = useState(false);

  function handleFile(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => onFile(e.target.result, file.type);
    reader.readAsDataURL(file);
  }

  if (cameraOpen) {
    return (
      <div className="flex flex-col gap-2">
        <label className="text-sm font-semibold text-slate-700">{label}</label>
        <div className="rounded-2xl border-2 border-blush-200 bg-blush-50/40">
          <CameraCapture
            onCapture={(dataUrl, type) => { onFile(dataUrl, type); setCameraOpen(false); }}
            onCancel={() => setCameraOpen(false)}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <label className="text-sm font-semibold text-slate-700">
        {label}{required && <span className="ml-1 text-blush-500">*</span>}
      </label>
      <div
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => { e.preventDefault(); setDragging(false); handleFile(e.dataTransfer.files[0]); }}
        className={
          "relative flex min-h-[140px] cursor-pointer flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed transition-all duration-300 " +
          (dragging ? "border-blush-400 bg-blush-50/60 scale-[1.01]"
            : preview ? "border-blush-300 bg-white/60"
            : "border-slate-200 bg-white/40 hover:border-blush-300 hover:bg-blush-50/30")
        }
      >
        {preview ? (
          <img src={preview} alt={label} className="max-h-32 max-w-full rounded-xl object-contain" />
        ) : (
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
        onChange={(e) => handleFile(e.target.files[0])} />
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={(e) => { e.stopPropagation(); setCameraOpen(true); }}
          className="text-xs font-semibold text-blush-600 hover:text-blush-700 transition"
        >
          📷 Selfie Çek
        </button>
        {preview && (
          <button onClick={() => onFile(null, null)} className="text-xs text-slate-400 hover:text-blush-500 transition">Kaldır</button>
        )}
      </div>
    </div>
  );
}

/* ─── Ürün upload zone (dosya + link) ───────────────────────────────────── */
function ProductInputZone({ onLoad, preview, required }) {
  const inputRef = useRef();
  const [dragging, setDragging] = useState(false);
  const [inputMode, setInputMode] = useState("file"); // "file" | "url"
  const [urlValue, setUrlValue] = useState("");
  const [urlLoading, setUrlLoading] = useState(false);
  const [urlError, setUrlError] = useState(null);

  function handleFile(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => onLoad(e.target.result, file.type);
    reader.readAsDataURL(file);
  }

  async function handleUrlLoad() {
    const url = urlValue.trim();
    if (!url) return;
    setUrlLoading(true);
    setUrlError(null);
    try {
      const data = await fetchProductImage(url);
      onLoad(`data:${data.media_type};base64,${data.image_base64}`, data.media_type);
    } catch (err) {
      // Trendyol ve benzeri siteler sunucu tarafı erişimi engelliyor.
      // Kullanıcıya dosya olarak indirip yükleme yönlendirmesi göster.
      const isTrendyol = /trendyol|dsmcdn/i.test(url);
      setUrlError(
        isTrendyol
          ? "Trendyol görseli doğrudan çekilemiyor. Ürün fotoğrafına uzun bas (mobil) veya sağ tıkla → 'Görüntüyü kaydet' → Fotoğraf sekmesinden yükle."
          : err.message
      );
    } finally {
      setUrlLoading(false);
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <label className="text-sm font-semibold text-slate-700">
          Ürün Fotoğrafı{required && <span className="ml-1 text-blush-500">*</span>}
        </label>
        <div className="flex gap-0.5 rounded-full bg-slate-100 p-0.5 text-xs">
          <button
            onClick={() => setInputMode("file")}
            className={`rounded-full px-2.5 py-1 transition ${inputMode === "file" ? "bg-white font-semibold text-blush-600 shadow-sm" : "text-slate-500"}`}
          >
            Fotoğraf
          </button>
          <button
            onClick={() => setInputMode("url")}
            className={`rounded-full px-2.5 py-1 transition ${inputMode === "url" ? "bg-white font-semibold text-blush-600 shadow-sm" : "text-slate-500"}`}
          >
            Link
          </button>
        </div>
      </div>

      {inputMode === "url" ? (
        <div className="flex flex-col gap-2">
          <div className="flex gap-2">
            <input
              type="url"
              value={urlValue}
              onChange={(e) => setUrlValue(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleUrlLoad()}
              placeholder="https://...ürün-görseli.jpg"
              className="flex-1 rounded-xl border border-slate-200 bg-white/70 px-3 py-2 text-sm text-slate-700 placeholder-slate-400 focus:border-blush-400 focus:outline-none focus:ring-2 focus:ring-blush-100"
            />
            <button
              onClick={handleUrlLoad}
              disabled={urlLoading || !urlValue.trim()}
              className="rounded-xl bg-gradient-to-r from-blush-500 to-plum-500 px-4 py-2 text-sm font-semibold text-white shadow-glow transition hover:shadow-glow-lg disabled:opacity-50"
            >
              {urlLoading ? "…" : "Yükle"}
            </button>
          </div>
          {urlError && <p className="text-xs text-amber-600 bg-amber-50 px-3 py-1.5 rounded-lg">{urlError}</p>}
          {preview && (
            <div className="relative overflow-hidden rounded-xl">
              <img src={preview} alt="Ürün önizleme" className="max-h-36 w-full object-contain rounded-xl bg-slate-50" />
              <button
                onClick={() => { onLoad(null, null); setUrlValue(""); }}
                className="absolute right-2 top-2 rounded-full bg-white/90 px-2 py-0.5 text-xs text-slate-500 shadow hover:text-blush-500"
              >
                ✕
              </button>
            </div>
          )}
        </div>
      ) : (
        <>
          <div
            onClick={() => inputRef.current?.click()}
            onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => { e.preventDefault(); setDragging(false); handleFile(e.dataTransfer.files[0]); }}
            className={
              "relative flex min-h-[160px] cursor-pointer flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed transition-all duration-300 " +
              (dragging ? "border-blush-400 bg-blush-50/60 scale-[1.01]"
                : preview ? "border-blush-300 bg-white/60"
                : "border-slate-200 bg-white/40 hover:border-blush-300 hover:bg-blush-50/30")
            }
          >
            {preview ? (
              <img src={preview} alt="Ürün" className="max-h-36 max-w-full rounded-xl object-contain" />
            ) : (
              <>
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blush-50 text-2xl">📸</div>
                <div className="text-center">
                  <p className="text-sm font-medium text-slate-600">Tıkla veya sürükle</p>
                  <p className="mt-0.5 text-xs text-slate-400">Ruj, kıyafet, göz farı, aksesuar…</p>
                </div>
              </>
            )}
          </div>
          <input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden"
            onChange={(e) => handleFile(e.target.files[0])} />
          {preview && (
            <button onClick={() => onLoad(null, null)} className="self-end text-xs text-slate-400 hover:text-blush-500 transition">Kaldır</button>
          )}
        </>
      )}
    </div>
  );
}

/* ─── Ana sayfa ─────────────────────────────────────────────────────────── */
export default function TryOnPage() {
  const [productDataUrl, setProductDataUrl] = useState(null);
  const [productType, setProductType] = useState(null);
  const [productName, setProductName] = useState(null); // karşılaştırma sayfasından gelen ürün adı
  const [userDataUrl, setUserDataUrl] = useState(null);
  const [userType, setUserType] = useState(null);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [skinAnalysis, setSkinAnalysis] = useState(null);
  const [activeTab, setActiveTab] = useState("renk"); // "renk" | "uzerimde" | "analiz"

  useEffect(() => {
    try {
      const saved = localStorage.getItem("skin_analysis");
      if (saved) setSkinAnalysis(JSON.parse(saved));
    } catch (_) {}
    // Karşılaştırma sayfasından gelen ürün renk swatchi
    try {
      const provaUrl = sessionStorage.getItem("prova_product_url");
      const provaName = sessionStorage.getItem("prova_product_name");
      if (provaUrl) {
        setProductDataUrl(provaUrl);
        setProductType("image/png");
        setProductName(provaName || null);
        setActiveTab("uzerimde");
        sessionStorage.removeItem("prova_product_url");
        sessionStorage.removeItem("prova_product_name");
      }
    } catch (_) {}
  }, []);

  function setProduct(dataUrl, type) {
    setProductDataUrl(dataUrl);
    setProductType(type);
    setResult(null);
    setError(null);
  }

  function setUserPhoto(dataUrl, type) {
    setUserDataUrl(dataUrl);
    setUserType(type);
    setResult(null);
  }

  async function handleAnalyze() {
    if (!productDataUrl) return;
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const b64 = productDataUrl.includes(",") ? productDataUrl.split(",")[1] : productDataUrl;
      const userB64 = userDataUrl?.includes(",") ? userDataUrl.split(",")[1] : userDataUrl;
      const data = await analyzeProductMatch({
        productImageBase64: b64,
        productMediaType: productType,
        userPhotoBase64: userB64 || null,
        userPhotoMediaType: userType || null,
        skinAnalysis: skinAnalysis || {},
      });
      setResult(data);
      setActiveTab("analiz");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl px-1 py-2">
      {/* Başlık */}
      <div className="mb-8 animate-fade-up">
        <h1 className="font-display text-4xl font-semibold text-slate-800">
          Ürün <span className="text-gradient">Prova</span>
        </h1>
        <p className="mt-2 text-slate-500 leading-relaxed">
          Ürün veya kıyafetin fotoğrafını yükle — rengi değiştir, üzerine giydirerek gör, cilt analizinle uyumunu öğren.
        </p>
        {productName && (
          <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-blush-50 px-3 py-1 text-xs font-medium text-blush-700 ring-1 ring-blush-200 animate-scale-in">
            🎨 {productName} yüklendi
          </p>
        )}
        {skinAnalysis ? (
          <p className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-600 ring-1 ring-emerald-100">
            ✓ Cilt analizin bağlı
          </p>
        ) : (
          <p className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-xs font-medium text-amber-600 ring-1 ring-amber-100">
            ⚠ Cilt analizi yok — Analiz sayfasından önce analiz yaptır
          </p>
        )}
      </div>

      {/* Upload alanları */}
      <div className="grid gap-5 sm:grid-cols-2 animate-fade-up delay-75">
        <ProductInputZone
          required
          preview={productDataUrl}
          onLoad={setProduct}
        />
        <UploadZone
          label="Senin Fotoğrafın (opsiyonel)"
          hint="Selfie ekle, analiz kişiselleşsin"
          preview={userDataUrl}
          onFile={setUserPhoto}
        />
      </div>

      {/* Sekmeler */}
      {productDataUrl && (
        <div className="mt-6 flex flex-wrap gap-2 animate-fade-up delay-100">
          <button
            onClick={() => setActiveTab("renk")}
            className={`rounded-full px-5 py-2 text-sm font-semibold transition-all duration-300 ${
              activeTab === "renk" ? "btn-shine shadow-glow" : "glass-soft text-blush-700 hover:-translate-y-0.5 hover:shadow-soft"
            }`}
          >
            🎨 Renk Dene
          </button>
          <button
            onClick={() => setActiveTab("uzerimde")}
            className={`rounded-full px-5 py-2 text-sm font-semibold transition-all duration-300 ${
              activeTab === "uzerimde" ? "btn-shine shadow-glow" : "glass-soft text-blush-700 hover:-translate-y-0.5 hover:shadow-soft"
            }`}
          >
            👗 Üzerimde Dene
          </button>
          <button
            onClick={() => { if (!result && !loading) handleAnalyze(); else setActiveTab("analiz"); }}
            disabled={loading}
            className={`rounded-full px-5 py-2 text-sm font-semibold transition-all duration-300 disabled:opacity-60 ${
              activeTab === "analiz" ? "btn-shine shadow-glow" : "glass-soft text-blush-700 hover:-translate-y-0.5 hover:shadow-soft"
            }`}
          >
            {loading ? "Analiz ediliyor…" : "✨ Stil Analizi"}
          </button>
        </div>
      )}

      {/* Renk değiştirici */}
      {activeTab === "renk" && productDataUrl && (
        <ColorChanger dataUrl={productDataUrl} />
      )}

      {/* Üzerimde dene — canvas compositing */}
      {activeTab === "uzerimde" && productDataUrl && (
        <CanvasTryOn productDataUrl={productDataUrl} userDataUrl={userDataUrl} />
      )}

      {/* Analiz bölümü */}
      {activeTab === "analiz" && (
        <>
          {loading && (
            <div className="mt-8 flex flex-col items-center gap-3 animate-fade-up">
              <div className="flex gap-1.5">
                {[0, 150, 300].map((d) => (
                  <span key={d} className="h-3 w-3 rounded-full bg-blush-400 animate-bounce" style={{ animationDelay: `${d}ms` }} />
                ))}
              </div>
              <p className="text-sm text-slate-500">Ürün analiz ediliyor…</p>
            </div>
          )}
          {error && (
            <div className="mt-6 rounded-2xl bg-red-50 p-5 text-sm text-red-700 ring-1 ring-red-100 animate-fade-up">
              {error}
            </div>
          )}
          <ResultCard result={result} />
        </>
      )}
    </div>
  );
}
