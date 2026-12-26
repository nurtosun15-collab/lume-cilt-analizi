import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Droplets, Pipette, Leaf } from "lucide-react";
import allProducts from "../data/products.json";
import { compareProducts } from "../api.js";
import Loader from "../components/Loader.jsx";

const MAKEUP_CAT_LIST = [
  { value: "ruj",         label: "Ruj" },
  { value: "fondoten",    label: "Fondöten" },
  { value: "allik",       label: "Allık" },
  { value: "goz_fari",    label: "Göz Farı" },
  { value: "maskara",     label: "Maskara" },
  { value: "kapatici",    label: "Kapatıcı" },
  { value: "aydinlatici", label: "Aydınlatıcı" },
];

const SKINCARE_CAT_LIST = [
  { value: "temizleyici", label: "Temizleyici" },
  { value: "serum",       label: "Serum" },
  { value: "nemlendirici",label: "Nemlendirici" },
];

const SKINCARE_CATS = new Set(["temizleyici", "serum", "nemlendirici"]);

const SKINCARE_ICONS = {
  temizleyici: Droplets,
  serum:       Pipette,
  nemlendirici: Leaf,
};

function ScoreBadge({ score }) {
  const cls =
    score >= 8 ? "bg-emerald-100 text-emerald-700" :
    score >= 6 ? "bg-amber-100 text-amber-700" :
                 "bg-red-100 text-red-700";
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-sm font-bold ${cls}`}>
      {score}/10
    </span>
  );
}

function HexSwatch({ hex, size = 20 }) {
  return (
    <span
      className="inline-block flex-shrink-0 rounded ring-1 ring-slate-200/80"
      style={{ width: size, height: size, backgroundColor: hex }}
    />
  );
}

function ProductCard({ product, selected, onToggle, disabled, index }) {
  const isSelected = selected.some((p) => p.id === product.id);
  const canSelect  = !isSelected && selected.length >= 3;
  const [imgFailed, setImgFailed] = useState(false);
  const [yorumExpanded, setYorumExpanded] = useState(false);
  const SkincareIcon = SKINCARE_ICONS[product.kategori];

  return (
    <div
      onClick={() => !disabled && !canSelect && onToggle(product)}
      style={{ animationDelay: `${index * 40}ms` }}
      className={
        "relative cursor-pointer select-none rounded-xl border-2 p-3 transition-all duration-200 animate-fade-up " +
        (isSelected
          ? "border-blush-500 bg-blush-50"
          : canSelect
          ? "cursor-not-allowed border-slate-100 bg-white opacity-50"
          : "border-slate-200 bg-white hover:border-blush-300")
      }
    >
      {isSelected && (
        <span className="absolute right-2 top-2 flex h-5 w-5 items-center justify-center rounded-full bg-blush-600 text-xs font-bold text-white">
          {selected.findIndex((p) => p.id === product.id) + 1}
        </span>
      )}

      <div className="mx-auto mb-2 flex h-20 w-20 items-center justify-center rounded-lg overflow-hidden bg-white ring-1 ring-slate-100">
        {product.gorsel && !imgFailed ? (
          <img
            src={product.gorsel}
            alt={product.isim}
            className="h-full w-full object-contain p-1"
            onError={() => setImgFailed(true)}
          />
        ) : SKINCARE_CATS.has(product.kategori) ? (
          <span className="flex h-14 w-14 items-center justify-center rounded-xl bg-slate-50 ring-1 ring-slate-100">
            {SkincareIcon && <SkincareIcon className="h-6 w-6 text-slate-400" strokeWidth={1.5} />}
          </span>
        ) : (
          <span
            className="h-14 w-14 rounded-full ring-2 ring-white shadow-soft"
            style={{ backgroundColor: product.hex }}
          />
        )}
      </div>

      <div className="mb-1 flex items-center gap-1.5">
        {!SKINCARE_CATS.has(product.kategori) && <HexSwatch hex={product.hex} size={14} />}
        <span lang="en" className="text-[10px] font-semibold uppercase tracking-wide text-blush-500 truncate">
          {product.marka}
        </span>
      </div>
      <p className="text-xs font-semibold leading-snug text-slate-800 line-clamp-2">{product.isim}</p>
      {SKINCARE_CATS.has(product.kategori) ? (
        product.cilt_tipi_uyum && (
          <p className="mt-0.5 text-[11px] text-slate-500 truncate">
            {Array.isArray(product.cilt_tipi_uyum) ? product.cilt_tipi_uyum.join(", ") : product.cilt_tipi_uyum}
          </p>
        )
      ) : (
        <p className="mt-0.5 text-[11px] text-slate-500 truncate">{product.renk_adi}</p>
      )}
      <span className="mt-1.5 inline-block rounded-full bg-slate-100 px-2 py-0.5 text-[10px] text-slate-500">
        {product.finish}
      </span>
      {SKINCARE_CATS.has(product.kategori) && product.icerik_ozeti && (
        <p className="mt-1.5 text-[10px] font-medium text-slate-500 line-clamp-1">
          {product.icerik_ozeti}
        </p>
      )}
      {product.yorum && (
        <div className="mt-2">
          <p className={`text-[10px] leading-relaxed text-blush-600 italic ${yorumExpanded ? "" : "line-clamp-2"}`}>
            "{product.yorum}"
          </p>
          {product.yorum.length > 80 && (
            <button
              onClick={(e) => { e.stopPropagation(); setYorumExpanded((v) => !v); }}
              className="mt-0.5 text-[10px] font-semibold text-blush-400 hover:text-blush-600 transition"
            >
              {yorumExpanded ? "Kapat" : "Devamı"}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

function createSwatchDataUrl(product) {
  const cv = document.createElement("canvas");
  cv.width = 300; cv.height = 300;
  const ctx = cv.getContext("2d");
  ctx.fillStyle = "white";
  ctx.fillRect(0, 0, 300, 300);
  const hex = product.hex || "#cccccc";
  if (product.kategori === "ruj") {
    ctx.fillStyle = hex;
    ctx.beginPath();
    ctx.ellipse(150, 155, 110, 68, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "white";
    ctx.beginPath();
    ctx.moveTo(118, 102);
    ctx.quadraticCurveTo(150, 118, 182, 102);
    ctx.closePath();
    ctx.fill();
  } else if (product.kategori === "allik") {
    const grad = ctx.createRadialGradient(150, 150, 0, 150, 150, 120);
    grad.addColorStop(0, hex);
    grad.addColorStop(0.6, hex + "AA");
    grad.addColorStop(1, hex + "00");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(150, 150, 120, 0, Math.PI * 2);
    ctx.fill();
  } else if (product.kategori === "goz_fari") {
    ctx.fillStyle = hex;
    ctx.beginPath();
    ctx.moveTo(50, 150);
    ctx.quadraticCurveTo(150, 72, 250, 150);
    ctx.quadraticCurveTo(150, 210, 50, 150);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.fillStyle = hex;
    const r = 30, m = 20, s = 260;
    ctx.beginPath();
    ctx.moveTo(m + r, m);
    ctx.lineTo(s - r, m);
    ctx.arcTo(s, m, s, m + r, r);
    ctx.lineTo(s, s - r);
    ctx.arcTo(s, s, s - r, s, r);
    ctx.lineTo(m + r, s);
    ctx.arcTo(m, s, m, s - r, r);
    ctx.lineTo(m, m + r);
    ctx.arcTo(m, m, m + r, m, r);
    ctx.closePath();
    ctx.fill();
  }
  return cv.toDataURL("image/png");
}

function ComparisonResult({ result, products, navigate }) {
  if (!result?.karsilastirma) return null;
  const enUygun = result.karsilastirma.find((k) => k.urun_id === result.en_uygun);

  return (
    <div className="mt-8 space-y-6">
      {enUygun && (
        <div className="card border-blush-200 p-5 animate-scale-in">
          <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-blush-500">
            En Uygun Ürün
          </p>
          <p className="font-display text-xl font-semibold text-slate-800">
            {enUygun.marka} — {enUygun.urun_adi}
          </p>
          <p className="mt-1 text-sm text-slate-600">{result.en_uygun_aciklama}</p>
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {result.karsilastirma.map((k, idx) => {
          const prod = products.find((p) => p.id === k.urun_id);
          const isWinner = k.urun_id === result.en_uygun;
          return (
            <div
              key={k.urun_id}
              style={{ animationDelay: `${idx * 90}ms` }}
              className={
                "card p-5 shadow-sm animate-fade-up " +
                (isWinner ? "border-blush-400" : "")
              }
            >
              {isWinner && (
                <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-blush-500">
                  En Uygun
                </div>
              )}
              {prod && (
                <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center">
                  {prod.gorsel ? (
                    <img src={prod.gorsel} alt={prod.isim} className="h-14 w-14 object-contain"
                      onError={(e) => { e.target.style.display = "none"; }} />
                  ) : (
                    <span className="h-10 w-10 rounded-full ring-2 ring-white shadow-soft"
                      style={{ backgroundColor: prod.hex }} />
                  )}
                </div>
              )}
              <div className="mb-2 flex items-center justify-between gap-2">
                <p className="text-sm font-bold text-slate-800">{k.marka}</p>
                <ScoreBadge score={k.uygunluk_skoru} />
              </div>
              <p className="mb-3 text-xs text-slate-600">{k.urun_adi}</p>

              <div className="space-y-2 text-xs">
                {k.cilt_uyumu && (
                  <p className="text-slate-600"><span className="font-semibold">Cilt uyumu:</span> {k.cilt_uyumu}</p>
                )}
                {k.undertone_uyumu && (
                  <p className="text-slate-600"><span className="font-semibold">Undertone:</span> {k.undertone_uyumu}</p>
                )}
              </div>

              {k.artilari?.length > 0 && (
                <div className="mt-3">
                  <p className="mb-1 text-xs font-semibold text-emerald-700">Artıları</p>
                  <ul className="space-y-0.5">
                    {k.artilari.map((a, i) => (
                      <li key={i} className="flex gap-1 text-xs text-slate-600">
                        <span className="flex-shrink-0 text-emerald-500">+</span> {a}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {k.eksileri?.length > 0 && (
                <div className="mt-2">
                  <p className="mb-1 text-xs font-semibold text-red-600">Eksileri</p>
                  <ul className="space-y-0.5">
                    {k.eksileri.map((e, i) => (
                      <li key={i} className="flex gap-1 text-xs text-slate-600">
                        <span className="flex-shrink-0 text-red-400">−</span> {e}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {k.kullanim_onerisi && (
                <p className="mt-3 text-xs italic text-slate-500">{k.kullanim_onerisi}</p>
              )}

              {prod && (
                <button
                  onClick={() => {
                    const dataUrl = createSwatchDataUrl(prod);
                    sessionStorage.setItem("prova_product_url", dataUrl);
                    sessionStorage.setItem("prova_product_name", `${prod.marka} ${prod.isim} · ${prod.renk_adi}`);
                    navigate("/prova");
                  }}
                  className="mt-3 w-full rounded-lg border border-blush-200 bg-blush-50 py-2 text-xs font-semibold text-blush-600 transition hover:bg-blush-100"
                >
                  Üzerimde Dene
                </button>
              )}
            </div>
          );
        })}
      </div>

      {result.genel_tavsiye && (
        <p className="rounded-xl bg-amber-50 px-5 py-4 text-sm text-amber-800 ring-1 ring-amber-100">
          {result.genel_tavsiye}
        </p>
      )}
    </div>
  );
}

export default function ProductsPage() {
  const navigate = useNavigate();
  const [kategori,     setKategori]     = useState("ruj");
  const [mainTab,      setMainTab]      = useState("makyaj");
  const [selected,     setSelected]     = useState([]);
  const [loading,      setLoading]      = useState(false);
  const [compResult,   setCompResult]   = useState(null);
  const [error,        setError]        = useState(null);
  const [skinAnalysis, setSkinAnalysis] = useState(null);
  const tabsRef = useRef(null);

  const activeCatList = mainTab === "makyaj" ? MAKEUP_CAT_LIST : SKINCARE_CAT_LIST;
  const filtered = allProducts.filter((p) => p.kategori === kategori);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("skin_analysis");
      if (saved) setSkinAnalysis(JSON.parse(saved));
    } catch (_) {}
  }, []);

  function toggleProduct(product) {
    setSelected((prev) => {
      if (prev.some((p) => p.id === product.id)) return prev.filter((p) => p.id !== product.id);
      if (prev.length >= 3) return prev;
      return [...prev, product];
    });
    setCompResult(null);
    setError(null);
  }

  async function handleCompare() {
    if (selected.length < 2) return;
    setLoading(true);
    setError(null);
    setCompResult(null);
    try {
      const result = await compareProducts({ products: selected, skinAnalysis: skinAnalysis || {} });
      setCompResult(result);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-5xl px-1 py-2">
      <div className="mb-8 animate-fade-up">
        <h1 className="font-display text-4xl font-semibold text-slate-800">
          Ürün <span className="text-blush-600">Karşılaştırma</span>
        </h1>
        <p className="mt-2 text-slate-500">
          2 veya 3 ürün seç, cilt analizine göre hangisinin sana daha uygun olduğunu öğren.
        </p>
        {skinAnalysis ? (
          <p className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-600 ring-1 ring-emerald-100">
            Cilt analizin bağlı — karşılaştırma kişiselleştirilecek
          </p>
        ) : (
          <p className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-xs font-medium text-amber-600 ring-1 ring-amber-100">
            Cilt analizi bulunamadı — önce Analiz sayfasından analiz yaptırman önerilir
          </p>
        )}
      </div>

      {/* Ana sekmeler */}
      <div className="mb-3 flex gap-2 animate-fade-up delay-75">
        {[{ key: "makyaj", label: "Makyaj" }, { key: "cilt", label: "Cilt Bakım" }].map(({ key, label }) => (
          <button
            key={key}
            onClick={() => {
              setMainTab(key);
              const firstCat = key === "makyaj" ? MAKEUP_CAT_LIST[0].value : SKINCARE_CAT_LIST[0].value;
              setKategori(firstCat);
              setSelected([]);
              setCompResult(null);
            }}
            className={
              "rounded-full px-5 py-2 text-sm font-semibold transition-all " +
              (mainTab === key
                ? "bg-blush-600 text-white"
                : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-blush-50")
            }
          >
            {label}
          </button>
        ))}
      </div>

      {/* Alt kategoriler */}
      <div ref={tabsRef} className="mb-6 flex flex-wrap gap-2 animate-fade-up delay-100">
        {activeCatList.map((k) => (
          <button
            key={k.value}
            onClick={() => { setKategori(k.value); setSelected([]); setCompResult(null); }}
            className={
              "rounded-full px-4 py-1.5 text-sm font-medium transition-all " +
              (kategori === k.value
                ? "bg-blush-500 text-white"
                : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-blush-50 hover:text-blush-700")
            }
          >
            {k.label}
          </button>
        ))}
      </div>

      <p className="mb-3 text-xs text-slate-400 animate-fade-up delay-100">
        {filtered.length} ürün listeleniyor
      </p>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
        {filtered.map((p, i) => (
          <ProductCard
            key={p.id}
            product={p}
            selected={selected}
            onToggle={toggleProduct}
            disabled={loading}
            index={i}
          />
        ))}
      </div>

      {/* Seçim özeti + Karşılaştır */}
      {selected.length > 0 && (
        <div className="mt-6 flex flex-col items-start gap-4 bg-white border border-slate-200 rounded-xl p-5 shadow-sm animate-scale-in sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-semibold text-slate-800">{selected.length} ürün seçildi</p>
            <p className="text-sm text-slate-500">{selected.map((p) => p.renk_adi || p.isim).join(", ")}</p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => { setSelected([]); setCompResult(null); }}
              className="btn-secondary text-sm"
            >
              Temizle
            </button>
            <button
              onClick={handleCompare}
              disabled={selected.length < 2 || loading}
              className="btn-primary text-sm disabled:opacity-50"
            >
              Karşılaştır
            </button>
          </div>
        </div>
      )}

      {loading && <div className="mt-6"><Loader /></div>}

      {error && (
        <div className="mt-6 card bg-red-50 border-red-100 p-5 text-sm text-red-700 animate-fade-up">
          {error}
        </div>
      )}

      {compResult && <ComparisonResult result={compResult} products={selected} navigate={navigate} />}

      <p className="mt-10 text-center text-[11px] text-slate-400">
        Ürün görselleri:{" "}
        <a href="https://world.openbeautyfacts.org" target="_blank" rel="noopener noreferrer"
          className="underline hover:text-blush-500">Open Beauty Facts</a>{" "}
        (CC BY-SA)
      </p>
    </div>
  );
}
