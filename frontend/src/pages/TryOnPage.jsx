import { useState, useRef, useEffect } from "react";
import { analyzeProductMatch } from "../api.js";
import Loader from "../components/Loader.jsx";

function UploadZone({ label, hint, onFile, preview, required }) {
  const inputRef = useRef();
  const [dragging, setDragging] = useState(false);

  function handleFile(file) {
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) return;
    const reader = new FileReader();
    reader.onload = (e) => onFile(e.target.result, file.type, URL.createObjectURL(file));
    reader.readAsDataURL(file);
  }

  return (
    <div className="flex flex-col gap-2">
      <label className="text-sm font-semibold text-slate-700">
        {label}
        {required && <span className="ml-1 text-blush-500">*</span>}
      </label>
      <div
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => { e.preventDefault(); setDragging(false); handleFile(e.dataTransfer.files[0]); }}
        className={
          "relative flex min-h-[180px] cursor-pointer flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed transition-all duration-300 " +
          (dragging
            ? "border-blush-400 bg-blush-50/60 scale-[1.01]"
            : preview
            ? "border-blush-300 bg-white/60"
            : "border-slate-200 bg-white/40 hover:border-blush-300 hover:bg-blush-50/30")
        }
      >
        {preview ? (
          <img src={preview} alt={label} className="max-h-40 max-w-full rounded-xl object-contain" />
        ) : (
          <>
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blush-50 text-2xl">
              {required ? "📸" : "🤳"}
            </div>
            <div className="text-center">
              <p className="text-sm font-medium text-slate-600">Tıkla veya sürükle</p>
              <p className="mt-0.5 text-xs text-slate-400">{hint}</p>
            </div>
          </>
        )}
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={(e) => handleFile(e.target.files[0])}
      />
      {preview && (
        <button
          onClick={() => onFile(null, null, null)}
          className="self-end text-xs text-slate-400 hover:text-blush-500 transition"
        >
          Kaldır
        </button>
      )}
    </div>
  );
}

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
        <div
          className="h-full rounded-full transition-all duration-700"
          style={{ width: `${pct}%`, backgroundColor: color }}
        />
      </div>
    </div>
  );
}

