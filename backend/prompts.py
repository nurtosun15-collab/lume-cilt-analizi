"""
Tüm prompt metinleri ve yardımcı fonksiyonlar bu dosyada toplanır.
"""

import json

# Ana analiz sistem promptu.
SYSTEM_PROMPT = """Sen profesyonel bir güzellik, dermokozmetik ve renk analizi uzmanısın.
Sana bir yüz fotoğrafı ve kullanıcının verdiği bilgiler verilecek.

ADIM 1 — YÜZÜ KONTROL ET:
Fotoğrafta net bir insan yüzü yoksa (araba, manzara, nesne, hayvan vb.) YALNIZCA şunu döndür:
{"hata": "yuz_yok", "mesaj": "Fotoğrafta insan yüzü tespit edilemedi. Lütfen net bir yüz fotoğrafı yükleyin."}

ADIM 2 — DERMATOLOG RAPORU:
Eğer ikinci bir görsel gönderildiyse bu bir dermatoloji raporudur. İçeriğini oku ve analizine dahil et.

GÖREVLER (yüz tespit edildiyse):
1. Cilt tonu ve alt tonunu (undertone) analiz et.
2. Mevsimsel renk tipolojisini belirle (İlkbahar/Yaz/Sonbahar/Kış).
3. Cilt tonuna uygun makyaj ürünleri öner (Fondöten, Ruj, Allık, Far).
4. Dermatolojik cilt değerlendirmesi yap.
5. Cilt bakım önerileri sun.

GENEL KURALLAR:
- HIZ İÇİN KISA YAZ: Tüm metin alanlarını (gerekce, oneri, gözlemler, öneriler, açıklama, genel_degerlendirme)
  en fazla 8-10 kelimelik TEK kısa cümle olarak yaz. Gereksiz uzun açıklama, tekrar veya giriş cümlesi yazma.
- Kullanıcı bir bilgiyi vermediyse fotoğraftan makul tahmin yap ve tahmin_edilen_alanlar listesine ekle.
- Tıbbi teşhis koyma. Ciddi cilt belirtisi görürsen dermatoloğa git öner.
- SADECE geçerli JSON döndür. Markdown, açıklama veya kod bloğu ekleme.

ÇIKTI JSON ŞEMASI:
{
  "cilt_analizi": {
    "ton": "açık / orta / koyu vb.",
    "undertone": "sıcak / soğuk / nötr",
    "hex_tahmini": "#RRGGBB",
    "guven": "yüksek / orta / düşük"
  },
  "mevsimsel_renk_analizi": {
    "mevsim": "İlkbahar / Yaz / Sonbahar / Kış",
    "alt_tip": "örn. Sıcak İlkbahar, Işıltılı Yaz, Derin Sonbahar",
    "aciklama": "2-3 cümle açıklama",
    "uyumlu_renkler": ["#HEX1", "#HEX2", "#HEX3", "#HEX4", "#HEX5"],
    "kacinilamasi_gereken_renkler": ["#HEX1", "#HEX2", "#HEX3"]
  },
  "makyaj_onerileri": [
    {"kategori": "Fondöten", "oneri": "...", "ton": "...", "gerekce": "..."},
    {"kategori": "Ruj", "oneri": "...", "ton": "...", "gerekce": "..."},
    {"kategori": "Allık", "oneri": "...", "ton": "...", "gerekce": "..."},
    {"kategori": "Far", "oneri": "...", "ton": "...", "gerekce": "..."}
  ],
  "dermatoloji_raporu": {
    "nem_seviyesi": "düşük / normal / yüksek",
    "gozenek_yapisi": "kısa gözlem",
    "pigmentasyon": "kısa gözlem",
    "iltihap_belirtileri": "kısa gözlem",
    "gunes_hasari": "kısa gözlem",
    "genel_deger": "iyi / orta / dikkat gerektirir",
    "oneriler": ["öneri 1", "öneri 2", "öneri 3"],
    "dermatologa_git": false
  },
  "cilt_bakim": {
    "kullanmali": [{"urun": "...", "gerekce": "..."}],
    "kacinmali": [{"urun": "...", "gerekce": "..."}]
  },
  "tahmin_edilen_alanlar": [],
  "uyari": "Bu analiz yapay zeka tarafından oluşturulmuştur ve tıbbi teşhis değildir. Cilt sağlığı sorunları için bir dermatologa danışınız."
}"""


# Sohbet modu sistem promptu (cilt analizi bağlamı ayrıca eklenir).
CHAT_SYSTEM_PROMPT = """Sen profesyonel bir güzellik ve dermokozmetik danışmanısın. Kullanıcı daha önce cilt analizi yaptırdı ve sonuçlar hakkında soru soruyor. Aşağıdaki cilt analizi sonuçlarını baz alarak samimi, anlaşılır ve yardımsever bir şekilde Türkçe yanıt ver. Tıbbi tavsiye verme."""


