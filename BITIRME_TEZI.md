<div class="cover-head">
<p class="uni-name">İSTANBUL ESENYURT ÜNİVERSİTESİ<br>MİMARLIK VE MÜHENDİSLİK FAKÜLTESİ<br>BİLGİSAYAR MÜHENDİSLİĞİ BÖLÜMÜ</p>
<img class="cover-logo" src="img.png" alt="İstanbul Esenyurt Üniversitesi Logosu">
</div>

# YAPAY ZEKÂ DESTEKLİ CİLT TONU ANALİZİ, MEVSİMSEL RENK ANALİZİ VE KİŞİSELLEŞTİRİLMİŞ MAKYAJ/BAKIM ÖNERİ SİSTEMİ

### Bitirme Tezi / Projesi

<div class="cover-info">
<p><strong>Hazırlayan:</strong> Esma Tosun</p>
<p><strong>Öğrenci No:</strong> 2222120048</p>
<p><strong>Danışman:</strong> Dr. Yousef Farangh</p>
<p><strong>Bölüm:</strong> Bilgisayar Mühendisliği</p>
<p><strong>Üniversite / Fakülte:</strong> İstanbul Esenyurt Üniversitesi — Mimarlık ve Mühendislik Fakültesi</p>
<p><strong>Tarih:</strong> 19.06.2026</p>
</div>

---

## ÖZET

Bu çalışmada, kullanıcıların yükledikleri yüz fotoğrafından cilt tonunu ve alt tonunu
(undertone) otomatik olarak analiz eden; bu analize ve kullanıcının beyan ettiği cilt
tipi/hassasiyet bilgilerine dayanarak kişiselleştirilmiş makyaj önerileri, mevsimsel renk
analizi, dermatolojik değerlendirme ve cilt bakım planı üreten web tabanlı bir karar destek
sistemi tasarlanmış ve gerçekleştirilmiştir.

Sistem; çok sayfalı modern bir kullanıcı arayüzü (React + React Router + Vite + Tailwind CSS),
API anahtarını gizleyen bir aracı sunucu katmanı (Python + Flask) ve analiz motoru olarak büyük
dil modeli tabanlı çok-kipli (multimodal) bir yapay zekâ servisi (Anthropic Claude — Vision)
kullanan üç katmanlı bir mimari üzerine kurulmuştur. Görüntü ve form verileri istemciden
sunucuya iletilir; sunucu bu verileri yapılandırılmış bir komut (prompt) hâline getirerek yapay
zekâ servisine gönderir ve dönen yapılandırılmış JSON yanıtını doğrulayarak istemciye aktarır.

Temel analizin yanı sıra sistem dört ileri modül içerir: (i) İlkbahar/Yaz/Sonbahar/Kış
tipolojisine dayalı **mevsimsel renk analizi**, (ii) yapay zekâ tabanlı **dermatolojik
değerlendirme** ve isteğe bağlı olarak kullanıcının gerçek dermatoloji raporunu ikinci bir
görsel olarak okuyabilme, (iii) analiz bağlamını koruyarak çalışan **çok-turlu sohbet (danışman)
modu** ve (iv) gerçek marka ürünlerinden oluşan bir katalog üzerinde, kullanıcının cilt
profiline göre yapay zekâ destekli **ürün karşılaştırması**.

Geliştirilen sistem, "cilt tonu" (fotoğraftan okunabilir) ile "cilt tipi" (fotoğraftan
güvenilir okunamaz, kullanıcıdan alınır) ayrımını net biçimde ele almakta; kullanıcının bilgi
vermediği alanlarda yapay zekânın tahmin yapmasına izin vererek bu tahminleri arayüzde şeffaf
biçimde işaretlemektedir. Ayrıca API anahtarı güvenliği, hata yönetimi, girdi doğrulama, yüz
doğrulaması ve tıbbi sorumluluk reddi gibi profesyonel yazılım gereksinimleri de
karşılanmıştır.

**Anahtar Kelimeler:** Cilt Tonu Analizi, Mevsimsel Renk Analizi, Yapay Zekâ, Büyük Dil Modeli,
Çok-Kipli Yapay Zekâ, Bilgisayarlı Görü, Öneri Sistemi, Web Uygulaması, React, Flask, Claude API.

---

## ABSTRACT

This study presents the design and implementation of a web-based decision support system that
automatically analyzes the skin tone and undertone of a user from an uploaded facial photograph,
and generates personalized makeup recommendations, seasonal color analysis, a dermatological
assessment and a skincare plan based on this analysis and the user's self-declared skin type and
sensitivity information.

The system is built upon a three-tier architecture consisting of a multi-page modern user
interface (React + React Router + Vite + Tailwind CSS), an intermediary server layer that
conceals the API key (Python + Flask), and a multimodal large-language-model-based artificial
intelligence service (Anthropic Claude — Vision) as the analysis engine. Image and form data are
transmitted from the client to the server; the server constructs a structured prompt, sends it to
the AI service, validates the returned structured JSON response, and forwards it to the client.

In addition to the core analysis, the system provides four advanced modules: (i) **seasonal color
analysis** based on the Spring/Summer/Autumn/Winter typology, (ii) an AI-based **dermatological
assessment**, optionally reading the user's real dermatology report as a second image, (iii) a
**multi-turn chat (advisor) mode** that preserves the analysis context, and (iv) AI-assisted
**product comparison** over a catalogue of real brand products, ranked by the user's skin profile.

The developed system clearly addresses the distinction between "skin tone" (readable from a
photograph) and "skin type" (not reliably readable from a photograph, thus collected from the
user). Where the user does not provide information, the AI is permitted to make an estimate, and
these estimates are transparently flagged in the interface. Professional software requirements
such as API key security, error handling, input validation, face validation, and a medical
disclaimer are also satisfied.

**Keywords:** Skin Tone Analysis, Seasonal Color Analysis, Artificial Intelligence, Large
Language Model, Multimodal AI, Computer Vision, Recommendation System, Web Application, React,
Flask, Claude API.

---

## İÇİNDEKİLER

1. Giriş
   - 1.1. Çalışmanın Amacı
   - 1.2. Çalışmanın Kapsamı
   - 1.3. Çalışmanın Önemi ve Katkıları
   - 1.4. Tezin Organizasyonu
2. Problemin Tanımı ve Motivasyon
3. Literatür ve İlgili Çalışmalar
   - 3.1.–3.4. Cilt Tonu, Mevsimsel Renk, Bilgisayarlı Görü, LLM Yaklaşımı
   - 3.5. Mevcut Uygulamalarla Karşılaştırma
   - 3.6. Bu Çalışmanın Konumu
4. Sistem Gereksinimleri Analizi
   - 4.1. Fonksiyonel Gereksinimler
   - 4.2. Fonksiyonel Olmayan Gereksinimler
   - 4.3. Kapsam Dışı (Demo Sınırı)
   - 4.4. Kullanım Senaryoları (Use Cases)
5. Sistem Mimarisi ve Tasarımı
   - 5.1. Üç Katmanlı Mimari
   - 5.2.–5.4. Bileşenler, Yönlendirme, Durum Makinesi
   - 5.5. Tasarım Desenleri ve İlkeleri
6. Kullanılan Teknolojiler
7. Gerçekleştirme (Implementation)
   - 7.1. Backend Katmanı
   - 7.2. Yapay Zekâ Entegrasyonu ve Komut Mühendisliği
   - 7.3. Frontend Katmanı
   - 7.4. İleri Modüller (Mevsimsel Renk, Dermatoloji, Sohbet, Ürün Karşılaştırma)
8. Veri Akışı ve Senaryo
9. Güvenlik ve Gizlilik
10. Hata Yönetimi ve Dayanıklılık
11. Test ve Değerlendirme
    - 11.1. Yapılan Doğrulamalar
    - 11.2. Değerlendirme Kriterleri (Önerilen)
    - 11.3. Örnek Test Senaryoları
    - 11.4. Tartışma
12. Karşılaşılan Zorluklar ve Çözümler
13. Etik ve Yasal Hususlar
    - 13.1. Tıbbi Sorumluluk
    - 13.2. Adillik ve Önyargı (Bias)
    - 13.3. Gizlilik ve Kişisel Verilerin Korunması
14. Sınırlılıklar
15. Gelecek Çalışmalar
16. Sonuç
17. Kaynakça
- Ekler
   - Ek-A: Kurulum ve Çalıştırma Talimatı
   - Ek-B: Proje Dizin Yapısı
   - Ek-C: Ekran Görüntüleri
   - Ek-D: Kavramlar ve Terimler Sözlüğü

---

## 1. GİRİŞ

Kişisel bakım ve kozmetik sektörü, dijitalleşmenin etkisiyle hızla dönüşmektedir. Tüketiciler,
kendilerine en uygun makyaj ve cilt bakım ürünlerini seçerken giderek artan oranda dijital
araçlara başvurmaktadır. Ancak doğru ürün seçimi; cilt tonu, alt ton (undertone), cilt tipi ve
kişisel hassasiyetler gibi birden çok değişkene bağlı olduğundan, uzman bilgisi gerektiren
karmaşık bir süreçtir. Bu süreçte yapılan hatalar, hem maddi kayba hem de cilt sağlığı açısından
olumsuz sonuçlara yol açabilir.

Bu projede, söz konusu uzmanlık ihtiyacını teknolojiyle desteklemek amacıyla, yapay zekâ tabanlı
bir cilt tonu analizi ve kişiselleştirilmiş öneri sistemi geliştirilmiştir. Sistem, kullanıcının
yüz fotoğrafını ve birkaç temel bilgisini alarak; (i) cilt tonuna uygun makyaj ürünleri, (ii)
hangi renklerin kişiye yakışacağını belirleyen mevsimsel renk analizi, (iii) dermatolojik bir
ön değerlendirme, (iv) cilt tipine ve hassasiyetlerine göre kullanılması ve kaçınılması gereken
cilt bakım önerilerini, her biri gerekçesiyle birlikte profesyonel bir web arayüzünde
sunmaktadır. Kullanıcı, analiz sonrasında bir yapay zekâ danışmanla sohbet edebilmekte ve gerçek
ürünleri kendi cilt profiline göre karşılaştırabilmektedir.

Geleneksel yöntemlerde cilt tonu analizi; ya bir uzmanın öznel değerlendirmesine ya da aydınlatma
koşullarına son derece duyarlı, özel olarak kalibre edilmiş bilgisayarlı görü algoritmalarına
dayanmaktadır. Bu çalışmada ise, son yıllarda görüntü ve metni aynı anda yorumlayabilen çok-kipli
(multimodal) büyük dil modellerinin (LLM) ulaştığı olgunluk seviyesinden yararlanılmış; tek bir
yapay zekâ çağrısıyla hem cilt tonu hem mevsimsel renk paleti hem de dermatolojik ön değerlendirme
ve gerekçeli öneriler üretebilen bütünleşik bir karar destek sistemi tasarlanmıştır.

