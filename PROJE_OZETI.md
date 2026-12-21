# Makeup Advisor — Sunum Özeti ve Soru-Cevap Rehberi

> Bu belge sunumda yanına alacağın tek sayfalık "kurtarıcı" rehberdir. Üst kısım projeyi anlatır,
> alt kısım (Bölüm 10) jürinin sorabileceği her soruyu hazır cevabıyla verir.

---

## 1. Tek Cümlelik Özet (Asansör Konuşması)

> "Kullanıcı yüz fotoğrafını yüklüyor; yapay zekâ (Claude Vision) cilt tonunu analiz ediyor,
> hangi renklerin ona yakışacağını söylüyor, dermatolojik bir ön değerlendirme yapıyor, makyaj ve
> cilt bakımı öneriyor. Ayrıca kullanıcı bir yapay zekâ danışmanla sohbet edebiliyor ve gerçek
> ürünleri kendi cilt profiline göre karşılaştırabiliyor."

**Tek cümlelik teknik özet:** React + Flask + Anthropic Claude (Vision) ile kurulmuş, üç katmanlı,
API anahtarını sunucuda gizleyen tam yığın (full-stack) bir web uygulaması.

---

## 2. Proje Ne İşe Yarıyor? (Sade Anlatım)

İnsanlar kendilerine uygun makyaj/bakım ürünü seçerken zorlanır çünkü "cilt tonu", "alt ton",
"cilt tipi" gibi kavramları bilmezler ve profesyonel danışmanlığa herkes ulaşamaz. Bu uygulama,
bir uzmanın yapacağı analizi yapay zekâ ile otomatikleştirir:

1. Yüz fotoğrafı + birkaç basit soru →
2. Yapay zekâ analiz eder →
3. Saniyeler içinde kişiye özel sonuç: cilt tonu, yakışan renkler, cilt durumu, makyaj ve bakım
   önerileri.

---

## 3. Kullanılan Teknolojiler (ve Neden)

| Katman | Teknoloji | Neden Seçildi (jüriye tek cümle) |
|---|---|---|
| Arayüz | **React 18** | Bileşen bazlı; karmaşık arayüzü küçük parçalara böler. |
| Sayfa geçişi | **React Router v6** | İki sayfalı yapı (Analiz / Ürün Karşılaştırma). |
| Build aracı | **Vite** | Çok hızlı geliştirme ve derleme. |
| Stil | **TailwindCSS** | Hazır yardımcı sınıflarla hızlı, tutarlı tasarım. |
| Sunucu | **Python + Flask** | Hafif; yapay zekâ ile arayüz arasında "aracı" görevi görür. |
| Yapay Zekâ | **Claude Haiku (Vision)** | Görsel anlayabilen, hızlı ve ekonomik bir model. |
| AI Kütüphanesi | **Anthropic Python SDK** | Claude'a resmî bağlanma yolu. |

> **Model neden Haiku?** Görsel anlama (Vision) destekler, hızlıdır ve maliyeti düşüktür. Aynı model
> hem analiz, hem sohbet, hem ürün karşılaştırması için kullanılır.

---

## 4. Sistem Nasıl Çalışıyor? (Mimari)

```
[Tarayıcı: React]  --(foto + form)-->  [Flask Sunucu]  --(görsel + komut)-->  [Claude Vision]
       ▲                                     │                                      │
       └──────────(sonuç JSON)───────────────┴──────────(JSON yanıt)────────────────┘
```

**En önemli mimari karar:** Yapay zekâ çağrıları doğrudan tarayıcıdan yapılmaz; Flask sunucusu
"aracı" (proxy) olur. Çünkü API anahtarı tarayıcıya konulsaydı, herkes tarayıcının ağ sekmesinden
anahtarı çalabilirdi. **Anahtar yalnızca sunucudaki `.env` dosyasındadır.**

---

## 5. Uygulama Sayfaları

