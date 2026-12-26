import { useState, useEffect } from "react";
import { Routes, Route, Link, useLocation } from "react-router-dom";
import UploadForm from "./components/UploadForm.jsx";
import ResultView from "./components/ResultView.jsx";
import Loader from "./components/Loader.jsx";
import ProductsPage from "./pages/ProductsPage.jsx";
import TryOnPage from "./pages/TryOnPage.jsx";
import Logo, { LogoMark, LogoHero } from "./components/Logo.jsx";
import { analyzeImage } from "./api.js";

function Background() {
  return (
    <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-b from-blush-50/20 via-blush-50/5 to-blush-50/15" />
      <div className="absolute -left-40 -top-40 h-[42rem] w-[42rem] rounded-full bg-blush-200/30 blur-3xl" />
      <div className="absolute right-[-10rem] top-16 h-[32rem] w-[32rem] rounded-full bg-plum-200/22 blur-3xl" />
      <div className="absolute bottom-[-12rem] left-1/3 h-[34rem] w-[34rem] rounded-full bg-rose-100/28 blur-3xl" />
      <div className="absolute inset-0 opacity-[0.013]"
        style={{ backgroundImage: "radial-gradient(#c9405f 1px,transparent 1px)", backgroundSize: "36px 36px" }} />
    </div>
  );
}

function NavLink({ to, active, children }) {
  return (
    <Link
      to={to}
      className={
        "relative rounded-full px-4 py-1.5 text-sm font-semibold transition-all duration-300 " +
        (active
          ? "text-white"
          : "text-blush-700/80 hover:text-blush-700")
      }
    >
      {active && (
        <span className="absolute inset-0 -z-10 rounded-full bg-gradient-brand bg-[length:180%_180%] shadow-glow animate-gradient-shift" />
      )}
      {children}
    </Link>
  );
}

function NavBar() {
  const { pathname } = useLocation();
  return (
    <nav className="sticky top-4 z-30 mx-auto mb-10 flex max-w-5xl items-center justify-between rounded-full glass px-4 py-2.5 shadow-glow animate-fade-up">
      <Link to="/" className="transition-transform duration-300 hover:scale-[1.03]">
        <Logo size={38} />
      </Link>
      <div className="flex items-center gap-1">
        <NavLink to="/" active={pathname === "/"}>Analiz</NavLink>
        <NavLink to="/urunler" active={pathname === "/urunler"}>Karşılaştırma</NavLink>
        <NavLink to="/prova" active={pathname === "/prova"}>Prova</NavLink>
      </div>
    </nav>
  );
}

const FEATURES = [
  { label: "Renk Paleti" },
  { label: "Mevsimsel Tip" },
  { label: "Makyaj Önerileri" },
  { label: "Saç Rengi" },
  { label: "Bakım Rutini" },
];

function Hero() {
  return (
    <header className="mx-auto mb-14 max-w-3xl">
      {/* Badge */}
      <div className="mb-8 flex justify-center animate-fade-up">
        <span className="inline-flex items-center gap-2 rounded-full border border-blush-200/80 bg-white/70 px-4 py-1.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-blush-600 shadow-sm backdrop-blur-sm">
          <span className="h-1.5 w-1.5 rounded-full bg-blush-400" />
          Yapay Zekâ Destekli Kişisel Ten &amp; Renk Analizi
        </span>
      </div>

      {/* Logo mark */}
      <div className="mb-8 flex justify-center animate-fade-up">
        <LogoHero size={68} />
      </div>

      {/* Headline */}
      <div className="text-center animate-fade-up delay-75">
        <h1 className="font-display text-5xl font-bold leading-[1.08] tracking-tight text-slate-900 sm:text-6xl">
          Tenini tanı,
        </h1>
        <h1 className="font-display text-5xl font-bold leading-[1.08] tracking-tight sm:text-6xl">
          <span className="text-gradient">rengini keşfet</span>.
        </h1>
      </div>

      {/* Subtitle */}
      <p className="mx-auto mt-6 max-w-md text-center text-[15px] leading-relaxed text-slate-500 animate-fade-up delay-150">
        Bir fotoğraf yeterli — yapay zekâ ile sana özel mevsimsel tip,
        ten tonu analizi ve kişisel makyaj önerileri saniyeler içinde hazır.
      </p>

      {/* Feature pills */}
      <div className="mt-7 flex flex-wrap justify-center gap-2 animate-fade-up delay-200">
        {FEATURES.map((f) => (
          <span
            key={f.label}
            className="rounded-full border border-slate-100 bg-white/60 px-3.5 py-1 text-xs font-medium text-slate-500 shadow-sm backdrop-blur-sm"
          >
            {f.label}
          </span>
        ))}
      </div>
    </header>
  );
}

