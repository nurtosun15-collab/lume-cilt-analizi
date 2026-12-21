import { useState } from "react";
import { Routes, Route, Link, useLocation } from "react-router-dom";
import UploadForm from "./components/UploadForm.jsx";
import ResultView from "./components/ResultView.jsx";
import Loader from "./components/Loader.jsx";
import ProductsPage from "./pages/ProductsPage.jsx";
import Logo, { LogoMark } from "./components/Logo.jsx";
import { analyzeImage } from "./api.js";

/* Sayfanın arkasında süzülen yumuşak degrade "blob"lar — derinlik ve hareket katar. */
function Background() {
  return (
    <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div className="absolute -left-24 -top-24 h-[28rem] w-[28rem] rounded-full bg-blush-300/40 blur-3xl animate-blob" />
      <div className="absolute right-[-6rem] top-10 h-[24rem] w-[24rem] rounded-full bg-plum-300/40 blur-3xl animate-blob [animation-delay:4s]" />
      <div className="absolute bottom-[-8rem] left-1/3 h-[26rem] w-[26rem] rounded-full bg-gold-200/50 blur-3xl animate-blob [animation-delay:8s]" />
      {/* ince doku */}
      <div
        className="absolute inset-0 opacity-[0.025]"
        style={{
          backgroundImage:
            "radial-gradient(#723d7c 1px, transparent 1px)",
          backgroundSize: "22px 22px",
        }}
      />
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
      </div>
    </nav>
  );
}

function Hero() {
  return (
    <header className="mx-auto mb-10 max-w-3xl text-center">
      <div className="mb-5 inline-flex items-center gap-2 rounded-full glass-soft px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.18em] text-blush-600 animate-fade-up">
        <span className="h-1.5 w-1.5 animate-glow-pulse rounded-full bg-blush-500" />
        Yapay Zeka Destekli Kişisel Cilt Analizi
      </div>
      <h1 className="font-display text-4xl font-semibold leading-tight text-slate-800 animate-fade-up delay-75 sm:text-5xl">
        Cildini bul, <span className="text-gradient">kendini keşfet</span>.
      </h1>
      <p className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-slate-500 animate-fade-up delay-150">
        Bir fotoğraf yükle — sana özel renk paleti, mevsimsel tip analizi, makyaj
        önerileri, saç rengi rehberi ve kişisel bakım rutini saniyeler içinde hazır.
      </p>
    </header>
  );
}

function AnalysisPage() {
  const [status, setStatus] = useState("idle");
  const [result, setResult] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [errorMsg, setErrorMsg] = useState(null);
  const [backendReady, setBackendReady] = useState(false);

  useState(() => {
    (window.__backendReady || Promise.resolve(true)).then(() => setBackendReady(true));
  });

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
      setErrorMsg(err.message);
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
              Sunucu hazırlanıyor, lütfen bekleyin…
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
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-blush-50 text-4xl animate-floaty">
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
        </Routes>
      </div>
      <footer className="mt-20 flex flex-col items-center gap-2 text-center">
        <LogoMark size={26} className="opacity-70" />
        <p className="text-xs text-slate-400">
          Cildimi Bul · Tıbbi teşhis amacı taşımaz · Uzman görüşünün yerini tutmaz.
        </p>
      </footer>
    </div>
  );
}
