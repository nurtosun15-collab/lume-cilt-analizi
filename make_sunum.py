# -*- coding: utf-8 -*-
"""
Bitirme projesi için profesyonel PowerPoint sunumu (v2 — gerçek ekran görüntüleri
ve sözdizimi renklendirmeli kod blokları ile).
Çalıştır:  python make_sunum.py  ->  SUNUM.pptx
Önkoşul:   python make_assets.py  (assets/ klasörünü üretir)
"""
import os
from PIL import Image
from pptx import Presentation
from pptx.util import Inches, Pt, Emu
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from pptx.enum.shapes import MSO_SHAPE

BASE = "/home/thenight/Desktop/esmabitirme/makeup-advisor"
ASSETS = os.path.join(BASE, "assets")

# ---- Renk paleti (uygulamanın blush teması ile uyumlu) ----
BLUSH_700 = RGBColor(0x9B, 0x2F, 0x41)
BLUSH_600 = RGBColor(0xB9, 0x3C, 0x50)
BLUSH_500 = RGBColor(0xD0, 0x55, 0x68)
BLUSH_300 = RGBColor(0xED, 0xA7, 0xB1)
BLUSH_100 = RGBColor(0xFB, 0xE8, 0xEA)
BLUSH_50 = RGBColor(0xFD, 0xF3, 0xF4)
WHITE = RGBColor(0xFF, 0xFF, 0xFF)
SLATE_800 = RGBColor(0x1E, 0x29, 0x3B)
SLATE_600 = RGBColor(0x47, 0x55, 0x69)
SLATE_400 = RGBColor(0x94, 0xA3, 0xB8)
GREEN = RGBColor(0x0F, 0x76, 0x5E)
GREEN_BG = RGBColor(0xEC, 0xFD, 0xF5)
RED = RGBColor(0xB9, 0x1C, 0x1C)
AMBER = RGBColor(0xB4, 0x53, 0x09)
AMBER_BG = RGBColor(0xFF, 0xFB, 0xEB)
DARK = RGBColor(0x28, 0x2A, 0x36)

prs = Presentation()
prs.slide_width = Inches(13.333)
prs.slide_height = Inches(7.5)
SW, SH = prs.slide_width, prs.slide_height
BLANK = prs.slide_layouts[6]


def add_slide():
    return prs.slides.add_slide(BLANK)


def bg(slide, color):
    slide.background.fill.solid()
    slide.background.fill.fore_color.rgb = color


def rect(slide, x, y, w, h, color, line=None, round_=False, line_w=1.0):
    shp = slide.shapes.add_shape(
        MSO_SHAPE.ROUNDED_RECTANGLE if round_ else MSO_SHAPE.RECTANGLE, x, y, w, h)
    shp.fill.solid()
    shp.fill.fore_color.rgb = color
    if line is None:
        shp.line.fill.background()
    else:
        shp.line.color.rgb = line
        shp.line.width = Pt(line_w)
    shp.shadow.inherit = False
    return shp


def text(slide, x, y, w, h, runs, align=PP_ALIGN.LEFT, anchor=MSO_ANCHOR.TOP,
         space_after=6, line_spacing=1.05):
    tb = slide.shapes.add_textbox(x, y, w, h)
    tf = tb.text_frame
    tf.word_wrap = True
    tf.vertical_anchor = anchor
    for i, (t, size, color, bold) in enumerate(runs):
        p = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
        p.alignment = align
        p.space_after = Pt(space_after)
        p.line_spacing = line_spacing
        r = p.add_run()
        r.text = t
        r.font.size = Pt(size)
        r.font.color.rgb = color
        r.font.bold = bold
        r.font.name = "Calibri"
    return tb


def bullets(slide, x, y, w, h, items, size=18, color=SLATE_600, gap=10,
            bullet_color=BLUSH_500):
    tb = slide.shapes.add_textbox(x, y, w, h)
    tf = tb.text_frame
    tf.word_wrap = True
    for i, it in enumerate(items):
        p = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
        p.space_after = Pt(gap)
        p.line_spacing = 1.12
        rb = p.add_run(); rb.text = "•  "
        rb.font.size = Pt(size); rb.font.bold = True; rb.font.color.rgb = bullet_color
        rt = p.add_run(); rt.text = it
        rt.font.size = Pt(size); rt.font.color.rgb = color; rt.font.name = "Calibri"
    return tb


def header(slide, title, kicker="", num=None):
    bg(slide, WHITE)
    rect(slide, 0, 0, Inches(0.22), SH, BLUSH_500)
    if kicker:
        text(slide, Inches(0.6), Inches(0.32), Inches(11), Inches(0.4),
             [(kicker.upper(), 13, BLUSH_500, True)])
    text(slide, Inches(0.6), Inches(0.58), Inches(12), Inches(0.9),
         [(title, 29, SLATE_800, True)])
    rect(slide, Inches(0.62), Inches(1.42), Inches(2.2), Pt(3), BLUSH_300)
    if num is not None:
        text(slide, Inches(12.2), Inches(6.95), Inches(1), Inches(0.4),
             [(f"{num:02d}", 12, SLATE_400, True)], align=PP_ALIGN.RIGHT)