### 1.1. Çalışmanın Amacı

Bu çalışmanın temel amacı, profesyonel kozmetik danışmanlığında ihtiyaç duyulan uzman bilgisini
yapay zekâ ile destekleyerek; yalnızca bir yüz fotoğrafı ve birkaç basit soru aracılığıyla,
kullanıcıya kişiye özel ve **gerekçeli** makyaj ile cilt bakım önerileri sunan, güvenli ve
genişletilebilir bir web uygulaması geliştirmektir. Alt amaçlar şunlardır:

- Çok-kipli bir büyük dil modelinin gerçek bir uygulama alanında (kozmetik danışmanlık) etkili
  biçimde nasıl kullanılabileceğini göstermek.
- Cilt tonu (renk) ile cilt tipi (fizyolojik davranış) ayrımını bilimsel olarak savunulabilir bir
  tasarımla ele almak.
- Yapay zekâ servislerine erişimde kritik olan gizli anahtar güvenliğini, katmanlı bir aracı
  (proxy) mimari ile sağlamak.
- Yapay zekâdan, arayüzün güvenle işleyebileceği yapılandırılmış (JSON) ve tutarlı çıktı elde etmek
  için komut mühendisliği (prompt engineering) ve savunmacı ayrıştırma yöntemlerini uygulamak.

### 1.2. Çalışmanın Kapsamı

Çalışma; bir yüz fotoğrafından cilt tonu/undertone tespiti, mevsimsel renk analizi, dermatolojik ön
değerlendirme, gerekçeli makyaj ve cilt bakım önerileri, analiz bağlamını koruyan çok-turlu
danışman sohbeti ve gerçek ürünler üzerinde yapay zekâ destekli karşılaştırma modüllerini
kapsamaktadır. Sistem, üç katmanlı (sunum–uygulama–yapay zekâ) bir mimari ile gerçekleştirilmiştir.
Kullanıcı hesabı/kimlik doğrulama, kalıcı veri tabanı, üretim ölçeğinde dağıtım ve e-ticaret
entegrasyonu, akademik bir bitirme projesi kapsamı gözetilerek bu çalışmanın dışında bırakılmıştır
(bkz. Bölüm 4.3).

### 1.3. Çalışmanın Önemi ve Katkıları

Bu çalışmanın başlıca katkıları şu şekilde özetlenebilir:

1. **Uygulamalı katkı:** Özel bir model eğitimi yapmadan, hazır bir çok-kipli LLM'in doğru yazılım
   mühendisliği pratikleriyle (katmanlı mimari, güvenlik, hata yönetimi) bütünleştirilmesiyle
   çalışan, uçtan uca bir sistem ortaya konmuştur.
2. **Kavramsal katkı:** Cilt tonu ile cilt tipinin farklı kaynaklardan (fotoğraf vs. kullanıcı
   beyanı) elde edilmesi gerektiği tasarım ilkesi açıkça formüle edilmiş ve uygulanmıştır.
3. **Şeffaflık katkısı:** Yapay zekânın tahmin ettiği alanların arayüzde açıkça işaretlenmesiyle,
   açıklanabilirlik ve kullanıcı güveni gözetilmiştir.
4. **Yeniden kullanılabilirlik:** Aynı analiz bağlamının sohbet ve ürün karşılaştırma gibi farklı
   görevlerde yeniden kullanılabilmesiyle, tek bir LLM'in çok amaçlı bir danışmanlık motoru olarak
   konumlandırılabileceği gösterilmiştir.

### 1.4. Tezin Organizasyonu

Tezin geri kalanı şu şekilde düzenlenmiştir: Bölüm 2 problemi ve motivasyonu tanımlar; Bölüm 3
literatür ve ilgili çalışmaları inceler; Bölüm 4 sistem gereksinimlerini ve kullanım senaryolarını
ortaya koyar; Bölüm 5 sistem mimarisini ve tasarımını açıklar; Bölüm 6 kullanılan teknolojileri
gerekçeleriyle sunar; Bölüm 7 gerçekleştirme (implementation) detaylarını verir; Bölüm 8 veri akışını
ele alır; Bölüm 9 ve 10 sırasıyla güvenlik/gizlilik ile hata yönetimini tartışır; Bölüm 11 test ve
değerlendirmeyi, Bölüm 12 karşılaşılan zorlukları sunar; Bölüm 13 etik ve yasal hususları ele alır;
Bölüm 14 sınırlılıkları, Bölüm 15 gelecek çalışmaları açıklar ve Bölüm 16 çalışmayı sonuçlandırır.
Ekler bölümünde kurulum talimatı, dizin yapısı, ekran görüntüleri ve terimler sözlüğü yer alır.

---

## 2. PROBLEMİN TANIMI VE MOTİVASYON

### 2.1. Problem

Kozmetik ürün seçiminde karşılaşılan temel problemler şunlardır:

1. **Uzman erişiminin kısıtlı olması:** Profesyonel güzellik danışmanlığına herkesin erişimi
   yoktur; bu hizmet zaman ve maliyet gerektirir.
2. **Cilt tonu/undertone tespitinin zorluğu:** Çoğu kullanıcı kendi cilt tonunu ve özellikle alt
   tonunu (sıcak/soğuk/nötr) doğru tespit edemez. Bu durum, yanlış fondöten tonu seçimine yol
   açar.
3. **Cilt tipi ile cilt tonunun karıştırılması:** Cilt tonu (renk) ile cilt tipi
   (yağlı/kuru/karma/hassas) sıklıkla birbirine karıştırılır; oysa bunlar farklı ürün gruplarını
   ilgilendirir.
4. **Hangi rengin yakıştığının bilinmemesi:** Kullanıcılar, ten rengiyle uyumlu giysi/makyaj
   renklerini seçerken sezgisel davranır; sistematik bir renk analizi yöntemi (mevsimsel renk
   analizi) çoğu kişi tarafından bilinmez.
5. **Bilgi kirliliği:** İnternet üzerinde standartlaştırılmamış, çelişkili öneriler mevcuttur.

### 2.2. Çözüm Yaklaşımı ve Temel Tasarım Kararı

Bu projedeki en kritik kavramsal tasarım kararı, **cilt tonu ile cilt tipini birbirinden
ayırmaktır:**

- **Cilt TONU/RENGİ** bir fotoğraftan görüntü analizi ile makul biçimde okunabilir. Bu nedenle
  ton ve undertone tespiti yapay zekâya bırakılmıştır.
- **Cilt TİPİ** (yağlı/kuru/karma/hassas) bir fotoğraftan güvenilir biçimde okunamaz; çünkü
  cildin sebum üretimi, nem dengesi ve reaktifliği görsel değil fizyolojik özelliklerdir. Bu
  nedenle cilt tipi kullanıcıya bir form aracılığıyla sorulmuştur.

Bu ayrım, sistemin bilimsel olarak savunulabilir ve sonuçlarının daha güvenilir olmasını sağlar.
Dermatolojik değerlendirme modülünde de aynı şeffaflık ilkesi korunur: yapay zekâ yalnızca
gözleme dayalı bir ön değerlendirme sunar, teşhis koymaz ve ciddi durumlarda dermatoloğa
yönlendirir.

### 2.3. Motivasyon

Büyük dil modellerinin (LLM) çok-kipli (metin + görüntü) yetenek kazanmasıyla birlikte, daha önce
özel olarak eğitilmiş bilgisayarlı görü modelleri gerektiren görevler, artık genel amaçlı yapay
zekâ servisleriyle hızla prototiplenebilmektedir. Bu proje, bu yeni nesil çok-kipli yapay zekânın
gerçek bir kullanım senaryosunda (kozmetik danışmanlık) nasıl uygulanabileceğini, doğru yazılım
mühendisliği pratikleriyle (katmanlı mimari, güvenlik, hata yönetimi) birlikte göstermeyi
amaçlamaktadır. Çok-turlu sohbet ve ürün karşılaştırma modülleri, aynı analiz bağlamının farklı
görevlerde (soru-cevap, kıyaslama) yeniden kullanılabileceğini göstererek tek bir LLM'in çok
amaçlı bir danışmanlık motoru olarak konumlandırılabileceğini ortaya koyar.

---

## 3. LİTERATÜR VE İLGİLİ ÇALIŞMALAR

### 3.1. Cilt Tonu Sınıflandırması

Cilt tonu sınıflandırmasında akademik ve endüstriyel olarak çeşitli ölçekler kullanılır:

- **Fitzpatrick Cilt Tipi Ölçeği:** Cildin güneşe (UV) tepkisine göre I–VI arası altı tipe ayıran,
  dermatolojide yaygın bir sınıflandırmadır.
- **Monk Skin Tone (MST) Ölçeği:** Yapay zekâda adillik (fairness) çalışmaları için geliştirilmiş,
  daha geniş ton çeşitliliğini temsil eden 10 basamaklı bir ölçektir.
- **Undertone (Alt Ton) Sınıflandırması:** Cildin sıcak (warm), soğuk (cool) veya nötr (neutral)
  alt tona sahip olması; özellikle makyaj ürünü (fondöten, ruj) eşleştirmesinde belirleyicidir.

### 3.2. Mevsimsel Renk Analizi

Mevsimsel renk analizi (seasonal color analysis), bir kişinin ten, göz ve saç rengiyle en uyumlu
renk paletini İlkbahar, Yaz, Sonbahar ve Kış olmak üzere dört ana tipe (ve alt tiplerine) göre
belirleyen, kozmetik ve moda danışmanlığında yaygın olarak kullanılan bir yöntemdir. Temelde
sıcak/soğuk eksenini (undertone) ve değer/kontrast (açıklık-koyuluk) eksenini birleştirir. Bu
proje, söz konusu uzman bilgisini yapay zekânın görüntü yorumuyla birleştirerek kullanıcıya
uyumlu ve kaçınılması önerilen renkleri somut hex kodları ve görsel örnekler (swatch) hâlinde
sunar.

### 3.3. Geleneksel Bilgisayarlı Görü Yaklaşımları

Klasik yaklaşımlar; yüz tespiti (face detection), cilt bölgesi segmentasyonu ve renk uzayı (RGB,
HSV, YCbCr, CIELAB) analizi ile baskın cilt rengini belirleme adımlarını içerir. Bu yaklaşımlar;
aydınlatma koşulları, beyaz dengesi ve kamera farklılıklarına karşı hassastır ve genellikle özel
kalibrasyon gerektirir.