| Sayfa | URL | İçerik |
|---|---|---|
| **Analiz** | `/` | Fotoğraf yükleme, form, analiz sonuçları, danışman sohbeti |
| **Ürün Karşılaştırma** | `/urunler` | 43 gerçek ürün, seçim, yapay zekâ karşılaştırması |

İki sayfa, tarayıcıdaki `localStorage` üzerinden veri paylaşır: Analiz sonucu kaydedilir, Ürünler
sayfası bunu okuyup karşılaştırmayı kişiselleştirir (ekstra API çağrısı olmadan).

---

## 6. Backend — Endpoint (Uç Nokta) Tablosu

| Endpoint | Metod | Ne Alır | Ne Döner |
|---|---|---|---|
| `/api/health` | GET | — | `{ status: "ok" }` (sağlık kontrolü) |
| `/api/analyze` | POST | foto + (opsiyonel rapor) + form | Tam analiz JSON |
| `/api/chat` | POST | konuşma geçmişi + cilt analizi | `{ reply }` (sohbet yanıtı) |
| `/api/compare` | POST | 2–3 ürün + cilt analizi | Karşılaştırma JSON |

---

## 7. Özellikler (Her Biri Tek Cümlede)

1. **Cilt Tonu Analizi** — Fotoğraftan cilt tonu, alt ton (undertone), tahmini renk (hex) ve güven.
2. **Yüz Doğrulaması** — Fotoğrafta yüz yoksa (araba, manzara) anlamlı bir hata verir.
3. **Mevsimsel Renk Analizi** — Kişinin İlkbahar/Yaz/Sonbahar/Kış tipini ve yakışan/kaçınılacak
   renkleri görsel örneklerle gösterir.
4. **Dermatolojik Değerlendirme** — Nem, gözenek, pigmentasyon, güneş hasarı gibi gözleme dayalı
   ön değerlendirme; ciddi durumda "dermatologa git" uyarısı.
5. **Dermatoloji Raporu Yükleme** — Kullanıcı gerçek raporunu ikinci bir fotoğraf olarak yükleyebilir;
   yapay zekâ onu da okur.
6. **Makyaj Önerileri** — Fondöten, Ruj, Allık, Far için gerekçeli öneriler.
7. **Cilt Bakım Planı** — "Kullanmalı" ve "Kaçınmalı" listeleri.
8. **Danışman Sohbeti** — Analiz sonrası, bağlamı koruyan çok-turlu yapay zekâ sohbeti.
9. **Ürün Karşılaştırma** — Gerçek ürünleri cilt profiline göre 1–10 skorla kıyaslar, en uygunu seçer.
10. **Yerel Ağ Erişimi** — Sınıfta öğrenciler kendi telefonlarından aynı WiFi ile girebilir.

---

## 8. Önemli Teknik Kararlar (Jüriye "neden böyle yaptın?" cevapları)

| Karar | Gerekçe |
|---|---|
| API anahtarı sadece backend'de | Tarayıcıya konursa herkes çalabilir. |
| Cilt tipi formdan, cilt tonu fotoğraftan | Tip (yağlı/kuru) görselden okunamaz, ton okunabilir. |
| Katı JSON şeması + temizleme | Yapay zekâ bazen markdown ekler; savunmacı ayrıştırma yaparız. |
| 3 ayrı sistem promptu | Analiz, sohbet ve karşılaştırma farklı görevler; her birine özel komut. |
| `localStorage` ile veri taşıma | Sayfalar arası veri için gereksiz API çağrısı yapmadan paylaşım. |
| Statik renk sınıfları | Tailwind, dinamik sınıfları derlemede silebilir; sabit yazıldı. |

---

## 9. Domain (Makyaj) Terimleri — Cebinde Olsun

> Makyaj uzmanı değilsin; jüri terim sorarsa bu kısa tanımlar yeter.