def card(slide, x, y, w, h, title, body_items, title_color=BLUSH_700,
         fill=WHITE, line=BLUSH_100, body_size=15, icon=""):
    rect(slide, x, y, w, h, fill, line=line, round_=True)
    ttl = (icon + "  " if icon else "") + title
    text(slide, x + Inches(0.25), y + Inches(0.16), w - Inches(0.5), Inches(0.5),
         [(ttl, 17, title_color, True)])
    bullets(slide, x + Inches(0.25), y + Inches(0.68), w - Inches(0.5),
            h - Inches(0.85), body_items, size=body_size, gap=7)


def pic_fit(slide, fname, x, y, w, h, frame=True, frame_color=BLUSH_100):
    """Görseli (x,y,w,h) kutusuna oranını koruyarak yerleştirir, ortalar."""
    path = os.path.join(ASSETS, fname)
    iw, ih = Image.open(path).size
    scale = min(w / iw, h / ih)
    nw, nh = int(iw * scale), int(ih * scale)
    px = x + (w - nw) // 2
    py = y + (h - nh) // 2
    if frame:
        m = Emu(Inches(0.06))
        rect(slide, px - m, py - m, nw + 2 * m, nh + 2 * m, WHITE,
             line=frame_color, round_=True, line_w=1.25)
    pic = slide.shapes.add_picture(path, px, py, width=nw, height=nh)
    pic.line.color.rgb = frame_color
    pic.line.width = Pt(0.75)
    pic.shadow.inherit = False
    return pic


def annot(slide, x, y, w, label, color=BLUSH_500):
    """Ekran görüntüsü yanında küçük açıklama satırı (• ile)."""
    rect(slide, x, y + Inches(0.06), Inches(0.16), Inches(0.16), color, round_=True)
    text(slide, x + Inches(0.32), y, w, Inches(0.5),
         [(label, 16, SLATE_600, False)])


# =====================================================================
# 1 — KAPAK (sağda gerçek uygulama ekran görüntüsü)
# =====================================================================
s = add_slide()
bg(s, BLUSH_50)
rect(s, 0, 0, Inches(8.4), SH, WHITE)
rect(s, 0, 0, Inches(0.28), SH, BLUSH_500)
text(s, Inches(0.85), Inches(0.7), Inches(7.2), Inches(0.4),
     [("BİTİRME PROJESİ SUNUMU", 15, BLUSH_500, True)])
text(s, Inches(0.85), Inches(1.25), Inches(7.3), Inches(2.0),
     [("Yapay Zekâ Destekli Cilt Tonu &", 31, SLATE_800, True),
      ("Mevsimsel Renk Analizi ve", 31, SLATE_800, True),
      ("Makyaj / Bakım Öneri Sistemi", 31, BLUSH_600, True)], space_after=2)
text(s, Inches(0.85), Inches(3.55), Inches(7.2), Inches(1.4),
     [("Fotoğraftan cilt tonu + mevsimsel renk analizi, dermatolojik",
       16, SLATE_600, False),
      ("değerlendirme, gerekçeli makyaj/bakım önerileri; ayrıca danışman",
       16, SLATE_600, False),
      ("sohbeti ve ürün karşılaştırma — Claude Vision ile.", 16, SLATE_600, False)],
     space_after=3)
rect(s, Inches(0.85), Inches(5.15), Inches(6.9), Inches(1.55), BLUSH_50,
     line=BLUSH_100, round_=True)
text(s, Inches(1.1), Inches(5.32), Inches(6.5), Inches(1.3),
     [("Hazırlayan:  [Öğrenci Adı Soyadı]   •   No: [Numara]", 14, SLATE_800, True),
      ("Danışman:  [Danışman Unvanı, Adı Soyadı]", 13, SLATE_600, False),
      ("[Üniversite / Bölüm]    •    Haziran 2026", 13, SLATE_600, False)],
     space_after=6)
# sağ panel + ekran görüntüsü
rect(s, Inches(8.4), 0, SW - Inches(8.4), SH, BLUSH_600)
pic_fit(s, "result.png", Inches(8.75), Inches(0.55), Inches(4.2), Inches(6.4),
        frame=True, frame_color=WHITE)
text(s, Inches(8.4), Inches(6.95), Inches(4.9), Inches(0.4),
     [("React + Flask + Claude API  •  3 katmanlı mimari", 12, BLUSH_100, True)],
     align=PP_ALIGN.CENTER)

