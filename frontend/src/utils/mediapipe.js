/**
 * MediaPipe Pose + Face Landmarker ile otomatik ürün konumlandırma.
 * CDN'den model yükler (~9 MB pose lite + ~9 MB face), önbelleğe alır.
 */

const WASM_PATH =
  "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm";
const POSE_MODEL =
  "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task";
const FACE_MODEL =
  "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task";

let _poseLandmarker = null;
let _faceLandmarker = null;
let _initPromise = null;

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

/**
 * Fotoğraftaki poz ve yüz noktalarından ürün için ideal konum hesaplar.
 * @param {HTMLImageElement} imgEl — selfie görseli
 * @param {number} productAspect — ürün h/w oranı
 * @param {"clothing"|"makeup"|"skincare"} productKind
 * @param {number} canvasW
 * @param {number} canvasH
 * @returns {Promise<{x,y,w,h,angle}|null>}
 */
export async function getAutoPosition(imgEl, productAspect, productKind, canvasW, canvasH) {
  try {
    await initMediaPipe();

    const [poseResult, faceResult] = await Promise.all([
      _poseLandmarker.detect(imgEl),
      _faceLandmarker.detect(imgEl),
    ]);

    if (productKind === "makeup") {
      return _makeupPosition(faceResult, productAspect, canvasW, canvasH);
    }
    return _clothingPosition(poseResult, faceResult, productAspect, canvasW, canvasH);
  } catch (err) {
    console.warn("MediaPipe konum hesaplama başarısız:", err);
    return null;
  }
}

function _clothingPosition(poseResult, faceResult, aspect, W, H) {
  const landmarks = poseResult?.landmarks?.[0];

  if (!landmarks) {
    // Poz bulunamadı — yüz noktalarından tahmin et
    return _clothingFromFace(faceResult, aspect, W, H);
  }

  const ls = landmarks[11]; // sol omuz
  const rs = landmarks[12]; // sağ omuz

  const lx = ls.x * W;
  const rx = rs.x * W;
  const shoulderW = Math.abs(rx - lx);

  // Ürün genişliği = omuz mesafesi × 1.35
  const pw = Math.max(shoulderW * 1.35, W * 0.4);
  const ph = pw * aspect;

  // Yatay: omuzlar arası merkez
  const cx = (lx + rx) / 2;
  const px = cx - pw / 2;

  // Dikey üst: varsa çene alt noktası, yoksa omuz üstü
  let py;
  const faceLandmarks = faceResult?.faceLandmarks?.[0];
  if (faceLandmarks) {
    const chin = faceLandmarks[152];
    py = chin.y * H + 2;
  } else {
    const shoulderY = Math.min(ls.y, rs.y) * H;
    py = shoulderY - ph * 0.08;
  }

  return { x: px, y: py, w: pw, h: ph, angle: 0 };
}

function _clothingFromFace(faceResult, aspect, W, H) {
  const faceLandmarks = faceResult?.faceLandmarks?.[0];
  if (!faceLandmarks) return null;

  // Yüz genişliği: yanak noktaları (234 sol, 454 sağ)
  const leftCheek = faceLandmarks[234];
  const rightCheek = faceLandmarks[454];
  const faceW = Math.abs((rightCheek.x - leftCheek.x) * W);

  // Omuz genişliği ≈ yüz genişliği × 2.1
  const pw = Math.max(faceW * 2.1, W * 0.4);
  const ph = pw * aspect;
  const faceCx = ((leftCheek.x + rightCheek.x) / 2) * W;
  const px = faceCx - pw / 2;

  // Yakayı çenenin hemen altına koy
  const chin = faceLandmarks[152];
  const py = chin.y * H + 2;

  return { x: px, y: py, w: pw, h: ph, angle: 0 };
}

function _makeupPosition(faceResult, aspect, W, H) {
  const faceLandmarks = faceResult?.faceLandmarks?.[0];
  if (!faceLandmarks) return null;

  // Dudak sınır noktaları
  const lipLeft = faceLandmarks[61];
  const lipRight = faceLandmarks[291];
  const lipTop = faceLandmarks[0];
  const lipBot = faceLandmarks[17];

  const lipW = Math.abs((lipRight.x - lipLeft.x) * W) * 2.2;
  const lipH = lipW * aspect;
  const lipCx = ((lipLeft.x + lipRight.x) / 2) * W;
  const lipCy = ((lipTop.y + lipBot.y) / 2) * H;

  return {
    x: lipCx - lipW / 2,
    y: lipCy - lipH / 2,
    w: lipW,
    h: lipH,
    angle: 0,
  };
}
