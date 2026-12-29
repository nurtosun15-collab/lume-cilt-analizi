import { useState, useEffect, Component } from "react";
import { Routes, Route, Link, useLocation } from "react-router-dom";
import UploadForm from "./components/UploadForm.jsx";
import ResultView from "./components/ResultView.jsx";
import Loader from "./components/Loader.jsx";
import ProductsPage from "./pages/ProductsPage.jsx";
import TryOnPage from "./pages/TryOnPage.jsx";
import KayitlilarimPage from "./pages/KayitlilarimPage.jsx";
import GizlilikPage from "./pages/GizlilikPage.jsx";
import KullanimKosullariPage from "./pages/KullanimKosullariPage.jsx";
import BrowMapOverlay from "./components/BrowMapOverlay.jsx";
import Logo, { LogoMark } from "./components/Logo.jsx";
import { analyzeImage } from "./api.js";
import { AlertTriangle } from "lucide-react";

function NavBar() {
  const { pathname } = useLocation();
  const links = [
    { to: "/",             label: "Analiz" },
    { to: "/urunler",      label: "Karşılaştırma" },
    { to: "/prova",        label: "Prova" },
    { to: "/kayitlilarim", label: "Kayıtlılarım" },
  ];
  return (
    <nav className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-slate-100 animate-fade-up">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-3">
        <Link to="/">
          <Logo size={34} />
        </Link>
        <div className="flex items-center gap-4 overflow-x-auto">
          {links.map(({ to, label }) => (
            <Link
              key={to}
              to={to}
              className={`whitespace-nowrap text-sm font-medium transition-colors ${
                pathname === to
                  ? "text-blush-600"
                  : "text-slate-500 hover:text-slate-900"
              }`}
            >
              {label}
            </Link>
          ))}
        </div>
      </div>
    </nav>
  );
}

function Hero() {
  return (
    <header className="mx-auto mb-14 max-w-3xl px-2 animate-fade-up">
      <h1 className="font-display text-5xl font-bold leading-[1.1] tracking-tight text-slate-900 sm:text-6xl">
        Tenini tanı,<br />
        <span className="text-blush-600">rengini keşfet.</span>
      </h1>
      <p className="mt-5 max-w-sm text-[15px] leading-relaxed text-slate-500">
        TenLab, tek bir fotoğraftan ten tonunu ve mevsimsel renk tipini belirler;
        sana uygun makyaj ve bakım önerileri sunar.
      </p>
    </header>
  );
}

function ConsentBanner({ onAccept }) {
  const [checked, setChecked] = useState(false);
  return (
    <div className="mx-auto max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-sm animate-scale-in">
      <h2 className="mb-3 text-base font-semibold text-slate-800">Fotoğraf İzni</h2>
      <p className="text-sm text-slate-600 leading-relaxed mb-4">
        Yüklediğiniz fotoğraf yalnızca cilt tonu analizi amacıyla işlenecektir. Fotoğraf sunucularımızda
        kalıcı olarak saklanmaz; analiz tamamlandıktan sonra geçici kopya silinir. Analiz, Groq API
        üzerindeki açık kaynak yapay zeka modelleriyle (Llama) gerçekleştirilmektedir.
      </p>
      <label className="flex items-start gap-3 cursor-pointer mb-5">
        <input
          type="checkbox"
          checked={checked}
          onChange={(e) => setChecked(e.target.checked)}
          className="mt-0.5 h-4 w-4 rounded border-slate-300 accent-blush-500 cursor-pointer flex-shrink-0"
        />
        <span className="text-sm text-slate-600">
          Fotoğrafımın yukarıda belirtilen koşullar kapsamında işlenmesine onay veriyorum ve{" "}
          <Link to="/gizlilik" className="text-blush-600 underline">Gizlilik Politikası</Link>'nı okudum.
        </span>
      </label>
      <button
        onClick={onAccept}
        disabled={!checked}
        className="btn-primary w-full disabled:opacity-40"
      >
        Devam Et
      </button>
    </div>
  );
}