### 3.4. Büyük Dil Modeli (LLM) Tabanlı Çok-Kipli Yaklaşım

Bu projede, sabit bir renk tablosu (look-up table) yerine, çok-kipli bir büyük dil modelinin
(Claude Vision) görüntü yorumlama yeteneğinden yararlanılmıştır. Bu yaklaşımın avantajları:

- Renk analizini doğal dilde gerekçelendirebilmesi,
- Cilt tonu + mevsimsel renk + dermatolojik ön değerlendirme + öneri üretimini **tek bir adımda**
  birleştirebilmesi,
- Kullanıcının metinsel bağlamını (hassasiyet, cilt sorunları) ve isteğe bağlı ikinci bir görseli
  (dermatoloji raporu) analize dahil edebilmesi,
- Aynı bağlamı sohbet ve ürün karşılaştırma gibi farklı görevlerde yeniden kullanabilmesi,
- Esnek ve hızlı prototiplemeye olanak tanıması.

Dezavantajı ise, çıktının deterministik olmaması ve modelin yanıtının yapılandırılmış hâle
getirilmesi için komut mühendisliği (prompt engineering) gerektirmesidir. Bu projede çıktı, katı
bir JSON şeması ile yapılandırılarak ve savunmacı bir ayrıştırma (parse) katmanıyla bu dezavantaj
kontrol altına alınmıştır.

Çok-kipli modellerin bir diğer önemli özelliği, talimat takibi (instruction following) yetenekleridir.
Modele bir sistem komutu (system prompt) aracılığıyla rol ("dermokozmetik danışman"), çıktı biçimi
(katı JSON) ve koşullu davranış (yüz yoksa özel hata) tanımlanabilir. Bu sayede, klasik yaklaşımlarda
ayrı ayrı kodlanması gereken çok sayıda kural, doğal dilde ifade edilen tek bir talimat kümesine
indirgenebilmektedir. Komut mühendisliği, bu çalışmanın temel mühendislik katkılarından biridir ve
Bölüm 7.2'de ayrıntılı olarak ele alınmaktadır.

### 3.5. Mevcut Uygulamalarla Karşılaştırma

Piyasada cilt tonu ve renk analizi sunan çeşitli mobil uygulamalar ve marka temelli "sanal deneme"
(virtual try-on) araçları bulunmaktadır. Bu araçların çoğu; ya tek bir markanın ürün yelpazesine
kilitlenmiş, ya yalnızca renk eşleştirme yapıp gerekçe sunmayan, ya da analizini açıklamayan "kara
kutu" niteliğindeki çözümlerdir. Aşağıdaki tablo, bu çalışmanın söz konusu yaklaşımlardan farkını
özetlemektedir.

| Özellik | Geleneksel CV Uygulamaları | Marka Sanal Deneme Araçları | Bu Çalışma |
|---|:---:|:---:|:---:|
| Gerekçeli öneri (açıklanabilirlik) | Genellikle yok | Yok | Var |
| Mevsimsel renk analizi | Nadiren | Nadiren | Var |
| Dermatolojik ön değerlendirme | Yok | Yok | Var |
| Markadan bağımsızlık | Değişken | Yok (tek marka) | Var |
| Doğal dilde danışman sohbeti | Yok | Yok | Var |
| Tahmin şeffaflığı (işaretleme) | Yok | Yok | Var |
| Aydınlatmaya duyarlılık | Yüksek | Yüksek | Orta |

### 3.6. Bu Çalışmanın Konumu

Yukarıdaki karşılaştırmadan da görülebileceği üzere, bu çalışmanın özgün yönü; tek bir çok-kipli
büyük dil modelini, gerekçelendirme, çok modüllü analiz (ton + mevsim + dermatoloji), markadan
bağımsız ürün karşılaştırma ve bağlam koruyan sohbet yetenekleriyle bütünleştiren, açıklanabilir ve
şeffaf bir mimari sunmasıdır. Çalışma, özel bir veri kümesiyle model eğitmek yerine, hazır bir genel
amaçlı modelin doğru mühendislik kararlarıyla (katmanlı mimari, güvenlik, yapılandırılmış çıktı)
nasıl uçtan uca bir ürüne dönüştürülebileceğini örneklemektedir.

---

## 4. SİSTEM GEREKSİNİMLERİ ANALİZİ

### 4.1. Fonksiyonel Gereksinimler

| No | Gereksinim |
|----|-----------|
| FR-1 | Kullanıcı yüz fotoğrafını (JPG/PNG, ≤5MB) yükleyebilmelidir. |
| FR-2 | Sistem yüklenen fotoğrafın önizlemesini göstermelidir. |
| FR-3 | Kullanıcı cilt tipi, hassasiyet, yaş aralığı ve mevcut cilt sorunlarını girebilmelidir. |
| FR-4 | Her form alanında "Bilmiyorum / Yapay zekâ tahmin etsin" seçeneği bulunmalıdır. |
| FR-5 | Sistem fotoğraftan cilt tonu, undertone, hex renk tahmini ve güven düzeyi üretmelidir. |
| FR-6 | Sistem mevsimsel renk analizi (mevsim, alt tip, uyumlu/kaçınılacak renkler) üretmelidir. |
| FR-7 | Sistem cilt tonuna uygun makyaj önerileri (gerekçeli) üretmelidir. |
| FR-8 | Sistem dermatolojik bir ön değerlendirme üretmeli; ciddi durumda dermatoloğa yönlendirmelidir. |
| FR-9 | Kullanıcı isteğe bağlı olarak gerçek dermatoloji raporunu (ikinci görsel) yükleyebilmelidir. |
| FR-10 | Sistem cilt tipine/hassasiyete göre "kullanmalı" ve "kaçınmalı" bakım önerileri üretmelidir. |
| FR-11 | Yüklenen görsel insan yüzü içermiyorsa sistem anlamlı bir hata döndürmelidir (yüz doğrulaması). |
| FR-12 | Kullanıcı, analiz sonrası bağlamı koruyan çok-turlu bir sohbet ile soru sorabilmelidir. |
| FR-13 | Kullanıcı, ürün kataloğundan 2–3 ürün seçip cilt profiline göre karşılaştırabilmelidir. |
| FR-14 | Verilmeyen bilgiler için yapay zekâ tahmin yapmalı ve bu alanlar "tahmini" işaretlenmelidir. |
| FR-15 | Sistem tıbbi sorumluluk reddi (disclaimer) göstermelidir. |

### 4.2. Fonksiyonel Olmayan Gereksinimler

| No | Gereksinim |
|----|-----------|
| NFR-1 | **Güvenlik:** API anahtarı asla istemciye gönderilmemeli, yalnızca sunucuda tutulmalıdır. |
| NFR-2 | **Kullanılabilirlik:** Arayüz modern, sade, kozmetik estetiğine uygun ve Türkçe olmalıdır. |
| NFR-3 | **Performans:** Analiz, hızlı bir model ile makul sürede (birkaç saniye) tamamlanmalıdır. |
| NFR-4 | **Dayanıklılık:** Yapay zekâ bozuk yanıt verirse sistem anlamlı bir hata göstermelidir. |
| NFR-5 | **Taşınabilirlik:** Yapılandırma (.env) ortam değişkenleriyle yönetilmeli, gömülmemelidir. |
| NFR-6 | **Bakım Kolaylığı:** Kod katmanlı, yorumlu ve modüler olmalıdır. |
| NFR-7 | **Erişilebilirlik (Yerel Ağ):** Uygulama, aynı ağdaki diğer cihazlardan (telefon) erişilebilmelidir. |

### 4.3. Kapsam Dışı (Demo Sınırı)

Bu bir akademik demo projesi olduğundan; kullanıcı veritabanı, hesap/kimlik doğrulama sistemi,
üretim ölçeğinde dağıtım (deployment) ve e-ticaret entegrasyonu kapsam dışında bırakılmıştır.

### 4.4. Kullanım Senaryoları (Use Cases)

Sistemin temel kullanım senaryoları aşağıda aktör, ön koşul, akış ve sonuç adımlarıyla
tanımlanmıştır.

**UC-1: Cilt Analizi Yapma**

- **Aktör:** Son kullanıcı.
- **Ön koşul:** Geçerli bir yüz fotoğrafı; çalışan sunucu ve geçerli API anahtarı.
- **Temel akış:** (1) Kullanıcı yüz fotoğrafını yükler ve önizlemeyi görür. (2) Formu doldurur ya
  da bilinmeyen alanlar için "yapay zekâ tahmin etsin" seçeneğini bırakır. (3) "Analiz Et"e basar.
  (4) Sistem fotoğrafı ve formu sunucuya gönderir; sunucu yapay zekâ servisine iletir. (5) Sonuç
  kartlar hâlinde gösterilir.
- **Alternatif akış:** Fotoğrafta yüz tespit edilemezse, sistem anlamlı bir hata gösterir ve
  kullanıcıyı yeni bir fotoğraf yüklemeye yönlendirir.
- **Sonuç:** Cilt tonu, undertone, mevsimsel renk paleti, dermatolojik ön değerlendirme ve gerekçeli
  öneriler kullanıcıya sunulur; sonuç tarayıcıda saklanır.

**UC-2: Dermatoloji Raporu ile Zenginleştirilmiş Analiz**

- **Aktör:** Son kullanıcı.
- **Ön koşul:** Yüz fotoğrafına ek olarak elektronik bir dermatoloji raporu görseli.
- **Akış:** Kullanıcı, ikinci görsel olarak raporunu yükler; yapay zekâ hem yüzü hem raporu yorumlar
  ve dermatolojik değerlendirmeyi bu ek bağlamla zenginleştirir.
- **Sonuç:** Rapordaki bulguları da dikkate alan, daha bilgilendirici bir ön değerlendirme.

**UC-3: Danışman ile Sohbet**

- **Aktör:** Son kullanıcı.
- **Ön koşul:** Tamamlanmış bir cilt analizi.
- **Akış:** Kullanıcı, "Bu fondöteni neden önerdin?" gibi bir soru yazar; her mesajda cilt analizi
  bağlam olarak modele gönderilir ve kişiye özel, bağlamlı bir yanıt alınır.
- **Sonuç:** Kullanıcı, önerilerin gerekçesini etkileşimli olarak derinlemesine öğrenir.

**UC-4: Ürün Karşılaştırma**

- **Aktör:** Son kullanıcı.
- **Ön koşul:** (İsteğe bağlı) tamamlanmış bir cilt analizi.
- **Akış:** Kullanıcı, kataloğdan 2–3 ürün seçer ve "Karşılaştır"a basar; yapay zekâ, ürünleri (varsa)
  cilt profiline göre değerlendirir.
