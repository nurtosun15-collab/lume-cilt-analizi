import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import allProducts from "../data/products.json";
import { getFavorites, toggleFavorite, getLastAnalysis } from "../utils/storage.js";

function HexSwatch({ hex, size = 20 }) {
  return (
    <span
      className="inline-block flex-shrink-0 rounded ring-1 ring-slate-200/80"
      style={{ width: size, height: size, backgroundColor: hex }}
    />
  );
}

export default function KayitlilarimPage() {
  const navigate = useNavigate();
  const [favIds, setFavIds] = useState(getFavorites);
  const [analysis, setAnalysis] = useState(getLastAnalysis);

  useEffect(() => {
    setFavIds(getFavorites());
    setAnalysis(getLastAnalysis());
  }, []);

  const favProducts = allProducts.filter((p) => favIds.includes(p.id));

  function handleRemoveFav(id) {
    toggleFavorite(id);
    setFavIds(getFavorites());
  }

  const skinTon = analysis?.cilt_analizi?.ton || analysis?.cilt_tonu;
  const mevsim = analysis?.mevsimsel_renk_analizi?.alt_tip || analysis?.mevsimsel_renk_analizi?.mevsim;
  const uyumluRenkler = analysis?.mevsimsel_renk_analizi?.uyumlu_renkler?.slice(0, 6) || [];

  return (
    <div className="mx-auto max-w-2xl px-1 py-2">
      <div className="mb-8 animate-fade-up">
        <h1 className="font-display text-4xl font-semibold text-slate-800">
          Kayıtlılarım
        </h1>
        <p className="mt-2 text-slate-500">Favoriye aldığın ürünler ve son cilt analizi sonuçlarına buradan ulaşabilirsin.</p>
      </div>

      {/* Son analiz özeti */}
      {analysis ? (
        <div className="mb-8 card p-5 animate-fade-up delay-75">
          <div className="mb-3 flex items-center justify-between gap-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-blush-500">Son Cilt Analizi</p>
            <button
              onClick={() => navigate("/")}
              className="text-xs font-semibold text-blush-600 hover:text-blush-700 transition"
            >
              Yeniden Analiz Et
            </button>
          </div>
          <div className="flex flex-wrap gap-3 text-sm text-slate-700">
            {skinTon && (
              <span className="rounded-full bg-slate-100 px-3 py-1 text-xs">{skinTon}</span>
            )}
            {mevsim && (
              <span className="rounded-full bg-blush-50 px-3 py-1 text-xs text-blush-700">{mevsim}</span>
            )}
          </div>
          {uyumluRenkler.length > 0 && (
            <div className="mt-3">
              <p className="mb-2 text-xs text-slate-400">Önerilen renkler</p>
              <div className="flex flex-wrap gap-2">
                {uyumluRenkler.map((r) => (
                  <div key={r.isim} className="flex items-center gap-1.5 rounded-full bg-white px-2 py-1 ring-1 ring-slate-100">
                    <HexSwatch hex={r.hex} size={12} />
                    <span className="text-[11px] text-slate-600">{r.isim}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
          <button
            onClick={() => navigate("/urunler")}
            className="mt-4 btn-primary text-xs px-4 py-2"
          >
            Ürünlere Git
          </button>
        </div>
      ) : (
        <div className="mb-8 card p-5 text-center animate-fade-up delay-75">
          <p className="text-sm text-slate-500 mb-3">Henüz cilt analizi yapılmamış.</p>
          <button onClick={() => navigate("/")} className="btn-primary text-xs px-4 py-2">
            Analiz Yaptır
          </button>
        </div>
      )}

      {/* Favori ürünler */}
      <div className="animate-fade-up delay-100">
        <p className="mb-3 text-sm font-semibold text-slate-700">
          Favori Ürünler{" "}
          <span className="ml-1 rounded-full bg-blush-50 px-2 py-0.5 text-xs font-normal text-blush-600">
            {favProducts.length}
          </span>
        </p>

        {favProducts.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 bg-white p-8 text-center">
            <p className="text-sm text-slate-400">Henüz favori ürün eklemedin.</p>
            <p className="mt-1 text-xs text-slate-400">Ürün kartlarındaki ♡ simgesine tıklayarak favorine ekleyebilirsin.</p>
            <button onClick={() => navigate("/urunler")} className="mt-4 btn-secondary text-xs px-4 py-2">
              Ürünlere Git
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {favProducts.map((product) => (
              <div key={product.id} className="rounded-xl border border-slate-200 bg-white p-3 animate-fade-up">
                <div className="mb-2 flex items-start justify-between gap-1">
                  <span lang="en" className="text-[10px] font-semibold uppercase tracking-wide text-blush-500 truncate">
                    {product.marka}
                  </span>
                  <button
                    onClick={() => handleRemoveFav(product.id)}
                    title="Favorilerden çıkar"
                    className="flex-shrink-0 text-sm text-blush-500 hover:text-blush-700 transition"
                  >
                    ♥
                  </button>
                </div>
                <p className="text-xs font-semibold leading-snug text-slate-800 line-clamp-2 mb-1">{product.isim}</p>
                {product.renk_adi && (
                  <div className="flex items-center gap-1.5">
                    {product.hex && <HexSwatch hex={product.hex} size={12} />}
                    <span className="text-[11px] text-slate-500">{product.renk_adi}</span>
                  </div>
                )}
                <div className="mt-2 flex gap-1 flex-wrap">
                  {[
                    { label: "Trendyol", href: `https://www.trendyol.com/sr?q=${encodeURIComponent(`${product.marka} ${product.isim}`)}` },
                    { label: "Gratis", href: `https://www.gratis.com/search?q=${encodeURIComponent(`${product.marka} ${product.isim}`)}` },
                    { label: "Watsons", href: `https://www.watsons.com.tr/arama?q=${encodeURIComponent(`${product.marka} ${product.isim}`)}` },
                  ].map(({ label, href }) => (
                    <a key={label} href={href} target="_blank" rel="noopener noreferrer"
                      className="flex-1 rounded-lg bg-slate-50 py-1 text-center text-[10px] font-semibold text-slate-600 ring-1 ring-slate-100 hover:bg-blush-50 hover:text-blush-600 transition min-w-[52px]"
                    >{label}</a>
                  ))}
                  <button
                    onClick={() => {
                      const dataUrl = (() => {
                        const cv = document.createElement("canvas");
                        cv.width = 300; cv.height = 300;
                        const ctx = cv.getContext("2d");
                        ctx.fillStyle = product.hex || "#cccccc";
                        ctx.beginPath();
                        ctx.arc(150, 150, 120, 0, Math.PI * 2);
                        ctx.fill();
                        return cv.toDataURL("image/png");
                      })();
                      sessionStorage.setItem("prova_product_url", dataUrl);
                      sessionStorage.setItem("prova_product_name", `${product.marka} ${product.isim}`);
                      navigate("/prova");
                    }}
                    className="flex-1 rounded-lg bg-blush-50 py-1 text-center text-[10px] font-semibold text-blush-600 ring-1 ring-blush-100 hover:bg-blush-100 transition"
                  >
                    Dene
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
