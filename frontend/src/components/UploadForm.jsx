import { useState, useRef, useEffect } from "react";
import { Camera, Lock } from "lucide-react";

const CILT_TIPI_SECENEKLERI = [
  { value: "kuru",        label: "Kuru" },
  { value: "yagli",       label: "Yağlı" },
  { value: "karma",       label: "Karma" },
  { value: "normal",      label: "Normal" },
  { value: "bilmiyorum",  label: "Bilmiyorum (yapay zekâ tahmin etsin)" },
];

const YAS_SECENEKLERI = [
  { value: "",        label: "Belirtmek istemiyorum" },
  { value: "18_alti", label: "18 altı" },
  { value: "18_25",   label: "18-25" },
  { value: "26_35",   label: "26-35" },
  { value: "35_arti", label: "35+" },
];

const CILT_SORUNLARI = [
  { value: "akne",       label: "Akne" },
  { value: "kizariklik", label: "Kızarıklık" },
  { value: "leke",       label: "Leke" },
  { value: "kuruluk",    label: "Kuruluk" },
  { value: "yaglanma",   label: "Yağlanma" },
];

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
    <div className="flex flex-col items-center gap-3">
      <div className="relative w-full max-w-xs overflow-hidden rounded-xl bg-black" style={{ aspectRatio: "4/3" }}>
        <video ref={videoRef} autoPlay playsInline muted className="h-full w-full object-cover" />
        {!ready && (
          <div className="absolute inset-0 flex items-center justify-center text-xs text-white/70">
            Kamera açılıyor…
          </div>
        )}
      </div>
      <div className="flex gap-2">
        <button type="button" onClick={capture} disabled={!ready}
          className="btn-primary disabled:opacity-50">
          Çek
        </button>
        <button type="button" onClick={onCancel} className="btn-secondary">
          İptal
        </button>
      </div>
    </div>
  );
}

const MAX_FILE_BYTES = 5 * 1024 * 1024;
const INPUT_CLS =
  "w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-blush-400 focus:ring-2 focus:ring-blush-100";

function FileUploadBox({ label, hint, previewUrl, onFileChange, onCapture, fileError, required = false }) {
  const [cameraOpen, setCameraOpen] = useState(false);

  return (
    <div>
      <label className="mb-2 block text-sm font-semibold text-slate-700">
        {label} {required && <span className="text-blush-500">*</span>}
      </label>
      <div className="rounded-xl border-2 border-dashed border-slate-200 bg-slate-50 p-5 transition-colors hover:border-blush-300">
        {cameraOpen ? (
          <CameraCapture
            onCapture={(dataUrl, type) => { onCapture(dataUrl, type); setCameraOpen(false); }}
            onCancel={() => setCameraOpen(false)}
          />
        ) : (
          <div className="flex flex-col items-center gap-3">
            {previewUrl ? (
              <img src={previewUrl} alt="Önizleme"
                className="h-40 w-40 rounded-xl object-cover ring-2 ring-slate-100 animate-scale-in" />
            ) : (
              <div className="flex h-40 w-40 items-center justify-center rounded-xl bg-white p-3 text-center text-xs text-slate-400 ring-1 ring-slate-100">
                {hint}
              </div>
            )}
            <div className="flex flex-wrap justify-center gap-2">
              <label className="btn-primary cursor-pointer text-sm">
                {previewUrl ? "Değiştir" : "Fotoğraf Seç"}
                <input type="file" accept="image/jpeg,image/png" onChange={onFileChange} className="hidden" />
              </label>
              <button type="button" onClick={() => setCameraOpen(true)}
                className="btn-secondary flex items-center gap-1.5 text-sm">
                <Camera className="h-4 w-4" strokeWidth={1.5} />
                Fotoğraf Çek
              </button>
            </div>
            <p className="text-xs text-slate-400">JPG veya PNG · En fazla 5MB</p>
          </div>
        )}
      </div>
      {fileError && <p className="mt-1 text-sm font-medium text-red-600">{fileError}</p>}
      <p className="mt-1.5 flex items-center gap-1 text-xs text-slate-400">
        <Lock className="h-3 w-3" strokeWidth={1.5} />
        Fotoğraflar işlendikten sonra saklanmaz, paylaşılmaz.
      </p>
    </div>
  );
}

