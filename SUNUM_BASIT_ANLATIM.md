# Sunum — Basit Anlatım ve Konuşma Metni

**Esma Tosun** · No: 2222120048 · Danışman: Dr. Yousef Farangh
Esenyurt Üniversitesi — Mimarlık ve Mühendislik Fakültesi · Bilgisayar Mühendisliği · 19.06.2026

---

Bu belge, sunumdaki **22 slaydı** tek tek anlatır. Her slayt için iki şey vardır:

- 🧒 **Bu sayfa aslında ne anlatıyor** — hiçbir şey bilmeyen birine, en sade hâliyle.
- 🎤 **Sunumda şöyle konuş** — slaytı okur gibi değil, sohbet eder gibi, doğal cümlelerle.

> **Hatırlatma:** Tüm projeyi bir **restorana** benzetiyoruz. **Garson = ekranda gördüğün site**,
> **Mutfak = arkadaki sunucu**, **Usta Şef = yapay zekâ**. Bu benzetmeyi aklında tut; her şey buna
> oturuyor.

---

## Slayt 1 — Kapak

🧒 **Ne anlatıyor:** Sadece tanıtım sayfası. Projenin adı, senin adın, danışmanının adı ve "bu proje
yapay zekâ ile cilt analizi yapıyor" mesajı var. Bir kitabın kapağı gibi.

🎤 **Şöyle konuş:**
> "Herkese merhaba, ben Esma. Bugün size bitirme projemi anlatacağım. Kısaca şöyle: İnsan yüzünün
> fotoğrafını çekiyor, yüklüyor; yapay zekâ o cilde bakıp 'sana şu renkler yakışır, şu makyajı
> kullan, cildine şöyle bak' diyor. Yani bir nevi cep telefonunda taşıdığın küçük bir güzellik
> uzmanı. Şimdi nasıl yaptığımı adım adım göstereceğim."

---

## Slayt 2 — Gündem (İçindekiler)

🧒 **Ne anlatıyor:** Sunumun yol haritası. "Önce şunu, sonra şunu anlatacağım" listesi. Üç bölüm var:
tasarım (nasıl kurguladım), uygulama (canlı gösterim), değerlendirme (testler ve sonuç).

🎤 **Şöyle konuş:**
> "Sunumu üç parçaya böldüm ki kafanız karışmasın. İlk parçada projeyi neden yaptığımı ve nasıl
> tasarladığımı anlatacağım. İkinci parçada uygulamayı canlı göstereceğim, gerçekten çalışıyor.
> Üçüncü parçada da test ettim mi, eksikleri neler, ileride ne eklenebilir, onları konuşacağız."

---

## Slayt 3 — Neden Bu Proje? (Problem)

🧒 **Ne anlatıyor:** Hangi gerçek sorunu çözdüğün. İnsanlar kendi cildine hangi rengin yakıştığını
bilmez; "cilt tonu" (rengi) ile "cilt tipi" (yağlı/kuru) gibi şeyleri karıştırır; uzmana gitmek de
pahalı/zor. Sen bu boşluğu dolduruyorsun.

🎤 **Şöyle konuş:**
> "Şöyle bir sorun var: çoğu insan kozmetik alırken kendine ne yakışacağını bilmiyor. Mesela cildinin
> 'sıcak' mı 'soğuk' mu olduğunu çoğu kişi bilmez — bu yüzden yanlış fondöten, yanlış ruj alıp para
> harcar. Bir güzellik uzmanına gitmek ise hem pahalı hem herkesin ulaşamadığı bir şey. Ben de dedim
> ki: bu uzmanlık bilgisini yapay zekâ ile herkesin telefonuna koyabilir miyim? Proje buradan doğdu."

---

## Slayt 4 — Ton vs. Tip (En Önemli Karar)

🧒 **Ne anlatıyor:** Projenin en akıllı kararı. Cildin **rengi** fotoğraftan anlaşılır → bunu yapay
zekâya yaptırıyorsun. Ama cildin **yağlı mı kuru mu** olduğu fotoğraftan anlaşılmaz → bunu kullanıcıya
soruyorsun. Yani "neyi makineye, neyi insana soracağını" doğru ayırmışsın.

