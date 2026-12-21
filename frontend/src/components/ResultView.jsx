import ChatInterface from "./ChatInterface.jsx";

function TahminBadge() {
  return (
    <span className="ml-2 inline-flex items-center rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-700">
      tahmini
    </span>
  );
}

function ColorSwatch({ hex, size = "h-6 w-6" }) {
  if (!hex || !/^#[0-9a-fA-F]{6}$/.test(hex)) return null;
  return (
    <span
      className={`${size} inline-block flex-shrink-0 rounded-md shadow-sm ring-1 ring-slate-200/80 transition-transform duration-200 hover:scale-110`}
      style={{ backgroundColor: hex }}
      title={hex}
    />
  );
}

function Info({ label, value }) {
  return (
    <div>
      <span className="text-slate-500">{label}</span>
      <p className="font-medium text-slate-800">{value || "—"}</p>
    </div>
  );
}

function SectionTitle({ children, badge }) {
  return (
    <h3 className="mb-4 flex items-center font-display text-lg font-semibold text-slate-800">
      <span className="mr-2.5 h-5 w-1 rounded-full bg-gradient-brand" />
      {children}
      {badge}
    </h3>
  );
}

export default function ResultView({ result, previewUrl, onReset }) {
  const analiz = result?.cilt_analizi || {};
  const mevsim = result?.mevsimsel_renk_analizi || {};
  const makyaj = result?.makyaj_onerileri || [];
  const dermo = result?.dermatoloji_raporu || {};
  const bakim = result?.cilt_bakim || {};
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

  return (
    <div className="mx-auto w-full max-w-4xl space-y-6">
      {/* Başlık */}
      <div className="flex items-center justify-between animate-fade-up">
        <h2 className="font-display text-3xl font-semibold text-slate-800">
          Analiz <span className="text-gradient">Sonucun</span>
        </h2>
        <button
          onClick={onReset}
          className="rounded-full glass px-4 py-2 text-sm font-semibold text-blush-700 shadow-soft transition hover:-translate-y-0.5 hover:shadow-glow"
        >
          ↻ Yeni Analiz
        </button>
      </div>

      {/* Cilt Analizi */}
      <div className="rounded-3xl glass p-6 shadow-glow animate-fade-up delay-75 lift">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
          {previewUrl && (
            <div className="relative">
              <div className="absolute -inset-1 rounded-2xl bg-gradient-brand opacity-60 blur" />
              <img
                src={previewUrl}
                alt="Yüklenen fotoğraf"
                className="relative h-28 w-28 rounded-2xl object-cover ring-2 ring-white"
              />
            </div>
          )}
          <div className="flex-1">
            <SectionTitle>Cilt Analizi</SectionTitle>
            <div className="grid grid-cols-2 gap-x-6 gap-y-3 text-sm">
              <Info label="Ton" value={analiz.ton} />
              <Info label="Alt ton (undertone)" value={analiz.undertone} />
              <Info label="Güven" value={analiz.guven} />
              <div>
                <span className="text-slate-500">Tahmini renk</span>
                <div className="mt-1 flex items-center gap-2">
                  {validHex && <ColorSwatch hex={hex} size="h-7 w-7" />}
                  <span className="font-medium text-slate-800">{hex || "—"}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Mevsimsel Renk Analizi */}
      {mevsim.mevsim && (
        <div className="rounded-3xl glass p-6 shadow-glow animate-fade-up delay-150 lift">
          <SectionTitle>Mevsimsel Renk Analizi</SectionTitle>
          <div className="flex flex-col gap-4 sm:flex-row">
            <div className="flex-1">
              <p className="font-display text-3xl font-semibold text-gradient">{mevsim.mevsim}</p>
              {mevsim.alt_tip && (
                <p className="text-sm font-medium text-slate-600">{mevsim.alt_tip}</p>
              )}
              {mevsim.aciklama && (
                <p className="mt-2 text-sm leading-relaxed text-slate-500">{mevsim.aciklama}</p>
              )}
            </div>
            <div className="space-y-3">
              {mevsim.uyumlu_renkler?.length > 0 && (
                <div>
                  <p className="mb-1.5 text-xs font-semibold text-emerald-700">Uyumlu Renkler</p>
                  <div className="flex flex-wrap gap-1.5">
                    {mevsim.uyumlu_renkler.map((c, i) => (
                      <ColorSwatch key={i} hex={c} size="h-9 w-9" />
                    ))}
                  </div>
                </div>
              )}
              {mevsim.kacinilamasi_gereken_renkler?.length > 0 && (
                <div>
                  <p className="mb-1.5 text-xs font-semibold text-red-600">Kaçınılması Gerekenler</p>
                  <div className="flex flex-wrap gap-1.5">
                    {mevsim.kacinilamasi_gereken_renkler.map((c, i) => (
                      <ColorSwatch key={i} hex={c} size="h-9 w-9" />
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Dermatoloji Raporu */}
      {dermo.genel_deger && (
        <div className="rounded-3xl glass p-6 shadow-glow animate-fade-up delay-200 lift">
          <SectionTitle>Dermatoloji Raporu</SectionTitle>
          <div className="mb-4 flex items-center gap-3">
            <span className={`rounded-full px-3 py-1 text-sm font-semibold ${dermoRenkClass}`}>
              {dermo.genel_deger}
            </span>
            {dermo.dermatologa_git && (
              <span className="rounded-full bg-red-100 px-3 py-1 text-sm font-semibold text-red-700 animate-glow-pulse">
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

      {/* Makyaj Önerileri */}
      <section className="animate-fade-up delay-300">
        <SectionTitle>Makyaj Önerileri</SectionTitle>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {makyaj.map((item, i) => (
            <div
              key={i}
              className="rounded-2xl glass p-5 shadow-soft lift animate-fade-up"
              style={{ animationDelay: `${300 + i * 80}ms` }}
            >
              <div className="mb-1 flex items-center justify-between">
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
            </div>
          ))}
        </div>
      </section>

      {/* Cilt Bakımı */}
      <section className="animate-fade-up delay-500">
        <SectionTitle badge={ciltTipiTahmin ? <TahminBadge /> : null}>Cilt Bakımı</SectionTitle>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="rounded-2xl border border-emerald-100 bg-emerald-50/60 p-5 lift">
            <h4 className="mb-3 flex items-center gap-2 font-semibold text-emerald-700">
              <span className="text-lg">✓</span> Kullanmalı
            </h4>
            <ul className="space-y-3">
              {kullanmali.map((item, i) => (
                <li key={i}>
                  <p className="font-medium text-slate-800">{item.urun}</p>
                  {item.gerekce && <p className="text-sm text-slate-500">{item.gerekce}</p>}
                </li>
              ))}
              {kullanmali.length === 0 && <li className="text-sm text-slate-400">Öneri bulunamadı.</li>}
            </ul>
          </div>
          <div className="rounded-2xl border border-red-100 bg-red-50/60 p-5 lift">
            <h4 className="mb-3 flex items-center gap-2 font-semibold text-red-700">
              <span className="text-lg">✕</span> Kaçınmalı
            </h4>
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
      </section>

      {uyari && (
        <p className="rounded-2xl bg-amber-50/80 px-5 py-4 text-sm text-amber-800 ring-1 ring-amber-100 animate-fade-up">
          ⚠️ {uyari}
        </p>
      )}

      {/* Sohbet */}
      <div className="animate-fade-up delay-700">
        <ChatInterface skinAnalysis={result} />
      </div>
    </div>
  );
}
