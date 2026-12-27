/**
 * MediaPipe Pose + Face Landmarker + Image Segmenter ile
 * otomatik ürün konumlandırma ve saç rengi maskesi.
 */

const WASM_PATH =
  "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm";
const POSE_MODEL =
  "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task";
const FACE_MODEL =
  "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task";
// hair_segmenter: category 1 = hair, 0 = background
const HAIR_MODEL =
  "https://storage.googleapis.com/mediapipe-models/image_segmenter/hair_segmenter/float32/latest/hair_segmenter.task";

let _poseLandmarker = null;
let _faceLandmarker = null;
let _hairSegmenter  = null;
let _initPromise     = null;
let _hairInitPromise = null;

export async function initMediaPipe() {
  if (_poseLandmarker && _faceLandmarker) return;
  if (_initPromise) return _initPromise;

  _initPromise = (async () => {
    const { FilesetResolver, PoseLandmarker, FaceLandmarker } = await import(
      "@mediapipe/tasks-vision"
    );
    const filesetResolver = await FilesetResolver.forVisionTasks(WASM_PATH);

    [_poseLandmarker, _faceLandmarker] = await Promise.all([
      PoseLandmarker.createFromOptions(filesetResolver, {
        baseOptions: { modelAssetPath: POSE_MODEL, delegate: "GPU" },
        runningMode: "IMAGE",
        numPoses: 1,
      }),
      FaceLandmarker.createFromOptions(filesetResolver, {
        baseOptions: { modelAssetPath: FACE_MODEL, delegate: "GPU" },
        runningMode: "IMAGE",
        numFaces: 1,
      }),
    ]);
  })();

  return _initPromise;
}

export async function initHairSegmenter() {
  if (_hairSegmenter) return;
  if (_hairInitPromise) return _hairInitPromise;

  _hairInitPromise = (async () => {
    const { FilesetResolver, ImageSegmenter } = await import(
      "@mediapipe/tasks-vision"
    );
    const filesetResolver = await FilesetResolver.forVisionTasks(WASM_PATH);
    _hairSegmenter = await ImageSegmenter.createFromOptions(filesetResolver, {
      baseOptions: { modelAssetPath: HAIR_MODEL, delegate: "GPU" },
      runningMode: "IMAGE",
      outputCategoryMask: true,
      outputConfidenceMasks: true,
    });
  })();

  return _hairInitPromise;
}

/**
 * Fotoğraftaki saç piksellerinin maskesini döner.
 * mask[i] === 1 ise piksel saç.
 * @param {HTMLImageElement} imgEl
 * @returns {Promise<{mask:Uint8Array, width:number, height:number}|null>}
 */
export async function segmentHair(imgEl) {
  try {
    await initHairSegmenter();
    const result = _hairSegmenter.segment(imgEl);
    const catMask = result.categoryMask;
    if (!catMask) return null;
    const mask = catMask.getAsUint8Array().slice();
    const w = catMask.width;
    const h = catMask.height;
    catMask.close();
    let confMask = null;
    if (result.confidenceMasks?.length >= 2) {
      confMask = result.confidenceMasks[1].getAsFloat32Array().slice();
      result.confidenceMasks.forEach(m => m.close());
    }
    return { mask, confMask, width: w, height: h };
  } catch (err) {
    console.warn("Saç segmentasyonu başarısız:", err);
    return null;
  }
}

/**
 * Selfie'den vücut kontrol noktalarını döner (piecewise affine warp için).
 * @returns {Promise<{landmarks:object|null, faceLandmarks:object|null}>}
 */
export async function getBodyKeyPoints(imgEl) {
  try {
    await initMediaPipe();
    const [poseResult, faceResult] = await Promise.all([
      _poseLandmarker.detect(imgEl),
      _faceLandmarker.detect(imgEl),
    ]);
    return {
      landmarks: poseResult?.landmarks?.[0] || null,
      faceLandmarks: faceResult?.faceLandmarks?.[0] || null,
    };
  } catch {
    return { landmarks: null, faceLandmarks: null };
  }
}

/**
 * Poz ve yüz noktalarından ürün konumu hesaplar.
 * @returns {Promise<{pos:{x,y,w,h,angle}|null, reason:string|null}>}
 */
