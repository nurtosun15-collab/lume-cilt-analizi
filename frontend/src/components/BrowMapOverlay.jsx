import { useState } from "react";
import { computeBrowMap } from "../utils/mediapipe.js";

// Normalize koordinatı piksel koordinatına çevir
function _px(lm, W, H) { return { x: lm.x * W, y: lm.y * H }; }

// from noktasından through noktasına uzanan çizgiyi t katı uzat
function _extendLine(from, through, t) {
  return {
    x: from.x + (through.x - from.x) * t,
    y: from.y + (through.y - from.y) * t,
  };
}

function _drawBrowMapLines(ctx, data) {
  const { W, H, left, right } = data;

  const startCol = "#4F87D6"; // mavi — başlangıç
  const archCol  = "#E8A44A"; // turuncu — kavis
  const endCol   = "#4DB87A"; // yeşil — bitiş

  function guide(fromLm, toLm, col) {
    const f = _px(fromLm, W, H);
    const e = _extendLine(fromLm, toLm, 2.4);
    const ep = { x: e.x * W, y: e.y * H };
    ctx.save();
    ctx.setLineDash([5, 5]);
    ctx.strokeStyle = col;
    ctx.lineWidth = 1.5;
    ctx.globalAlpha = 0.8;
    ctx.beginPath();
    ctx.moveTo(f.x, f.y);
    ctx.lineTo(ep.x, ep.y);
    ctx.stroke();
    ctx.restore();
  }

  function dot(lm, col, r = 5) {
    const p = _px(lm, W, H);
    ctx.save();
    ctx.fillStyle = col;
    ctx.strokeStyle = "rgba(255,255,255,0.8)";
    ctx.lineWidth = 1.5;
    ctx.globalAlpha = 0.95;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function connectBrow(start, peak, end) {
    const s = _px(start, W, H);
    const p = _px(peak, W, H);
    const e = _px(end, W, H);
    ctx.save();
    ctx.strokeStyle = "rgba(255,255,255,0.55)";
    ctx.lineWidth = 1.2;
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.moveTo(s.x, s.y);
    ctx.lineTo(p.x, p.y);
    ctx.lineTo(e.x, e.y);
    ctx.stroke();
    ctx.restore();
  }

  for (const side of [left, right]) {
    // Referans noktası (burun kanadı) — küçük gri nokta
    dot(side.noseAla, "#aaa", 3);

    // 3 kılavuz çizgi
    guide(side.noseAla, side.startRef, startCol);
    guide(side.noseAla, side.archRef,  archCol);
    guide(side.noseAla, side.endRef,   endCol);

    // Gerçek kaş noktaları bağlantısı
    connectBrow(side.browStart, side.browPeak, side.browEnd);

    // Gerçek kaş noktaları
    dot(side.browStart, startCol, 5);
    dot(side.browPeak,  archCol,  5);
    dot(side.browEnd,   endCol,   5);
  }
}

function _comparePoint(actualLm, fromLm, toLm, side, threshold, W) {
  // Kılavuz çizginin actual.y seviyesindeki x değerini bul
  const dy = toLm.y - fromLm.y;
  if (Math.abs(dy) < 1e-4) return "ideal konuma yakın";
  const t = (actualLm.y - fromLm.y) / dy;
  const idealX = fromLm.x + (toLm.x - fromLm.x) * t;
  const diffPx = (actualLm.x - idealX) * W;

  if (Math.abs(diffPx) < threshold) return "ideal konuma yakın";
  // "İçeride" = buruna daha yakın
  const insideDir = side === "left" ? 1 : -1; // sol tarafta buruna yakın = yüksek x
  return diffPx * insideDir > 0 ? "biraz içeride" : "biraz dışarıda";
}

function _generateAnalysis(data) {
  const { left, right, threshold, W } = data;

  function analyzeSide(side, brow, label) {
    const startS = _comparePoint(brow.browStart, brow.noseAla, brow.startRef, side, threshold, W);
    const archS  = _comparePoint(brow.browPeak,  brow.noseAla, brow.archRef,  side, threshold, W);
    const endS   = _comparePoint(brow.browEnd,   brow.noseAla, brow.endRef,   side, threshold, W);
    return `${label}: Başlangıç ${startS}. Kavis noktası ${archS}. Bitiş ${endS}.`;
  }

  return {
    right: analyzeSide("left",  left,  "Sağ kaş"),
    left:  analyzeSide("right", right, "Sol kaş"),
  };
}

export default function BrowMapOverlay({ selfieUrl }) {
  const [loading,  setLoading]  = useState(false);
  const [overlayUrl, setOverlayUrl] = useState(null);
  const [analysis,   setAnalysis]   = useState(null);
  const [rotWarn,    setRotWarn]    = useState(false);
  const [error,      setError]      = useState(null);
  const [visible,    setVisible]    = useState(false);

  if (!selfieUrl) return null;

  async function run() {
    setLoading(true); setError(null); setOverlayUrl(null); setAnalysis(null); setRotWarn(false);

    const img = await new Promise((res, rej) => {
      const i = new Image(); i.crossOrigin = "anonymous";
      i.onload = () => res(i); i.onerror = rej; i.src = selfieUrl;
    }).catch(() => null);

    if (!img) { setError("Görsel yüklenemedi."); setLoading(false); return; }

    const data = await computeBrowMap(img);
    if (!data) {
      setError("Yüz algılanamadı — net, önden bir fotoğraf dene.");
      setLoading(false);
      return;
    }

    if (data.yawDeg > 15) setRotWarn(true);

    const canvas = document.createElement("canvas");
    canvas.width = data.W; canvas.height = data.H;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(img, 0, 0, data.W, data.H);
    _drawBrowMapLines(ctx, data);
    setOverlayUrl(canvas.toDataURL("image/png"));
    setAnalysis(_generateAnalysis(data));
    setLoading(false);
    setVisible(true);
  }

  function download() {
    if (!overlayUrl) return;
    const a = document.createElement("a");
    a.download = "tenlab-kas-haritasi.png";
    a.href = overlayUrl;
    a.click();
  }

  return (
    <div className="mt-4 animate-fade-up">
      {!visible && (
        <button onClick={run} disabled={loading}
          className="btn-secondary text-xs px-4 py-2 disabled:opacity-50">
          {loading ? "Hesaplanıyor…" : "Kaş Haritası (Altın Oran)"}
        </button>
      )}

      {error && <p className="mt-2 text-xs text-amber-600 bg-amber-50 px-3 py-1.5 rounded-lg">{error}</p>}

      {visible && overlayUrl && (
        <div className="mt-3 space-y-3">
          {rotWarn && (
            <p className="text-xs text-amber-600 bg-amber-50 px-3 py-1.5 rounded-lg">
              Daha doğru sonuç için yüzünü kameraya düz çevir.
            </p>
          )}

          <div className="relative overflow-hidden rounded-xl ring-1 ring-slate-200">
            <img src={overlayUrl} alt="Kaş haritası" className="w-full block" />
            {/* Renk açıklaması */}
            <div className="absolute bottom-2 left-2 flex gap-2 text-[10px] font-medium">
              {[["#4F87D6","Başlangıç"],["#E8A44A","Kavis"],["#4DB87A","Bitiş"]].map(([col,lbl])=>(
                <span key={lbl} className="flex items-center gap-1 bg-white/80 rounded px-1.5 py-0.5">
                  <span className="inline-block w-2 h-2 rounded-full" style={{background:col}}/>
                  {lbl}
                </span>
              ))}
            </div>
          </div>

          {analysis && (
            <div className="rounded-xl bg-slate-50 p-4 space-y-1.5 text-sm text-slate-700">
              <p>{analysis.right}</p>
              <p>{analysis.left}</p>
              <p className="mt-2 text-[11px] text-slate-400">
                Kaş haritası makyajda kullanılan bir yöntemdir; her yüz farklıdır ve tek bir doğru yoktur.
              </p>
            </div>
          )}

          <div className="flex gap-2">
            <button onClick={() => setVisible(false)} className="btn-secondary text-xs px-3 py-1.5">Kapat</button>
            <button onClick={run} className="btn-secondary text-xs px-3 py-1.5">Yenile</button>
            <button onClick={download} className="btn-primary text-xs px-4 py-1.5 ml-auto">İndir</button>
          </div>
        </div>
      )}
    </div>
  );
}