# =====================================================================
# 2 — GÜNDEM
# =====================================================================
s = add_slide()
header(s, "Sunum İçeriği", "Gündem", 2)
left = ["Problem ve çözüm yaklaşımı", "Sistem mimarisi (3 katman)",
        "Kullanılan teknolojiler", "Veri akışı ve senaryo"]
mid = ["Canlı demo (ekranlar)", "Genişletilmiş AI özellikleri",
       "Yapay zekâ entegrasyonu + kod", "Güvenlik ve hata yönetimi"]
right = ["Test ve değerlendirme", "Sınırlılıklar ve etik",
         "Gelecek çalışmalar", "Sonuç"]
card(s, Inches(0.7), Inches(2.0), Inches(3.95), Inches(4.5), "1 — Tasarım", left, body_size=17)
card(s, Inches(4.85), Inches(2.0), Inches(3.95), Inches(4.5), "2 — Uygulama", mid, body_size=17)
card(s, Inches(9.0), Inches(2.0), Inches(3.6), Inches(4.5), "3 — Değerlendirme", right, body_size=17)

# =====================================================================
# 3 — PROBLEM
# =====================================================================
s = add_slide()
header(s, "Problem ve Motivasyon", "Neden bu proje?", 3)
items = [
    "Profesyonel güzellik danışmanlığına erişim sınırlı: zaman ve maliyet gerektirir.",
    "Kullanıcılar kendi cilt tonunu ve özellikle ALT TONUNU (undertone) doğru tespit edemez.",
    "Cilt TONU (renk) ile cilt TİPİ (yağlı/kuru/karma) sıklıkla karıştırılır.",
    "İnternette standartlaştırılmamış, çelişkili öneriler mevcut.",
]
bullets(s, Inches(0.8), Inches(2.1), Inches(7.4), Inches(4.3), items, size=20, gap=20)
rect(s, Inches(8.6), Inches(2.0), Inches(3.95), Inches(4.5), BLUSH_50,
     line=BLUSH_100, round_=True)
text(s, Inches(8.85), Inches(2.25), Inches(3.5), Inches(4.1),
     [("🎯  AMAÇ", 16, BLUSH_500, True),
      ("Uzman bilgisini yapay zekâ ile destekleyerek;", 17, SLATE_800, True),
      ("yalnızca bir fotoğraf ve birkaç soru ile", 15, SLATE_600, False),
      ("kişiye özel, gerekçeli makyaj ve bakım önerisi üretmek.", 15, SLATE_600, False)],
     space_after=12)

# =====================================================================
# 4 — TON vs TİP
# =====================================================================
s = add_slide()
header(s, "Temel Tasarım Kararı: Ton vs. Tip", "Çözüm Yaklaşımı", 4)
text(s, Inches(0.8), Inches(1.7), Inches(11.5), Inches(0.5),
     [("Cildin iki farklı özelliği, iki farklı kaynaktan elde edilir:", 18, SLATE_600, False)])
card(s, Inches(0.8), Inches(2.45), Inches(5.6), Inches(3.7), "Cilt TONU / Rengi", [
    "Fotoğraftan görüntü analizi ile okunabilir.",
    "Ton, alt ton (undertone) ve hex tahmini.",
    "→ Yapay zekâya (Vision) bırakıldı.",
], title_color=BLUSH_700, fill=BLUSH_50, body_size=17, icon="📷")
card(s, Inches(6.9), Inches(2.45), Inches(5.6), Inches(3.7), "Cilt TİPİ", [
    "Sebum/nem dengesi görsel değil, fizyolojiktir.",
    "Fotoğraftan güvenilir okunamaz.",
    "→ Kullanıcıdan FORM ile alındı.",
], title_color=GREEN, fill=GREEN_BG, line=GREEN, body_size=17, icon="📝")
text(s, Inches(0.8), Inches(6.4), Inches(11.5), Inches(0.5),
     [("Bu ayrım, sonuçların bilimsel olarak savunulabilir ve güvenilir olmasını sağlar.",
       15, BLUSH_600, True)])

# =====================================================================
# 5 — MİMARİ
# =====================================================================
s = add_slide()
header(s, "Sistem Mimarisi — 3 Katman", "Mimari", 5)
y = Inches(2.3); bw, bh = Inches(3.5), Inches(2.1)
x1, x2, x3 = Inches(0.9), Inches(4.9), Inches(8.9)
rect(s, x1, y, bw, bh, BLUSH_50, line=BLUSH_300, round_=True)
text(s, x1, y + Inches(0.12), bw, bh,
     [("SUNUM KATMANI", 12, BLUSH_500, True), ("Frontend", 19, SLATE_800, True),
      ("React + Vite", 14, SLATE_600, False), ("+ Tailwind CSS", 14, SLATE_600, False)],
     align=PP_ALIGN.CENTER, space_after=4)
