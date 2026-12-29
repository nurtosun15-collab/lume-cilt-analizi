export default function GizlilikPage() {
  return (
    <main className="max-w-2xl mx-auto px-4 py-10 text-slate-700 space-y-6">
      <h1 className="text-2xl font-semibold text-slate-900">Gizlilik Politikası ve KVKK Aydınlatma Metni</h1>
      <p className="text-sm text-slate-500">Son güncelleme: Aralık 2024</p>

      <section>
        <h2 className="font-semibold text-slate-800 mb-2">1. Veri Sorumlusu</h2>
        <p>TenLab, kişisel verilerin işlenmesinde veri sorumlusu sıfatıyla hareket etmektedir.</p>
      </section>

      <section>
        <h2 className="font-semibold text-slate-800 mb-2">2. İşlenen Kişisel Veriler</h2>
        <p>
          Yüklediğiniz fotoğraflar yalnızca cilt tonu analizi amacıyla kullanılır. Fotoğraflar sunucularda{" "}
          <strong>kalıcı olarak saklanmaz</strong>; analiz işlemi tamamlandıktan sonra geçici dosyalar silinir.
        </p>
      </section>

      <section>
        <h2 className="font-semibold text-slate-800 mb-2">3. İşleme Amacı ve Hukuki Dayanağı</h2>
        <p>
          Verileriniz; cilt tonu analizi, renk uyum önerileri ve sanal prova hizmetlerinin sunulması amacıyla
          işlenmektedir. Hukuki dayanak: açık rıza (KVKK m. 5/1).
        </p>
      </section>

      <section>
        <h2 className="font-semibold text-slate-800 mb-2">4. Üçüncü Taraflarla Paylaşım</h2>
        <ul className="list-disc list-inside space-y-1 text-sm">
          <li>
            <strong>Cilt tonu analizi:</strong> Fotoğraf verileri, Groq API üzerindeki açık kaynak yapay zeka
            modelleriyle (Llama) işlenmektedir. Bu hizmet Groq gizlilik politikasına tabidir.
          </li>
          <li>
            <strong>Gerçekçi Prova (IDM-VTON):</strong> Fotoğraf verileri, Hugging Face altyapısında çalışan
            IDM-VTON modeline iletilir. Bu hizmet Hugging Face gizlilik politikasına tabidir.
          </li>
          <li>
            <strong>Hızlı prova ve kaş haritası:</strong> Tamamen tarayıcınızda çalışır; veriler sunucuya
            gönderilmez (MediaPipe).
          </li>
        </ul>
      </section>

      <section>
        <h2 className="font-semibold text-slate-800 mb-2">5. Haklarınız</h2>
        <p>
          KVKK'nın 11. maddesi kapsamında; verilerinize erişme, düzeltme, silme ve itiraz etme haklarına
          sahipsiniz.
        </p>
      </section>

      <section>
        <h2 className="font-semibold text-slate-800 mb-2">6. İletişim</h2>
        <p>
          Sorularınız için:{" "}
          <a href="mailto:nurtosun15@gmail.com" className="text-blush-600 underline">
            nurtosun15@gmail.com
          </a>
        </p>
      </section>

      <p className="text-xs text-slate-400">
        Bu metin, 6698 sayılı Kişisel Verilerin Korunması Kanunu (KVKK) kapsamında hazırlanmıştır.
      </p>
    </main>
  );
}
