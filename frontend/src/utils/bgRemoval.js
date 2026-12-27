/**
 * AI arka plan silici — briaai/RMBG-1.4 + segformer_b2_clothes.
 * RMBG genel arka planı siler, segformer sadece kıyafet piksellerini tutar.
 * İlk kullanımda ~40 MB model indirir ve tarayıcıda önbelleğe alır.
 */

let _pipe = null;
let _loadPromise = null;

/**
 * @param {(info: {status:string, loaded?:number, total?:number, name?:string}) => void} onProgress
 */
export async function loadBgRemover(onProgress) {
  if (_pipe) return _pipe;
  if (_loadPromise) return _loadPromise;

  _loadPromise = (async () => {
    const { AutoModel, AutoProcessor, env } = await import("@huggingface/transformers");

    env.allowLocalModels = false;
    env.useBrowserCache = true;

    const MODEL_ID = "briaai/RMBG-1.4";

    const progressCb = (info) => {
      if (typeof onProgress === "function") onProgress(info);
    };

    const [model, processor] = await Promise.all([
      AutoModel.from_pretrained(MODEL_ID, {
        config: { model_type: "custom" },
        dtype: "fp32",
        progress_callback: progressCb,
      }),
      AutoProcessor.from_pretrained(MODEL_ID, {
        progress_callback: progressCb,
      }),
    ]);

    _pipe = { model, processor };
    return _pipe;
  })();

  return _loadPromise;
}

/**
 * Verilen data-URL'den arka planı siler.
 * Kıyafet ürünlerinde segformer ile ikincil maske uygular (ten/boyun/arka plan kalıntılarını kaldırır).
 * @param {string} dataUrl
 * @param {(info: object) => void=} onProgress
 * @param {"clothing"|"makeup"|"hair"|string=} productKind - "clothing" için segformer devreye girer
 * @returns {Promise<string>} transparent PNG data URL
 */
export async function removeBackgroundAI(dataUrl, onProgress, productKind) {
  const { RawImage } = await import("@huggingface/transformers");
  const { model, processor } = await loadBgRemover(onProgress);

  // Görüntüyü yükle
  const image = await RawImage.fromURL(dataUrl);

  // Model girişini hazırla
  const { pixel_values } = await processor(image);

  // Çıkarım
  const { output } = await model({ input: pixel_values });

  // Maskeyi orijinal boyuta ölçekle (0-1 arası float)
  const maskTensor = output[0].mul(255).to("uint8");
  const mask = await RawImage.fromTensor(maskTensor).resize(image.width, image.height);

  // Maskeyi kanvas üzerinde alfa olarak uygula
  const canvas = document.createElement("canvas");
  canvas.width = image.width;
  canvas.height = image.height;
  const ctx = canvas.getContext("2d");

  // Orijinal görüntüyü çiz
  const imgEl = new Image();
  imgEl.src = dataUrl;
  await new Promise((res, rej) => { imgEl.onload = res; imgEl.onerror = rej; });
  ctx.drawImage(imgEl, 0, 0);

  // Alfa kanalını maske ile değiştir
  const imgData = ctx.getImageData(0, 0, image.width, image.height);
  const { data } = imgData;
  for (let i = 0; i < mask.data.length; i++) {
    data[i * 4 + 3] = mask.data[i];
  }
  ctx.putImageData(imgData, 0, 0);

  // Kenar erozyonu (1 px) — fringe piksellerini temizle
  _erodeAlpha(canvas);

  // En büyük bağlı bileşeni tut, küçük kalıntıları kaldır
  _keepLargestComponent(canvas);

  const rmbgPng = canvas.toDataURL("image/png");

  // Kıyafet için ek temizlik: segformer_b2_clothes ile sadece kıyafet piksellerini tut
  if (productKind === "clothing") {
    try {
      const refined = await _refineWithClothesSegmentation(rmbgPng, dataUrl);
      if (refined) return refined;
    } catch (_) {
      // segformer başarısız → RMBG sonucuyla devam et
    }
  }

  return rmbgPng;
}

/**
 * Backend segformer_b2_clothes endpoint'ini çağırır.
 * Orijinal görseli gönderir; dönen kıyafet maskesini RMBG sonucuyla kesiştirir.
 */