function AnalysisPage() {
  const [status,     setStatus]     = useState("idle");
  const [result,     setResult]     = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [errorMsg,   setErrorMsg]   = useState(null);
  const [warmingMsg, setWarmingMsg] = useState(null);
  const [backendReady, setBackendReady] = useState(false);
  const [warming,    setWarming]    = useState(false);
  const [consented,  setConsented]  = useState(() => {
    try { return !!sessionStorage.getItem("photo_consent"); } catch { return false; }
  });

  useEffect(() => {
    (window.__backendReady || Promise.resolve(true)).then(() => setBackendReady(true));
  }, []);

  async function handleAnalyze({ imageBase64, mediaType, previewUrl: pUrl, reportBase64, reportMediaType, form }) {
    setPreviewUrl(pUrl);
    setErrorMsg(null);
    setWarmingMsg(null);
    if (!backendReady) {
      setWarming(true);
      await (window.__backendReady || Promise.resolve(true));
      setWarming(false);
      setBackendReady(true);
    }
    setStatus("loading");
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const data = await analyzeImage({ imageBase64, mediaType, form, reportBase64, reportMediaType });
        setResult(data);
        setStatus("result");
        setWarmingMsg(null);
        try { localStorage.setItem("skin_analysis", JSON.stringify(data)); } catch (_) {}
        return;
      } catch (err) {
        const msg = err.message || "";
        const isConnErr = /uzun sürdü|bağlanılamadı|timeout/i.test(msg);
        if (isConnErr && attempt < 2) {
          setWarmingMsg("Sunucu hazırlanıyor, birkaç saniye sürebilir…");
          await new Promise(r => setTimeout(r, 8000));
          setWarmingMsg(null);
          continue;
        }
        if (/günlük|limit.*doldu|limit.*ulaş|quota/i.test(msg)) {
          setErrorMsg("Bugünkü ücretsiz analiz hakkı doldu, yarın tekrar dene.");
        } else if (/429|rate.?limit|too.?many|yoğunluk|groq|openai|api.?key|çağrısı başarısız/i.test(msg)) {
          setErrorMsg("Şu an yoğunluk var, lütfen 1 dakika sonra tekrar dene.");
        } else if (/json|parse|base64|geçersiz yanıt|sunucudan geçersiz/i.test(msg)) {
          setErrorMsg("Analiz şu an tamamlanamadı. Lütfen birkaç saniye sonra tekrar dene.");
        } else {
          setErrorMsg(msg || "Analiz şu an tamamlanamadı. Lütfen birkaç saniye sonra tekrar dene.");
        }
        setStatus("error");
        setWarmingMsg(null);
        return;
      }
    }
  }

  function handleReset() {
    setStatus("idle");
    setResult(null);
    setErrorMsg(null);
    setPreviewUrl(null);
  }

  function handleConsent() {
    try { sessionStorage.setItem("photo_consent", "1"); } catch {}
    setConsented(true);
  }

  return (
    <main>
      {status === "idle" && !consented && (
        <div className="animate-fade-in">
          <Hero />
          <div className="mt-2">
            <ConsentBanner onAccept={handleConsent} />
          </div>
        </div>
      )}
      {status === "idle" && consented && (
        <div className="animate-fade-in">
          <Hero />
          <UploadForm onSubmit={handleAnalyze} warming={warming} />
        </div>
      )}
      {status === "loading" && (
        <>
          <Loader />
          {warmingMsg && (
            <div className="mx-auto mt-4 max-w-md rounded-xl bg-amber-50 border border-amber-100 px-4 py-3 text-sm text-amber-700 text-center animate-fade-up">
              {warmingMsg}
            </div>
          )}
        </>
      )}
      {status === "result" && (
        <>
          <ResultView result={result} previewUrl={previewUrl} onReset={handleReset} />
          <div className="mx-auto max-w-2xl px-2 mt-2">
            <BrowMapOverlay selfieUrl={previewUrl} />
          </div>
        </>
      )}
      {status === "error" && (
        <div className="mx-auto max-w-md bg-white border border-slate-200 rounded-2xl p-8 text-center shadow-sm animate-scale-in">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-red-50">
            <AlertTriangle className="h-6 w-6 text-red-500" strokeWidth={1.5} />
          </div>
          <h2 className="mb-2 text-lg font-semibold text-slate-800">Bir şeyler ters gitti</h2>
          <p className="mb-6 text-sm text-slate-500">{errorMsg}</p>
          <button onClick={handleReset} className="btn-primary w-full">
            Tekrar Dene
          </button>
        </div>
      )}
    </main>
  );
}