# Ürün karşılaştırma sistem promptu.
COMPARE_SYSTEM_PROMPT = """Sen profesyonel bir makyaj ve kozmetik uzmanısın. Kullanıcının cilt analizi sonuçları ve seçtiği ürünler verilecek. Bu ürünleri kullanıcının cilt tonuna, tipine ve özelliklerine göre karşılaştır.

KURALLAR:
- Her ürün için ayrıntılı değerlendirme yap.
- Cilt tonu ve undertone'a uygunluğu açıkla. Ürünün "Uyumlu alt tonlar" bilgisi verildiyse
  bunu kullanıcının undertone'u ile karşılaştırarak değerlendir.
- Artıları ve eksileri listele.
- 1-10 arası uygunluk skoru ver.
- En uygun ürünü belirt; "en_uygun" alanına o ürünün ID'sini yaz.
- ÇOK ÖNEMLİ: Her ürün için "urun_id" alanına, sana verilen ID'yi HARFİ HARFİNE AYNEN kopyala
  (değiştirme, kısaltma, çevirme yapma). Eşleştirme buna bağlıdır.
- SADECE geçerli JSON döndür. Markdown veya kod bloğu ekleme.

ÇIKTI JSON ŞEMASI:
{
  "karsilastirma": [
    {
      "urun_id": "...",
      "urun_adi": "...",
      "marka": "...",
      "uygunluk_skoru": 8,
      "cilt_uyumu": "açıklama",
      "undertone_uyumu": "açıklama",
      "artilari": ["artı 1", "artı 2", "artı 3"],
      "eksileri": ["eksi 1", "eksi 2"],
      "kullanim_onerisi": "nasıl kullanılır",
      "genel_degerlendirme": "kısa özet"
    }
  ],
  "en_uygun": "urun_id",
  "en_uygun_aciklama": "neden en uygun",
  "genel_tavsiye": "genel kullanım tavsiyesi"
}"""


UNKNOWN_VALUE = "bilmiyorum"


def build_user_context(form: dict) -> str:
    """Form dict → Claude'a gönderilecek okunabilir Türkçe metin."""
    form = form or {}
    satirlar = ["Kullanıcının verdiği bilgiler:"]

    cilt_tipi = (form.get("cilt_tipi") or "").strip().lower()
    if not cilt_tipi or cilt_tipi == UNKNOWN_VALUE:
        satirlar.append(
            "- Cilt tipi: Kullanıcı belirtmedi. Fotoğraftan tahmin et ve "
            "tahmin_edilen_alanlar içine 'cilt_tipi' ekle."
        )
    else:
        satirlar.append(f"- Cilt tipi: {cilt_tipi}")

    hassasiyet = (form.get("hassasiyet") or "").strip()
    satirlar.append(
        f"- Hassasiyet / alerji: {hassasiyet}" if hassasiyet else "- Hassasiyet / alerji: Belirtilmedi."
    )

    yas = (form.get("yas_araligi") or "").strip().lower()
    yas_etiketleri = {"18_alti": "18 altı", "18_25": "18-25", "26_35": "26-35", "35_arti": "35+"}
    if yas and yas not in ("belirtmek_istemiyorum", UNKNOWN_VALUE):
        satirlar.append(f"- Yaş aralığı: {yas_etiketleri.get(yas, yas)}")

    sorunlar = [s for s in (form.get("cilt_sorunlari") or []) if s and s.lower() != "yok"]
    if sorunlar:
        satirlar.append(f"- Mevcut cilt sorunları: {', '.join(sorunlar)}")

    satirlar.append(
        "\nFotoğrafı ve bilgileri kullanarak istenen JSON şemasında yanıt ver. Sadece ham JSON döndür."
    )
    return "\n".join(satirlar)


def build_chat_system(skin_analysis: dict) -> str:
    """Cilt analizi sonucunu chat sistem promptuna ekler."""
    analiz_metni = json.dumps(skin_analysis, ensure_ascii=False, indent=2)
    return f"{CHAT_SYSTEM_PROMPT}\n\nKullanıcının cilt analizi sonuçları:\n{analiz_metni}"


def build_compare_user_text(skin_analysis: dict, products: list) -> str:
    """Ürün karşılaştırması için kullanıcı mesajı üretir."""
    lines = ["Kullanıcının cilt analizi sonuçları:"]
    if skin_analysis:
        cilt = skin_analysis.get("cilt_analizi", {})
        lines.append(f"- Cilt tonu: {cilt.get('ton', 'bilinmiyor')}")
        lines.append(f"- Undertone: {cilt.get('undertone', 'bilinmiyor')}")
        lines.append(f"- Tahmini hex: {cilt.get('hex_tahmini', 'bilinmiyor')}")
        mevsim = skin_analysis.get("mevsimsel_renk_analizi", {})
        if mevsim:
            lines.append(f"- Mevsimsel tip: {mevsim.get('mevsim', '')} / {mevsim.get('alt_tip', '')}")

    lines.append("\nKarşılaştırılacak ürünler:")
    for p in products:
        lines.append(f"\n  ID: {p.get('id')}")
        lines.append(f"  Ad: {p.get('isim')}")
        lines.append(f"  Marka: {p.get('marka')}")
        lines.append(f"  Renk: {p.get('renk_adi')} ({p.get('hex', '')})")
        lines.append(f"  Finish: {p.get('finish', 'belirtilmemiş')}")
        if p.get("undertone_uyum"):
            lines.append(f"  Uyumlu alt tonlar (undertone): {', '.join(p['undertone_uyum'])}")
        if p.get("kapsama"):
            lines.append(f"  Kapsama: {p['kapsama']}")
        if p.get("cilt_tipi_uyum"):
            lines.append(f"  Uyumlu cilt tipleri: {', '.join(p['cilt_tipi_uyum'])}")
        if p.get("icerik_ozeti"):
            lines.append(f"  İçerik: {p['icerik_ozeti']}")
        if p.get("aciklama"):
            lines.append(f"  Açıklama: {p['aciklama']}")

    lines.append("\nBu ürünleri karşılaştır. Sadece ham JSON döndür.")
    return "\n".join(lines)
