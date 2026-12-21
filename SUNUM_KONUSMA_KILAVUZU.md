# 🎤 Sunum Konuşma Kılavuzu + Terim Sözlüğü

> **Bu dosya ne işe yarar?** Sunumdaki 21 slaydın her biri için: *ne gösterdiğini*, *ne
> söyleyeceğini* (ezber değil, kendi cümlelerine çevirebileceğin bir taslak) ve *o slaytta geçen
> teknik kelimelerin sade açıklamasını* içerir. En sonda da tüm terimlerin **A–Z sözlüğü** var.
>
> **Nasıl çalış?** 1) Önce bir kez baştan sona oku. 2) Sözlükteki terimleri bir-iki kez gözden
> geçir. 3) "NE SÖYLE" kısımlarını sesli prova et. Hepsini ezberlemene gerek yok — fikri anla,
> kendi cümlelerinle anlat. Aynı metinler sunum dosyasının **"Notlar"** bölümüne de gömüldü;
> sunum yaparken ekranın altında göreceksin.
>
> **Altın kural:** Terimleri "bilen biri gibi" değil, "anlamış biri gibi" anlat. Bir terimi
> söyledikten sonra **bir benzetmeyle** ya da **"yani..."** diye sade karşılığını ekle. Jüri bunu
> sever.

---

## 🔑 En Önemli 6 Fikir (Önce Bunlar Otursun)

Sunumun tamamı şu 6 fikrin etrafında dönüyor. Bunları kavrarsan gerisi kolay:

1. **Üç katmanlı yapı:** Arayüz (React) → Sunucu (Flask) → Yapay zekâ (Claude). Restoran gibi:
   **garson → mutfak → şef**.
2. **Gizli anahtar sunucuda durur:** Yapay zekâya erişim parayla çalışan gizli bir anahtar ister;
   bunu tarayıcıya koysaydık herkes çalardı. O yüzden anahtar sadece sunucuda.
3. **Ton ≠ Tip:** Cildin **rengi (ton)** fotoğraftan okunur → yapay zekâya bıraktık. Cildin
   **davranışı (tip: yağlı/kuru)** fotoğraftan okunamaz → kullanıcıya sorduk. Bu ayrım projeyi
   *bilimsel olarak savunulabilir* yapar.
4. **Çok-kipli (multimodal) yapay zekâ:** Kullandığımız model hem **görseli** hem **metni** aynı
   anda anlıyor. Biz model eğitmedik; hazır modeli **doğru entegre ettik**.
5. **Yapılandırılmış (JSON) çıktı:** Yapay zekâdan düz yazı değil, sabit formatta veri istedik ki
   arayüz onu güvenle gösterebilsin.
6. **Şeffaflık + etik:** Tahmin edilen bilgiler "tahmini" diye işaretlenir; tıbbi teşhis iddiası
   yoktur, kalıcı bir uyarı vardır.

---

# 📑 Slayt Slayt Anlatım

---

## Slayt 1 — Kapak / Başlık

**🖥️ Ne gösteriyor:** Proje adı, senin ve danışmanın adı, "React + Flask + Claude API • 3 katmanlı
mimari" alt başlığı.

**🗣️ Ne söyle:**
> "Merhaba, ben Esma Tosun. Bitirme projem, yapay zekâ destekli bir **cilt tonu ve renk analizi**
> uygulaması. Kısaca: kullanıcı yüzünün fotoğrafını yüklüyor, yapay zekâ cildini analiz edip ona
> hangi renklerin yakıştığını, hangi makyaj ve bakım ürünlerinin uygun olduğunu söylüyor. Bunu üç
> parçalı bir yazılım mimarisiyle yaptım; birazdan hepsini göstereceğim."

**📖 Geçen terimler:**
- **Mimari:** Yazılımın parçalarının nasıl bölündüğü ve birbiriyle nasıl konuştuğunun planı. (Bir
  binanın kat planı gibi.)
- **React / Flask / Claude:** Sırasıyla arayüzü, sunucuyu ve yapay zekâyı kurduğumuz üç ana araç
  (detayları Slayt 5–6'da).

---

## Slayt 2 — Gündem (Sunum İçeriği)

**🖥️ Ne gösteriyor:** Sunumun 3 bölümü: 1) Tasarım, 2) Uygulama, 3) Değerlendirme.

**🗣️ Ne söyle:**
> "Sunumu üç bölümde anlatacağım. Önce **tasarım**: hangi problemi çözdüğüm ve sistemi nasıl
> kurguladığım. Sonra **uygulama**: canlı demo ve yapay zekâ tarafı. En sonda da **değerlendirme**:
> testler, sınırlılıklar ve gelecek planları."

**📖 Geçen terimler:** (Bu slaytta yeni teknik terim yok; sadece yol haritası.)

---

## Slayt 3 — Neden Bu Proje? (Problem ve Motivasyon)

**🖥️ Ne gösteriyor:** Problemler (danışmanlığa erişim zor, insanlar alt tonunu bilmez, ton/tip
karışır) ve amaç.

**🗣️ Ne söyle:**
> "İnsanların çoğu kendi **cilt tonunu**, özellikle de **alt tonunu** bilmez; bu yüzden yanlış
> fondöten ya da ruj seçer. Üstelik cildin **rengini** (ton) ve **davranışını** (tip — yağlı/kuru)
> sık sık karıştırırlar. Profesyonel danışmanlık ise pahalı ve herkese ulaşmıyor. Amacım, bu
> uzmanlığı yapay zekâ ile herkesin erişebileceği, sadece bir fotoğraf ve birkaç soru isteyen bir
> uygulamaya dönüştürmekti."