rect(s, x2, y, bw, bh, BLUSH_500, round_=True)
text(s, x2, y + Inches(0.12), bw, bh,
     [("UYGULAMA KATMANI", 12, BLUSH_100, True), ("Flask (REST API)", 19, WHITE, True),
      ("API key gizli", 14, WHITE, False), ("prompt + doğrulama", 14, WHITE, False)],
     align=PP_ALIGN.CENTER, space_after=4)
rect(s, x3, y, bw, bh, DARK, round_=True)
text(s, x3, y + Inches(0.12), bw, bh,
     [("YAPAY ZEKÂ KATMANI", 12, BLUSH_300, True), ("Claude Haiku", 19, WHITE, True),
      ("Vision (çok-kipli)", 14, BLUSH_100, False), ("JSON döner", 14, BLUSH_100, False)],
     align=PP_ALIGN.CENTER, space_after=4)
for ax in [Inches(4.45), Inches(8.45)]:
    a = s.shapes.add_shape(MSO_SHAPE.RIGHT_ARROW, ax, Inches(3.15), Inches(0.45), Inches(0.35))
    a.fill.solid(); a.fill.fore_color.rgb = BLUSH_300; a.line.fill.background(); a.shadow.inherit = False
text(s, Inches(0.9), Inches(4.7), Inches(11.5), Inches(2.0),
     [("Neden aracı (proxy) sunucu?", 18, BLUSH_700, True),
      ("İstemci doğrudan yapay zekâya bağlanırsa API anahtarı tarayıcıda açığa çıkar; "
       "Flask aracı katmanı sayesinde anahtar yalnızca sunucunun .env dosyasında tutulur.",
       16, SLATE_600, False),
      ("Üç REST uç noktası:  /api/analyze · /api/chat · /api/compare   (+ /api/health).",
       16, BLUSH_600, True),
      ("İki sayfa (React Router):  Analiz  ve  Ürün Karşılaştırma.", 16, BLUSH_600, True)],
     space_after=8)

# =====================================================================
# 6 — TEKNOLOJİLER (tablo)
# =====================================================================
s = add_slide()
header(s, "Kullanılan Teknolojiler", "Teknoloji Yığını", 6)
rows = [
    ("Frontend", "React 18 + Router + Vite", "Bileşen tabanlı SPA, iki sayfa, hızlı (HMR)"),
    ("Stil", "Tailwind CSS 3", "Hızlı, tutarlı, modern tasarım"),
    ("Backend", "Python 3 + Flask 3", "Hafif aracı (proxy) sunucu"),
    ("Güvenlik", "flask-cors + dotenv", "Kaynak denetimi + gizli anahtar"),
    ("Yapay Zekâ", "Claude Haiku 4.5 (Vision)", "Çok-kipli, hızlı, ekonomik"),
    ("SDK", "anthropic (Python)", "Resmî istemci, görüntü + metin mesajı"),
]
ty = Inches(2.0); rh = Inches(0.72)
rect(s, Inches(0.8), ty, Inches(11.7), rh, BLUSH_600)
for cx, cw, label in [(0.9, 2.4, "Katman"), (3.4, 3.7, "Teknoloji"), (7.2, 5.2, "Gerekçe")]:
    text(s, Inches(cx), ty + Inches(0.14), Inches(cw), Inches(0.5), [(label, 15, WHITE, True)])
for i, (a, b, c) in enumerate(rows):
    yy = ty + rh * (i + 1)
    rect(s, Inches(0.8), yy, Inches(11.7), rh, WHITE if i % 2 else BLUSH_50)
    text(s, Inches(0.9), yy + Inches(0.17), Inches(2.4), Inches(0.5), [(a, 14, BLUSH_700, True)])
    text(s, Inches(3.4), yy + Inches(0.17), Inches(3.7), Inches(0.5), [(b, 14, SLATE_800, True)])
    text(s, Inches(7.2), yy + Inches(0.17), Inches(5.2), Inches(0.5), [(c, 13, SLATE_600, False)])

# =====================================================================
# 7 — VERİ AKIŞI
# =====================================================================
s = add_slide()
header(s, "Veri Akışı ve Kullanım Senaryosu", "Nasıl Çalışır?", 7)
steps = [
    ("1", "Kullanıcı yüz fotoğrafını yükler (önizleme) ve formu doldurur."),
    ("2", "Frontend, foto (base64) + form (JSON) verisini POST /api/analyze'a gönderir."),
    ("3", "Flask doğrulama yapar, formu okunabilir komuta (prompt) çevirir."),
    ("4", "Görüntü + komut Claude Vision'a gönderilir."),
    ("5", "Claude yapılandırılmış JSON (ton, makyaj, bakım) döndürür."),
    ("6", "Flask JSON'u temizler, doğrular ve istemciye iletir."),
    ("7", "Frontend sonucu kartlar hâlinde gösterir; tahmin alanları işaretlenir."),
]
yy = Inches(2.0)
for n, t in steps:
    circ = s.shapes.add_shape(MSO_SHAPE.OVAL, Inches(0.95), yy, Inches(0.48), Inches(0.48))
    circ.fill.solid(); circ.fill.fore_color.rgb = BLUSH_500; circ.line.fill.background(); circ.shadow.inherit = False
    p = circ.text_frame.paragraphs[0]; p.alignment = PP_ALIGN.CENTER
    r = p.add_run(); r.text = n; r.font.size = Pt(16); r.font.bold = True; r.font.color.rgb = WHITE
    text(s, Inches(1.65), yy + Inches(0.03), Inches(10.8), Inches(0.5), [(t, 16, SLATE_600, False)])
    yy += Inches(0.66)