- **Cilt tonu:** Cildin rengi (açık / orta / koyu).
- **Alt ton (undertone):** Cildin alttan yansıttığı sıcaklık — **sıcak** (sarı/altın), **soğuk**
  (pembe/mavi) veya **nötr**. Doğru fondöten/ruj seçiminin anahtarıdır.
- **Cilt tipi:** Cildin davranışı — yağlı / kuru / karma / normal. (Renk değil!)
- **Mevsimsel renk analizi:** Kişinin ten-göz-saç uyumuna göre en yakışan renk paletini 4 mevsime
  ayıran bir yöntem. Örn. "Sıcak Sonbahar" tipine toprak tonları yakışır.
- **Hex kodu:** Rengin dijital karşılığı (örn. `#C68642`). Ekranda renk örneği olarak gösteririz.
- **Finish (ruj/fondöten):** Ürünün bitişi — mat, parlak (glossy), saten gibi.

---

## 10. SORU-CEVAP — Jüri Bunu Sorarsa Şöyle Cevapla

**S: Yapay zekâ modeli kendiniz mi eğittiniz?**
C: Hayır. Hazır, çok-kipli (görsel + metin anlayan) bir büyük dil modeli olan Anthropic Claude'u
kullandık. Katkımız; doğru komut mühendisliği (prompt), katmanlı mimari, güvenlik ve sonuçların
yapılandırılmasıdır. Bu, modern yazılım mühendisliğinde "model eğitmek" yerine "hazır modeli doğru
entegre etmek" yaklaşımıdır.

**S: API anahtarı güvenli mi?**
C: Evet. Anahtar yalnızca sunucudaki `.env` dosyasında; tarayıcıya hiç gitmez. Tüm yapay zekâ
çağrıları sunucu üzerinden geçer. `.env` dosyası `.gitignore` ile sürüm kontrolüne de girmez.

**S: Yapay zekâ saçma/bozuk cevap verirse ne olur?**
C: Savunmacı bir ayrıştırma katmanımız var. Yanıttaki kod bloğu işaretlerini temizliyoruz, geçerli
JSON değilse sistem çökmüyor; ham çıktıyı logluyor ve kullanıcıya "tekrar deneyin" diyoruz (HTTP 502).

**S: Yüz yerine alakasız bir fotoğraf yüklenirse?**
C: Modele önce yüz doğrulaması yaptırıyoruz. Yüz yoksa özel bir hata kodu (`yuz_yok`) dönüyor ve
kullanıcıya anlamlı bir Türkçe mesaj gösteriyoruz.

**S: Cilt tipini neden fotoğraftan tespit etmiyorsunuz?**
C: Cilt tipi (yağlı/kuru) fizyolojik bir özelliktir; sebum üretimi, nem dengesi gibi şeyler
fotoğraftan güvenilir okunamaz. O yüzden tipi kullanıcıya soruyoruz, rengi (tonu) ise yapay zekâya
bırakıyoruz. Bu, sistemi bilimsel olarak savunulabilir kılar.

**S: Kullanıcı bir bilgiyi vermezse?**
C: Her alanda "Bilmiyorum / yapay zekâ tahmin etsin" seçeneği var. Tahmin edilen alanlar arayüzde
"tahmini" rozetiyle şeffaf biçimde işaretlenir.

**S: Sonuçlar her seferinde aynı mı?**
C: Hayır, yapay zekâ deterministik değildir; aynı fotoğraf için sonuçlar hafif değişebilir. Bunu bir
sınırlılık olarak açıkça belirtiyoruz. Çıktıyı katı bir JSON şemasıyla yapılandırarak tutarlılığı
artırdık.

**S: Sohbet özelliği analizden haberdar mı?**
C: Evet. Her sohbet mesajında, cilt analizi sonucunu sistem komutuna ekliyoruz; böylece danışman
kullanıcının kendi sonucuna göre cevap veriyor. İlk karşılama mesajını ise token tasarrufu için
API'ye göndermiyoruz.