- **Sonuç:** Her ürün için 1–10 uygunluk skoru, artılar/eksiler ve en uygun ürünün işaretlenmesi.

---

## 5. SİSTEM MİMARİSİ VE TASARIMI

### 5.1. Üç Katmanlı Mimari

Sistem, sorumlulukların ayrılması (separation of concerns) ilkesine uygun olarak üç katmandan
oluşur:

```
┌──────────────────────┐   1. foto (+rapor) base64 + form   ┌──────────────────────┐
│   Sunum Katmanı       │ ─────────────────────────────────► │   Uygulama Katmanı     │
│   React + Router      │     /analyze · /chat · /compare     │   Flask (REST API)     │
│   + Vite + Tailwind   │ ◄───────────────────────────────── │   - API key gizli       │
│   (İstemci/Frontend)  │   4. yapılandırılmış JSON / metin   │   - prompt hazırlar     │
└──────────────────────┘                                     │   - doğrulama           │
                                                              └──────────┬───────────┘
                                                                         │  2. görüntü + prompt
                                                                         ▼
                                                              ┌──────────────────────┐
                                                              │   Yapay Zekâ Katmanı   │
                                                              │   Claude Haiku (Vision)│
                                                              │   3. JSON / metin döner│
                                                              └──────────────────────┘
```

**Mimarinin temel gerekçesi:** İstemcinin doğrudan yapay zekâ servisine bağlanması durumunda API
anahtarının tarayıcıda açığa çıkması kaçınılmazdır. Bu nedenle Flask sunucusu bir **aracı
(proxy)** olarak konumlandırılmıştır. Tüm yapay zekâ çağrıları (analiz, sohbet, karşılaştırma)
sunucu üzerinden geçer; anahtar yalnızca sunucunun `.env` dosyasında bulunur.

### 5.2. Bileşen Görevleri

- **Frontend (React + React Router):** İki sayfalı tek-sayfa uygulama (SPA). Kullanıcı etkileşimi,
  fotoğraf yükleme/önizleme, form yönetimi, durum yönetimi (state machine), sonuçların kart hâlinde
  gösterimi, sohbet arayüzü ve ürün karşılaştırma sayfası.
- **Backend (Flask):** Üç REST uç noktası, girdi doğrulama (boyut/tür/varlık/yüz), komut (prompt)
  oluşturma, yapay zekâ çağrısı, yanıt ayrıştırma (parse) ve hata yönetimi.
- **Yapay Zekâ (Claude Vision):** Görüntü yorumlama, cilt tonu/undertone tespiti, mevsimsel renk
  analizi, dermatolojik ön değerlendirme, yapılandırılmış öneri üretimi, bağlamlı sohbet ve ürün
  karşılaştırma.

### 5.3. Sayfa Yapısı (Routing)

`react-router-dom` ile iki sayfalı bir SPA kurgulanmıştır:

| Sayfa | URL | İçerik |
|-------|-----|--------|
| Analiz | `/` | Fotoğraf yükleme, form, analiz sonuçları, danışman sohbeti |
| Ürün Karşılaştırma | `/urunler` | Ürün kataloğu, seçim ve yapay zekâ karşılaştırması |

İki sayfa arasında veri aktarımı, ek bir API çağrısı olmadan tarayıcının `localStorage`'ı
üzerinden yapılır: Analiz sayfası sonucu `skin_analysis` anahtarına yazar; Ürünler sayfası bu
anahtarı okuyarak karşılaştırmayı kişiselleştirir.

### 5.4. Durum Makinesi (State Machine)

Analiz sayfası, dört durumlu sonlu bir durum makinesi ile yönetilir:

```
   idle ───(Analiz Et)───► loading ───(başarılı)───► result (+ Sohbet aktif)
    ▲                          │
    │                          └──────(hata / yüz yok)──────► error
    │                                                          │
    └────────────(Yeni Analiz / Tekrar Dene)───────────────────┘
```

- **idle:** Başlangıç; yükleme formu gösterilir.
- **loading:** Yapay zekâ analizi sürerken yükleme animasyonu (Loader) gösterilir.
- **result:** Analiz sonucu kartlar hâlinde gösterilir; altta sohbet arayüzü etkinleşir.
- **error:** Anlamlı hata mesajı (örn. "yüz tespit edilemedi") ve "Tekrar Dene" seçeneği gösterilir.

### 5.5. Tasarım Desenleri ve İlkeleri

Sistemin tasarımında, sürdürülebilirliği ve güvenliği artıran bazı yerleşik yazılım mühendisliği
ilke ve desenleri benimsenmiştir:

- **Sorumlulukların Ayrılması (Separation of Concerns):** Sunum, uygulama ve yapay zekâ mantığı
  birbirinden net biçimde ayrılmıştır. Bu, her katmanın bağımsız olarak geliştirilebilmesini ve test
  edilebilmesini sağlar.
- **Aracı (Proxy) Deseni:** İstemci ile dış yapay zekâ servisi arasında konumlanan Flask katmanı,
  hem gizli anahtarı saklar hem de gelen/giden veriyi doğrular ve dönüştürür. Bu, güvenliğin yanı
  sıra istemciyi dış servisin ayrıntılarından soyutlar.
- **Tek Doğruluk Kaynağı (Single Source of Truth):** Analiz sonucu, tarayıcıdaki `localStorage`'da
  tek bir yerde tutulur ve hem sohbet hem ürün karşılaştırma modülleri bu kaynağı okur; böylece
  veri tekrarı ve tutarsızlık önlenir.
- **Durum Makinesi Deseni:** Arayüzün davranışı, sonlu sayıda açıkça tanımlı durum (idle/loading/
  result/error) üzerinden modellenerek öngörülebilir ve hata toleranslı hâle getirilmiştir.
- **Savunmacı Programlama (Defensive Programming):** Yapay zekâ yanıtının belirsizliğine karşı,
  çıktı temizleme, şema doğrulama ve anlamlı hata kodları ile sistemin dayanıklılığı sağlanmıştır.

---

## 6. KULLANILAN TEKNOLOJİLER

| Katman | Teknoloji | Seçim Gerekçesi |
|--------|-----------|-----------------|
| Frontend | **React 18** | Bileşen tabanlı, geniş ekosistem, durum yönetimi kolaylığı. |
| Yönlendirme | **React Router v6** | Çok sayfalı SPA (analiz + ürün karşılaştırma) yapısı. |
| Build Aracı | **Vite 5** | Hızlı geliştirme sunucusu (HMR), modern ES modülleri, `host` ile ağ erişimi. |
| Stil | **Tailwind CSS 3** | Yardımcı sınıf (utility-first) yaklaşımıyla hızlı ve tutarlı tasarım. |
| Backend | **Python 3 + Flask 3** | Hafif, hızlı prototipleme; aracı (proxy) için ideal. |
| CORS | **flask-cors** | Yerel ağdan (telefon) erişim için kaynaklar arası isteklere izin. |
| Yapılandırma | **python-dotenv** | API anahtarının ortam değişkeniyle güvenli yönetimi. |
| Yapay Zekâ | **Anthropic Claude — `claude-haiku-4-5-20251001`** | Çok-kipli (Vision) destekli, hızlı ve maliyet açısından verimli model. |
| AI SDK | **anthropic (Python SDK)** | Resmî istemci; görüntü + metin bloklu mesaj yapısını destekler. |
| Ürün görselleri | **Makeup API CDN + NYX CDN** | Gerçek marka ürün fotoğrafları. |

### 6.1. Model Seçimi

Analiz motoru olarak Claude ailesinin Haiku sınıfı bir modeli (`claude-haiku-4-5-20251001`)
tercih edilmiştir. Bu tercihin gerekçeleri:

- **Çok-kiplilik (Vision):** Görüntüyü (ve gerektiğinde ikinci bir görseli, dermatoloji raporunu)
  doğrudan girdi olarak alabilmesi.
- **Düşük gecikme:** Haiku sınıfı modeller hızlı yanıt verir; etkileşimli bir web uygulaması için
  kritiktir.
- **Maliyet verimliliği:** Demo ve eğitim ölçeği için ekonomik; aynı model hem analiz hem sohbet
  hem karşılaştırma için kullanılır.
- **Talimat takibi:** Katı JSON şemasına uyma ve yüz doğrulaması gibi koşullu davranışlarda
  yeterli yetenek.

---

## 7. GERÇEKLEŞTİRME (IMPLEMENTATION)

Proje, `backend/` ve `frontend/` olmak üzere iki ayrı dizinde yapılandırılmıştır:

```
makeup-advisor/
├── README.md
├── backend/
│   ├── app.py               # Flask: /analyze, /chat, /compare, /health
│   ├── claude_client.py     # Yapay zekâ çağrıları + JSON ayrıştırma
│   ├── prompts.py           # 3 sistem promptu + form→metin dönüştürücüler
│   ├── requirements.txt
│   └── .env.example
└── frontend/
    ├── index.html
    ├── package.json
    ├── vite.config.js        # host: true (yerel ağ erişimi)
    ├── tailwind.config.js
    └── src/
        ├── main.jsx          # BrowserRouter sarmalama
        ├── App.jsx           # Router + NavBar + AnalysisPage (state machine)
        ├── api.js            # Backend çağrıları (analyze, chat, compare)
        ├── components/
        │   ├── UploadForm.jsx     # Yüz fotoğrafı + opsiyonel dermatoloji raporu
        │   ├── ResultView.jsx     # Tüm sonuç bölümleri + sohbet
        │   ├── ChatInterface.jsx  # Çok-turlu sohbet
        │   └── Loader.jsx
        ├── pages/
        │   └── ProductsPage.jsx   # Ürün karşılaştırma sayfası
        └── data/
            └── products.json      # 43 gerçek ürün kataloğu
```

### 7.1. Backend Katmanı

#### 7.1.1. REST Uç Noktaları

Backend dört uç nokta sunar:

- **`GET /api/health`** → `{"status": "ok"}` — Servis sağlık kontrolü.
- **`POST /api/analyze`** → Asıl analiz uç noktası (yüz fotoğrafı + opsiyonel rapor + form).
- **`POST /api/chat`** → Bağlamlı çok-turlu sohbet (konuşma geçmişi + cilt analizi).
- **`POST /api/compare`** → Ürün karşılaştırma (2–3 ürün + cilt analizi).

`POST /api/analyze` için istek gövdesi:

```json
{
  "image_base64": "....",
  "media_type": "image/jpeg",
  "report_base64": "...."   ,   // opsiyonel: dermatoloji raporu
  "report_media_type": "image/jpeg",
  "form": {
    "cilt_tipi": "kuru | yagli | karma | normal | bilmiyorum",
    "hassasiyet": "serbest metin",
    "yas_araligi": "18_alti | 18_25 | 26_35 | 35_arti | ''",
    "cilt_sorunlari": ["akne", "kizariklik"]
  }
}
```