# =====================================================================
# 8 — DEMO: BAŞLANGIÇ EKRANI
# =====================================================================
s = add_slide()
header(s, "Demo — Başlangıç Ekranı", "Canlı Uygulama", 8)
pic_fit(s, "idle.png", Inches(0.8), Inches(1.75), Inches(6.2), Inches(5.3))
text(s, Inches(7.4), Inches(2.0), Inches(5.2), Inches(0.5),
     [("Kullanıcı buradan başlar:", 18, BLUSH_700, True)])
ay = Inches(2.7)
for label in [
    "Önizlemeli fotoğraf yükleme (JPG/PNG ≤ 5MB).",
    "Cilt tipi, hassasiyet, yaş, cilt sorunları.",
    "Her alanda \"Bilmiyorum / AI tahmin etsin\".",
    "Fotoğraf seçilmeden \"Analiz Et\" pasiftir.",
    "Tamamen Türkçe, sade ve modern arayüz.",
]:
    annot(s, Inches(7.4), ay, Inches(5.2), label)
    ay += Inches(0.72)

# =====================================================================
# 9 — DEMO: SONUÇ EKRANI (vitrin slaytı)
# =====================================================================
s = add_slide()
header(s, "Demo — Analiz Sonucu", "Canlı Uygulama", 9)
pic_fit(s, "result.png", Inches(0.8), Inches(1.7), Inches(5.0), Inches(5.4))
text(s, Inches(6.2), Inches(1.85), Inches(6.4), Inches(0.5),
     [("Sonuç, anlaşılır kartlarda sunulur:", 18, BLUSH_700, True)])
ay = Inches(2.55)
for label in [
    "Cilt analizi: ton, undertone, hex renk örneği.",
    "Makyaj önerileri: kategori + ton + gerekçe.",
    "Bakım: \"Kullanmalı\" (yeşil) / \"Kaçınmalı\" (kırmızı).",
    "Tahmin edilen alanlarda \"tahmini\" rozeti.",
    "Altta tıbbi sorumluluk reddi (uyarı).",
]:
    annot(s, Inches(6.2), ay, Inches(6.3), label)
    ay += Inches(0.66)
rect(s, Inches(6.2), Inches(6.0), Inches(6.3), Inches(0.95), BLUSH_50, line=BLUSH_100, round_=True)
text(s, Inches(6.45), Inches(6.12), Inches(5.9), Inches(0.8),
     [("Her öneri, NEDEN uygun olduğunun gerekçesiyle birlikte sunulur.",
       15, BLUSH_700, True)], anchor=MSO_ANCHOR.MIDDLE)

# =====================================================================
# 10 — DEMO: DURUM YÖNETİMİ (loading + error)
# =====================================================================
s = add_slide()
header(s, "Demo — Durum Yönetimi", "Canlı Uygulama", 10)
text(s, Inches(0.8), Inches(1.7), Inches(5.6), Inches(0.5),
     [("Analiz sürerken (loading)", 16, BLUSH_700, True)])
pic_fit(s, "loading.png", Inches(0.8), Inches(2.2), Inches(5.7), Inches(2.2))
text(s, Inches(0.8), Inches(4.6), Inches(5.7), Inches(2),
     [("Kullanıcıya \"Cilt tonun analiz ediliyor…\" geri bildirimi verilir; "
       "arayüz beklemede kalmaz.", 15, SLATE_600, False)])
text(s, Inches(6.9), Inches(1.7), Inches(5.6), Inches(0.5),
     [("Hata durumunda (error)", 16, RED, True)])
pic_fit(s, "error.png", Inches(6.9), Inches(2.2), Inches(5.7), Inches(2.2))
text(s, Inches(6.9), Inches(4.6), Inches(5.7), Inches(2),
     [("Sade Türkçe hata mesajı + \"Tekrar Dene\". AI bozuk yanıt verse bile sistem çökmez.",
       15, SLATE_600, False)])