🎤 **Şöyle konuş:**
> "Burada projemin en önemli kararı var. İki farklı şeyi iki farklı yoldan öğreniyorum. Cildin rengini
> fotoğraftan görebilirsiniz, değil mi? O yüzden rengi yapay zekâya bıraktım. Ama cildin yağlı mı kuru
> mu olduğunu fotoğrafa bakarak anlayamazsınız — bu cildin içiyle, yağ dengesiyle ilgili bir şey. Onu
> da tahmin etmeye kalksaydım yanlış olurdu; o yüzden onu direkt kullanıcıya soruyorum. Bu ayrım
> sayesinde sonuçlar daha güvenilir, çünkü her bilgiyi en doğru kaynaktan alıyorum."

---

## Slayt 5 — Sistem Mimarisi (3 Katman)

🧒 **Ne anlatıyor:** Uygulamanın üç parçadan oluştuğu. **Site** (kullanıcının gördüğü), **sunucu**
(arkadaki gizli mutfak) ve **yapay zekâ**. En önemli mesaj: yapay zekâya girişin parayla çalışan gizli
bir şifresi var; bu şifreyi tarayıcıya koysan herkes çalardı, o yüzden gizli sunucuda saklıyorsun.

🎤 **Şöyle konuş:**
> "Uygulamam üç parçadan oluşuyor; aynen bir restoran gibi düşünün. Birincisi garson: ekranda gördüğünüz
> renkli site. İkincisi mutfak: arkada çalışan, sizin görmediğiniz sunucu. Üçüncüsü usta şef: asıl
> analizi yapan yapay zekâ. Peki neden araya bir 'mutfak' koydum, garson direkt şefe gitse olmaz mıydı?
> Olmazdı. Çünkü şefe ulaşmak için parayla çalışan gizli bir anahtar gerekiyor. Bu anahtarı siteye
> koysaydım, siteye giren herkes onu çalıp benim hesabıma harcama yapabilirdi. O yüzden anahtarı sadece
> arkadaki güvenli sunucuda saklıyorum. Bence projenin en kritik güvenlik kararı bu."

---

## Slayt 6 — Kullanılan Teknolojiler

🧒 **Ne anlatıyor:** Hangi aracı neden seçtiğin. Site için React, tasarım için Tailwind, sunucu için
Python/Flask, yapay zekâ için Claude. Bunlar "kullandığım marka aletler" listesi. Önemli olan her birini
*niye* seçtiğin.

🎤 **Şöyle konuş:**
> "Bu sayfada hangi araçları kullandığımı ve neden seçtiğimi özetledim. Çok teknik isimlere takılmayın;
> mantığı şu: Siteyi React diye bir araçla yaptım çünkü karmaşık ekranı küçük lego parçalarına bölüp
> yönetmemi sağlıyor. Görünümü Tailwind ile hızlı ve düzenli yaptım. Arkadaki sunucuyu Python diliyle
> yazdım çünkü hafif ve pratik. Yapay zekâ tarafında da Claude'un hızlı ve ucuz olan modelini seçtim,
> hem yazıyı hem fotoğrafı anlıyor. Yani her aracı bir işi en kolay yapan olduğu için seçtim."

---

## Slayt 7 — Veri Akışı (Bir Analizin Yolculuğu)

🧒 **Ne anlatıyor:** Fotoğrafı yükledikten sonra perde arkasında ne oluyor, adım adım. Foto → siteye →
sunucuya → yapay zekâya → cevap geri geliyor → ekranda kartlar olarak görünüyor. Bir siparişin mutfağa
gidip masaya gelmesi gibi.

🎤 **Şöyle konuş:**
> "Peki siz 'analiz et' dediğinizde arkada ne oluyor? Şöyle: Fotoğrafınız önce siteye gidiyor, site onu
> mutfağa yani sunucuya iletiyor. Sunucu fotoğrafı düzenleyip gizli anahtarla yapay zekâya gönderiyor.
> Yapay zekâ cilde bakıp cevabını hazırlıyor, geri yolluyor. Sunucu bu cevabı kontrol edip siteye
> veriyor, site de size güzel kartlar hâlinde gösteriyor. Tıpkı bir restoranda siparişin mutfağa gidip
> tabak olarak masanıza dönmesi gibi. Hepsi birkaç saniye sürüyor."

---

## Slayt 8 — Demo: Başlangıç Ekranı

