export default function KullanimKosullariPage() {
  return (
    <main className="max-w-2xl mx-auto px-4 py-10 text-slate-700 space-y-6">
      <h1 className="text-2xl font-semibold text-slate-900">Kullanım Koşulları</h1>
      <p className="text-sm text-slate-500">Son güncelleme: Aralık 2024</p>

      <section>
        <h2 className="font-semibold text-slate-800 mb-2">1. Hizmet Kapsamı</h2>
        <p>
          TenLab, yapay zeka destekli cilt tonu analizi ve ürün öneri hizmeti sunar. Hizmet yalnızca
          bilgilendirme amaçlıdır; tıbbi teşhis, tedavi veya kişisel bakım reçetesi yerine geçmez.
        </p>
      </section>

      <section>
        <h2 className="font-semibold text-slate-800 mb-2">2. Kullanım Kuralları</h2>
        <ul className="list-disc list-inside space-y-1 text-sm">
          <li>Hizmet yalnızca bireysel, ticari olmayan amaçlarla kullanılabilir.</li>
          <li>Üçüncü kişilere ait fotoğraflar, bu kişilerin açık rızası olmadan yüklenemez.</li>
          <li>Sistemin kötüye kullanılması veya aşırı yük oluşturulması yasaktır.</li>
        </ul>
      </section>

      <section>
        <h2 className="font-semibold text-slate-800 mb-2">3. Sorumluluk Sınırlaması</h2>
        <p>
          TenLab, yapay zeka çıktılarının doğruluğunu garanti etmez. Analiz sonuçları tavsiye niteliğindedir;
          kullanıcı kararlarından doğan sonuçlardan TenLab sorumlu tutulamaz.
        </p>
      </section>

      <section>
        <h2 className="font-semibold text-slate-800 mb-2">4. Fikri Mülkiyet</h2>
        <p>
          TenLab markası, tasarımı ve yazılımı telif hakkıyla korunmaktadır. Kullanıcılar yüklediği
          fotoğrafların telif hakkının kendilerine ait olduğunu beyan eder.
        </p>
      </section>

      <section>
        <h2 className="font-semibold text-slate-800 mb-2">5. Değişiklikler</h2>
        <p>TenLab, kullanım koşullarını önceden haber vermeksizin değiştirme hakkını saklı tutar.</p>
      </section>
    </main>
  );
}