# =====================================================================
# 11 — GENİŞLETİLMİŞ ÖZELLİKLER (1): RENK & CİLT
# =====================================================================
s = add_slide()
header(s, "Genişletilmiş Özellikler — Renk ve Cilt", "AI Modülleri", 11)
text(s, Inches(0.8), Inches(1.7), Inches(11.6), Inches(0.5),
     [("Tek bir analiz çağrısı, temel cilt tonunun ötesinde iki uzman modülü daha üretir:",
       17, SLATE_600, False)])
card(s, Inches(0.8), Inches(2.4), Inches(5.6), Inches(4.0), "Mevsimsel Renk Analizi", [
    "İlkbahar / Yaz / Sonbahar / Kış tipi + alt tip.",
    "Kişiye yakışan ve kaçınılması önerilen renkler.",
    "Renkler hex kodlarıyla, görsel örnek (swatch) olarak.",
    "Ek API çağrısı yok — ana analizle birlikte gelir.",
], title_color=BLUSH_700, fill=BLUSH_50, body_size=15, icon="🎨")
card(s, Inches(6.9), Inches(2.4), Inches(5.6), Inches(4.0), "Dermatolojik Değerlendirme", [
    "Nem, gözenek, pigmentasyon, güneş hasarı gözlemi.",
    "Genel değer + ciddi durumda \"dermatologa git\" uyarısı.",
    "Opsiyonel: gerçek dermatoloji raporu 2. görsel olarak yüklenir.",
    "Teşhis değil; yalnızca gözleme dayalı ön bilgilendirme.",
], title_color=GREEN, fill=GREEN_BG, line=GREEN, body_size=15, icon="🩺")

# =====================================================================
# 12 — GENİŞLETİLMİŞ ÖZELLİKLER (2): ETKİLEŞİM
# =====================================================================
s = add_slide()
header(s, "Genişletilmiş Özellikler — Etkileşim", "AI Modülleri", 12)
text(s, Inches(0.8), Inches(1.7), Inches(11.6), Inches(0.5),
     [("Aynı cilt analizi bağlamı, iki farklı etkileşimli görevde yeniden kullanılır:",
       17, SLATE_600, False)])
card(s, Inches(0.8), Inches(2.4), Inches(5.6), Inches(4.0), "Danışman Sohbeti", [
    "Analiz sonrası çok-turlu yapay zekâ sohbeti.",
    "Cilt analizi her mesajda bağlam olarak gönderilir.",
    "\"Bu fondöteni neden önerdin?\" gibi sorular yanıtlanır.",
    "Ayrı sistem komutu (CHAT_SYSTEM_PROMPT) kullanılır.",
], title_color=BLUSH_700, fill=BLUSH_50, body_size=15, icon="💬")
card(s, Inches(6.9), Inches(2.4), Inches(5.6), Inches(4.0), "Ürün Karşılaştırma", [
    "25 gerçek ürün (Maybelline, L'Oréal, NYX) kataloğu.",
    "Kategori: Ruj / Fondöten / Allık; 2–3 ürün seç.",
    "AI her ürüne 1–10 uygunluk skoru + artı/eksi verir.",
    "Cilt profiline göre kişiselleştirilir, en uygunu işaretlenir.",
], title_color=AMBER, fill=AMBER_BG, line=AMBER, body_size=15, icon="🛍️")

# =====================================================================
# 13 — YAPAY ZEKÂ ENTEGRASYONU
# =====================================================================
s = add_slide()
header(s, "Yapay Zekâ Entegrasyonu", "AI Mantığı", 13)
card(s, Inches(0.8), Inches(2.0), Inches(5.6), Inches(2.15), "Girdi: Görüntü + Metin", [
    "Tek mesaj: önce görüntü bloğu, sonra metin bloğu.",
    "Sistem komutu: \"dermokozmetik danışman\" rolü.",
], body_size=15, icon="🧩")
card(s, Inches(6.9), Inches(2.0), Inches(5.6), Inches(2.15), "Çıktı: Katı JSON", [
    "Sabit JSON şeması zorunlu (markdown yok).",
    "Frontend'in güvenle ayrıştırabilmesi için.",
], body_size=15, icon="📐")
card(s, Inches(0.8), Inches(4.35), Inches(5.6), Inches(2.15), "Sağlamlaştırma", [
    "Regex ile kod bloğu çitleri temizlenir.",
    "Bozuk yanıtta anlamlı hata (502) döndürülür.",
], body_size=15, icon="🧹")
card(s, Inches(6.9), Inches(4.35), Inches(5.6), Inches(2.15), "Tahmin Şeffaflığı", [
    "Eksik bilgide AI tahmin eder ve işaretler.",
    "Arayüzde \"tahmini\" rozeti gösterilir.",
], body_size=15, icon="🏷️", title_color=AMBER, fill=AMBER_BG, line=AMBER)