function AnalysisPage() {
  const [status, setStatus] = useState("idle");
  const [result, setResult] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [errorMsg, setErrorMsg] = useState(null);
  const [backendReady, setBackendReady] = useState(false);

  useEffect(() => {
    (window.__backendReady || Promise.resolve(true)).then(() => setBackendReady(true));
  }, []);

  async function handleAnalyze({ imageBase64, mediaType, previewUrl, reportBase64, reportMediaType, form }) {
    setPreviewUrl(previewUrl);
    setStatus("loading");
    setErrorMsg(null);
    try {
      // Backend henüz hazır değilse bekle
      await (window.__backendReady || Promise.resolve(true));
      const data = await analyzeImage({ imageBase64, mediaType, form, reportBase64, reportMediaType });
      setResult(data);
      setStatus("result");
      try {
        localStorage.setItem("skin_analysis", JSON.stringify(data));
      } catch (_) {}
    } catch (err) {
      const msg = err.message || "";
      if (/429|rate.?limit|too.?many|yoğunluk|groq|openai|api.?key|çağrısı başarısız/i.test(msg)) {
        setErrorMsg("Şu an yoğunluk var, lütfen 1 dakika sonra tekrar dene.");
      } else {
        setErrorMsg(msg || "Bir hata oluştu.");
      }
      setStatus("error");
    }
  }

  function handleReset() {
    setStatus("idle");
    setResult(null);
    setErrorMsg(null);
    setPreviewUrl(null);
  }

  return (
    <main>
      {status === "idle" && (
        <div className="animate-fade-in">
          <Hero />
          {!backendReady && (
            <p className="mb-4 text-center text-xs text-slate-400 animate-pulse">
              Sunucu hazırlanıyor, ilk açılış 30 saniye kadar sürebilir…
            </p>
          )}
          <UploadForm onSubmit={handleAnalyze} disabled={!backendReady} />
        </div>
      )}
      {status === "loading" && <Loader />}
      {status === "result" && (
        <ResultView result={result} previewUrl={previewUrl} onReset={handleReset} />
      )}
      {status === "error" && (
        <div className="mx-auto max-w-md rounded-3xl glass p-8 text-center shadow-glow animate-scale-in">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-blush-50 text-4xl">
            😕
          </div>
          <h2 className="mb-2 text-lg font-semibold text-slate-800">Bir şeyler ters gitti</h2>
          <p className="mb-6 text-sm text-slate-500">{errorMsg}</p>
          <button
            onClick={handleReset}
            className="btn-shine rounded-2xl px-6 py-3 font-semibold shadow-glow transition hover:shadow-glow-lg"
          >
            Tekrar Dene
          </button>
        </div>
      )}
    </main>
  );
}

export default function App() {
  const { pathname } = useLocation();
  return (
    <div className="min-h-screen px-4 pb-16 pt-4 sm:pt-6">
      <Background />
      <NavBar />
      {/* key → sayfa değişiminde yumuşak geçiş */}
      <div key={pathname} className="animate-fade-in">
        <Routes>
          <Route path="/" element={<AnalysisPage />} />
          <Route path="/urunler" element={<ProductsPage />} />
          <Route path="/prova" element={<TryOnPage />} />
        </Routes>
      </div>
      <footer className="mt-20 flex flex-col items-center gap-2 text-center">
        <LogoMark size={26} className="opacity-70" />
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