export default function UploadForm({ onSubmit, warming = false }) {
  const [previewUrl,  setPreviewUrl]  = useState(null);
  const [imageBase64, setImageBase64] = useState(null);
  const [mediaType,   setMediaType]   = useState(null);
  const [fileError,   setFileError]   = useState(null);
  const [consent,     setConsent]     = useState(false);

  const [reportPreviewUrl,   setReportPreviewUrl]   = useState(null);
  const [reportBase64,       setReportBase64]       = useState(null);
  const [reportMediaType,    setReportMediaType]    = useState(null);
  const [reportError,        setReportError]        = useState(null);

  const [ciltTipi,   setCiltTipi]   = useState("bilmiyorum");
  const [hassasiyet, setHassasiyet] = useState("");
  const [yasAraligi, setYasAraligi] = useState("");
  const [sorunlar,   setSorunlar]   = useState([]);

  function readImageFile(file, onSuccess, onError) {
    if (!["image/jpeg", "image/png"].includes(file.type)) {
      onError("Sadece JPG veya PNG yükleyebilirsiniz.");
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      onError("Dosya çok büyük. En fazla 5MB olabilir.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const originalDataUrl = String(reader.result);
      const img = new Image();
      img.onload = () => {
        try {
          const MAX = 1280;
          let { width, height } = img;
          if (Math.max(width, height) > MAX) {
            const scale = MAX / Math.max(width, height);
            width = Math.round(width * scale);
            height = Math.round(height * scale);
          }
          const canvas = document.createElement("canvas");
          canvas.width = width; canvas.height = height;
          canvas.getContext("2d").drawImage(img, 0, 0, width, height);
          const dataUrl = canvas.toDataURL("image/jpeg", 0.85);
          onSuccess({ dataUrl, base64: dataUrl.split(",", 2)[1], type: "image/jpeg" });
        } catch {
          onSuccess({ dataUrl: originalDataUrl, base64: originalDataUrl.split(",", 2)[1], type: file.type });
        }
      };
      img.onerror = () =>
        onSuccess({ dataUrl: originalDataUrl, base64: originalDataUrl.split(",", 2)[1], type: file.type });
      img.src = originalDataUrl;
    };
    reader.onerror = () => onError("Dosya okunamadı.");
    reader.readAsDataURL(file);
  }

  function handleFileChange(e) {
    setFileError(null);
    const file = e.target.files?.[0];
    if (!file) return;
    readImageFile(file, ({ dataUrl, base64, type }) => {
      setPreviewUrl(dataUrl); setImageBase64(base64); setMediaType(type);
    }, setFileError);
  }

  function handleCapture(dataUrl, type) {
    setPreviewUrl(dataUrl);
    setImageBase64(dataUrl.split(",")[1]);
    setMediaType(type);
    setFileError(null);
  }

  function handleReportChange(e) {
    setReportError(null);
    const file = e.target.files?.[0];
    if (!file) return;
    readImageFile(file, ({ dataUrl, base64, type }) => {
      setReportPreviewUrl(dataUrl); setReportBase64(base64); setReportMediaType(type);
    }, setReportError);
  }

  function toggleSorun(value) {
    setSorunlar((prev) =>
      prev.includes(value) ? prev.filter((v) => v !== value) : [...prev, value]
    );
  }

  function handleSubmit(e) {
    e.preventDefault();
    if (!imageBase64) return;
    onSubmit({
      imageBase64, mediaType, previewUrl, reportBase64, reportMediaType,
      form: { cilt_tipi: ciltTipi, hassasiyet, yas_araligi: yasAraligi, cilt_sorunlari: sorunlar },
    });
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="mx-auto w-full max-w-2xl bg-white border border-slate-200 rounded-2xl p-8 shadow-sm animate-fade-up delay-200"
    >
      <FileUploadBox
        label="Yüz Fotoğrafı"
        hint="Net, önden çekilmiş bir yüz fotoğrafı yükle"
        previewUrl={previewUrl}
        onFileChange={handleFileChange}
        onCapture={handleCapture}
        fileError={fileError}
        required
      />

      <div className="mt-6">
        <div className="mb-3 flex items-center gap-2">
          <div className="h-px flex-1 bg-slate-100" />
          <span className="text-xs font-medium uppercase tracking-wide text-slate-400">Opsiyonel</span>
          <div className="h-px flex-1 bg-slate-100" />
        </div>
        <FileUploadBox
          label="Dermatoloji Raporu"
          hint="Varsa dermatoloji raporunun fotoğrafını ekle — analiz daha isabetli olur."
          previewUrl={reportPreviewUrl}
          onFileChange={handleReportChange}
          fileError={reportError}
        />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2">
        <div>
          <label className="mb-1.5 block text-sm font-semibold text-slate-700">Cilt Tipi</label>
          <select value={ciltTipi} onChange={(e) => setCiltTipi(e.target.value)} className={INPUT_CLS}>
            {CILT_TIPI_SECENEKLERI.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-1.5 block text-sm font-semibold text-slate-700">
            Yaş Aralığı <span className="text-slate-400">(opsiyonel)</span>
          </label>
          <select value={yasAraligi} onChange={(e) => setYasAraligi(e.target.value)} className={INPUT_CLS}>
            {YAS_SECENEKLERI.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="mt-5">
        <label className="mb-1.5 block text-sm font-semibold text-slate-700">
          Hassasiyet / Alerji <span className="text-slate-400">(opsiyonel)</span>
        </label>
        <input
          type="text"
          value={hassasiyet}
          onChange={(e) => setHassasiyet(e.target.value)}
          placeholder="örn. parfüme hassas, akneye eğilimli…"
          className={INPUT_CLS}
        />
      </div>

      <div className="mt-5">
        <label className="mb-2 block text-sm font-semibold text-slate-700">
          Mevcut Cilt Sorunu <span className="text-slate-400">(opsiyonel, çoklu)</span>
        </label>
        <div className="flex flex-wrap gap-2">
          {CILT_SORUNLARI.map((o) => {
            const active = sorunlar.includes(o.value);
            return (
              <button
                key={o.value}
                type="button"
                onClick={() => toggleSorun(o.value)}
                className={
                  "rounded-full px-4 py-1.5 text-sm font-medium transition-all " +
                  (active
                    ? "bg-blush-600 text-white"
                    : "bg-white text-blush-700 ring-1 ring-blush-200 hover:bg-blush-50")
                }
              >
                {o.label}
              </button>
            );
          })}
        </div>
      </div>

      <label className="mt-6 flex items-start gap-2 cursor-pointer">
        <input
          type="checkbox"
          className="mt-0.5 h-4 w-4 accent-blush-600 cursor-pointer"
          checked={consent}
          onChange={(e) => setConsent(e.target.checked)}
        />
        <span className="text-xs text-slate-500 leading-relaxed">
          Yüklediğim fotoğrafın analiz amacıyla işleneceğini ve{" "}
          <a href="/gizlilik" target="_blank" className="text-blush-600 underline">
            Gizlilik Politikası
          </a>
          'nı okuduğumu onaylıyorum.
        </span>
      </label>

      <button
        type="submit"
        disabled={!imageBase64 || warming || !consent}
        className="btn-primary mt-4 w-full py-3.5 text-base disabled:opacity-40 disabled:cursor-not-allowed"
      >
        {warming ? "Hazırlanıyor…" : "Analiz Et"}
      </button>
    </form>
  );
}
