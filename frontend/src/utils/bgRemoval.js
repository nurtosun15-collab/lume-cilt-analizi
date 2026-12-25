/**
 * AI arka plan silici — briaai/RMBG-1.4 modeli ile.
 * İlk kullanımda ~40 MB model indirir ve tarayıcıda önbelleğe alır.
 * Sonraki çağrılar anında çalışır.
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
 * Şeffaf PNG data-URL döner.
 * @param {string} dataUrl
 * @param {(info: object) => void=} onProgress
 * @returns {Promise<string>} transparent PNG data URL
 */
export async function removeBackgroundAI(dataUrl, onProgress) {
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

  return canvas.toDataURL("image/png");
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