class TryOnErrorBoundary extends Component {
  constructor(props) { super(props); this.state = { hasError: false }; }
  static getDerivedStateFromError() { return { hasError: true }; }
  componentDidCatch(error, info) { console.error("Prova yüklenemedi:", error, info?.componentStack?.split("\n")[1]?.trim()); }
  render() {
    if (this.state.hasError) {
      return (
        <div className="mx-auto max-w-md bg-white border border-slate-200 rounded-2xl p-8 text-center shadow-sm animate-scale-in">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-amber-50">
            <AlertTriangle className="h-6 w-6 text-amber-500" strokeWidth={1.5} />
          </div>
          <h2 className="mb-2 text-lg font-semibold text-slate-800">Prova bu cihazda yüklenemedi</h2>
          <p className="mb-6 text-sm text-slate-500">
            Tarayıcı WebGL veya MediaPipe model yüklemesini desteklemeyebilir. Farklı bir tarayıcıyla dene.
          </p>
          <button
            onClick={() => { this.setState({ hasError: false }); window.location.reload(); }}
            className="btn-primary w-full"
          >
            Yenile
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  const { pathname } = useLocation();
  return (
    <div className="min-h-screen px-4 pb-16 pt-0">
      <NavBar />
      <div className="pt-10">
        <div key={pathname} className="animate-fade-in">
          <Routes>
            <Route path="/"                     element={<AnalysisPage />} />
            <Route path="/urunler"              element={<ProductsPage />} />
            <Route path="/prova"                element={<TryOnErrorBoundary><TryOnPage /></TryOnErrorBoundary>} />
            <Route path="/kayitlilarim"         element={<KayitlilarimPage />} />
            <Route path="/gizlilik"             element={<GizlilikPage />} />
            <Route path="/kvkk"                 element={<GizlilikPage />} />
            <Route path="/privacy"              element={<GizlilikPage />} />
            <Route path="/kullanim-kosullari"   element={<KullanimKosullariPage />} />
          </Routes>
        </div>
      </div>
      <footer className="mt-20 flex flex-col items-center gap-3 text-center border-t border-slate-100 pt-8">
        <LogoMark size={24} className="opacity-40" />
        <div className="flex justify-center gap-5 flex-wrap text-xs text-slate-400">
          <Link to="/gizlilik" className="hover:text-blush-500 transition-colors">Gizlilik ve KVKK</Link>
          <Link to="/kullanim-kosullari" className="hover:text-blush-500 transition-colors">Kullanım Koşulları</Link>
        </div>
        <p className="text-xs text-slate-400">
          TenLab ·{" "}
          <a
            href="https://www.linkedin.com/in/esma-tosun-610881257/"
            target="_blank"
            rel="noopener noreferrer"
            className="underline underline-offset-2 hover:text-blush-500 transition-colors"
          >
            Esma Tosun
          </a>
          {" "}tarafından bitirme projesi olarak geliştirildi · Tıbbi teşhis amacı taşımaz
        </p>
      </footer>
    </div>
  );
}