export async function getAutoPosition(imgEl, productAspect, productKind, canvasW, canvasH) {
  try {
    await initMediaPipe();

    const [poseResult, faceResult] = await Promise.all([
      _poseLandmarker.detect(imgEl),
      _faceLandmarker.detect(imgEl),
    ]);

    if (productKind === "makeup") {
      const pos = _makeupPosition(faceResult, productAspect, canvasW, canvasH);
      return { pos, reason: pos ? null : "Yüz algılanamadı — ön cepheden aydınlık bir selfie dene" };
    }
    return _clothingPosition(poseResult, faceResult, productAspect, canvasW, canvasH);
  } catch (err) {
    console.warn("MediaPipe konum hesaplama başarısız:", err);
    return { pos: null, reason: "Algılama modeli yüklenemedi" };
  }
}

function _clothingPosition(poseResult, faceResult, aspect, W, H) {
  const landmarks = poseResult?.landmarks?.[0];

  if (!landmarks) {
    const facePos = _clothingFromFace(faceResult, aspect, W, H);
    if (!facePos) {
      return {
        pos: null,
        reason: "Omuz ve yüz algılanamadı — belden yukarısını gösteren, aydınlık bir fotoğraf dene",
      };
    }
    return { pos: facePos, reason: null };
  }

  const ls = landmarks[11]; // sol omuz
  const rs = landmarks[12]; // sağ omuz
  if (!ls || !rs) {
    return { pos: null, reason: "Omuzlar görünmüyor — belden yukarısını gösteren bir fotoğraf dene" };
  }

  const lh = landmarks[23]; // sol kalça
  const rh = landmarks[24]; // sağ kalça

  const lx = ls.x * W, ly = ls.y * H;
  const rx = rs.x * W, ry = rs.y * H;
  const shoulderW = Math.abs(rx - lx);

  // Omuz eğiminden kıyafet açısı; ±15° ile sınırla
  const rawAngle = Math.atan2(ry - ly, rx - lx);
  const angle = Math.max(-0.26, Math.min(0.26, rawAngle));

  const pw = Math.max(shoulderW * 1.35, W * 0.4);

  let ph;
  if (lh && rh) {
    const hipY = ((lh.y + rh.y) / 2) * H;
    const shoulderY = ((ls.y + rs.y) / 2) * H;
    const torsoH = hipY - shoulderY;
    ph = torsoH > 20 ? Math.max(pw * aspect, torsoH * 1.15) : pw * aspect;
  } else {
    ph = pw * aspect;
  }

  const shoulderCx = (lx + rx) / 2;
  const px = shoulderCx - pw / 2;

  let py;
  const faceLandmarks = faceResult?.faceLandmarks?.[0];
  if (faceLandmarks) {
    const chin = faceLandmarks[152];
    py = chin.y * H + 2;
  } else {
    const shoulderY = Math.min(ly, ry);
    py = shoulderY - ph * 0.08;
  }

  // Perspective skew from shoulder–hip lean: how much the body tilts sideways.
  // skewX = horizontal drift per unit of vertical height (clamped to ±0.25).
  let skewX = 0;
  if (lh && rh) {
    const hipMidX = ((lh.x + rh.x) / 2) * W;
    const torsoH = ph || 1;
    skewX = Math.max(-0.25, Math.min(0.25, (hipMidX - shoulderCx) / torsoH));
  }

  return { pos: { x: px, y: py, w: pw, h: ph, angle, skewX }, reason: null };
}

function _clothingFromFace(faceResult, aspect, W, H) {
  const faceLandmarks = faceResult?.faceLandmarks?.[0];
  if (!faceLandmarks) return null;

  const leftCheek = faceLandmarks[234];
  const rightCheek = faceLandmarks[454];
  const faceW = Math.abs((rightCheek.x - leftCheek.x) * W);

  const pw = Math.max(faceW * 2.1, W * 0.4);
  const ph = pw * aspect;
  const faceCx = ((leftCheek.x + rightCheek.x) / 2) * W;
  const px = faceCx - pw / 2;

  const chin = faceLandmarks[152];
  const py = chin.y * H + 2;

  return { x: px, y: py, w: pw, h: ph, angle: 0 };
}

function _makeupPosition(faceResult, aspect, W, H) {
  const faceLandmarks = faceResult?.faceLandmarks?.[0];
  if (!faceLandmarks) return null;

  const lipLeft  = faceLandmarks[61];
  const lipRight = faceLandmarks[291];
  const lipTop   = faceLandmarks[0];
  const lipBot   = faceLandmarks[17];

  const lipW  = Math.abs((lipRight.x - lipLeft.x) * W) * 2.2;
  const lipH  = lipW * aspect;
  const lipCx = ((lipLeft.x + lipRight.x) / 2) * W;
  const lipCy = ((lipTop.y + lipBot.y) / 2) * H;

  return { x: lipCx - lipW / 2, y: lipCy - lipH / 2, w: lipW, h: lipH, angle: 0 };
}