**S: Ürünler gerçek mi?**
C: Evet. 43 gerçek ürün (Maybelline, L'Oréal Paris, NYX) ve görselleri gerçek marka/CDN
kaynaklarından. Karşılaştırma, kullanıcının cilt profiline göre yapay zekâ tarafından yapılır;
her ürüne 1–10 uygunluk skoru verilir.

**S: Ürün karşılaştırma için ayrı analiz mi gerekiyor?**
C: Hayır. Analiz yapıldıysa sonucu `localStorage`'dan okuyup kişiselleştiriyoruz. Yapılmadıysa
genel ölçütlerle karşılaştırma yine çalışır.

**S: Bu tıbbi bir teşhis mi?**
C: Hayır. Dermatolojik kısım yalnızca gözleme dayalı bir ön bilgilendirmedir. Modele teşhis
koymamasını, ciddi durumda dermatoloğa yönlendirmesini söyledik ve arayüzde kalıcı bir tıbbi uyarı
var.

**S: Veriler saklanıyor mu / KVKK?**
C: Fotoğraflar sunucuda kalıcı saklanmıyor; sadece istek süresince işleniyor. Analiz sonucu yalnızca
kullanıcının kendi tarayıcısında tutuluyor. Üretim ortamında KVKK/GDPR uyumu ve açık rıza gerekeceğini
de tezde belirttik.

**S: Telefondan nasıl çalışıyor?**
C: Vite `host: true` ve Flask `0.0.0.0` ayarlarıyla uygulama yerel ağda yayınlanıyor; aynı WiFi'deki
telefonlar bilgisayarın IP'si üzerinden erişebiliyor.

**S: Test ettiniz mi?**
C: Evet. Backend uç noktalarını Flask test istemcisiyle doğruladık (boş istek → 400, anahtar yok →
502 gibi). Frontend üretim derlemesi (`npm run build`) hatasız geçiyor.

**S: Gelecekte ne eklenebilir?**
C: Kullanıcı hesabı ve geçmiş, Türk markaları (Flormar, Golden Rose), ürün içerik verisi (Open
Beauty Facts), PDF rapor, çok dillilik ve renk kalibrasyonu.

---

## 11. Claude'dan Dönen JSON (Teknik Ek)

```json
{
  "cilt_analizi": { "ton", "undertone", "hex_tahmini", "guven" },
  "mevsimsel_renk_analizi": {
    "mevsim", "alt_tip", "aciklama",
    "uyumlu_renkler": ["#HEX"], "kacinilamasi_gereken_renkler": ["#HEX"]
  },
  "makyaj_onerileri": [{ "kategori", "oneri", "ton", "gerekce" }],
  "dermatoloji_raporu": {
    "nem_seviyesi", "gozenek_yapisi", "pigmentasyon", "iltihap_belirtileri",
    "gunes_hasari", "genel_deger", "oneriler": [...], "dermatologa_git": false
  },
  "cilt_bakim": { "kullanmali": [...], "kacinmali": [...] },
  "tahmin_edilen_alanlar": [],
  "uyari": "Tıbbi teşhis değildir..."
}
```
Yüz yoksa: `{ "hata": "yuz_yok", "mesaj": "..." }`

---

## 12. Demo Öncesi Kontrol Listesi

- [ ] `backend/.env` içinde geçerli `ANTHROPIC_API_KEY` var mı? (Yoksa hiçbir şey çalışmaz.)
- [ ] Backend çalışıyor mu? `cd backend && python app.py` → http://localhost:5000
- [ ] Frontend çalışıyor mu? `cd frontend && npm run dev` → http://localhost:5173
- [ ] İnternet bağlantısı var mı? (Claude API ve ürün görselleri için gerekli.)
- [ ] Telefondan göstereceksen `frontend/.env` içine bilgisayarın IP'si yazıldı mı?
- [ ] Elinde hazır 1-2 net yüz fotoğrafı var mı? (Demo akışını hızlandırır.)

---

## 13. 🍎 Mac'te Adım Adım Çalıştırma (Hiçbir Adımı Atlamadan)

> İlk defa çalıştıracaksan bu listeyi sırayla, hiç atlamadan uygula. Komutları **Terminal**
> uygulamasına yazıp her satırın sonunda **Enter**'a basacaksın. (Terminal'i açmak için:
> `Command (⌘) + Boşluk` → "Terminal" yaz → Enter.)

