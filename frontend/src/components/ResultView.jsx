import ChatInterface from "./ChatInterface.jsx";

/* ─── Hex → Türkçe renk adı doğrulayıcı ──────────────────────────────────── */
function hexToHsl(hex) {
  let r = parseInt(hex.slice(1, 3), 16) / 255;
  let g = parseInt(hex.slice(3, 5), 16) / 255;
  let b = parseInt(hex.slice(5, 7), 16) / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h = 0, s = 0;
  const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r: h = ((g - b) / d + (g < b ? 6 : 0)) / 6; break;
      case g: h = ((b - r) / d + 2) / 6; break;
      case b: h = ((r - g) / d + 4) / 6; break;
    }
  }
  return { h: h * 360, s, l };
}

function hexToTurkishName(hex) {
  if (!hex || !/^#[0-9a-fA-F]{6}$/.test(hex)) return null;
  const { h, s, l } = hexToHsl(hex);
  if (l < 0.08) return "Siyah";
  if (l > 0.93 && s < 0.15) return "Beyaz";
  if (l > 0.82 && s < 0.15) return "Kırık Beyaz";
  if (s < 0.10) {
    if (l < 0.25) return "Çok Koyu Gri";
    if (l < 0.4)  return "Koyu Gri";
    if (l < 0.6)  return "Gri";
    if (l < 0.78) return "Açık Gri";
    return "Çok Açık Gri";
  }
  // chromatic
  const prefix = l < 0.28 ? "Koyu " : l > 0.72 ? "Açık " : "";
  if (h < 15 || h >= 345) {
    if (l < 0.3 && s > 0.4) return "Bordo";
    if (s > 0.5 && l > 0.4) return "Mercan Kırmızısı";
    return prefix + "Kırmızı";
  }
  if (h < 30) {
    if (s < 0.4 && l > 0.6) return "Şeftali";
    return prefix + "Turuncu";
  }
  if (h < 48) return prefix + (s < 0.5 ? "Hardal" : "Turuncu Sarı");
  if (h < 65) return prefix + "Sarı";
  if (h < 80) return prefix + (s < 0.4 ? "Haki" : "Sarı Yeşil");
  if (h < 150) {
    if (s < 0.3 && l < 0.5) return "Zeytin Yeşili";
    if (l > 0.65 && s < 0.4) return "Nane Yeşili";
    return prefix + "Yeşil";
  }
  if (h < 175) return prefix + "Turkuaz";
  if (h < 195) return prefix + "Teal";
  if (h < 220) {
    if (l < 0.3) return "Lacivert";
    return prefix + "Mavi";
  }
  if (h < 245) {
    if (l < 0.3) return "Lacivert";
    return prefix + "Mavi";
  }
  if (h < 265) return prefix + (l < 0.4 ? "Koyu Mor" : "Mor");
  if (h < 285) return prefix + (l > 0.65 ? "Leylak" : "Mor");
  if (h < 310) {
    if (l > 0.7) return "Lavanta";
    return prefix + "Pembe Mor";
  }
  if (h < 330) {
    if (l > 0.75 && s < 0.5) return "Pudra Pembe";
    if (l > 0.55) return "Pembe";
    if (s > 0.5) return "Fuşya";
    return "Gül Kurusu";
  }
  if (h < 345) {
    if (l > 0.7 && s < 0.5) return "Pudra Pembe";
    if (s > 0.6) return "Fuşya";
    return prefix + "Pembe";
  }
  return prefix + "Pembe";
}

function validateColorName(isim, hex) {
  if (!isim || !hex) return isim;
  // If name contains foreign/technical words, replace with hex-based name
  const suspicious = /gloster|briko|ecru|ekru|bayan beji|papatya|orkide|orchid|mauve|nude|beige|blush|lilac|taupe|fawn|dusk|mist|slate|sand|toast|chai|latte/i;
  if (suspicious.test(isim)) {
    const derived = hexToTurkishName(hex);
    return derived || isim;
  }
  return isim;
}

function TahminBadge() {
  return (
    <span className="ml-2 inline-flex items-center rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-700">
      tahmini
    </span>
  );
}

function BuyLinks({ query }) {
  if (!query) return null;
  const q = encodeURIComponent(query);
  return (
    <div className="mt-1.5 flex gap-1 flex-wrap">
      {[
        { label: "Trendyol", href: `https://www.trendyol.com/sr?q=${q}` },
        { label: "Gratis",   href: `https://www.gratis.com/search?q=${q}` },
        { label: "Watsons",  href: `https://www.watsons.com.tr/arama?q=${q}` },
      ].map(({ label, href }) => (
        <a key={label} href={href} target="_blank" rel="noopener noreferrer"
          className="rounded-md bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-500 ring-1 ring-slate-100 hover:bg-blush-50 hover:text-blush-600 transition"
        >{label}</a>
      ))}
    </div>
  );
}

function ColorSwatch({ hex, isim, size = "h-8 w-8" }) {
  if (!hex || !/^#[0-9a-fA-F]{6}$/.test(hex)) return null;
  const displayName = validateColorName(isim, hex) || hexToTurkishName(hex);
  return (
    <div className="flex flex-col items-center gap-1">
      <span
        className={`${size} inline-block flex-shrink-0 rounded-lg shadow-sm ring-1 ring-slate-200/80 transition-transform duration-200 hover:scale-110 cursor-default`}
        style={{ backgroundColor: hex }}
        title={`${displayName || ""} ${hex}`}
      />
      {displayName && (
        <span className="text-center text-[10px] leading-tight text-slate-500 max-w-[56px]">{displayName}</span>
      )}
    </div>
  );
}

function Info({ label, value }) {
  return (
    <div>
      <span className="text-xs text-slate-400 uppercase tracking-wide">{label}</span>
      <p className="font-medium text-slate-800 mt-0.5">{value || "—"}</p>
    </div>
  );
}

function SectionTitle({ children, badge }) {
  return (
    <h3 className="mb-4 flex items-center font-display text-lg font-semibold text-slate-800">
      <span className="mr-2.5 h-5 w-1 rounded-full bg-blush-600" />
      {children}
      {badge}
    </h3>
  );
}

function Tag({ children, color = "blush" }) {
  const cls = {
    blush: "bg-blush-50 text-blush-700",
    emerald: "bg-emerald-50 text-emerald-700",
    amber: "bg-amber-50 text-amber-700",
    plum: "bg-purple-50 text-purple-700",
  }[color] || "bg-slate-100 text-slate-700";
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${cls}`}>
      {children}
    </span>
  );
}

export default function ResultView({ result, previewUrl, onReset }) {
  const analiz = result?.cilt_analizi || {};
  const mevsim = result?.mevsimsel_renk_analizi || {};
  const makyaj = result?.makyaj_onerileri || [];
  const dermo = result?.dermatoloji_raporu || {};
  const bakim = result?.cilt_bakim || {};
  const sac = result?.sac_rengi_onerisi || {};
  const kullanmali = bakim?.kullanmali || [];
  const kacinmali = bakim?.kacinmali || [];
  const tahminAlanlari = result?.tahmin_edilen_alanlar || [];
  const uyari = result?.uyari;

  const hex = analiz?.hex_tahmini;
  const validHex = typeof hex === "string" && /^#[0-9a-fA-F]{6}$/.test(hex);
  const ciltTipiTahmin = tahminAlanlari.includes("cilt_tipi");

  const dermoRenkClass =
    dermo.genel_deger === "iyi"
      ? "bg-emerald-100 text-emerald-700"
      : dermo.genel_deger === "dikkat gerektirir"
      ? "bg-red-100 text-red-700"
      : "bg-amber-100 text-amber-700";

  // Renk listesini normalize et — eski format string[], yeni format {hex, isim}[]
  function normalizeColors(arr) {
    if (!Array.isArray(arr)) return [];
    return arr.map((c) =>
      typeof c === "string" ? { hex: c, isim: null } : c
    );
  }

  const uyumluRenkler = normalizeColors(mevsim.uyumlu_renkler);
  const kacinilacakRenkler = normalizeColors(mevsim.kacinilamasi_gereken_renkler);
  const enIyiNotral = mevsim.en_iyi_notral
    ? (typeof mevsim.en_iyi_notral === "string"
        ? { hex: mevsim.en_iyi_notral, isim: null }
        : mevsim.en_iyi_notral)
    : null;

  return (
    <div className="mx-auto w-full max-w-4xl space-y-6">
      {/* Başlık */}
      <div className="flex items-center justify-between animate-fade-up">
        <h2 className="font-display text-3xl font-semibold text-slate-800">
          İşte <span className="text-blush-600">Cildin</span>
        </h2>
        <button
          onClick={onReset}
          className="btn-secondary text-sm"
        >
          Yeni Analiz
        </button>
      </div>

      {/* Cilt Analizi */}
      <div className="card p-6 shadow-sm animate-fade-up delay-75">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-start">
          {previewUrl && (
            <div className="relative flex-shrink-0">
              <img
                src={previewUrl}
                alt="Yüklenen fotoğraf"
                className="h-28 w-28 rounded-xl object-cover ring-1 ring-slate-200"
              />
            </div>
          )}
          <div className="flex-1">
            <SectionTitle>Cilt Analizi</SectionTitle>
            <div className="grid grid-cols-2 gap-x-6 gap-y-4 text-sm sm:grid-cols-3">
              <Info label="Ton" value={analiz.ton} />
              <Info label="Alt ton (undertone)" value={analiz.undertone} />
              <Info label="Güven" value={analiz.guven} />
              <div>
                <span className="text-xs text-slate-400 uppercase tracking-wide">Tahmini renk</span>
                <div className="mt-1.5 flex items-center gap-2">
                  {validHex && (
                    <span
                      className="h-7 w-7 rounded-lg shadow-sm ring-1 ring-slate-200"
                      style={{ backgroundColor: hex }}
                    />
                  )}
                  <span className="font-medium text-slate-800">{hex || "—"}</span>
                </div>
              </div>
              {analiz.karakter && (
                <div className="col-span-2">
                  <Info label="Cilt karakteri" value={analiz.karakter} />
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Mevsimsel Renk Analizi */}
      {mevsim.mevsim && (
        <div className="card p-6 shadow-sm animate-fade-up delay-150">
          <SectionTitle>Mevsimsel Renk Analizi</SectionTitle>
          <div className="mb-4">
            <p className="font-display text-3xl font-semibold text-blush-600">{mevsim.mevsim}</p>
            {mevsim.alt_tip && (
              <p className="text-sm font-medium text-slate-600 mt-0.5">{mevsim.alt_tip}</p>
            )}
            {mevsim.aciklama && (
              <p className="mt-2 text-sm leading-relaxed text-slate-500">{mevsim.aciklama}</p>
            )}
            {mevsim.kisisel_renk_hikayesi && (
              <p className="mt-2 text-sm italic leading-relaxed text-blush-600">
                "{mevsim.kisisel_renk_hikayesi}"
              </p>
            )}
          </div>

          {/* Palet */}
          <div className="space-y-5">
            {uyumluRenkler.length > 0 && (
              <div>
                <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-emerald-700">
                  Uyumlu Renkler ({uyumluRenkler.length})
                </p>
                <div className="flex flex-wrap gap-3">
                  {uyumluRenkler.map((c, i) => (
                    <ColorSwatch key={i} hex={c.hex} isim={c.isim} size="h-10 w-10" />
                  ))}
                </div>
              </div>
            )}

            {kacinilacakRenkler.length > 0 && (
              <div>
                <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-red-600">
                  Kaçınılması Gerekenler ({kacinilacakRenkler.length})
                </p>
                <div className="flex flex-wrap gap-3">
                  {kacinilacakRenkler.map((c, i) => (
                    <ColorSwatch key={i} hex={c.hex} isim={c.isim} size="h-10 w-10" />
                  ))}
                </div>
              </div>
            )}

            {enIyiNotral && (
              <div className="flex items-center gap-3">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">En İyi Nötr</p>
                <ColorSwatch hex={enIyiNotral.hex} isim={enIyiNotral.isim} size="h-8 w-8" />
              </div>
            )}
          </div>

          {/* Takı & Kıyafet */}
          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
            {mevsim.taki_onerisi && (
              <div className="rounded-2xl bg-amber-50/60 p-4 ring-1 ring-amber-100">
                <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-amber-700">Takı Önerisi</p>
                <p className="font-semibold text-slate-800 capitalize">{mevsim.taki_onerisi}</p>
                {mevsim.taki_gerekce && (
                  <p className="mt-1 text-sm text-slate-500">{mevsim.taki_gerekce}</p>
                )}
              </div>
            )}
            {mevsim.kiyafet_tarz_onerisi && (
              <div className="rounded-2xl bg-purple-50/60 p-4 ring-1 ring-purple-100">
                <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-purple-700">Kıyafet & Stil</p>
                <p className="text-sm text-slate-700">{mevsim.kiyafet_tarz_onerisi}</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Saç Rengi Önerisi */}
      {(sac.onerilen_tonlar?.length > 0 || sac.aciklama) && (
        <div className="card p-6 shadow-sm animate-fade-up delay-200">
          <SectionTitle>Saç Rengi Önerisi</SectionTitle>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {sac.onerilen_tonlar?.length > 0 && (
              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-emerald-700">Yakışacaklar</p>
                <div className="flex flex-wrap gap-2">
                  {sac.onerilen_tonlar.map((t, i) => (
                    <Tag key={i} color="emerald">{t}</Tag>
                  ))}
                </div>
              </div>
            )}
            {sac.kacinilacak_tonlar?.length > 0 && (
              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-red-600">Kaçınılacaklar</p>
                <div className="flex flex-wrap gap-2">
                  {sac.kacinilacak_tonlar.map((t, i) => (
                    <span key={i} className="inline-flex items-center rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-medium text-red-700">
                      {t}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
          {sac.aciklama && (
            <p className="mt-3 text-sm leading-relaxed text-slate-500">{sac.aciklama}</p>
          )}
        </div>
      )}

      {/* Makyaj Önerileri */}
      <section className="animate-fade-up delay-300">
        <SectionTitle>Makyaj Önerileri</SectionTitle>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {makyaj.map((item, i) => (
            <div
              key={i}
              className="card p-5 shadow-sm animate-fade-up"
              style={{ animationDelay: `${300 + i * 60}ms` }}
            >
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wide text-blush-500">
                  {item.kategori}
                </span>
                {item.ton && (
                  <span className="rounded-full bg-blush-50 px-2.5 py-0.5 text-xs font-medium text-blush-700">
                    {item.ton}
                  </span>
                )}
              </div>
              <p className="font-semibold text-slate-800">{item.oneri}</p>
              {item.gerekce && <p className="mt-1.5 text-sm text-slate-500">{item.gerekce}</p>}
              <BuyLinks query={[item.kategori, item.oneri].filter(Boolean).join(" ")} />
            </div>
          ))}
        </div>
      </section>

      {/* Dermatoloji Raporu */}
      {dermo.genel_deger && (
        <div className="card p-6 shadow-sm animate-fade-up delay-400">
          <SectionTitle>Dermatoloji Raporu</SectionTitle>
          <div className="mb-4 flex items-center gap-3">
            <span className={`rounded-full px-3 py-1 text-sm font-semibold ${dermoRenkClass}`}>
              {dermo.genel_deger}
            </span>
            {dermo.dermatologa_git && (
              <span className="rounded-full bg-red-100 px-3 py-1 text-sm font-semibold text-red-700">
                Dermatologa Gidilmesi Öneriliyor
              </span>
            )}
          </div>
          <div className="mb-4 grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
            {dermo.nem_seviyesi && <Info label="Nem Seviyesi" value={dermo.nem_seviyesi} />}
            {dermo.gozenek_yapisi && <Info label="Gözenek Yapısı" value={dermo.gozenek_yapisi} />}
            {dermo.pigmentasyon && <Info label="Pigmentasyon" value={dermo.pigmentasyon} />}
            {dermo.iltihap_belirtileri && <Info label="İltihap Belirtileri" value={dermo.iltihap_belirtileri} />}
            {dermo.gunes_hasari && <Info label="Güneş Hasarı" value={dermo.gunes_hasari} />}
          </div>
          {dermo.oneriler?.length > 0 && (
            <div>
              <p className="mb-2 text-sm font-semibold text-slate-700">Öneriler</p>
              <ul className="space-y-1">
                {dermo.oneriler.map((o, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm text-slate-600">
                    <span className="mt-0.5 text-blush-400">•</span>
                    {o}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {/* Cilt Bakımı */}
      <section className="animate-fade-up delay-500">
        <SectionTitle badge={ciltTipiTahmin ? <TahminBadge /> : null}>Cilt Bakımı</SectionTitle>

        {/* Rutin */}
        {(bakim.sabah_rutini?.length > 0 || bakim.aksam_rutini?.length > 0) && (
          <div className="mb-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            {bakim.sabah_rutini?.length > 0 && (
              <div className="rounded-2xl border border-amber-100 bg-amber-50/50 p-4">
                <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-amber-700">Sabah Rutini</h4>
                <ol className="space-y-1">
                  {bakim.sabah_rutini.map((s, i) => (
                    <li key={i} className="flex gap-2 text-sm text-slate-600">
                      <span className="font-semibold text-amber-500">{i + 1}.</span>
                      {s}
                    </li>
                  ))}
                </ol>
              </div>
            )}
            {bakim.aksam_rutini?.length > 0 && (
              <div className="rounded-2xl border border-indigo-100 bg-indigo-50/50 p-4">
                <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-indigo-700">Akşam Rutini</h4>
                <ol className="space-y-1">
                  {bakim.aksam_rutini.map((s, i) => (
                    <li key={i} className="flex gap-2 text-sm text-slate-600">
                      <span className="font-semibold text-indigo-400">{i + 1}.</span>
                      {s}
                    </li>
                  ))}
                </ol>
              </div>
            )}
          </div>
        )}

        {/* Kullanmalı / Kaçınmalı */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="rounded-2xl border border-emerald-100 bg-emerald-50/60 p-5 lift">
            <h4 className="mb-3 font-semibold text-emerald-700">Kullanmalı</h4>
            <ul className="space-y-3">
              {kullanmali.map((item, i) => (
                <li key={i}>
                  <p className="font-medium text-slate-800">{item.urun}</p>
                  {item.gerekce && <p className="text-sm text-slate-500">{item.gerekce}</p>}
                  <BuyLinks query={item.urun} />
                </li>
              ))}
              {kullanmali.length === 0 && <li className="text-sm text-slate-400">Öneri bulunamadı.</li>}
            </ul>
          </div>
          <div className="rounded-2xl border border-red-100 bg-red-50/60 p-5 lift">
            <h4 className="mb-3 font-semibold text-red-700">Kaçınmalı</h4>
            <ul className="space-y-3">
              {kacinmali.map((item, i) => (
                <li key={i}>
                  <p className="font-medium text-slate-800">{item.urun}</p>
                  {item.gerekce && <p className="text-sm text-slate-500">{item.gerekce}</p>}
                </li>
              ))}
              {kacinmali.length === 0 && <li className="text-sm text-slate-400">Öneri bulunamadı.</li>}
            </ul>
          </div>
        </div>

        {bakim.haftalik_bakim && (
          <p className="mt-3 rounded-2xl bg-slate-50 px-4 py-3 text-sm text-slate-600 ring-1 ring-slate-100">
            <span className="font-semibold">Haftalık: </span>{bakim.haftalik_bakim}
          </p>
        )}
      </section>

      {uyari && (
        <p className="rounded-xl bg-amber-50 px-5 py-4 text-sm text-amber-800 ring-1 ring-amber-100 animate-fade-up">
          {uyari}
        </p>
      )}

      {/* Sohbet */}
      <div className="animate-fade-up delay-700">
        <ChatInterface skinAnalysis={result} />
      </div>

      {/* Tıbbi uyarı */}
      <p className="text-xs text-slate-400 text-center leading-relaxed animate-fade-up">
        Bu analiz tıbbi teşhis veya tedavi yerine geçmez. Cilt sorunları için bir dermatoloğa danışılması önerilir.
      </p>
    </div>
  );
}
