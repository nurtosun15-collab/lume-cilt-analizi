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
 * Kaş haritası için yüz landmark verisi döner.
 * Iris dahil 478 nokta (tam model) veya 468 (lite model).
 */
export async function computeBrowMap(imgEl) {
  try {
    await initMediaPipe();
    const result = _faceLandmarker.detect(imgEl);
    const lms = result?.faceLandmarks?.[0];
    if (!lms || lms.length < 468) return null;

    const W = imgEl.naturalWidth || imgEl.width;
    const H = imgEl.naturalHeight || imgEl.height;
    const hasIris = lms.length >= 478;

    // Yüz dönüklük tahmini (burun-yanak oranı)
    const noseTip  = lms[1];
    const leftFace = lms[234];
    const rightFace= lms[454];
    const faceW = Math.abs(rightFace.x - leftFace.x);
    const noseRatio = faceW > 0 ? (noseTip.x - leftFace.x) / faceW : 0.5;
    const yawDeg = Math.abs(noseRatio - 0.5) / 0.5 * 90;

    // Göz genişliği (eşik hesabı için)
    const lInner = lms[133]; const lOuter = lms[33];
    const rInner = lms[362]; const rOuter = lms[263];
    const eyeW = Math.abs((lOuter.x - lInner.x) * W);
    const threshold = eyeW * 0.08;

    // Iris dış kenarı: sol göz (görüntü solu) → 471, sağ göz → 474
    const lIrisOuter = hasIris ? lms[471] : { x: lInner.x + (lOuter.x - lInner.x) * 0.6, y: lInner.y + (lOuter.y - lInner.y) * 0.6 };
    const rIrisOuter = hasIris ? lms[474] : { x: rInner.x + (rOuter.x - rInner.x) * 0.6, y: rInner.y + (rOuter.y - rInner.y) * 0.6 };

    // Kaş noktaları: sol (görüntü solu = kişinin sağ kaşı), sağ (kişinin sol kaşı)
    const lBrowIds = [70, 63, 105, 66, 107, 46, 53, 52, 65, 55];
    const rBrowIds = [300, 293, 334, 296, 336, 276, 283, 282, 295, 285];
    const lBrow = lBrowIds.map(i => lms[i]);
    const rBrow = rBrowIds.map(i => lms[i]);

    // İçten dışa sıralama: sol tarafta iç = yüksek x, dış = düşük x
    const lBrowStart = lBrow.reduce((a, b) => a.x > b.x ? a : b);
    const lBrowPeak  = lBrow.reduce((a, b) => a.y < b.y ? a : b);
    const lBrowEnd   = lBrow.reduce((a, b) => a.x < b.x ? a : b);
    // Sağ tarafta iç = düşük x, dış = yüksek x
    const rBrowStart = rBrow.reduce((a, b) => a.x < b.x ? a : b);
    const rBrowPeak  = rBrow.reduce((a, b) => a.y < b.y ? a : b);
    const rBrowEnd   = rBrow.reduce((a, b) => a.x > b.x ? a : b);

    return {
      W, H, hasIris, yawDeg, eyeW, threshold,
      left: { // görüntü solu = kişinin SAĞ kaşı
        noseAla: lms[129],
        startRef: lInner,  archRef: lIrisOuter, endRef: lOuter,
        browStart: lBrowStart, browPeak: lBrowPeak, browEnd: lBrowEnd,
      },
      right: { // görüntü sağı = kişinin SOL kaşı
        noseAla: lms[358],
        startRef: rInner, archRef: rIrisOuter, endRef: rOuter,
        browStart: rBrowStart, browPeak: rBrowPeak, browEnd: rBrowEnd,
      },
    };
  } catch (err) {
    console.warn("computeBrowMap hatası:", err);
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

function _lmVisible(lm) {
  return lm && (lm.visibility === undefined || lm.visibility >= 0.5);
}

function _clothingPosition(poseResult, faceResult, aspect, W, H) {
  const landmarks = poseResult?.landmarks?.[0];

  const ls = landmarks?.[11]; // sol omuz
  const rs = landmarks?.[12]; // sağ omuz

  if (!_lmVisible(ls) || !_lmVisible(rs)) {
    // Omuzlar görünmüyor → yüzden geniş yerleştirme
    const facePos = _clothingFromFace(faceResult, aspect, W, H, 2.6);
    return facePos
      ? { pos: facePos, reason: null }
      : { pos: null, reason: "Omuz ve yüz algılanamadı — belden yukarısını gösteren, aydınlık bir fotoğraf dene" };
  }

  const lh = landmarks?.[23]; // sol kalça
  const rh = landmarks?.[24]; // sağ kalça

  const lx = ls.x * W, ly = ls.y * H;
  const rx = rs.x * W, ry = rs.y * H;
  const shoulderW = Math.abs(rx - lx);
  const shoulderMidY = (ly + ry) / 2;

  // Omuz eğiminden kıyafet açısı; ±15° ile sınırla
  const rawAngle = Math.atan2(ry - ly, rx - lx);
  const angle = Math.max(-0.26, Math.min(0.26, rawAngle));

  const pw = Math.max(shoulderW * 1.35, W * 0.4);

  // Kalça görünürlük kontrolü — görünmüyorsa omuz genişliği × 1.3 ile tahmin
  const hipsOk = _lmVisible(lh) && _lmVisible(rh) && lh.y < 1.0 && rh.y < 1.0;
  let ph, estimatedHipMidX;
  if (hipsOk) {
    const hipY = ((lh.y + rh.y) / 2) * H;
    const torsoH = hipY - shoulderMidY;
    ph = torsoH > 20 ? Math.max(pw * aspect, torsoH * 1.15) : pw * aspect;
    estimatedHipMidX = ((lh.x + rh.x) / 2) * W;
  } else {
    // Kalça görünmüyor: omuz genişliğinden gövde yüksekliği tahmin et
    const torsoH = shoulderW * 1.3;
    ph = Math.max(pw * aspect, torsoH * 1.15);
    // Kadrajın dışına taşmasını engelle
    ph = Math.min(ph, (H - shoulderMidY) * 1.3);
    estimatedHipMidX = (lx + rx) / 2;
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

  // Yalnızca kalçalar çerçeve içindeyken skew hesapla
  let skewX = 0;
  if (hipsOk) {
    const torsoH = ph || 1;
    skewX = Math.max(-0.25, Math.min(0.25, (estimatedHipMidX - shoulderCx) / torsoH));
  }

  return { pos: { x: px, y: py, w: pw, h: ph, angle, skewX }, reason: null };
}

function _clothingFromFace(faceResult, aspect, W, H, widthMul = 2.1) {
  const faceLandmarks = faceResult?.faceLandmarks?.[0];
  if (!faceLandmarks) return null;

  const leftCheek = faceLandmarks[234];
  const rightCheek = faceLandmarks[454];
  const faceW = Math.abs((rightCheek.x - leftCheek.x) * W);

  const pw = Math.max(faceW * widthMul, W * 0.4);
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