function ResultCard({ result }) {
  if (!result) return null;
  const {
    uyum_skoru,
    genel_yorum,
    nasil_durur,
    renk_uyumu,
    stil_ipuclari,
    benzer_oneriler,
    samimi_yorum,
  } = result;

  return (
    <div className="mt-8 space-y-5 animate-fade-in">
      {/* Skor */}
      <div className="rounded-2xl glass p-5 shadow-glow animate-scale-in">
        <ScoreBar score={uyum_skoru ?? 0} />
        {genel_yorum && (
          <p className="mt-3 text-sm text-slate-700 leading-relaxed">{genel_yorum}</p>
        )}
      </div>

      {/* Nasıl durur */}
      {nasil_durur && (
        <div className="rounded-2xl bg-white/70 p-5 ring-1 ring-slate-100 animate-fade-up">
          <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-blush-500">Nasıl Durur?</p>
          <p className="text-sm text-slate-700 leading-relaxed">{nasil_durur}</p>
        </div>
      )}

      {/* Renk uyumu */}
      {renk_uyumu && (
        <div className="rounded-2xl bg-white/70 p-5 ring-1 ring-slate-100 animate-fade-up">
          <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-blush-500">Renk Uyumu</p>
          <p className="text-sm text-slate-700 leading-relaxed">{renk_uyumu}</p>
        </div>
      )}

      {/* Stil ipuçları */}
      {stil_ipuclari?.length > 0 && (
        <div className="rounded-2xl bg-white/70 p-5 ring-1 ring-slate-100 animate-fade-up">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-blush-500">Stil İpuçları</p>
          <ul className="space-y-1.5">
            {stil_ipuclari.map((tip, i) => (
              <li key={i} className="flex gap-2 text-sm text-slate-700">
                <span className="mt-0.5 flex-shrink-0 text-blush-400">✦</span>
                {tip}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Benzer öneriler */}
      {benzer_oneriler?.length > 0 && (
        <div className="rounded-2xl bg-white/70 p-5 ring-1 ring-slate-100 animate-fade-up">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-blush-500">Benzer Öneriler</p>
          <div className="flex flex-wrap gap-2">
            {benzer_oneriler.map((o, i) => (
              <span key={i} className="rounded-full bg-blush-50 px-3 py-1 text-xs font-medium text-blush-700 ring-1 ring-blush-100">
                {o}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Samimi yorum */}
      {samimi_yorum && (
        <div className="relative overflow-hidden rounded-2xl border border-blush-200 bg-gradient-to-br from-blush-50 to-purple-50 p-5 shadow-glow animate-fade-up">
          <span className="absolute -right-6 -top-6 h-20 w-20 rounded-full bg-gradient-brand opacity-10 blur-2xl" />
          <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-blush-500">
            ✦ Cildimi Bul Diyor ki…
          </p>
          <p className="text-sm font-medium leading-relaxed text-slate-700 italic">"{samimi_yorum}"</p>
        </div>
      )}
    </div>
  );
}

export default function TryOnPage() {
  const [productData, setProductData] = useState({ base64: null, type: null, preview: null });
  const [userPhotoData, setUserPhotoData] = useState({ base64: null, type: null, preview: null });
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [skinAnalysis, setSkinAnalysis] = useState(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("skin_analysis");
      if (saved) setSkinAnalysis(JSON.parse(saved));
    } catch (_) {}
  }, []);

  function setProduct(base64Raw, type, preview) {
    if (!base64Raw) { setProductData({ base64: null, type: null, preview: null }); return; }
    const b64 = base64Raw.includes(",") ? base64Raw.split(",")[1] : base64Raw;
    setProductData({ base64: b64, type, preview });
    setResult(null);
    setError(null);
  }

  function setUserPhoto(base64Raw, type, preview) {
    if (!base64Raw) { setUserPhotoData({ base64: null, type: null, preview: null }); return; }
    const b64 = base64Raw.includes(",") ? base64Raw.split(",")[1] : base64Raw;
    setUserPhotoData({ base64: b64, type, preview });
    setResult(null);
  }

  async function handleAnalyze() {
    if (!productData.base64) return;
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const data = await analyzeProductMatch({
        productImageBase64: productData.base64,
        productMediaType: productData.type,
        userPhotoBase64: userPhotoData.base64,
        userPhotoMediaType: userPhotoData.type,
        skinAnalysis: skinAnalysis || {},
      });
      setResult(data);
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
          Beğendiğin ürünün fotoğrafını yükle — kendi cildinle uyumlu mu, nasıl durur, hangi alternatifler var?
          Selfie'ni de eklersen analiz çok daha kişisel olur.
        </p>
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
        <UploadZone
          label="Ürün Fotoğrafı"
          hint="Ruj, kıyafet, göz farı… ekran görüntüsü de olur"
          required
          preview={productData.preview}
          onFile={setProduct}
        />
        <UploadZone
          label="Senin Fotoğrafın (opsiyonel)"
          hint="Selfie ekle, analiz kişiselleşsin"
          preview={userPhotoData.preview}
          onFile={setUserPhoto}
        />
      </div>

      {/* Analiz butonu */}
      <div className="mt-6 flex justify-center animate-fade-up delay-150">
        <button
          onClick={handleAnalyze}
          disabled={!productData.base64 || loading}
          className="btn-shine rounded-2xl px-8 py-3 text-base font-semibold shadow-glow transition hover:shadow-glow-lg disabled:cursor-not-allowed disabled:bg-none disabled:bg-slate-300 disabled:shadow-none"
        >
          {loading ? "Analiz ediliyor…" : "Analiz Et"}
        </button>
      </div>

      {loading && (
        <div className="mt-8">
          <Loader text="Ürün analiz ediliyor, biraz bekle…" />
        </div>
      )}

      {error && (
        <div className="mt-6 rounded-2xl bg-red-50 p-5 text-sm text-red-700 ring-1 ring-red-100 animate-fade-up">
          {error}
        </div>
      )}

      <ResultCard result={result} />
    </div>
  );
}