# =====================================================================
# 12 — KOD: CLAUDE VISION ÇAĞRISI
# =====================================================================
s = add_slide()
header(s, "Önemli Kod — Yapay Zekâ Çağrısı", "Kod", 14)
pic_fit(s, "code_call.png", Inches(0.7), Inches(1.75), Inches(8.3), Inches(5.3), frame=False)
text(s, Inches(9.2), Inches(2.0), Inches(3.4), Inches(0.5),
     [("Projenin kalbi", 17, BLUSH_700, True)])
ay = Inches(2.7)
for label in [
    "Tek istekte görüntü + metin birlikte gönderilir.",
    "Görüntü base64 olarak kodlanır.",
    "media_type: image/jpeg veya image/png.",
    "system: modelin rolünü ve kuralları belirler.",
    "Anahtar yalnızca sunucuda; istemciye gitmez.",
]:
    annot(s, Inches(9.2), ay, Inches(3.5), label)
    ay += Inches(0.78)

# =====================================================================
# 13 — KOD: YAPILANDIRILMIŞ JSON
# =====================================================================
s = add_slide()
header(s, "Önemli Kod — Yapılandırılmış Çıktı", "Kod", 15)
pic_fit(s, "code_json.png", Inches(0.7), Inches(1.75), Inches(8.3), Inches(5.3), frame=False)
text(s, Inches(9.2), Inches(2.0), Inches(3.4), Inches(0.5),
     [("Neden JSON?", 17, BLUSH_700, True)])
ay = Inches(2.7)
for label in [
    "Sabit şema → arayüz güvenle ayrıştırır.",
    "cilt_analizi, makyaj, bakım ayrı alanlar.",
    "tahmin_edilen_alanlar: şeffaflık sağlar.",
    "Her öneri kendi gerekçesini taşır.",
    "uyari: tıbbi sorumluluk reddi.",
]:
    annot(s, Inches(9.2), ay, Inches(3.5), label)
    ay += Inches(0.78)

# =====================================================================
# 14 — GÜVENLİK & HATA YÖNETİMİ
# =====================================================================
s = add_slide()
header(s, "Güvenlik ve Hata Yönetimi", "Sağlamlık", 16)
card(s, Inches(0.8), Inches(2.0), Inches(5.6), Inches(4.5), "Güvenlik & Doğrulama", [
    "API anahtarı yalnızca backend .env'de (asla istemciye gitmez).",
    "CORS, yerel ağdan (telefon) demo erişimi için açık; üretimde kısıtlanır.",
    "Görsel tür (JPG/PNG) ve boyut (≤5MB) hem istemci hem sunucuda denetlenir.",
    "Yüz doğrulaması: yüz yoksa işlem güvenle durur. Veri kalıcı saklanmaz.",
], body_size=15, icon="🔒")
rect(s, Inches(6.9), Inches(2.0), Inches(5.6), Inches(4.5), WHITE, line=BLUSH_100, round_=True)
text(s, Inches(7.15), Inches(2.16), Inches(5), Inches(0.5), [("🛡️  HTTP Hata Kodları", 17, BLUSH_700, True)])
errs = [("200", "Başarılı analiz", GREEN), ("400", "Eksik / geçersiz fotoğraf", SLATE_600),
        ("413", "Fotoğraf çok büyük (>5MB)", SLATE_600), ("502", "AI geçerli JSON döndürmedi", RED),
        ("500", "Beklenmeyen sunucu hatası", SLATE_600)]
ey = Inches(2.8)
for code, desc, col in errs:
    rect(s, Inches(7.15), ey, Inches(0.85), Inches(0.46), BLUSH_50, round_=True)
    text(s, Inches(7.15), ey + Inches(0.06), Inches(0.85), Inches(0.4), [(code, 14, col, True)], align=PP_ALIGN.CENTER)
    text(s, Inches(8.15), ey + Inches(0.08), Inches(4.2), Inches(0.4), [(desc, 14, SLATE_600, False)])
    ey += Inches(0.62)
text(s, Inches(7.15), Inches(6.0), Inches(5.1), Inches(0.5),
     [("AI bozuk yanıt verse bile sistem çökmez.", 13, SLATE_400, True)])

# =====================================================================
# 15 — TEST & DEĞERLENDİRME
# =====================================================================
s = add_slide()
header(s, "Test ve Değerlendirme", "Doğrulama", 17)
card(s, Inches(0.8), Inches(2.0), Inches(5.6), Inches(4.5), "Yapılan Doğrulamalar", [
    "Backend dosyaları derlenerek sözdizimi doğrulandı (py_compile).",
    "Dört uç nokta Flask test istemcisiyle doğrulandı (200 / 400 / 502).",
    "Frontend üretim derlemesi hatasız tamamlandı (npm run build).",
    "Form, önizleme, sohbet ve karşılaştırma akışları kontrol edildi.",
], body_size=15, icon="✅")
card(s, Inches(6.9), Inches(2.0), Inches(5.6), Inches(4.5), "Önerilen Metrikler", [
    "Tutarlılık: aynı foto için sonuç kararlılığı.",
    "Aydınlatma dayanıklılığı: ışık koşulu etkisi.",
    "Kullanıcı memnuniyeti (5'li Likert ölçeği).",
    "Uçtan uca yanıt süresi ölçümü.",
], body_size=15, icon="📊", title_color=GREEN, fill=GREEN_BG, line=GREEN)