🧒 **Ne anlatıyor:** Uygulamayı ilk açınca görülen ekran. Fotoğraf yükleme yeri ve birkaç soru (yaş, cilt
tipi vs.). Bilmediğin soruya "Bilmiyorum, yapay zekâ tahmin etsin" diyebiliyorsun. Fotoğraf seçmeden buton
çalışmıyor.

🎤 **Şöyle konuş:**
> "Şimdi uygulamanın kendisine bakalım. Kullanıcı buradan başlıyor: bir yüz fotoğrafı yüklüyor, altta da
> birkaç basit soru var — yaşınız, cilt tipiniz gibi. Bilmediğiniz bir şey varsa 'bilmiyorum, yapay zekâ
> tahmin etsin' diyebiliyorsunuz, hiçbir şeyi zorunlu tutmadım. Fotoğraf yüklemeden 'Analiz Et' butonu
> çalışmıyor ki kullanıcı boşa tıklamasın. Her şey Türkçe ve sade, kimse kaybolmasın diye."

---

## Slayt 9 — Demo: Analiz Sonucu

🧒 **Ne anlatıyor:** Yapay zekânın verdiği cevap ekranı. Cilt tonu, yakışan renkler, makyaj önerileri,
"şunu kullan / şundan kaçın" listeleri. Her önerinin yanında *neden* önerildiği yazıyor. Tahmin edilen
şeyler "tahmini" diye işaretli. Altta "bu tıbbi tavsiye değil" uyarısı.

🎤 **Şöyle konuş:**
> "İşte sonuç ekranı. Yapay zekâ bize her şeyi düzenli kartlar hâlinde veriyor: cilt tonunuz, size yakışan
> renkler, hangi makyajı kullanmanız gerektiği, cilt bakımında neyi kullanıp neden kaçınmanız gerektiği.
> En sevdiğim kısım şu: her öneriyle birlikte 'neden' böyle önerdiğini de yazıyor. Yani 'şu fondöteni
> kullan' demiyor sadece, 'çünkü senin alt tonun şu' diye gerekçesini de veriyor. Ayrıca emin olmadığı,
> tahmin ettiği şeyleri 'tahmini' diye işaretliyor — yani dürüst davranıyor. En altta da 'bu bir doktor
> tavsiyesi değildir' uyarısı koydum."

---

## Slayt 10 — Demo: Bekleme ve Hata Durumları

🧒 **Ne anlatıyor:** İki özel an. Analiz sürerken ekranda "bekle, analiz ediliyor" yazısı çıkıyor (donmuş
gibi görünmüyor). Bir hata olursa uygulama çökmüyor, "bir sorun oldu, tekrar dene" diyor.

🎤 **Şöyle konuş:**
> "İyi bir uygulama sadece her şey yolundayken değil, ters gittiğinde de düzgün davranmalı. Bunu da
> düşündüm. Analiz birkaç saniye sürerken ekranda 'cilt tonun analiz ediliyor' diye bir bekleme mesajı
> dönüyor, kullanıcı 'acaba dondu mu' diye endişelenmiyor. Bir aksilik olursa da uygulama çökmüyor; sade
> bir 'bir sorun oldu, tekrar deneyin' mesajı gösteriyor. Yani kullanıcı hiçbir zaman boş ekrana bakıp
> kalmıyor."

---

## Slayt 11 — Ek Özellikler: Renk ve Cilt Analizi

🧒 **Ne anlatıyor:** Tek bir fotoğraftan, bonus olarak iki şey daha çıkıyor. Birincisi: hangi "mevsim tipi"
olduğun (İlkbahar/Yaz/Sonbahar/Kış) ve sana yakışan renk paleti. İkincisi: cildinin durumu hakkında gözlem
(nem, gözenek vs.) — ama teşhis değil, sadece bir ön fikir. Üstelik bunlar için ekstra çağrı harcanmıyor.

🎤 **Şöyle konuş:**
> "Aslında tek bir analizden bedavaya iki şey daha alıyoruz. Birincisi mevsimsel renk analizi — belki
> duymuşsunuzdur, insanları İlkbahar, Yaz, Sonbahar, Kış diye renk tiplerine ayıran bir yöntem var;
> uygulama hangi tip olduğunuzu söyleyip size yakışan renkleri gösteriyor. İkincisi cilt sağlığıyla ilgili
> bir ön gözlem: nem durumu, gözenekler gibi. Ama dikkat, bu bir teşhis değil; ciddi bir şey görürse 'bir
> dermatoloğa görünün' diyor. Güzel tarafı, bunların ikisi de ilk analizle birlikte geliyor, ayrıca bir
> işlem gerektirmiyor."