**📖 Geçen terimler:**
- **Cilt tonu:** Cildin rengi — açık / orta / koyu.
- **Alt ton (undertone):** Cildin alttan yansıttığı sıcaklık: **sıcak** (sarı/altın), **soğuk**
  (pembe/mavi) ya da **nötr**. Doğru renk seçiminin asıl anahtarı budur.
- **Cilt tipi:** Cildin nasıl *davrandığı* — yağlı / kuru / karma / normal. (Renk değil!)

---

## Slayt 4 — Çözüm Yaklaşımı: Ton vs. Tip

**🖥️ Ne gösteriyor:** En kritik tasarım kararı. Cilt TONU fotoğraftan (yapay zekâ), cilt TİPİ
formdan (kullanıcı) alınır.

**🗣️ Ne söyle:**
> "Burada projenin en önemli tasarım kararı var. Cildin iki ayrı özelliğini, iki ayrı kaynaktan
> alıyorum. **Rengi (ton)** bir fotoğraftan okunabilir; bunu yapay zekânın görüntü analizine
> bıraktım. Ama **tipi (yağlı/kuru)** fizyolojik bir şeydir — cildin yağ ve nem dengesiyle ilgili,
> fotoğrafa bakarak güvenilir biçimde anlaşılamaz; bu yüzden onu kullanıcıya formla soruyorum. Bu
> ayrım, sonuçları bilimsel olarak savunulabilir kılıyor."

**📖 Geçen terimler:**
- **Hex (tahmini):** Bir rengin dijital kodu, örn. `#C68642`. Ekranda küçük renk karesi (swatch)
  olarak gösterilir.
- **Vision (görüntü analizi):** Yapay zekânın metnin yanında **görseli de** anlayabilmesi.
- **Fizyolojik:** Vücudun işleyişiyle ilgili (sebum/yağ üretimi, nem gibi) — dış görünüşten
  okunamayan özellik.

---

## Slayt 5 — Sistem Mimarisi (3 Katman)

**🖥️ Ne gösteriyor:** Üç katman — Sunum (React), Uygulama (Flask), Yapay Zekâ (Claude) — ve "neden
aracı sunucu?" açıklaması.

**🗣️ Ne söyle:**
> "Sistemi üç katmana ayırdım. **Sunum katmanı**, kullanıcının gördüğü web arayüzü — React ile
> yaptım. **Uygulama katmanı**, arkadaki sunucu — Flask; bu katman gizli anahtarı saklıyor ve gelen
> veriyi düzenliyor. **Yapay zekâ katmanı** ise asıl analizi yapan Claude. Neden araya bir sunucu
> koydum? Çünkü tarayıcı doğrudan yapay zekâya bağlansaydı, gizli **API anahtarı** tarayıcıda açığa
> çıkardı ve herkes çalabilirdi. Aracı sunucu sayesinde anahtar yalnızca sunucudaki gizli `.env`
> dosyasında durur."

**📖 Geçen terimler:**
- **Katman:** Yazılımı görevlerine göre bölmek. Her katman tek bir işten sorumlu — karışıklık azalır.
- **Frontend (ön yüz):** Kullanıcının gördüğü, tıkladığı arayüz. (Restoranda **garson**.)
- **Backend (arka yüz / sunucu):** Arkada çalışan, görünmeyen kısım; veriyi işler, anahtarı saklar.
  (Restoranda **mutfak**.)
- **Proxy / aracı sunucu:** İki tarafın arasına girip mesajları taşıyan ara katman. Burada tarayıcı
  ile yapay zekânın arasındaki güvenli köprü.
- **API anahtarı (API key):** Yapay zekâ servisine girişi açan, parayla çalışan gizli şifre.
- **`.env` dosyası:** Gizli ayarların (anahtar gibi) tutulduğu, koda gömülmeyen dosya.
- **REST API / uç nokta (endpoint):** Sunucunun dışarıya açtığı "kapılar". Her kapı belirli bir iş
  yapar: `/api/analyze` (analiz), `/api/chat` (sohbet), `/api/compare` (karşılaştırma),
  `/api/health` (çalışıyor mu kontrolü).
- **JSON:** Programların birbirine veri yollarken kullandığı düzenli, etiketli metin formatı.

---

## Slayt 6 — Teknoloji Yığını

**🖥️ Ne gösteriyor:** Katman–Teknoloji–Gerekçe tablosu (React, Tailwind, Flask, flask-cors/dotenv,
Claude Haiku, anthropic SDK).

**🗣️ Ne söyle:**
> "Hangi teknolojiyi neden seçtiğimi özetleyen tablo bu. Arayüzü **React** ile yazdım; karmaşık
> ekranı küçük, yönetilebilir parçalara böldüğü için. Stili **Tailwind** ile hızlı ve tutarlı
> yaptım. Sunucuyu **Python ve Flask** ile kurdum; hafif bir aracı katman için ideal. Yapay zekâ
> tarafında **Claude'un Haiku modelini** seçtim çünkü görseli anlıyor, hızlı ve ekonomik. Claude'a
> bağlanmak için de resmî **Anthropic kütüphanesini** kullandım."

**📖 Geçen terimler:**
- **React 18:** Arayüzü "bileşen" denen küçük parçalardan kuran popüler bir araç.
- **Bileşen (component):** Arayüzün tekrar tekrar kullanılan bir parçası (buton, kart gibi).
- **SPA (tek sayfa uygulaması):** Sayfa her tıklamada baştan yüklenmez; içerik anında değişir, akıcı
  hissettirir.