# =====================================================================
# 16 — SINIRLILIKLAR & ETİK
# =====================================================================
s = add_slide()
header(s, "Sınırlılıklar ve Etik Hususlar", "Kısıtlar", 18)
card(s, Inches(0.8), Inches(2.0), Inches(5.6), Inches(4.5), "Sınırlılıklar", [
    "Sonuçlar AI tahminine dayanır; deterministik değildir.",
    "Aydınlatma / kamera kalitesi sonucu etkileyebilir.",
    "Profesyonel danışmanlığın yerini tutmaz.",
    "Demo: kimlik doğrulama ve kalıcı depolama yok.",
], body_size=15, icon="⚠️", title_color=AMBER, fill=AMBER_BG, line=AMBER)
card(s, Inches(6.9), Inches(2.0), Inches(5.6), Inches(4.5), "Etik & Yasal", [
    "Tıbbi teşhis aracı değildir (kalıcı uyarı metni).",
    "Ciddi sorunda dermatoloğa yönlendirme.",
    "Önyargı (bias): ten rengine göre başarı farkı olabilir.",
    "Gizlilik: KVKK/GDPR, açık rıza, veri saklamama.",
], body_size=15, icon="⚖️")

# =====================================================================
# 17 — GELECEK ÇALIŞMALAR
# =====================================================================
s = add_slide()
header(s, "Gelecek Çalışmalar", "Yol Haritası", 19)
items = [
    "Kullanıcı hesabı ve analiz geçmişi.",
    "Önerilen ürünlerin gerçek e-ticaret bağlantılarına eşlenmesi.",
    "Çoklu fotoğraf ve ışık normalizasyonu ile kararlılık artırımı.",
    "İndirilebilir PDF analiz raporu.",
    "Referans renk kartı ile beyaz dengesi kalibrasyonu.",
    "Çok dilli (uluslararası) destek.",
]
bullets(s, Inches(0.9), Inches(2.1), Inches(11.4), Inches(4.5), items, size=20, gap=18)

# =====================================================================
# 18 — SONUÇ
# =====================================================================
s = add_slide()
header(s, "Sonuç", "Özet", 20)
items = [
    "Çok-kipli yapay zekânın gerçek bir uygulama alanında etkin kullanımı gösterildi.",
    "Ton/tip ayrımı ile bilimsel olarak savunulabilir bir tasarım kuruldu.",
    "Aracı mimari ile API anahtarı güvenliği sağlandı.",
    "Komut mühendisliği + JSON doğrulama ile güvenilir, yapılandırılmış çıktı elde edildi.",
    "Şeffaflık (tahmin işaretleme) ve etik sorumluluk (tıbbi uyarı) gözetildi.",
]
bullets(s, Inches(0.9), Inches(2.0), Inches(11.4), Inches(3.6), items, size=19, gap=15)
rect(s, Inches(0.9), Inches(5.85), Inches(11.5), Inches(0.95), BLUSH_50, line=BLUSH_100, round_=True)
text(s, Inches(0.9), Inches(5.85), Inches(11.5), Inches(0.95),
     [("Geliştirilen iskelet, gelecekteki çalışmalar için sağlam ve genişletilebilir bir temeldir.",
       16, BLUSH_700, True)], align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE)

# =====================================================================
# 19 — TEŞEKKÜR
# =====================================================================
s = add_slide()
bg(s, BLUSH_600)
rect(s, 0, Inches(3.05), SW, Inches(0.1), BLUSH_300)
text(s, Inches(0.9), Inches(2.35), Inches(11.5), Inches(1.2),
     [("Teşekkür Ederim", 48, WHITE, True)], align=PP_ALIGN.CENTER)
text(s, Inches(0.9), Inches(3.45), Inches(11.5), Inches(0.8),
     [("Sorularınızı bekliyorum.", 22, BLUSH_100, False)], align=PP_ALIGN.CENTER)
text(s, Inches(0.9), Inches(6.6), Inches(11.5), Inches(0.5),
     [("[Öğrenci Adı]   •   Bitirme Projesi   •   Haziran 2026", 14, BLUSH_300, False)],
     align=PP_ALIGN.CENTER)

out = os.path.join(BASE, "SUNUM.pptx")
prs.save(out)
print("OK:", out, "— slayt:", len(prs.slides._sldIdLst))