---

## Slayt 12 — Ek Özellikler: Sohbet ve Karşılaştırma

🧒 **Ne anlatıyor:** İki etkileşimli özellik. Birincisi: analizden sonra yapay zekâya soru sorabiliyorsun
("bu fondöteni neden önerdin?") ve o senin sonucunu hatırlayarak cevap veriyor. İkincisi: gerçek ürünleri
seçip "hangisi bana daha uygun?" diye karşılaştırabiliyorsun, yapay zekâ puan veriyor.

🎤 **Şöyle konuş:**
> "Uygulama tek seferlik sonuç verip bırakmıyor; onunla konuşabiliyorsunuz da. Analizden sonra yapay zekâ
> danışmana soru sorabiliyorsunuz — mesela 'bu fondöteni neden önerdin?' diye. O da sizin analizinizi
> hatırlayıp size özel cevap veriyor, sanki gerçek bir danışmanla konuşuyormuş gibi. İkinci özellik de şu:
> gerçek markaların ürünlerinden iki üç tane seçip 'hangisi bana daha uygun?' diye sorabiliyorsunuz; yapay
> zekâ her birine puan verip en uygununu işaretliyor. Bunu birazdan canlı göstereceğim."

---

## Slayt 13 — Demo: Ürün Karşılaştırma Kataloğu