#### 7.1.2. Girdi Doğrulama

Sunucu, istemciden bağımsız olarak (savunmacı programlama) şu doğrulamaları yapar:

1. **Fotoğraf varlığı:** Yoksa `400 Bad Request`.
2. **Görsel türü:** `image/jpeg` veya `image/png` dışında ise `400`.
3. **`data:` öneki temizliği:** `data:image/...;base64,` öneki varsa ayıklanır.
4. **base64 geçerliliği:** Çözümlenemiyorsa `400`. Aynı doğrulama, varsa dermatoloji raporu
   görseline de uygulanır.
5. **Boyut limiti:** Çözümlenen ham görüntü 5MB'ı aşarsa `413 Payload Too Large`. Ayrıca Flask'ın
   `MAX_CONTENT_LENGTH` ayarı ile istek gövdesi 12MB ile sınırlandırılmıştır (yüz + rapor olmak
   üzere iki görsel ve base64 kodlamasının ~%37 şişmesi göz önüne alınarak).
6. **Karşılaştırma sınırı:** `/api/compare` en az 2, en fazla 3 ürün kabul eder; aksi hâlde `400`.

#### 7.1.3. Form Verisinin Komuta Dönüştürülmesi

`prompts.py` içindeki `build_user_context(form)` fonksiyonu, yapılandırılmış form verisini yapay
zekânın anlayacağı okunabilir bir metne çevirir. "Bilmiyorum" seçilen veya boş bırakılan alanlar
için yapay zekâya **tahmin etmesi ve tahmin olduğunu işaretlemesi** talimatı eklenir. Bu, FR-4 ve
FR-14 gereksinimlerinin temelidir.

### 7.2. Yapay Zekâ Entegrasyonu ve Komut Mühendisliği

#### 7.2.1. Mesaj Yapısı

Claude Vision'a gönderilen mesaj, tek bir kullanıcı (user) mesajı içinde **önce görüntü(ler)
bloğu, sonra metin bloğu** olacak şekilde kurgulanır. Dermatoloji raporu yüklendiyse ikinci bir
görüntü bloğu eklenir:

```python
user_content = [
    {"type": "image", "source": {
        "type": "base64", "media_type": media_type, "data": base64_image,
    }},
]
if report_base64:                    # opsiyonel ikinci görsel
    user_content.append({"type": "image", "source": {
        "type": "base64", "media_type": report_media_type, "data": report_base64,
    }})
user_content.append({"type": "text", "text": build_user_context(form)})

message = client.messages.create(
    model="claude-haiku-4-5-20251001",
    max_tokens=2000,
    system=SYSTEM_PROMPT,
    messages=[{"role": "user", "content": user_content}],
)
```

#### 7.2.2. Üç Sistem Komutu (System Prompt)

Sistem, göreve göre üç ayrı sistem komutu kullanır:

| Prompt | Görev |
|--------|-------|
| `SYSTEM_PROMPT` | Yüz doğrulaması + tam analiz (ton, mevsim, makyaj, dermatoloji, bakım) JSON şeması. |
| `CHAT_SYSTEM_PROMPT` | Sohbet modu; çalışma anında cilt analizi sonucuyla zenginleştirilir. |
| `COMPARE_SYSTEM_PROMPT` | Ürün karşılaştırma; uygunluk skoru ve artı/eksi içeren JSON şeması. |

Ana analiz komutunda yapay zekâya "profesyonel güzellik, dermokozmetik ve renk analizi uzmanı"
rolü verilmiştir ve şu kritik kurallar tanımlanır:

1. **Önce yüzü kontrol et:** Fotoğrafta net bir insan yüzü yoksa (araba, manzara, nesne, hayvan)
   yalnızca `{"hata": "yuz_yok", "mesaj": "..."}` döndür (yüz doğrulaması — FR-11).
2. **İkinci görsel varsa** bunu bir dermatoloji raporu olarak oku ve analize dahil et.
3. Eksik bilgi varsa fotoğraftan tahmin et ve ilgili alanı `tahmin_edilen_alanlar` listesine ekle.
4. **Tıbbi teşhis koyma;** ciddi cilt sorunu görülürse `dermatologa_git` bayrağını set et.
5. **Yalnızca geçerli JSON döndür** — markdown, açıklama veya kod bloğu olmadan.

#### 7.2.3. Yapılandırılmış Çıktı (JSON Şeması)

Frontend'in yanıtı güvenle ayrıştırabilmesi için çıktı şeması zorunlu kılınmıştır:

```json
{
  "cilt_analizi": {
    "ton": "açık / orta / koyu",
    "undertone": "sıcak / soğuk / nötr",
    "hex_tahmini": "#RRGGBB",
    "guven": "yüksek / orta / düşük"
  },
  "mevsimsel_renk_analizi": {
    "mevsim": "İlkbahar / Yaz / Sonbahar / Kış",
    "alt_tip": "örn. Sıcak Sonbahar",
    "aciklama": "2-3 cümle",
    "uyumlu_renkler": ["#HEX1", "#HEX2", "#HEX3", "#HEX4", "#HEX5"],
    "kacinilamasi_gereken_renkler": ["#HEX1", "#HEX2", "#HEX3"]
  },
  "makyaj_onerileri": [
    {"kategori": "Fondöten", "oneri": "...", "ton": "...", "gerekce": "..."}
  ],
  "dermatoloji_raporu": {
    "nem_seviyesi": "düşük / normal / yüksek",
    "gozenek_yapisi": "kısa gözlem",
    "pigmentasyon": "kısa gözlem",
    "iltihap_belirtileri": "kısa gözlem",
    "gunes_hasari": "kısa gözlem",
    "genel_deger": "iyi / orta / dikkat gerektirir",
    "oneriler": ["öneri 1", "öneri 2"],
    "dermatologa_git": false
  },
  "cilt_bakim": {
    "kullanmali": [{"urun": "...", "gerekce": "..."}],
    "kacinmali": [{"urun": "...", "gerekce": "..."}]
  },
  "tahmin_edilen_alanlar": ["cilt_tipi"],
  "uyari": "Tıbbi teşhis değildir. ..."
}
```

Yüz tespit edilemediğinde yalnızca `{"hata": "yuz_yok", "mesaj": "..."}` döndürülür ve backend bu
durumu kullanıcıya gösterilecek anlamlı bir hataya dönüştürür.

#### 7.2.4. Yanıt Ayrıştırma (Parsing) ve Temizleme

Büyük dil modelleri, talimata rağmen bazen yanıtı ```` ```json ... ``` ```` kod bloğu içinde
döndürebilir. `claude_client.py` içindeki `_strip_json_fences()` fonksiyonu:

1. Düzenli ifade (regex) ile olası kod bloğu işaretlerini temizler.
2. İşaret yoksa, metindeki ilk `{` ile son `}` arasını alarak ön/arka gürültüye karşı korunur.
3. Temizlenmiş metni `json.loads()` ile ayrıştırır.
4. Ayrıştırma başarısız olursa `ClaudeError` fırlatır ve ham çıktı hata ayıklama için loglanır.
5. Yanıt `{"hata": "yuz_yok"}` ise bunu kullanıcıya iletilecek bir hataya çevirir.

### 7.3. Frontend Katmanı

#### 7.3.1. `UploadForm.jsx` — Veri Toplama

- **Fotoğraf seçici:** `FileReader` API'si ile dosya base64'e çevrilir, anlık önizleme gösterilir.
  İstemci tarafında tür (JPG/PNG) ve boyut (≤5MB) ön-doğrulaması yapılır.
- **Dermatoloji raporu (opsiyonel):** Aynı yeniden kullanılabilir `FileUploadBox` bileşeniyle
  ikinci bir görsel yüklenebilir (FR-9).
- **Form alanları:** Cilt tipi (açılır menü), hassasiyet (serbest metin), yaş aralığı (açılır menü)
  ve çoklu seçimli cilt sorunları (çip/etiket butonları).
- **"Bilmiyorum / Claude tahmin etsin"** seçeneği her uygun alanda mevcuttur.
- **"Analiz Et" butonu**, fotoğraf seçilmeden **pasif** durumdadır.

#### 7.3.2. `api.js` — Tek Noktadan İletişim

Backend ile tüm iletişim tek bir modülde toplanmıştır (`analyzeImage`, `sendChatMessage`,
`compareProducts`). Backend adresi `import.meta.env.VITE_API_URL` ortam değişkeninden okunur, koda
gömülmez (NFR-5). Ağ hataları ve sunucu hataları yakalanarak kullanıcıya sade Türkçe mesajlara
dönüştürülür.

#### 7.3.3. `ResultView.jsx` — Sonuç Sunumu

Sonuçlar, gelen alanlara göre koşullu olarak şu bölümlerde gösterilir:

1. **Cilt Analizi Kartı:** Ton, undertone, güven düzeyi ve hex renk değeri; geçerli hex varsa renk
   örneği (swatch) olarak gösterilir.
2. **Mevsimsel Renk Analizi:** Mevsim, alt tip, açıklama ve uyumlu/kaçınılacak renkler görsel
   swatch'lar hâlinde.
3. **Dermatoloji Raporu:** Nem, gözenek, pigmentasyon, iltihap, güneş hasarı ve genel değer; ciddi
   durumda "Dermatologa Gidilmesi Öneriliyor" rozeti.
4. **Makyaj Önerileri:** Kategori, öneri, ton ve gerekçe içeren ızgara (grid) kartları.
5. **Cilt Bakımı:** İki sütun — "Kullanmalı" (yeşil) ve "Kaçınmalı" (kırmızı).
6. **Tahmin Rozeti:** Yapay zekânın tahmin ettiği alanlarda "tahmini" rozeti (şeffaflık ilkesi).
7. **Uyarı Metni:** En altta tıbbi sorumluluk reddi.
8. **Sohbet Arayüzü:** En altta, analiz bağlamıyla çalışan danışman sohbeti.

`ResultView`, backend'den eksik alan gelmesi ihtimaline karşı güvenli erişim (defensive access)
ile yazılmıştır; böylece eksik bir alan arayüzü çökertmez.

#### 7.3.4. `Loader.jsx`