- **React Router:** Tek uygulama içinde sayfalar arası geçişi (Analiz ↔ Karşılaştırma) yöneten araç.
- **Vite:** Geliştirme ve son derlemeyi çok hızlandıran "build" (paketleme) aracı.
- **HMR (sıcak yenileme):** Kodda değişiklik yapınca sayfanın anında, baştan yüklenmeden güncellenmesi.
- **Tailwind CSS:** Hazır küçük stil sınıflarıyla hızlı tasarım yapma yöntemi.
- **Flask:** Python ile yazılmış hafif sunucu çatısı (framework).
- **flask-cors:** Tarayıcının başka adresten gelen isteğine izin vermeyi düzenleyen güvenlik ayarı
  (bkz. CORS).
- **dotenv:** Gizli ayarları `.env` dosyasından okuyan yardımcı.
- **Claude Haiku (Vision):** Anthropic'in görsel+metin anlayan, hızlı ve uygun maliyetli yapay zekâ
  modeli.
- **SDK (yazılım geliştirme kiti):** Bir servise (Claude'a) bağlanmayı kolaylaştıran hazır kod
  paketi. "Resmî bağlantı yolu."

---

## Slayt 7 — Veri Akışı ve Kullanım Senaryosu

**🖥️ Ne gösteriyor:** Bir analizin 7 adımlık yolculuğu: foto yükle → POST /api/analyze → Flask
doğrular → Claude'a gider → JSON döner → Flask temizler → arayüz kartlarda gösterir.

**🗣️ Ne söyle:**
> "Bir analizin yolculuğu şöyle: Kullanıcı yüz fotoğrafını yükler ve formu doldurur. Arayüz, fotoğrafı
> ve formu sunucuya gönderir. Sunucu önce veriyi **doğrular**, sonra formu yapay zekânın anlayacağı
> bir **komuta** çevirir. Görsel ve komut birlikte Claude'a gider; Claude düzenli bir **JSON** olarak
> sonucu döndürür. Sunucu bu yanıtı temizleyip kontrol eder ve arayüze iletir; arayüz de sonucu şık
> kartlar hâlinde gösterir. Tahmin edilen alanları ayrıca işaretler."

**📖 Geçen terimler:**
- **POST:** İçinde veri taşıyarak (foto+form gibi) sunucuya istek gönderme yöntemi. (Bilgi *almak*
  GET, bilgi *göndermek* POST.)
- **base64:** Bir resmi, metin olarak taşınabilsin diye harf-rakam dizisine çeviren kodlama. (Resmi
  "yazıya dökmek" gibi — bozulmadan internetten geçsin diye.)
- **Doğrulama (validation):** Gelen verinin kurallara uyup uymadığını kontrol etme (foto var mı,
  boyutu uygun mu).
- **Komut / prompt:** Yapay zekâya ne yapması gerektiğini anlatan metin talimat.

---

## Slayt 8 — Demo: Başlangıç Ekranı

**🖥️ Ne gösteriyor:** Uygulamanın açılış ekranı — fotoğraf yükleme, form alanları, "Bilmiyorum/AI
tahmin etsin" seçenekleri.

**🗣️ Ne söyle:**
> "Kullanıcı buradan başlıyor. Önce bir yüz fotoğrafı yüklüyor — JPG ya da PNG, en fazla 5 MB.
> Altta cilt tipi, hassasiyet, yaş gibi birkaç basit soru var. Her alanda **'Bilmiyorum, yapay zekâ
> tahmin etsin'** seçeneği bulunuyor. Fotoğraf seçilmeden 'Analiz Et' butonu pasif kalıyor. Arayüz
> tamamen Türkçe, sade ve modern."

**📖 Geçen terimler:**
- **Önizleme (preview):** Seçilen fotoğrafın yüklemeden önce ekranda küçük gösterimi.
- **Pasif buton (disabled):** Şartlar tamamlanmadan tıklanamayan, soluk görünen buton.

---

## Slayt 9 — Demo: Analiz Sonucu

**🖥️ Ne gösteriyor:** Sonuç kartları — cilt analizi (ton, undertone, hex), makyaj önerileri,
"Kullanmalı/Kaçınmalı" bakım listesi, "tahmini" rozeti, tıbbi uyarı.

**🗣️ Ne söyle:**
> "Sonuç, anlaşılır kartlar hâlinde geliyor. Üstte **cilt tonu ve alt ton**, yanında gerçek renk
> örneğiyle. Sonra **makyaj önerileri**: her öneri kategorisi, tonu ve en önemlisi **neden uygun
> olduğunun gerekçesiyle** birlikte. Bakım kısmında yeşil 'Kullanmalı', kırmızı 'Kaçınmalı'
> listeleri var. Yapay zekânın tahmin ettiği alanlar 'tahmini' rozetiyle şeffafça işaretleniyor. En
> altta da tıbbi sorumluluk reddi uyarısı duruyor."

**📖 Geçen terimler:**
- **Swatch (renk örneği):** Hex koduna karşılık gelen küçük renk karesi.
- **Gerekçe:** Önerinin "neden" sunulduğunun açıklaması. (Projenin farkı: sadece öneri değil,
  *gerekçeli* öneri.)
- **"Tahmini" rozeti:** Kullanıcının vermediği, yapay zekânın tahmin ettiği bilgiyi belli eden etiket
  (şeffaflık).
- **Tıbbi sorumluluk reddi (disclaimer):** "Bu bir teşhis değildir" uyarısı; etik ve yasal koruma.

---

## Slayt 10 — Demo: Durum Yönetimi

**🖥️ Ne gösteriyor:** İki özel durum — analiz sürerken (loading) ve hata olunca (error) arayüzün
davranışı.

**🗣️ Ne söyle:**
> "Arayüz her durumu düzgün yönetiyor. Analiz sürerken kullanıcıya 'Cilt tonun analiz ediliyor…'
> diye bir bekleme geri bildirimi veriyorum; ekran donmuş gibi durmuyor. Bir hata olursa — örneğin
> yapay zekâ bozuk bir yanıt gönderse bile — sistem çökmüyor; sade bir Türkçe hata mesajı ve 'Tekrar
> Dene' butonu gösteriyorum."

**📖 Geçen terimler:**
- **Durum (state):** Arayüzün o anki hâli — bekliyor mu, hata mı verdi, sonuç mu var.
- **Loading (yükleniyor) durumu:** İşlem sürerken gösterilen bekleme animasyonu/mesajı.
- **Error (hata) durumu:** Bir şey ters gidince gösterilen anlaşılır mesaj + tekrar deneme.

---

## Slayt 11 — Genişletilmiş Özellikler: Renk ve Cilt

**🖥️ Ne gösteriyor:** Tek analiz çağrısının ürettiği iki ek modül — Mevsimsel Renk Analizi ve
Dermatolojik Değerlendirme.

**🗣️ Ne söyle:**
> "Tek bir analiz çağrısı, temel cilt tonunun ötesinde iki uzman modül daha üretiyor — hem de **ek
> bir yapay zekâ çağrısı yapmadan**. Birincisi **mevsimsel renk analizi**: kişinin İlkbahar, Yaz,
> Sonbahar ya da Kış tipini belirleyip ona yakışan ve kaçınması gereken renkleri görsel örneklerle
> veriyor. İkincisi **dermatolojik değerlendirme**: nem, gözenek, pigmentasyon, güneş hasarı gibi
> gözleme dayalı bir ön bilgilendirme. İsteyen gerçek dermatoloji raporunu ikinci bir görsel olarak
> da yükleyebiliyor. Bu bir teşhis değil; ciddi bir durumda 'dermatologa gidin' diye uyarıyor."

**📖 Geçen terimler:**
- **Mevsimsel renk analizi:** Kişinin ten-göz-saç uyumunu 4 mevsim paletine ayıran bir yöntem. Örn.
  "Sıcak Sonbahar" tipine toprak tonları yakışır.
- **Alt tip:** Mevsimin daha ince ayrımı (ör. "Berrak Kış", "Yumuşak Yaz").
- **Pigmentasyon:** Cildin renk lekeleri / renk dağılımı.
- **Dermatolojik değerlendirme:** Cilt sağlığına dair *gözleme dayalı* ön yorum (teşhis değil).
- **Ek API çağrısı yok:** Bu modüller ana analizle aynı yanıt içinde geldiği için ekstra ücret/gecikme
  oluşmaz.

---

## Slayt 12 — Genişletilmiş Özellikler: Etkileşim

**🖥️ Ne gösteriyor:** Aynı analiz bağlamının kullanıldığı iki etkileşimli özellik — Danışman Sohbeti
ve Ürün Karşılaştırma (43 ürünlük katalog).

**🗣️ Ne söyle:**
> "Aynı cilt analizi, iki etkileşimli özellikte yeniden kullanılıyor. Birincisi **danışman sohbeti**:
> analizden sonra yapay zekâyla çok turlu konuşabiliyorsun; her mesajda cilt analizin **bağlam**
> olarak gönderildiği için 'bu fondöteni neden önerdin?' gibi sorulara sana özel cevap veriyor.
> İkincisi **ürün karşılaştırma**: gerçek markalardan oluşan bir katalogdan 2–3 ürün seçiyorsun,
> yapay zekâ her birine cilt profiline göre **1–10 uygunluk skoru**, artılar ve eksiler veriyor, en
> uygununu işaretliyor."

**📖 Geçen terimler:**
- **Çok-turlu sohbet (multi-turn):** Karşılıklı, birden çok mesaj giden konuşma. Yapay zekâ önceki
  mesajları hatırlar.
- **Bağlam (context):** Yapay zekâya "neye göre konuşacağını" anlatan arka plan bilgisi — burada cilt
  analizi sonucu.
- **Sistem komutu (system prompt):** Yapay zekâya rolünü ve kurallarını veren gizli baş talimat. Her
  görev için ayrı bir tane var (analiz / sohbet / karşılaştırma).
- **Katalog:** Uygulamadaki gerçek ürün listesi (Maybelline, L'Oréal, NYX; ruj/fondöten/allık).
- **Uygunluk skoru:** Bir ürünün kişinin cildine ne kadar uyduğunu gösteren 1–10 puan.

---

## Slayt 13 — Yapay Zekâ Entegrasyonu (Mantık)

**🖥️ Ne gösteriyor:** Girdi (görüntü+metin), çıktı (katı JSON), sağlamlaştırma (regex temizleme,
502), tahmin şeffaflığı.

**🗣️ Ne söyle:**
> "Yapay zekâ entegrasyonunun mantığı dört başlıkta. **Girdi**: tek mesajda önce görüntü, sonra metin
> gidiyor; bir de modele 'sen bir dermokozmetik danışmansın' diyen sistem komutu var. **Çıktı**: serbest
> yazı değil, sabit kurallı bir **JSON** istiyorum ki arayüz güvenle okuyabilsin. **Sağlamlaştırma**:
> yapay zekâ bazen yanıta gereksiz işaretler ekliyor; bunları temizliyorum, geçersizse anlamlı bir
> hata dönüyorum, sistem çökmüyor. **Şeffaflık**: eksik bilgide model tahmin ediyor ve bunu
> işaretliyorum."

**📖 Geçen terimler:**
- **Girdi / çıktı (input/output):** Yapay zekâya gönderdiğimiz veri / ondan aldığımız sonuç.
- **Katı JSON şeması:** Yanıtın hangi alanları, hangi sırada içereceğini önceden sabitlemek.
- **Regex (düzenli ifade):** Metin içinde kalıp arayıp temizlemeye yarayan bir araç. Burada yanıttaki
  fazlalık işaretleri (``` ```json gibi) siliyor.
- **502 (hata kodu):** "Yapay zekâ geçerli yanıt vermedi" anlamına gelen, kullanıcıya 'tekrar dene'
  dedirten durum.
- **Sağlamlaştırma (robustness):** Beklenmedik/bozuk durumlarda bile sistemin çökmemesini sağlamak.

---

## Slayt 14 — Önemli Kod: Yapay Zekâ Çağrısı

**🖥️ Ne gösteriyor:** "Projenin kalbi" — görüntü + metnin tek istekte gönderildiği kod parçası.

**🗣️ Ne söyle:**
> "Bu, projenin kalbi sayılan kod. Tek bir istekte görüntü ve metni birlikte gönderiyorum. Görüntü
> önce **base64** denen metin formatına çevriliyor; `media_type` ile bunun JPEG mi PNG mi olduğunu
> belirtiyorum. `system` alanı modelin rolünü ve kurallarını tanımlıyor. Önemli nokta: gizli anahtar
> sadece bu sunucu kodunda; asla tarayıcıya gitmiyor."

**📖 Geçen terimler:**
- **media_type:** Gönderilen dosyanın türü (`image/jpeg` ya da `image/png`).
- **system (sistem alanı):** Modele rolünü/kurallarını veren talimat bölümü.
- **İstek (request):** Sunucudan ya da yapay zekâdan bir iş yapmasını isteyen çağrı.

---

## Slayt 15 — Önemli Kod: Yapılandırılmış Çıktı

**🖥️ Ne gösteriyor:** Neden JSON? Sabit alanlar (cilt_analizi, makyaj, bakım), tahmin_edilen_alanlar,
her önerinin gerekçesi, uyarı alanı.

**🗣️ Ne söyle:**
> "Yapay zekâdan neden düz yazı değil de **JSON** istedim? Çünkü sabit bir şema olunca arayüz veriyi
> güvenle, hatasız ayrıştırabiliyor. Cilt analizi, makyaj ve bakım ayrı alanlarda. Ayrı bir
> 'tahmin edilen alanlar' listesi şeffaflığı sağlıyor. Her öneri kendi gerekçesini taşıyor ve bir de
> tıbbi sorumluluk reddi alanı var."

**📖 Geçen terimler:**
- **Yapılandırılmış çıktı (structured output):** Belirli kurallara/şemaya göre düzenlenmiş, makinenin
  kolay okuyabildiği veri.
- **Şema (schema):** Verinin hangi alanlardan oluşacağını tanımlayan kalıp.
- **Ayrıştırma (parsing):** Gelen metni programın anlayıp parçalara ayırması.

---

## Slayt 16 — Güvenlik ve Hata Yönetimi

**🖥️ Ne gösteriyor:** Güvenlik önlemleri (anahtar gizli, CORS, dosya denetimi, yüz doğrulama) ve HTTP
hata kodları tablosu (200/400/413/502/500).

**🗣️ Ne söyle:**
> "Güvenlik tarafında: API anahtarı yalnızca sunucuda, asla istemciye gitmiyor. Yüklenen görselin
> türü ve boyutu hem tarayıcıda hem sunucuda kontrol ediliyor. Fotoğrafta yüz yoksa işlem güvenle
> duruyor ve veriler kalıcı saklanmıyor. Hata yönetiminde standart **HTTP kodları** kullanıyorum:
> 200 başarılı, 400 eksik/geçersiz fotoğraf, 413 fotoğraf çok büyük, 502 yapay zekâ geçerli yanıt
> vermedi, 500 beklenmeyen hata. Yani yapay zekâ bozuk yanıt verse bile sistem çökmüyor."

**📖 Geçen terimler:**
- **CORS:** Tarayıcının, bir adresteki sayfanın başka bir adresteki sunucuya istek atmasına izin
  verip vermediğini belirleyen güvenlik kuralı. Demoda telefon erişimi için açık, üretimde kısıtlanır.
- **HTTP durum kodu:** Sunucunun "ne oldu?" sorusuna verdiği standart sayı yanıtı.
  - **200** = Başarılı · **400** = Eksik/geçersiz istek · **413** = Dosya çok büyük ·
    **502** = Yapay zekâdan geçersiz yanıt · **500** = Beklenmeyen sunucu hatası.
- **İstemci (client):** İsteği yapan taraf — burada tarayıcı.
- **Yüz doğrulama:** Fotoğrafta gerçekten yüz olup olmadığını modele kontrol ettirme.

---

## Slayt 17 — Test ve Değerlendirme

**🖥️ Ne gösteriyor:** Yapılan doğrulamalar (py_compile, Flask test istemcisi, npm run build) ve
önerilen metrikler (tutarlılık, aydınlatma, Likert, yanıt süresi).

**🗣️ Ne söyle:**
> "Projeyi birkaç yoldan doğruladım. Sunucu kodunu derleyerek söz dizimi hatası olmadığını kontrol
> ettim. Dört uç noktayı Flask'in test aracıyla sınadım — örneğin boş istek 400, anahtar yoksa 502
> dönüyor. Arayüzün üretim derlemesi de hatasız tamamlanıyor. İleriye dönük olarak da bazı ölçüm
> yöntemleri önerdim: aynı fotoğraf için sonuç tutarlılığı, ışık koşulunun etkisi, kullanıcı
> memnuniyeti için 5'li Likert ölçeği ve uçtan uca yanıt süresi."

**📖 Geçen terimler:**
- **py_compile:** Python kodunu çalıştırmadan "söz dizimi hatası var mı?" diye derleyip kontrol etme.
- **Flask test istemcisi:** Sunucuya gerçekten ağ üzerinden gitmeden, kod içinden sahte istek atıp
  yanıtı sınayan araç.
- **npm run build:** Arayüzü yayına hazır son hâline derleyen komut; hata varsa burada çıkar.
- **Metrik:** Başarıyı ölçmek için kullanılan sayısal gösterge.
- **Likert ölçeği:** Anket yöntemi — "1=Hiç katılmıyorum … 5=Tamamen katılıyorum" gibi 5'li
  derecelendirme.
- **Tutarlılık:** Aynı girdi için sonucun ne kadar kararlı/aynı kaldığı.

---

## Slayt 18 — Sınırlılıklar ve Etik

**🖥️ Ne gösteriyor:** Sınırlılıklar (AI deterministik değil, ışık etkisi, danışman yerini tutmaz) ve
etik/yasal konular (teşhis değil, bias, KVKK/GDPR).

**🗣️ Ne söyle:**
> "Dürüst olmak gerekirse sınırlılıkları da var. Sonuçlar yapay zekâ tahminine dayanıyor ve
> **deterministik değil** — yani aynı fotoğraf için sonuç biraz değişebilir. Işık ve kamera kalitesi
> sonucu etkileyebilir. Bu, profesyonel danışmanlığın yerini tutmaz. Etik tarafta: bu bir tıbbi
> teşhis aracı değil, kalıcı bir uyarı koydum. Cilt rengine göre başarı farkı, yani **önyargı (bias)**
> riskini de belirttim. Gizlilik için de gerçek kullanımda KVKK/GDPR uyumu ve açık rıza gerektiğini
> tezde yazdım."

**📖 Geçen terimler:**
- **Deterministik değil:** Aynı girdiye her seferinde *birebir aynı* çıktıyı vermeyen — yapay zekânın
  doğası gereği sonuç biraz değişebilir.
- **Bias (önyargı/yanlılık):** Modelin belirli gruplarda (ör. bazı ten renklerinde) daha az başarılı
  olma ihtimali. Etik bir risk olarak açıkça belirtilir.
- **KVKK / GDPR:** Kişisel verilerin korunması kanunları (KVKK Türkiye, GDPR Avrupa).
- **Açık rıza:** Kullanıcının verisinin işlenmesine bilerek ve isteyerek izin vermesi.

---

## Slayt 19 — Gelecek Çalışmalar (Yol Haritası)

**🖥️ Ne gösteriyor:** Planlanan eklemeler — kullanıcı hesabı/geçmiş, e-ticaret bağlantıları, çoklu
foto + ışık normalizasyonu, PDF rapor, beyaz dengesi kalibrasyonu, çok dillilik.

**🗣️ Ne söyle:**
> "İleride şunları eklemeyi planlıyorum: kullanıcı hesabı ve analiz geçmişi; önerilen ürünlerin
> gerçek alışveriş bağlantılarına bağlanması; birden çok fotoğraf ve ışık dengeleme ile sonucu daha
> kararlı kılmak; indirilebilir PDF rapor; bir referans renk kartıyla renk kalibrasyonu; ve çok
> dilli destek."

**📖 Geçen terimler:**
- **Işık normalizasyonu / beyaz dengesi kalibrasyonu:** Farklı ışıklarda çekilen fotoğraflarda rengi
  düzelterek sonuçları daha tutarlı yapma. (Telefon kameralarındaki "beyaz dengesi" gibi.)
- **Referans renk kartı:** Bilinen renkleri olan bir kart; fotoğraftaki rengi ona göre düzeltmeye yarar.
- **Çok dillilik (i18n):** Uygulamayı birden fazla dilde sunabilme.

---

## Slayt 20 — Sonuç

**🖥️ Ne gösteriyor:** Projenin 5 ana kazanımının özeti.

**🗣️ Ne söyle:**
> "Özetle: çok-kipli yapay zekâyı gerçek bir problemde etkin biçimde kullandım. Ton/tip ayrımıyla
> bilimsel olarak savunulabilir bir tasarım kurdum. Aracı mimariyle anahtar güvenliğini sağladım.
> Komut mühendisliği ve JSON doğrulamayla güvenilir, yapılandırılmış çıktı elde ettim. Ve şeffaflık
> ile etik sorumluluğu gözettim. Geliştirdiğim bu yapı, ileriki çalışmalar için sağlam ve
> genişletilebilir bir temel."

**📖 Geçen terimler:**
- **Çok-kipli (multimodal):** Birden çok veri türünü (görsel + metin) aynı anda anlayan yapay zekâ.
- **Komut mühendisliği (prompt engineering):** Yapay zekâdan istenen sonucu almak için talimatı
  dikkatlice tasarlama becerisi. (Bu projedeki asıl katkılarından biri.)
- **Genişletilebilir (extensible):** Üstüne yeni özellik eklemeye uygun, esnek yapı.

---

## Slayt 21 — Teşekkür / Soru-Cevap

**🖥️ Ne gösteriyor:** "Teşekkür ederim, sorularınızı bekliyorum."

**🗣️ Ne söyle:**
> "Teşekkür ederim, dinlediğiniz için. Sorularınızı memnuniyetle yanıtlarım."

> 💡 **İpucu:** Jüri sorularına hazır cevaplar için `PROJE_OZETI.md` dosyasının **10. bölümündeki
> Soru-Cevap** listesine bak. Takılırsan, her şeyi "restoran benzetmesiyle" (garson = arayüz,
> mutfak = sunucu, şef = yapay zekâ) anlatabilirsin.

---

# 📖 TERİM SÖZLÜĞÜ (A–Z)

> Sunumda geçen tüm teknik kelimeler, tek tek ve sade. Bir terim sorulursa buradan bir cümlede
> cevaplayabilirsin.

**Açık rıza** — Kullanıcının kişisel verisinin işlenmesine bilerek izin vermesi.

**Alt ton (undertone)** — Cildin alttan yansıttığı sıcaklık: sıcak (sarı/altın), soğuk (pembe/mavi),
nötr. Doğru fondöten/ruj seçiminin anahtarı.

**API** — İki programın birbiriyle konuşma yöntemi/dili. (Garson–mutfak–şef hep API ile konuşur.)

**API anahtarı (API key)** — Yapay zekâ servisine girişi açan, parayla çalışan gizli şifre. Sadece
sunucuda tutulur.

**Anthropic SDK** — Claude'a bağlanmayı kolaylaştıran resmî Python kod paketi.

**Ayrıştırma (parsing)** — Gelen metni/JSON'u programın okuyup parçalara ayırması.

**Backend (arka yüz)** — Arkada çalışan sunucu; veriyi işler, gizli anahtarı saklar. (Mutfak.)

**base64** — Bir resmi, metin olarak güvenle taşınabilsin diye harf-rakam dizisine çeviren kodlama.

**Bağlam (context)** — Yapay zekâya "neye göre konuşacağını" söyleyen arka plan bilgisi (burada cilt
analizi).

**Bias (önyargı)** — Modelin bazı gruplarda (ör. ten renklerinde) daha az başarılı olabilmesi; etik
risk.

**Bileşen (component)** — Arayüzün tekrar kullanılan küçük parçası (buton, kart). React'in temeli.

**Cilt tipi** — Cildin davranışı: yağlı/kuru/karma/normal. Fizyolojik; fotoğraftan okunamaz, formla
sorulur.

**Cilt tonu** — Cildin rengi: açık/orta/koyu. Fotoğraftan okunabilir; yapay zekâya bırakılır.

**CORS** — Tarayıcının, bir adresteki sayfanın başka adresteki sunucuya istek atmasına izin verip
vermediğini belirleyen güvenlik kuralı.

**Çok-kipli (multimodal)** — Görsel + metin gibi birden çok veri türünü aynı anda anlayan yapay zekâ.

**Çok-turlu (multi-turn)** — Karşılıklı, birden fazla mesajlı sohbet; model önceki mesajları hatırlar.

**Dermatolojik değerlendirme** — Cilt sağlığına dair gözleme dayalı ön yorum (teşhis değil).

**Deterministik değil** — Aynı girdiye her seferinde birebir aynı çıktıyı vermeyen; sonuç biraz
değişebilir.

**Doğrulama (validation)** — Gelen verinin kurallara uyup uymadığını kontrol etme.

**dotenv / .env** — Gizli ayarların (anahtar gibi) tutulduğu, koda gömülmeyen dosya ve onu okuyan
yardımcı.

**Durum (state)** — Arayüzün o anki hâli: bekliyor / hata / sonuç var.

**Endpoint (uç nokta)** — Sunucunun dışarıya açtığı "kapı"; her biri bir iş yapar (/api/analyze gibi).

**Finish** — Ürünün bitişi: mat, saten, parlak (glossy).

**Fizyolojik** — Vücudun işleyişiyle ilgili (yağ/nem dengesi); dış görünüşten okunamaz.

**Flask** — Python ile yazılmış hafif sunucu çatısı (framework). Aracı katmanı kurar.

**Frontend (ön yüz)** — Kullanıcının gördüğü, tıkladığı arayüz. (Garson.)

**GDPR / KVKK** — Kişisel verileri koruma kanunları (GDPR Avrupa, KVKK Türkiye).

**Gerekçe** — Bir önerinin neden sunulduğunun açıklaması. Projenin farkı: gerekçeli öneri.

**GET / POST** — Sunucuya istek yöntemleri: GET bilgi *almak*, POST veri *göndermek* için.

**Girdi / çıktı (input/output)** — Yapay zekâya gönderilen veri / ondan alınan sonuç.

**Güven (confidence)** — Yapay zekânın bir tahmine ne kadar emin olduğunu belirtmesi.

**Hex kodu** — Rengin dijital karşılığı, örn. `#C68642`. Ekranda renk karesi olarak gösterilir.

**HMR (sıcak yenileme)** — Kod değişince sayfanın baştan yüklenmeden anında güncellenmesi
(geliştirme kolaylığı).

**HTTP durum kodu** — Sunucunun "ne oldu?" yanıtı: 200 başarılı, 400 geçersiz istek, 413 dosya çok
büyük, 502 yapay zekâdan bozuk yanıt, 500 beklenmeyen hata.

**Istemci (client)** — İsteği yapan taraf; burada tarayıcı.

**Işık normalizasyonu / beyaz dengesi** — Farklı ışıklardaki fotoğraflarda rengi düzeltip sonucu
tutarlı kılma.

**JSON** — Programların birbirine veri yollarken kullandığı düzenli, etiketli metin formatı.

**Katalog** — Uygulamadaki gerçek ürün listesi (Maybelline, L'Oréal, NYX).

**Katı JSON şeması** — Yanıtın hangi alanları içereceğinin önceden sabitlenmesi.

**Katman** — Yazılımı görevlerine göre bölme; her katman tek işten sorumlu. (Sunum/Uygulama/Yapay zekâ.)

**Claude / Claude Haiku** — Anthropic'in yapay zekâ modeli; Haiku, görsel+metin anlayan hızlı ve
ekonomik sürümü.

**Komut / prompt** — Yapay zekâya ne yapacağını anlatan metin talimat.

**Komut mühendisliği (prompt engineering)** — İstenen sonucu almak için talimatı dikkatle tasarlama.

**Likert ölçeği** — "1=Hiç … 5=Tamamen" gibi 5'li anket derecelendirmesi.

**localStorage** — Tarayıcının kendi içinde küçük veri sakladığı yer; sayfalar arası veri (analiz
sonucu) burada paylaşılır.

**Loading durumu** — İşlem sürerken gösterilen bekleme animasyonu/mesajı.

**media_type** — Gönderilen dosyanın türü (`image/jpeg` / `image/png`).

**Metrik** — Başarıyı ölçen sayısal gösterge.

**Mevsimsel renk analizi** — Kişiyi İlkbahar/Yaz/Sonbahar/Kış paletine ayırıp yakışan renkleri
belirleyen yöntem.

**Mimari** — Yazılımın parçalarının nasıl bölünüp birbiriyle konuştuğunun planı.

**npm run build** — Arayüzü yayına hazır son hâline derleyen komut.

**Önizleme (preview)** — Seçilen fotoğrafın yüklemeden önce ekranda gösterimi.

**Pigmentasyon** — Cildin renk lekeleri / renk dağılımı.

**Prompt** — Bkz. Komut.

**Proxy (aracı sunucu)** — Tarayıcı ile yapay zekânın arasına girip mesajları taşıyan güvenli köprü.

**py_compile** — Python kodunu çalıştırmadan söz dizimi hatası var mı diye kontrol etme.

**React / React Router** — Arayüzü bileşenlerden kuran araç / sayfalar arası geçişi yöneten parçası.

**Regex (düzenli ifade)** — Metinde kalıp arayıp temizlemeye yarayan araç (yanıttaki fazlalıkları siler).

**REST API** — Sunucunun, uç noktalar üzerinden veri alıp veren standart konuşma biçimi.

**Sağlamlaştırma (robustness)** — Bozuk/beklenmedik durumlarda bile sistemin çökmemesini sağlama.

**Sebum** — Cildin ürettiği doğal yağ. (Cilt tipini belirler; fotoğraftan okunamaz.)

**SDK** — Bir servise bağlanmayı kolaylaştıran hazır kod paketi.

**Sistem komutu (system prompt)** — Yapay zekâya rolünü ve kurallarını veren gizli baş talimat.

**SPA (tek sayfa uygulaması)** — Sayfa baştan yüklenmeden içeriğin anında değiştiği akıcı web yapısı.

**Swatch (renk örneği)** — Hex koduna karşılık gelen küçük renk karesi.

**Şema (schema)** — Verinin hangi alanlardan oluşacağını tanımlayan kalıp.

**Tahmini rozeti** — Kullanıcının vermediği, yapay zekânın tahmin ettiği bilgiyi belli eden etiket.

**Tailwind CSS** — Hazır küçük stil sınıflarıyla hızlı, tutarlı tasarım yöntemi.

**Tıbbi sorumluluk reddi (disclaimer)** — "Bu bir teşhis değildir" uyarısı; etik/yasal koruma.

**Token** — Yapay zekânın metni işlerken saydığı küçük parça (kelime/hece benzeri); ücret buna göre.

**Tutarlılık** — Aynı girdi için sonucun ne kadar kararlı kaldığı.

**Uç nokta** — Bkz. Endpoint.

**Uygunluk skoru** — Bir ürünün kişinin cildine ne kadar uyduğunu gösteren 1–10 puan.

**Vision (görüntü analizi)** — Yapay zekânın metnin yanında görseli de anlayabilmesi.

**Vite** — Geliştirmeyi ve son derlemeyi çok hızlandıran paketleme aracı.

**Yapılandırılmış çıktı** — Sabit şemaya göre düzenlenmiş, makinenin kolay okuduğu veri (JSON gibi).

**Yüz doğrulama** — Fotoğrafta gerçekten yüz olup olmadığını modele kontrol ettirme.

---

> Hazırlayan notu: Bu kılavuz sunumdaki 21 slaytla birebir eşleşir. Slayt sırasını takip ederek
> okursan, hem ekranı hem söyleyeceğini aynı anda görürsün. Bol şans! 🍀