🧒 **Ne anlatıyor:** Az önce bahsettiğin karşılaştırma sayfasının gerçek ekran görüntüsü. 43 tane gerçek
ürün var (Maybelline, L'Oréal, NYX), üç kategoriye ayrılmış (ruj, fondöten, allık). İki-üç ürün seçince
yapay zekâ onları senin cildine göre puanlıyor.

🎤 **Şöyle konuş:**
> "İşte karşılaştırma sayfası, gerçek ekran görüntüsü. Burada 43 tane gerçek ürün var — Maybelline,
> L'Oréal, NYX gibi markalardan. Ruj, fondöten, allık diye kategorilere ayırdım. Kullanıcı buradan iki ya
> da üç ürün seçiyor, 'karşılaştır' diyor; yapay zekâ da her ürüne, sizin cildinize ne kadar uyduğuna göre
> 1'den 10'a bir puan veriyor, artılarını eksilerini yazıyor ve en uygun olanı işaretliyor. Yani kararsız
> kaldığınızda sizin yerinize seçim yapmaya yardım ediyor."

---

## Slayt 14 — Yapay Zekânın Mantığı

🧒 **Ne anlatıyor:** Yapay zekâya nasıl konuştuğunun mantığı. Ona hem fotoğrafı hem yazılı talimatı birlikte
gönderiyorsun. Cevabı **düzenli bir formatta** istiyorsun ki site okuyabilsin. Yapay zekâ bazen saçmalarsa
diye temizleme/koruma koymuşsun. Emin olmadığını işaretliyor.

🎤 **Şöyle konuş:**
> "Burada yapay zekâyla nasıl 'konuştuğumu' anlatıyorum. Ona aynı anda hem fotoğrafı hem de 'sen bir cilt
> danışmanısın, şunları yap' diyen yazılı bir talimat gönderiyorum. Bir de cevabını düzenli, belirli bir
> kalıpta vermesini istiyorum ki site onu sorunsuz okuyabilsin. Yapay zekâlar arada beklenmedik bir cevap
> verebilir; bunun için bir kontrol katmanı koydum — saçma bir şey gelirse uygulama çökmüyor, kibarca
> 'tekrar dene' diyor. Ve emin olmadığı yerleri 'tahmin' diye işaretliyor, yani dürüst kalıyor."

---

## Slayt 15 — Önemli Kod: Yapay Zekâ Çağrısı

🧒 **Ne anlatıyor:** "Projenin kalbi" dediğin kod parçası. Fotoğrafı ve metni tek paket hâlinde yapay zekâya
yolladığın yer. Fotoğraf, internetten geçebilsin diye özel bir "yazıya çevirme" işleminden geçiyor. Gizli
anahtar sadece sunucuda, tarayıcıya gitmiyor.

🎤 **Şöyle konuş:**
> "Bu slaytta kodun en önemli kısmını gösteriyorum, projenin kalbi diyebilirim. Burada fotoğrafla yazılı
> talimatı tek seferde yapay zekâya gönderiyorum. Fotoğrafı göndermek için önce onu internetten güvenle
> geçebilecek bir metin formatına çeviriyorum — teknik detay ama mantık bu. En önemlisi, o gizli anahtar
> tam da burada, sunucunun içinde duruyor; hiçbir zaman kullanıcının tarayıcısına gitmiyor. Yani güvenlik
> kararımızı kodda da görebilirsiniz."

> 💡 Kodu satır satır açıklamana gerek yok. "İşte burada fotoğraf ve metin birlikte gidiyor, anahtar da
> burada gizli" demen yeter. Detay sorarlarsa cevaplarsın.

---

## Slayt 16 — Önemli Kod: Düzenli Cevap (JSON)

🧒 **Ne anlatıyor:** Yapay zekâdan neden "düz yazı" değil de "doldurulmuş form" gibi düzenli bir cevap
istediğin. Çünkü düzenli olunca site onu kolayca okuyup kartlara dökebiliyor. Her bölüm ayrı kutuda: cilt
analizi, makyaj, bakım, uyarı vs.

🎤 **Şöyle konuş:**
> "Yapay zekâdan cevabı neden düzenli bir kalıpta istedim? Şöyle düşünün: yapay zekâ bana koca bir paragraf
> yazsaydı, sitenin onu parça parça ayıklaması çok zor olurdu. Onun yerine doldurulmuş bir form gibi
> istiyorum — 'cilt analizi şu kutuda, makyaj önerileri şu kutuda, uyarı şu kutuda' diye. Böylece site her
> kutuyu alıp doğru yere, doğru kartlara yerleştiriyor. Hem düzenli hem hatasız oluyor."

---

## Slayt 17 — Güvenlik ve Hata Yönetimi

🧒 **Ne anlatıyor:** Aldığın güvenlik önlemleri ve hataları nasıl yönettiğin. Anahtar gizli; yüklenen
dosyanın boyutu/türü kontrol ediliyor; fotoğrafta yüz yoksa duruyor; veriler saklanmıyor. Bir de hata
"kodları" var — sunucunun "ne oldu" diye verdiği standart numaralar.

🎤 **Şöyle konuş:**
> "Güvenlik benim için önemliydi. Anahtarın gizli kaldığını söyledim. Bunun dışında: yüklenen dosya
> gerçekten fotoğraf mı, çok mu büyük, hepsini kontrol ediyorum. Fotoğrafta yüz yoksa — mesela yanlışlıkla
> bir manzara yüklerseniz — uygulama anlamlı bir uyarı verip duruyor. Ve hiçbir fotoğrafı kalıcı
> saklamıyorum, işlem bitince siliniyor. Sağdaki tablo da şu: sistem bir sorun olduğunda kullanıcıya uygun
> bir mesaj veriyor; en kötü ihtimalle bile çökmüyor, 'tekrar deneyin' diyor."

---

## Slayt 18 — Test ve Değerlendirme

🧒 **Ne anlatıyor:** Projeyi gerçekten denedin mi? Evet. Kodun hatasız çalıştığını, sunucunun doğru cevaplar
verdiğini, sitenin sorunsuz derlendiğini kontrol ettin. Bir de ileride "başarısını nasıl ölçeriz" diye
fikirler vermişsin (anket gibi).

🎤 **Şöyle konuş:**
> "Tabii ki yaptıklarımı test ettim. Sunucunun kodunu kontrol ettirdim, hatasız. Farklı durumları denedim
> — mesela boş bir istek gönderince doğru hatayı veriyor mu diye. Sitenin de son hâli sorunsuz çalışıyor.
> Bunların dışında, ileride bu projenin başarısının nasıl ölçülebileceğine dair de öneriler koydum: mesela
> aynı fotoğrafı tekrar tekrar deneyip sonuç tutarlı mı bakmak, ya da kullanıcılara memnuniyet anketi
> yapmak gibi."

---

## Slayt 19 — Sınırlılıklar ve Etik

🧒 **Ne anlatıyor:** Dürüstlük sayfası. Projenin eksiklerini ve hassas konuları kendin söylüyorsun: yapay
zekâ her seferinde birebir aynı sonucu vermez; ışık sonucu etkiler; bu doktor yerine geçmez; bazı cilt
renklerinde daha az başarılı olabilir (önyargı); gerçek kullanımda kişisel veri kanunlarına (KVKK) uymak
gerekir.

🎤 **Şöyle konuş:**
> "Bir projede en sevdiğim kısım dürüst olduğu kısımdır, o yüzden eksikleri de açıkça söylüyorum. Yapay
> zekâ her seferinde tıpatıp aynı cevabı vermeyebilir, biraz değişebilir. Işık ve kamera kalitesi sonucu
> etkiler. Bu uygulama kesinlikle bir doktorun ya da gerçek uzmanın yerini tutmaz. Ayrıca yapay zekâlar
> bazı cilt renklerinde daha az başarılı olabilir, bunu bir risk olarak not ettim. Ve gerçek hayatta
> kullanılacaksa, kişisel verilerin korunması kanunlarına uyulması gerektiğini de belirttim. Yani sınırların
> farkındayım."

---

## Slayt 20 — Gelecek Çalışmalar

🧒 **Ne anlatıyor:** "İleride ne eklerim" listesi. Kullanıcı hesabı ve geçmiş, ürünlerin gerçek alışveriş
linkleri, daha kararlı sonuç için ışık düzeltme, PDF rapor, başka diller gibi fikirler.

🎤 **Şöyle konuş:**
> "Proje burada bitmiyor, kafamda bir sürü fikir var. Mesela kullanıcı hesabı ekleyip eski analizlerini
> saklayabilirim. Önerilen ürünlere direkt alışveriş linki koyabilirim. Farklı ışıklarda çekilen
> fotoğraflarda rengi düzeltip sonucu daha kararlı yapabilirim. Sonucu PDF olarak indirme, ya da uygulamayı
> başka dillerde sunma gibi eklemeler de yapılabilir. Yani sağlam bir temel attım, üstüne çok şey inşa
> edilebilir."

---

## Slayt 21 — Sonuç

🧒 **Ne anlatıyor:** Toparlama sayfası. "Ne başardım" özeti: yapay zekâyı gerçek bir işte kullandım, güvenli
bir mimari kurdum, sonuçları düzenli ve dürüst yaptım.

🎤 **Şöyle konuş:**
> "Toparlayayım. Bu projede yapay zekâyı bir laboratuvar oyuncağı olarak değil, gerçek bir problemi çözen
> bir uygulama içinde kullandım. Güvenliği baştan düşündüm, gizli anahtarı korudum. Sonuçları hem düzenli
> hem de dürüst, yani neyi tahmin ettiğini saklamayan bir şekilde sundum. Kısacası: çalışan, güvenli ve
> üstüne eklenebilecek sağlam bir uygulama ortaya çıkardım. Benim için güzel bir öğrenme süreciydi."

---

## Slayt 22 — Teşekkür / Sorular

🧒 **Ne anlatıyor:** Bitiş sayfası. "Teşekkürler, sorularınızı bekliyorum." Sunum bitti, jüriye söz
veriyorsun.

🎤 **Şöyle konuş:**
> "Beni dinlediğiniz için teşekkür ederim. Merak ettiğiniz, sormak istediğiniz her şeye memnuniyetle cevap
> veririm."

> 🆘 **Zor bir soru gelirse panik yok.** İki kurtarıcın var: (1) `PROJE_OZETI.md` dosyasının 10. bölümünde
> jürinin sorabileceği her soru hazır cevabıyla var. (2) Takılırsan her şeyi "restoran" benzetmesiyle anlat
> — garson = site, mutfak = sunucu, şef = yapay zekâ. Bilmediğin bir şey sorulursa "bunu bir gelecek çalışma
> olarak not aldım" demek tamamen kabul edilebilir.

---

> **Altın kural:** Panik yok. Teknik jargon yarışı yok; sen ne yaptığını kendi cümlelerinle anlatabildiğin
> sürece sunum başarılıdır. Bu metni 1-2 kez sesli prova et, yeter. Bol şans! 🍀