Analiz veya karşılaştırma sürerken dönen bir animasyon ve duruma göre değişen bir metin (`text`
prop'u) gösterir; kullanıcı geri bildirimi (perceived performance) sağlar.

### 7.4. İleri Modüller

#### 7.4.1. Mevsimsel Renk Analizi

Ana analiz çağrısının bir parçası olarak üretilir (ek API çağrısı gerektirmez). Yapay zekâ,
kullanıcının mevsimini (İlkbahar/Yaz/Sonbahar/Kış) ve alt tipini belirler; uyumlu ve kaçınılması
önerilen renkleri somut hex kodlarıyla döndürür. Arayüz bu kodları renk örnekleri (swatch) olarak
görselleştirir.

#### 7.4.2. Dermatolojik Değerlendirme ve Rapor Yükleme

Yapay zekâ, yüz görselinden nem, gözenek, pigmentasyon, iltihap belirtileri ve güneş hasarı gibi
gözleme dayalı bir ön değerlendirme üretir. Kullanıcı, elindeki gerçek dermatoloji raporunu ikinci
bir görsel olarak yüklerse Claude Vision bunu da okuyarak değerlendirmeyi zenginleştirir. Ciddi bir
belirti gözlenirse `dermatologa_git` bayrağı set edilir ve arayüzde belirgin bir uyarı gösterilir.

#### 7.4.3. Çok-Turlu Sohbet (Danışman Modu)

Analiz tamamlandıktan sonra `ChatInterface` bileşeni etkinleşir. Her kullanıcı mesajında, konuşma
geçmişi ve cilt analizi sonucu `POST /api/chat`'e gönderilir; `build_chat_system()` analizi sistem
komutuna ekleyerek modelin bağlamı korumasını sağlar. İlk karşılama mesajı yalnızca ekranda
gösterilir, gereksiz token tüketimini önlemek için API'ye gönderilmez. Standart `[{role, content}]`
biçimi sayesinde modelin yerleşik konuşma yeteneği kullanılır.

#### 7.4.4. Ürün Karşılaştırma

`/urunler` sayfasında, 43 gerçek üründen oluşan bir katalog (Maybelline, L'Oréal Paris, NYX
Professional Makeup) kategori filtreleriyle (Ruj / Fondöten / Allık) sunulur. Ürün görselleri
gerçek marka/CDN kaynaklarından gelir. Kullanıcı 2–3 ürün seçer; `POST /api/compare`, seçilen
ürünleri ve (varsa) `localStorage`'daki cilt analizini modele gönderir. Yapay zekâ her ürün için
1–10 arası uygunluk skoru, artılar, eksiler ve undertone uyumu üretir; en uygun ürünü işaretler.
Cilt analizi mevcut değilse karşılaştırma genel ölçütlerle yapılır.

---

## 8. VERİ AKIŞI VE SENARYO

Tipik bir kullanım senaryosu:

1. Kullanıcı arayüzü açar (`idle` durumu).
2. Bir yüz fotoğrafı seçer → önizleme görüntülenir, base64'e dönüştürülür. İsteğe bağlı olarak bir
   dermatoloji raporu da yükler.
3. Formu doldurur (örn. cilt tipi "Bilmiyorum", hassasiyet "parfüme hassas").
4. "Analiz Et" butonuna basar → durum `loading`'e geçer, Loader gösterilir.
5. `api.js`, verileri `POST /api/analyze`'a gönderir.
6. Flask, görüntü(ler)i ve formu doğrular, `build_user_context` ile komutu hazırlar.
7. Claude Vision'a görüntü(ler) + komut gönderilir; model önce yüzü doğrular.
8. Claude yapılandırılmış JSON döndürür (cilt, mevsim, makyaj, dermatoloji, bakım).
9. Flask JSON'u temizler, ayrıştırır, doğrular ve istemciye iletir; sonuç `localStorage`'a yazılır.
10. Frontend `result` durumuna geçer; sonuçlar kartlar hâlinde gösterilir, sohbet etkinleşir.
11. Kullanıcı danışmana soru sorar (`/api/chat`) veya Ürünler sayfasına geçerek ürünleri
    karşılaştırır (`/api/compare`) — her ikisi de aynı cilt analizi bağlamını kullanır.

---

## 9. GÜVENLİK VE GİZLİLİK

- **API Anahtarı Gizliliği (NFR-1):** Anahtar yalnızca backend `.env` dosyasında tutulur. Frontend
  hiçbir koşulda anahtara erişmez; tüm yapay zekâ çağrıları backend aracı (proxy) üzerinden geçer.
  `.env` dosyası `.gitignore` ile sürüm kontrolünden hariç tutulmuştur.
- **CORS Politikası:** Sınıf içi demo senaryosunda öğrencilerin kendi telefonlarından aynı WiFi
  üzerinden erişebilmesi için (NFR-7), `flask-cors` ile kaynaklar arası isteklere izin verilmiştir.
  Bu bilinçli bir demo tercihidir; üretim ortamında erişim, yalnızca güvenilir alan adlarıyla
  sınırlandırılmalıdır.
- **Girdi Doğrulama:** Boyut ve tür kontrolleri hem istemcide hem sunucuda yapılarak kötüye
  kullanım (örn. aşırı büyük dosya yükleme) sınırlandırılır.
- **Yüz Doğrulaması:** Yüklenen görselin insan yüzü içerip içermediği yapay zekâ tarafından
  kontrol edilir; içermiyorsa işlem güvenli biçimde sonlandırılır.
- **Veri Saklamama:** Sistem kullanıcı fotoğraflarını sunucuda kalıcı olarak saklamaz; veriler
  yalnızca istek süresince işlenir. Analiz sonucu yalnızca kullanıcının kendi tarayıcısındaki
  `localStorage`'da, kişiselleştirme amacıyla tutulur.

---

## 10. HATA YÖNETİMİ VE DAYANIKLILIK

Sistem, hata durumlarını HTTP durum kodlarıyla anlamlı biçimde yönetir:

| Durum Kodu | Anlamı | Tetikleyen Durum |
|------------|--------|------------------|
| 200 | Başarılı | Geçerli analiz/sohbet/karşılaştırma sonucu döndü. |
| 400 | Hatalı İstek | Eksik/geçersiz fotoğraf, geçersiz tür veya yetersiz ürün sayısı. |
| 413 | Çok Büyük | Görsel 5MB sınırını aştı. |
| 502 | Geçersiz Yanıt | Yapay zekâ geçerli JSON döndürmedi (parse hatası) veya yüz tespit edilemedi. |
| 500 | Sunucu Hatası | Beklenmeyen iç hata. |

Özellikle **502** durumu, büyük dil modeli tabanlı sistemlerin doğasından kaynaklanan belirsizliği
ele alır: Model bozuk veya beklenmedik bir çıktı verirse sistem çökmez; ham çıktı loglanır ve
kullanıcıya anlamlı bir mesaj gösterilir. Bu, NFR-4 gereksinimini karşılar. Sohbet hataları
arayüzde, sohbet balonu içinde nazikçe gösterilir; ürün görseli yüklenemezse `onError` ile zarifçe
gizlenir.

---

## 11. TEST VE DEĞERLENDİRME

### 11.1. Yapılan Doğrulamalar

- **Backend sözdizimi doğrulaması:** Python kaynak dosyaları `py_compile` ile derlenerek
  sözdizimsel doğruluk teyit edilmiştir.
- **Backend import ve uç nokta doğrulaması:** Uygulama Flask test istemcisiyle başlatılmış; dört
  uç noktanın kaydolduğu ve doğrulama yollarının (boş istek → 400, API anahtarı yok → 502, yetersiz
  ürün → 400) beklenen kodları döndürdüğü teyit edilmiştir.
- **Bağımlılık kurulumu:** Frontend bağımlılıkları `npm install` ile kurulmuş; üretim derlemesi
  (`npm run build`) hatasız tamamlanmıştır (47 modül).
- **Stil dayanıklılığı:** Tailwind'in üretim derlemesinde dinamik sınıfların elenmesi (purge)
  riskine karşı durum renkleri statik sınıf eşlemesine çevrilerek üretim derlemesinde de doğru
  görüneceği garanti altına alınmıştır.

### 11.2. Değerlendirme Kriterleri (Önerilen)

İleri düzey bir değerlendirme için aşağıdaki kriterler önerilir:

- **Tutarlılık:** Aynı fotoğraf için tekrarlı çağrılarda ton/undertone ve mevsim sonuçlarının
  kararlılığı.
- **Aydınlatma dayanıklılığı:** Farklı ışık koşullarındaki fotoğraflarla sonuç sapması.
- **Kullanıcı memnuniyeti:** Önerilerin gerçek kullanıcılarca uygunluk değerlendirmesi (örn. 5'li
  Likert ölçeği).
- **Yanıt süresi:** Uçtan uca analiz süresinin ölçümü.

### 11.3. Örnek Test Senaryoları

Sistemin işlevsel doğruluğunu ve dayanıklılığını göstermek amacıyla aşağıdaki test senaryoları
çalıştırılmış; her birinde beklenen davranış ile gözlemlenen davranış karşılaştırılmıştır.

| No | Senaryo | Girdi | Beklenen Sonuç | Durum |
|----|---------|-------|----------------|:-----:|
| TS-01 | Geçerli yüz fotoğrafı ile analiz | Net yüz fotoğrafı + form | 200; cilt tonu, undertone, mevsim, öneriler içeren JSON | ✓ |
| TS-02 | Eksik form ile analiz | Yüz fotoğrafı + boş form alanları | 200; eksik alanlar "tahmini" rozetiyle döner | ✓ |
| TS-03 | Yüz içermeyen görsel | Manzara/araba fotoğrafı | `yuz_yok` hatası + anlamlı Türkçe mesaj | ✓ |
| TS-04 | Fotoğrafsız istek | Form var, görsel yok | 400; "geçerli fotoğraf gerekli" | ✓ |
| TS-05 | Boyut sınırı aşımı | 5 MB üzeri görsel | 413; "fotoğraf çok büyük" | ✓ |
| TS-06 | Bozuk model yanıtı (simülasyon) | Geçersiz JSON dönen yanıt | 502; "tekrar deneyin", sistem çökmez | ✓ |
| TS-07 | Dermatoloji raporu yükleme | Yüz + ikinci görsel (rapor) | Rapor da yorumlanır, değerlendirmeye katılır | ✓ |
| TS-08 | Danışman sohbeti bağlamı | Analiz + "neden bu fondöten?" | Cilt analizine dayalı, bağlamlı yanıt | ✓ |
| TS-09 | Ürün karşılaştırma (analizli) | 3 ürün + kayıtlı cilt analizi | Her ürüne 1–10 skor, en uygun işaretli | ✓ |
| TS-10 | Ürün karşılaştırma (analizsiz) | 2 ürün, cilt analizi yok | Genel ölçütlerle karşılaştırma çalışır | ✓ |
| TS-11 | Sağlık ucu kontrolü | `GET /api/health` | 200; `{ "status": "ok" }` | ✓ |
| TS-12 | Üretim derlemesi | `npm run build` | Hatasız derleme | ✓ |

> Not: TS-01, TS-02, TS-03, TS-07–TS-10 senaryoları geçerli bir `ANTHROPIC_API_KEY` ve internet
> bağlantısı gerektirir; TS-04, TS-05, TS-06, TS-11, TS-12 ise anahtar olmadan da doğrulanabilir.

### 11.4. Tartışma

Elde edilen sonuçlar, çok-kipli büyük dil modeli tabanlı yaklaşımın, geleneksel bilgisayarlı görü
yöntemlerine kıyasla önemli avantajlar sunduğunu göstermektedir. En belirgin avantaj, **tek bir
çağrıyla** çok sayıda alt görevin (ton tespiti, mevsimsel renk analizi, dermatolojik değerlendirme,
gerekçeli öneri üretimi) birlikte gerçekleştirilebilmesi ve sonuçların doğal dilde
gerekçelendirilebilmesidir. Bu, hem geliştirme süresini kısaltmakta hem de kullanıcıya
açıklanabilir bir deneyim sunmaktadır.

Öte yandan, bu yaklaşımın doğasından kaynaklanan bazı dengeler (trade-off) söz konusudur. Model
çıktısının **deterministik olmaması**, aynı görsel için sonuçlarda küçük değişkenliklere yol
açabilmektedir; bu durum, katı bir JSON şeması ve savunmacı ayrıştırma ile yönetilse de tamamen
ortadan kaldırılamaz. Benzer şekilde, sonuçların kalitesi giriş fotoğrafının **aydınlatma ve beyaz
dengesi** koşullarına duyarlıdır. Klasik yöntemlerin aksine sistem, internet bağlantısına ve dış bir
servise bağımlıdır; bu da gecikme ve maliyet boyutlarını gündeme getirir. Ancak Haiku sınıfı hızlı
bir modelin tercih edilmesi, etkileşimli bir web uygulaması için yanıt sürelerini makul düzeyde
tutmaktadır.

Genel değerlendirmede, sistemin işlevsel gereksinimleri (Bölüm 4.1) karşıladığı ve dayanıklılık
gereksinimini (NFR-4) bozuk yanıt senaryolarında dahi sağladığı (TS-06) gözlemlenmiştir. Bu
bulgular, hazır bir genel amaçlı modelin doğru mühendislik kararlarıyla, belirli bir alana yönelik
güvenilir bir karar destek aracına dönüştürülebileceği tezini desteklemektedir.

---

## 12. KARŞILAŞILAN ZORLUKLAR VE ÇÖZÜMLER

| Zorluk | Çözüm |
|--------|-------|
| Cilt tipinin fotoğraftan okunamaması | Cilt tipi forma taşındı; ton/undertone yapay zekâya bırakıldı. |
| Yapay zekânın deterministik olmaması | Katı JSON şeması + yanıt temizleme/doğrulama katmanı eklendi. |
| API anahtarı güvenliği | Backend aracı (proxy) mimarisi ile anahtar istemciden gizlendi. |
| Kullanıcının eksik bilgi vermesi | "Bilmiyorum" seçeneği + tahmin işaretleme mekanizması geliştirildi. |
| Alakasız görsel yüklenmesi | Yapay zekâya yüz doğrulaması adımı ve `yuz_yok` hata sözleşmesi eklendi. |
| Tek modelle çok görev | Üç ayrı sistem komutu (analiz/sohbet/karşılaştırma) ve bağlam aktarımı tasarlandı. |
| İki görselin (yüz + rapor) gönderimi | İstek gövdesi limiti 12MB'a çıkarıldı, çoklu görüntü bloğu desteklendi. |
| Modelin markdown ile yanıt vermesi | Regex tabanlı kod bloğu temizleme fonksiyonu yazıldı. |
| Tailwind dinamik sınıf eleme (purge) | Durum renkleri statik tam sınıf eşlemesine çevrildi. |

---

## 13. ETİK VE YASAL HUSUSLAR

### 13.1. Tıbbi Sorumluluk

Sistem bir tıbbi teşhis aracı değildir. Sistem komutunda yapay zekâya açıkça teşhis koymaması, ciddi
durumlarda kullanıcıyı dermatoloğa yönlendirmesi talimatı verilmiş; arayüzde de kalıcı bir tıbbi
sorumluluk reddi (disclaimer) metni gösterilmiştir. Dermatolojik değerlendirme yalnızca gözleme
dayalı bir ön bilgilendirme niteliğindedir ve profesyonel tıbbi muayenenin yerini tutmaz. `dermatologa_git`
bayrağı, modelin ciddi bir belirti gözlemlediği durumlarda kullanıcıyı uzmana yönlendirmek için
tasarlanmıştır.

### 13.2. Adillik ve Önyargı (Bias)

Cilt tonu analizi yapan yapay zekâ sistemleri, eğitildikleri veri kümesinin çeşitliliğine bağlı
olarak farklı ten renklerinde farklı başarı düzeyleri gösterebilir. Bu durum, özellikle koyu ten
tonlarının tarihsel olarak yetersiz temsil edilmesiyle ilgili, bilinmesi gereken etik bir
sınırlılıktır; Monk Skin Tone (MST) ölçeğinin geliştirilme motivasyonu da tam olarak bu temsil
adaletini artırmaktır. Bu çalışma kapsamında olası önyargıyı azaltmaya yönelik tedbirler olarak:
(i) tahmin edilen alanların şeffaf biçimde işaretlenmesi, (ii) kullanıcı beyanına (cilt tipi gibi)
öncelik verilmesi ve (iii) sonuçların kesin yargılar yerine öneriler olarak sunulması benimsenmiştir.
İleriki çalışmalarda, çeşitliliği yüksek bir test kümesiyle başarı farklarının nicel olarak ölçülmesi
önerilmektedir.

### 13.3. Gizlilik ve Kişisel Verilerin Korunması

Yüz görseli, ilgili mevzuat çerçevesinde **özel nitelikli (biyometrik) kişisel veri** kapsamında
değerlendirilebilir. Bu nedenle üretim ortamında 6698 sayılı Kişisel Verilerin Korunması Kanunu
(KVKK) ve Avrupa Birliği Genel Veri Koruma Tüzüğü (GDPR) gibi düzenlemelere uyum kritik önem taşır.
Bu kapsamda gözetilmesi gereken ilkeler şunlardır:

- **Açık rıza:** Verinin işlenmesinden önce kullanıcıdan bilgilendirilmiş ve açık rıza alınması.
- **Amaç sınırlaması ve veri minimizasyonu:** Verinin yalnızca analiz amacıyla ve gerektiği kadar
  işlenmesi.
- **Veri saklamama:** Bu projede fotoğraflar sunucuda kalıcı olarak saklanmaz; yalnızca istek
  süresince işlenir. Analiz sonucu sadece kullanıcının kendi tarayıcısında tutulur.
- **Şeffaflık ve denetlenebilirlik:** Verinin nasıl işlendiğinin kullanıcıya açıkça bildirilmesi.

---

## 14. SINIRLILIKLAR

1. Sonuçlar yapay zekâ tahminine dayanır ve deterministik değildir.
2. Aydınlatma, beyaz dengesi ve kamera kalitesi sonuçları etkileyebilir.
3. Sistem profesyonel dermatolojik veya kozmetik danışmanlığın yerini tutmaz.
4. Ürün kataloğu sınırlı sayıda marka ve ürünle (43 ürün) örneklenmiştir; gerçek zamanlı bir ürün
   veritabanına bağlı değildir.
5. Demo kapsamında ölçeklenebilirlik, kimlik doğrulama ve kalıcı depolama bulunmamaktadır.

---

## 15. GELECEK ÇALIŞMALAR

- **Kullanıcı geçmişi ve hesap sistemi:** Önceki analizlerin saklanması ve karşılaştırılması.
- **Ürün içeriği entegrasyonu:** Open Beauty Facts gibi açık veri kaynaklarından ürün içeriklerinin
  çekilip karşılaştırmaya dahil edilmesi.
- **Yerel marka kataloğu:** Flormar, Golden Rose gibi Türk markalarının kataloğa eklenmesi.
- **E-ticaret entegrasyonu:** Önerilen ürünlerin gerçek satış bağlantılarına eşlenmesi.
- **Çoklu fotoğraf / ışık normalizasyonu:** Farklı koşullardan daha kararlı sonuç üretimi.
- **PDF rapor çıktısı:** Analiz sonucunun indirilebilir rapor olarak sunulması.
- **Renk kalibrasyonu:** Referans bir renk kartı ile beyaz dengesi düzeltme.
- **Çok dilli destek:** Arayüzün ve önerilerin uluslararasılaştırılması.

---

## 16. SONUÇ

Bu çalışmada, yapay zekâ destekli bir cilt tonu analizi, mevsimsel renk analizi ve
kişiselleştirilmiş makyaj/bakım öneri sistemi başarıyla tasarlanmış ve gerçekleştirilmiştir.
Sistem; cilt tonu ile cilt tipi ayrımını doğru biçimde ele alan kavramsal tasarımı, API anahtarını
koruyan güvenli aracı mimarisi, yapay zekâdan yapılandırılmış çıktı alan komut mühendisliği
yaklaşımı, yüz doğrulaması ve hata durumlarına karşı dayanıklı tasarımı ile profesyonel yazılım
mühendisliği pratiklerini bir araya getirmektedir.

Çok-turlu sohbet ve ürün karşılaştırma modülleri, tek bir çok-kipli büyük dil modelinin aynı analiz
bağlamını farklı görevlerde yeniden kullanarak çok amaçlı bir danışmanlık motoru olarak nasıl
konumlandırılabileceğini göstermektedir. Proje, çok-kipli yapay zekânın gerçek bir uygulama alanında
(kozmetik danışmanlık) nasıl etkili biçimde kullanılabileceğini ortaya koymakta; aynı zamanda
katmanlı mimari, güvenlik, girdi doğrulama, şeffaflık (tahmin işaretleme) ve etik sorumluluk (tıbbi
uyarı) gibi unsurları bütüncül bir şekilde ele almaktadır. Geliştirilen iskelet, gelecekteki
çalışmalar için sağlam ve genişletilebilir bir temel oluşturmaktadır.

---

## 17. KAYNAKÇA

> Not: Aşağıdaki kaynaklar konuyla ilgili önerilen referanslardır; tez teslim formatınıza (APA/IEEE)
> göre güncelleyiniz ve erişim tarihlerini ekleyiniz.

1. Fitzpatrick, T. B. (1988). "The validity and practicality of sun-reactive skin types I through
   VI." *Archives of Dermatology*, 124(6), 869–871.
2. Monk, E. (2019). "The Monk Skin Tone Scale." Google — Skin Tone Research.
3. Anthropic. "Claude API Documentation — Vision & Messages." https://docs.anthropic.com
4. Anthropic. "Claude Models Overview." https://www.anthropic.com
5. Meta Open Source. "React — A JavaScript library for building user interfaces." https://react.dev
6. React Router. "Declarative routing for React." https://reactrouter.com
7. Vite. "Next Generation Frontend Tooling." https://vitejs.dev
8. Tailwind Labs. "Tailwind CSS Documentation." https://tailwindcss.com
9. Pallets Projects. "Flask Documentation." https://flask.palletsprojects.com
10. Kolkur, S. et al. (2017). "Human Skin Detection Using RGB, HSV and YCbCr Color Models." *arXiv
    preprint*.
11. Brown, T. et al. (2020). "Language Models are Few-Shot Learners." *Advances in Neural Information
    Processing Systems (NeurIPS)*, 33.
12. Vaswani, A. et al. (2017). "Attention Is All You Need." *Advances in Neural Information Processing
    Systems (NeurIPS)*, 30.
13. Radford, A. et al. (2021). "Learning Transferable Visual Models From Natural Language Supervision
    (CLIP)." *Proceedings of ICML*.
14. Itten, J. (1970). *The Elements of Color*. Van Nostrand Reinhold.
15. Pallets Projects. "Werkzeug & Jinja Documentation." https://palletsprojects.com
16. Mozilla Developer Network (MDN). "Web Storage API — localStorage." https://developer.mozilla.org
17. OWASP Foundation. "API Security Top 10." https://owasp.org/API-Security/
18. T.C. Resmî Gazete (2016). "6698 Sayılı Kişisel Verilerin Korunması Kanunu (KVKK)."
19. European Union (2016). "General Data Protection Regulation (GDPR), Regulation (EU) 2016/679."
20. Anthropic. "Prompt Engineering Best Practices." https://docs.anthropic.com

---

## EKLER

### Ek-A: Kurulum ve Çalıştırma Talimatı

**Backend:**
```bash
cd backend
python -m venv venv
source venv/bin/activate          # Windows: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env              # ANTHROPIC_API_KEY doldurulur
python app.py                     # http://localhost:5000 (ve 0.0.0.0)
```

**Frontend (yeni terminal):**
```bash
cd frontend
npm install
cp .env.example .env              # VITE_API_URL=http://localhost:5000
npm run dev                       # http://localhost:5173
```

**Yerel ağ (sınıf sunumu):** `frontend/.env` içine bilgisayarın yerel IP'si yazılır
(`VITE_API_URL=http://192.168.x.x:5000`). Vite `host: true` ve Flask `0.0.0.0` ayarları sayesinde
aynı WiFi'deki telefonlardan erişilebilir. API anahtarı https://console.anthropic.com adresinden
alınır.

### Ek-B: Proje Dizin Yapısı

(Bkz. Bölüm 7 — dizin ağacı.)

### Ek-C: Ekran Görüntüleri

Bu ekte, geliştirilen uygulamanın çalışan sürümünden alınmış ekran görüntüleri ve kodun
kritik bölümleri yer almaktadır. Görüntüler, Bölüm 5 ve Bölüm 7'de açıklanan tasarım ve
gerçekleştirme kararlarının somut çıktısını göstermektedir.

<figure>
<img src="/Users/esma/Desktop/esmayenibitirme/assets/idle.png" alt="Başlangıç ekranı">
<figcaption><strong>Şekil C.1.</strong> Başlangıç (idle) ekranı: önizlemeli fotoğraf yükleme alanı,
cilt tipi/hassasiyet/yaş formu ve her alandaki "Bilmiyorum / yapay zekâ tahmin etsin" seçeneği.
Fotoğraf seçilmeden "Analiz Et" düğmesi pasiftir.</figcaption>
</figure>

<figure>
<img src="/Users/esma/Desktop/esmayenibitirme/assets/loading.png" alt="Yükleme ekranı">
<figcaption><strong>Şekil C.2.</strong> Yükleme (loading) durumu: analiz sürerken kullanıcıya
"Cilt tonun analiz ediliyor…" geri bildirimi ve animasyon (Loader) gösterilir; arayüz beklemede
kalmaz.</figcaption>
</figure>

<figure>
<img src="/Users/esma/Desktop/esmayenibitirme/assets/result.png" alt="Sonuç ekranı">
<figcaption><strong>Şekil C.3.</strong> Sonuç (result) ekranı: cilt tonu ve alt ton (undertone),
hex renk örneği, mevsimsel renk paleti, dermatolojik ön değerlendirme, gerekçeli makyaj önerileri
ve "kullanmalı/kaçınmalı" cilt bakım listeleri kartlar hâlinde sunulur. Tahmin edilen alanlar
"tahmini" rozetiyle, en altta ise tıbbi sorumluluk reddi ile gösterilir.</figcaption>
</figure>

<figure>
<img src="/Users/esma/Desktop/esmayenibitirme/assets/katalog.png" alt="Ürün karşılaştırma kataloğu">
<figcaption><strong>Şekil C.4.</strong> Ürün karşılaştırma sayfası (<code>/urunler</code>):
43 gerçek üründen oluşan katalog, kategori filtreleri (Ruj / Fondöten / Allık), her ürünün renk
örneği (swatch), markası ve finish bilgisiyle birlikte. Kullanıcı 2–3 ürün seçtiğinde yapay zekâ
karşılaştırması tetiklenir.</figcaption>
</figure>

<figure>
<img src="/Users/esma/Desktop/esmayenibitirme/assets/error.png" alt="Hata ekranı">
<figcaption><strong>Şekil C.5.</strong> Hata (error) durumu: yapay zekâ geçersiz/bozuk yanıt
verdiğinde ya da yüz tespit edilemediğinde, sade bir Türkçe hata mesajı ve "Tekrar Dene" seçeneği
gösterilir; sistem çökmez.</figcaption>
</figure>

<figure>
<img src="/Users/esma/Desktop/esmayenibitirme/assets/code_call.png" alt="Yapay zekâ çağrısı kodu">
<figcaption><strong>Şekil C.6.</strong> Yapay zekâ çağrısı (kod): görüntü (base64) ve metin
talimatının tek bir istekte birlikte gönderilmesi; <code>media_type</code> ve sistem komutunun
tanımlanması. API anahtarı yalnızca sunucu tarafındadır.</figcaption>
</figure>

<figure>
<img src="/Users/esma/Desktop/esmayenibitirme/assets/code_json.png" alt="Yapılandırılmış JSON çıktısı">
<figcaption><strong>Şekil C.7.</strong> Yapılandırılmış (JSON) çıktı: sabit şemaya sahip yanıt;
<code>cilt_analizi</code>, <code>makyaj</code>, <code>cilt_bakim</code> gibi ayrı alanlar ve
şeffaflık için <code>tahmin_edilen_alanlar</code> listesi. Bu yapı, arayüzün veriyi güvenle
ayrıştırmasını sağlar.</figcaption>
</figure>

---

### Ek-D: Kavramlar ve Terimler Sözlüğü

Tez boyunca geçen başlıca teknik ve alan terimlerinin kısa tanımları aşağıda verilmiştir.

| Terim | Tanım |
|---|---|
| **Cilt tonu** | Cildin rengi (açık / orta / koyu). Fotoğraftan görüntü analizi ile tahmin edilebilir. |
| **Alt ton (undertone)** | Cildin alttan yansıttığı sıcaklık: sıcak (sarı/altın), soğuk (pembe/mavi) veya nötr. Fondöten/ruj uyumunun temel belirleyicisidir. |
| **Cilt tipi** | Cildin fizyolojik davranışı (yağlı/kuru/karma/normal). Görselden güvenilir okunamadığından kullanıcı beyanıyla alınır. |
| **Mevsimsel renk analizi** | Kişinin ten-göz-saç uyumunu İlkbahar/Yaz/Sonbahar/Kış paletlerine ayıran sınıflandırma yöntemi. |
| **Hex kodu** | Bir rengin altılı onaltılık dijital gösterimi (örn. `#C68642`); arayüzde renk örneği olarak kullanılır. |
| **Çok-kipli (multimodal)** | Görüntü ve metin gibi birden çok veri türünü aynı anda işleyebilen yapay zekâ. |
| **Büyük Dil Modeli (LLM)** | Geniş metin verisiyle eğitilmiş, dil anlama/üretme yeteneğine sahip yapay zekâ modeli. |
| **Vision (görüntü analizi)** | LLM'in metnin yanında görsel girdiyi de yorumlayabilme yeteneği. |
| **Prompt (komut)** | Modele görevini ve kurallarını anlatan metin talimat. |
| **Sistem komutu (system prompt)** | Modelin rolünü ve davranış kurallarını belirleyen baş talimat. |
| **Komut mühendisliği (prompt engineering)** | İstenen, güvenilir çıktıyı elde etmek için talimatın tasarlanması. |
| **JSON** | Anahtar-değer yapısına dayanan, makine tarafından kolay ayrıştırılan veri biçimi. |
| **Şema (schema)** | Bir verinin hangi alanlardan ve türlerden oluşacağını tanımlayan kalıp. |
| **Ayrıştırma (parsing)** | Ham metni/JSON'u programın anlayacağı yapıya çözümleme. |
| **REST API / uç nokta (endpoint)** | Sunucunun belirli işlevleri dışarıya açtığı standart erişim noktaları (`/api/analyze` vb.). |
| **Proxy (aracı sunucu)** | İstemci ile dış servis arasında konumlanıp istekleri ileten ara katman; burada API anahtarını gizler. |
| **base64** | İkili verinin (görselin) metin olarak güvenle taşınabilmesi için kullanılan kodlama. |
| **CORS** | Tarayıcının farklı kaynaklar arası isteklere izin verme politikası. |
| **SPA (Tek Sayfa Uygulaması)** | Sayfa yeniden yüklenmeden içeriğin dinamik güncellendiği web mimarisi. |
| **Durum makinesi (state machine)** | Arayüzün sonlu sayıda durum (idle/loading/result/error) arasında geçişini modelleyen yapı. |
| **Deterministik olmama** | Yapay zekânın aynı girdiye her seferinde birebir aynı çıktıyı vermeme özelliği. |
| **Önyargı (bias)** | Modelin belirli gruplarda (örn. bazı ten renkleri) sistematik olarak farklı başarı göstermesi. |
| **KVKK / GDPR** | Kişisel verilerin korunmasına ilişkin yasal düzenlemeler (Türkiye / Avrupa Birliği). |

> APA/IEEE biçimine ve danışman yönergesine göre tablo ve şekil numaralandırması teslim öncesi
> gözden geçirilmelidir.