### Bölüm A — Bir Kerelik Kurulumlar (sadece ilk seferde)

**Adım 1 — Homebrew kur** (Mac'e program kurmayı kolaylaştıran araç). Terminal'e yapıştır:
```bash
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
```
Kurulum şifre isteyebilir (Mac kullanıcı şifren). Yazarken ekranda görünmez, normaldir. Bitince
Terminal'in dediği "Next steps" komutlarını da çalıştır (genelde 2 satır `echo ... >> ...`).

**Adım 2 — Python ve Node'u kur:**
```bash
brew install python node
```

**Adım 3 — Kurulumu doğrula** (sürüm numarası görmelisin, hata değil):
```bash
python3 --version
node --version
npm --version
```

### Bölüm B — Projeyi Hazırla (sadece ilk seferde)

**Adım 4 — Proje klasörüne gir.** (Proje masaüstündeyse:)
```bash
cd ~/Desktop/makeup-advisor
```
> Klasör başka yerdeyse `cd ` yazıp klasörü Finder'dan Terminal'e **sürükle-bırak** yap, Enter'a bas.

**Adım 5 — Backend (sunucu) kütüphanelerini kur:**
```bash
cd backend
pip3 install -r requirements.txt
```

**Adım 6 — API anahtarı dosyasını oluştur:**
```bash
cp .env.example .env
```

**Adım 7 — API anahtarını gir.** Dosyayı not defterinde aç:
```bash
open -e .env
```
Açılan dosyada `ANTHROPIC_API_KEY=sk-ant-xxxx...` satırındaki `sk-ant-xxxx...` kısmını
**kendi gerçek anahtarınla** değiştir (anahtarı https://console.anthropic.com adresinden alırsın),
kaydet (`⌘+S`) ve kapat. **Bu adım olmadan analiz çalışmaz.**

**Adım 8 — Frontend (arayüz) kütüphanelerini kur:**
```bash
cd ../frontend
npm install
cp .env.example .env
```

### Bölüm C — Her Çalıştırmada Yapılacaklar

> İki ayrı sunucu gerekiyor, yani **iki ayrı Terminal sekmesi** açacaksın.
> (Yeni sekme: `⌘ + T`.)

**Adım 9 — 1. Terminal sekmesi: Backend'i başlat**
```bash
cd ~/Desktop/makeup-advisor/backend
python3 app.py
```
"Running on http://127.0.0.1:5000" yazısını görünce backend hazırdır. **Bu sekmeyi kapatma.**

**Adım 10 — 2. Terminal sekmesi aç (`⌘+T`): Frontend'i başlat**
```bash
cd ~/Desktop/makeup-advisor/frontend
npm run dev
```
"Local: http://localhost:5173/" yazısını göreceksin. **Bu sekmeyi de kapatma.**

**Adım 11 — Siteyi aç.** Tarayıcıda (Safari/Chrome) şu adrese git:
```
http://localhost:5173
```

**Adım 12 — Kapatmak istediğinde:** Her iki Terminal sekmesinde `Control (^) + C` tuşla.

### Sık Karşılaşılan Sorunlar
- **"command not found: brew/python3/npm"** → İlgili kurulum adımını (1-2) atlamışsındır.
- **Sitede "Analiz Et" deyince hata** → `backend/.env` içine geçerli API anahtarı koymadın (Adım 7).
- **"Sunucuya bağlanılamadı"** → Backend sekmesi (Adım 9) kapanmış; tekrar başlat.
- **Site açılmıyor** → Frontend sekmesi (Adım 10) çalışıyor mu kontrol et.

---

## 14. 🧒 Bu Program Nasıl Çalışır? (Hiç Teknik Bilmeyene)

Programı bir **restorana** benzetelim. Üç çalışan var:

1. **Tarayıcı / Site (Garson) — "Frontend"**
   Senin gördüğün, tıkladığın renkli ekran. Fotoğrafını ve sorularını alır, sonucu sana güzelce
   gösterir. Ama kendisi yemek pişirmez; siparişi mutfağa götürür. (Teknik adı: React arayüzü.)

2. **Sunucu (Mutfak) — "Backend"**
   Garsonun getirdiği siparişi alır, düzenler, gizli "şef"e iletir, gelen cevabı kontrol edip
   garsona geri verir. En önemli görevi: **gizli anahtarı (API key) saklamak.** (Teknik adı: Flask sunucusu.)

3. **Yapay Zekâ (Usta Şef) — "Claude API"**
   Asıl işi yapan uzman. Fotoğrafa bakar, "bu cilt sıcak alt tonlu, şu renkler yakışır" gibi
   profesyonel analizi üretir. Mutfağın dışında, internette duran çok yetenekli bir şef gibidir.

**Bir analizin yolculuğu (sipariş gibi):**
```
Sen fotoğraf yükle → GARSON (site) siparişi alır
   → MUTFAK (sunucu) düzenler, gizli anahtarla ŞEF'e gönderir
      → ŞEF (yapay zekâ) analizi yapar, cevabı yollar
   → MUTFAK cevabı kontrol eder
→ GARSON sonucu sana şık kartlarda gösterir
```

**Neden "garson doğrudan şefe gitmiyor"?** Çünkü şefe ulaşmak için gizli bir **anahtar** (para gibi,
kullandıkça ücretlenir) gerekiyor. Bu anahtar garsonun (tarayıcının) cebinde olsaydı, siteye giren
**herkes onu çalıp** senin hesabına harcama yapabilirdi. O yüzden anahtar sadece **mutfakta (sunucuda)**
durur — projenin en önemli güvenlik kararı budur.

**"localhost", "port", "API" ne demek? (çok kısa):**
- **localhost** = "bu bilgisayar". Site senin kendi bilgisayarında çalışıyor, internette yayında değil.
- **Port (5000 / 5173)** = aynı bilgisayardaki farklı "kapı numaraları". Mutfak 5000 kapısında,
  garson 5173 kapısında durur; karışmasınlar diye.
- **API** = iki programın birbiriyle konuşma dili/yöntemi. Garson ile mutfak, mutfak ile şef hep
  API ile konuşur.

---

## 15. 🔍 Karşılaştırma Özelliği Nerede? Nasıl Kullanılır?

> Sitede karşılaştırmayı bulamamanın sebebi: o, ana (Analiz) sayfasında **değil**, ayrı bir
> sayfada. Ve "Karşılaştır" butonu **ancak ürün seçince** ekrana gelir. Adım adım:

1. Sitenin **en üstündeki menüden** (sağ üstte) **"Karşılaştırma"** sekmesine tıkla.
   (Ana sayfadaki "Analiz" sekmesinin yanında.) Adres çubuğunda `/urunler` yazar.
2. Açılan sayfada bir **ürün kataloğu** (rujlar) ve üstte **kategori butonları**
   (Ruj / Fondöten / Allık) görürsün.
3. **2 veya 3 ürüne tıkla** — seçtiklerinin köşesinde 1, 2, 3 numarası ve pembe çerçeve belirir.
4. Ürün seçer seçmez **aşağıda bir kutu açılır** ve sağında **"Karşılaştır"** butonu çıkar.
   → İşte aradığın yer burası. (Hiç ürün seçmezsen bu buton görünmez!)
5. **"Karşılaştır"** butonuna bas. Yapay zekâ, seçtiğin ürünleri **senin cilt analizine göre**
   kıyaslar; her birine 1–10 uygunluk puanı, artıları, eksileri verir ve **en uygun olanı** işaretler.

**İpucu:** Karşılaştırmanın *kişiye özel* olması için önce **Analiz** sayfasından bir analiz
yaptırmış olman gerekir (sonuç hafızaya kaydedilir). Analiz yapmadıysan da karşılaştırma çalışır,
ama genel ölçütlerle yapılır. Karşılaştırma sayfasının üstünde yeşil "✓ Cilt analizin bağlı" yazısı
varsa kişiselleştirme aktiftir.

> **Önemli:** "Analiz Et" ve "Karşılaştır" işlemlerinin ikisi de geçerli bir **API anahtarı** ister
> (Bölüm 13, Adım 7). Anahtar yoksa butonlar çalışır ama sonuç yerine hata gösterir.

---

## 16. 🎤 Sıfırdan Sunum Senaryosu (Web Bilmeyen Biri Bile Okuyup Sunabilir)

> Bu bölümü baştan sona okuyarak sunumu yapabilirsin. **🗣️ = sesli söyleyeceğin cümleler**,
> **👉 = o sırada ne yapacağın/tıklayacağın**. Teknik bir şey sorulursa Bölüm 10'daki Soru-Cevap'a
> ve Bölüm 14'teki "restoran" benzetmesine bak. Sakin ol; akış basit.

### Adım 0 — Sunumdan Önce (kendin için hazırlık)
👉 Backend ve frontend'i çalıştır (Bölüm 13). Tarayıcıda `http://localhost:5173` açık olsun.
Elinde 1-2 net yüz fotoğrafı hazır olsun. İnternet bağlı olsun.

### Adım 1 — Açılış / Tanıtım (~30 saniye)
🗣️ "Merhaba, ben [adın]. Projem, yapay zekâ destekli bir **cilt tonu ve renk analizi**
uygulaması. Kısaca: kullanıcı yüzünün fotoğrafını yüklüyor, yapay zekâ cildini analiz edip ona
**hangi renklerin yakıştığını, hangi makyaj ve bakım ürünlerinin uygun olduğunu** söylüyor."

🗣️ "Projeyi şu üç parçadan oluşturdum: gördüğünüz **web arayüzü**, arka planda çalışan bir
**sunucu**, ve analizi yapan **yapay zekâ**. Şimdi canlı göstereceğim."

### Adım 2 — Problemi Anlat (~30 saniye)
🗣️ "İnsanların çoğu kendi **cilt tonunu** ve özellikle **alt tonunu** (sıcak mı soğuk mu)
bilmez; yanlış fondöten ya da ruj seçer. Profesyonel danışmanlık ise herkese ulaşmaz. Ben de bu
uzmanlığı yapay zekâ ile herkesin erişebileceği bir uygulamaya dönüştürdüm."

### Adım 3 — Canlı Demo: Analiz (~1.5 dakika)
👉 Ana sayfada **"Fotoğraf Seç"** ile bir yüz fotoğrafı yükle.
🗣️ "Önce bir yüz fotoğrafı yüklüyorum. İsteyen, elindeki gerçek dermatoloji raporunu da
ekleyebiliyor — opsiyonel."

👉 Cilt tipi / yaş gibi formu doldur (ya da 'Bilmiyorum' bırak).
🗣️ "Birkaç basit soru var. Bilmediğim alanları 'Bilmiyorum' bırakabiliyorum; o zaman yapay zekâ
fotoğraftan tahmin ediyor ve bunu 'tahmini' diye işaretliyor — yani şeffaf davranıyor."

👉 **"Analiz Et"**e bas, yükleme animasyonunu göster, sonucu bekle.
🗣️ "Şimdi yapay zekâ fotoğrafı inceliyor. Birkaç saniye sürüyor."

👉 Sonuç gelince kartları yukarıdan aşağıya göster.
🗣️ "İşte sonuç. Burada **cilt tonu ve alt ton**, şurada **mevsimsel renk analizi** — yani bana
yakışan ve kaçınmam gereken renkler. Burada **dermatolojik bir ön değerlendirme**, sonra
**makyaj önerileri** ve **cilt bakım** planı. En altta da analiz hakkında soru sorabildiğim bir
**yapay zekâ danışman sohbeti** var."

👉 (İstersen) sohbete bir soru yaz: "Bu fondöteni neden önerdin?" ve cevabı göster.

### Adım 4 — Canlı Demo: Karşılaştırma (~1 dakika)
👉 Üst menüden **"Karşılaştırma"**ya tıkla.
🗣️ "İkinci sayfada bir ürün kataloğu var — gerçek markalar. Buradan 2-3 ürün seçip
karşılaştırabiliyorum."

👉 2-3 rujа tıkla (köşelerinde numara çıkacak), sonra **"Karşılaştır"**a bas.
🗣️ "Yapay zekâ, seçtiğim ürünleri **benim cilt analizime göre** kıyaslıyor; her birine
**1-10 puan** veriyor, artılarını eksilerini yazıyor ve **en uygun olanı** işaretliyor."

### Adım 5 — Teknik Tarafı (Basitçe, ~1 dakika)
🗣️ "Teknik olarak üç katmanlı bir yapı kurdum: arayüzü **React** ile, sunucuyu **Python/Flask**
ile yazdım, analiz için de **Anthropic'in Claude** yapay zekâsını kullandım."

🗣️ "En önemli kararım şu: yapay zekâya erişim için gizli bir **anahtar** gerekiyor ve bu para
gibi, kullandıkça ücretleniyor. Bu anahtarı tarayıcıya koysaydım herkes çalabilirdi; o yüzden
anahtarı **yalnızca sunucuda** sakladım. Yani tarayıcı asla doğrudan yapay zekâya bağlanmıyor,
hep güvenli sunucu üzerinden geçiyor."

🗣️ "Bir de cildin **rengini** (fotoğraftan okunabilir) ile **tipini** (yağlı/kuru — fotoğraftan
okunamaz, fizyolojik) ayırdım: rengi yapay zekâ buluyor, tipi kullanıcıya soruyorum. Bu, sonucu
bilimsel olarak daha güvenilir yapıyor."

### Adım 6 — Kapanış (~20 saniye)
🗣️ "Özetle: çok-kipli yapay zekâyı gerçek bir problemde, güvenli ve şeffaf bir yazılım
mimarisiyle kullandım. Teşekkür ederim, sorularınızı bekliyorum."

### 🆘 Sunumda Takılırsan (kurtarıcı cümleler)
- Demo çalışmazsa: 🗣️ "İnternet/anahtar kaynaklı geçici bir bağlantı sorunu; mimari ve ekranları
  anlatmaya devam edeyim." → Bölüm 9'daki ekran görüntülerinden anlat.
- Çok teknik bir soru gelirse: 🗣️ "Bunu mimari açıdan şöyle çözdüm…" deyip Bölüm 14'teki
  **restoran benzetmesini** (Garson = arayüz, Mutfak = sunucu, Şef = yapay zekâ) kullan.
- Bilmediğin bir şey sorulursa: 🗣️ "Bunu bir sınırlılık/gelecek çalışma olarak not aldım"
  demek tamamen kabul edilebilir (bkz. Bölüm 10 son sorular).

> **Altın kural:** Panik yok. Bu uygulamada "doğru/yanlış" teknik jargon yarışı yok; sen ne
> yaptığını **kendi cümlelerinle** anlatabildiğin sürece sunum başarılıdır. Bu senaryoyu 1-2 kez
> sesli prova et, yeter.