async function _refineWithClothesSegmentation(rmbgPng, originalDataUrl) {
  // Orijinal görseli backend'e gönder (RMBG değil — segformer orijinalden daha iyi çalışır)
  const b64 = originalDataUrl.includes(",") ? originalDataUrl.split(",")[1] : originalDataUrl;

  let segUrl = "";
  if (typeof window !== "undefined" && window.__VITE_API_URL__) {
    segUrl = window.__VITE_API_URL__;
  } else if (typeof import.meta !== "undefined" && import.meta.env?.VITE_API_URL) {
    segUrl = import.meta.env.VITE_API_URL;
  }

  const resp = await fetch(`${segUrl}/api/segment-clothes`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ image_base64: b64 }),
    signal: AbortSignal.timeout(35000),
  });
  if (!resp.ok) return null;
  const result = await resp.json();
  if (!result.image_base64) return null;

  // segformer, kıyafet maskesiyle RMBG maskesini kesiştirir
  // → sadece her iki maskenin de "beyaz" gördüğü pikseller kalır
  const segPng = `data:${result.media_type};base64,${result.image_base64}`;
  return _intersectAlphaMasks(rmbgPng, segPng);
}

/** İki PNG'nin alfa kanallarının kesişimini (AND) alır. */
async function _intersectAlphaMasks(png1, png2) {
  const [img1, img2] = await Promise.all([_loadImg(png1), _loadImg(png2)]);
  const W = img1.width, H = img1.height;
  const cv1 = _imgToCanvas(img1, W, H);
  const cv2 = _imgToCanvas(img2, W, H);
  const ctx = cv1.getContext("2d");
  const d1 = ctx.getImageData(0, 0, W, H);
  const cv2ctx = cv2.getContext("2d");
  const d2 = cv2ctx.getImageData(0, 0, W, H);
  for (let i = 3; i < d1.data.length; i += 4) {
    d1.data[i] = Math.min(d1.data[i], d2.data[i]);
  }
  ctx.putImageData(d1, 0, 0);
  _keepLargestComponent(cv1);
  return cv1.toDataURL("image/png");
}

function _loadImg(src) {
  return new Promise((res, rej) => {
    const img = new Image(); img.onload = () => res(img); img.onerror = rej; img.src = src;
  });
}

function _imgToCanvas(img, W, H) {
  const cv = document.createElement("canvas"); cv.width = W; cv.height = H;
  cv.getContext("2d").drawImage(img, 0, 0, W, H);
  return cv;
}

function _erodeAlpha(canvas) {
  const ctx = canvas.getContext("2d");
  const { width, height } = canvas;
  const src = ctx.getImageData(0, 0, width, height);
  const dst = new Uint8ClampedArray(src.data);
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const i = (y * width + x) * 4;
      if (src.data[i + 3] === 0) continue;
      const hasTransNeighbor =
        src.data[((y - 1) * width + x) * 4 + 3] === 0 ||
        src.data[((y + 1) * width + x) * 4 + 3] === 0 ||
        src.data[(y * width + (x - 1)) * 4 + 3] === 0 ||
        src.data[(y * width + (x + 1)) * 4 + 3] === 0;
      if (hasTransNeighbor) dst[i + 3] = 0;
    }
  }
  const result = new ImageData(dst, width, height);
  ctx.putImageData(result, 0, 0);
}

function _keepLargestComponent(canvas) {
  const ctx = canvas.getContext("2d");
  const { width, height } = canvas;
  const imgData = ctx.getImageData(0, 0, width, height);
  const { data } = imgData;

  const labeled = new Int32Array(width * height).fill(-1);
  const sizes = [], pixels = [];
  let cid = 0;

  for (let sy = 0; sy < height; sy++) {
    for (let sx = 0; sx < width; sx++) {
      const si = sy * width + sx;
      if (data[si * 4 + 3] < 10 || labeled[si] !== -1) continue;
      const pxList = [], q = [sx, sy]; let qi = 0;
      labeled[si] = cid; pxList.push(si);
      while (qi < q.length) {
        const cx = q[qi++], cy = q[qi++];
        for (let d = 0; d < 4; d++) {
          const nx = cx + (d === 0 ? 1 : d === 1 ? -1 : 0);
          const ny = cy + (d === 2 ? 1 : d === 3 ? -1 : 0);
          if (nx < 0 || nx >= width || ny < 0 || ny >= height) continue;
          const ni = ny * width + nx;
          if (data[ni * 4 + 3] < 10 || labeled[ni] !== -1) continue;
          labeled[ni] = cid; pxList.push(ni); q.push(nx, ny);
        }
      }
      sizes.push(pxList.length); pixels.push(pxList); cid++;
    }
  }

  if (sizes.length <= 1) return;
  const maxSz = Math.max(...sizes);
  for (let c = 0; c < sizes.length; c++) {
    if (sizes[c] < maxSz * 0.05) {
      for (const idx of pixels[c]) data[idx * 4 + 3] = 0;
    }
  }
  ctx.putImageData(imgData, 0, 0);
}
