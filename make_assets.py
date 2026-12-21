# -*- coding: utf-8 -*-
"""Sunum için görselleri hazırlar: ekran görüntülerini kırpar + kod bloğu görselleri üretir."""
import os
from PIL import Image, ImageDraw, ImageFont
from pygments import highlight
from pygments.lexers import PythonLexer, JsonLexer, JavascriptLexer
from pygments.formatters import ImageFormatter

OUT = "/home/thenight/Desktop/esmabitirme/makeup-advisor/assets"
os.makedirs(OUT, exist_ok=True)
SHOTS = "/tmp/shots"


# ---------- 1) Ekran görüntülerini kırp (üstteki içeriğe göre, alt boşluğu at) ----------
def autocrop_top(path, out, max_ratio=None, pad=12):
    im = Image.open(path).convert("RGB")
    w, h = im.size
    px = im.load()
    # arka plan rengi: sol-üst köşe
    bg = px[2, 2]

    def row_blank(y):
        step = max(1, w // 80)
        for x in range(0, w, step):
            r, g, b = px[x, y][:3]
            if abs(r - bg[0]) + abs(g - bg[1]) + abs(b - bg[2]) > 24:
                return False
        return True

    # alttan yukarı çıkarak son dolu satırı bul
    bottom = h - 1
    while bottom > 10 and row_blank(bottom):
        bottom -= 1
    bottom = min(h - 1, bottom + pad)
    im = im.crop((0, 0, w, bottom))
    im.save(out)
    return im.size


for name in ["idle", "result", "loading", "error"]:
    src = os.path.join(SHOTS, f"{name}.png")
    if os.path.exists(src):
        sz = autocrop_top(src, os.path.join(OUT, f"{name}.png"))
        print(f"crop {name}: {sz}")


# ---------- 2) Kod bloğu görselleri (sözdizimi renklendirmeli, koyu tema) ----------
def find_mono():
    cands = [
        "/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf",
        "/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf",
    ]
    for c in cands:
        if os.path.exists(c):
            return c
    return None


MONO = find_mono()


def round_corners(im, rad=24, bg=(13, 17, 28)):
    # şeffaf yuvarlatılmış köşeli kart
    w, h = im.size
    mask = Image.new("L", (w, h), 0)
    d = ImageDraw.Draw(mask)
    d.rounded_rectangle([0, 0, w, h], radius=rad, fill=255)
    out = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    out.paste(im.convert("RGBA"), (0, 0), mask)
    return out


def code_image(code, lexer, out, title="", fontsize=30):
    fmt = ImageFormatter(
        style="dracula",
        line_numbers=False,
        font_name="DejaVu Sans Mono" if MONO else None,
        font_size=fontsize,
        line_pad=10,
        image_pad=34,
    )
    raw = highlight(code, lexer, fmt)
    tmp = out + ".raw.png"
    with open(tmp, "wb") as f:
        f.write(raw)
    im = Image.open(tmp).convert("RGB")

    # üst başlık şeridi (mac-stili noktalar + başlık)
    bar_h = 64 if title else 0
    bg = (40, 42, 54)  # dracula bg
    canvas = Image.new("RGB", (im.width, im.height + bar_h), bg)
    if title:
        d = ImageDraw.Draw(canvas)
        for i, col in enumerate([(255, 95, 86), (255, 189, 46), (39, 201, 63)]):
            d.ellipse([28 + i * 34, 24, 50 + i * 34, 46], fill=col)
        try:
            font = ImageFont.truetype(MONO, 30) if MONO else ImageFont.load_default()
        except Exception:
            font = ImageFont.load_default()
        d.text((150, 20), title, fill=(200, 205, 220), font=font)
    canvas.paste(im, (0, bar_h))
    rounded = round_corners(canvas, rad=26)
    rounded.save(out)
    os.remove(tmp)
    print("code:", out, rounded.size)


# --- A) Backend: Claude Vision çağrısı (projenin kalbi) ---
code_a = '''message = client.messages.create(
    model="claude-haiku-4-5-20251001",   # Vision destekli model
    max_tokens=1500,
    system=SYSTEM_PROMPT,                 # "dermokozmetik danışman" rolü
    messages=[{
        "role": "user",
        "content": [
            { "type": "image",            # 1) Görüntü bloğu
              "source": { "type": "base64",
                          "media_type": media_type,
                          "data": base64_image } },
            { "type": "text",             # 2) Form cevapları (metin)
              "text": user_context_text },
        ],
    }],
)'''
code_image(code_a, PythonLexer(), os.path.join(OUT, "code_call.png"),
           title="backend / claude_client.py")

# --- B) Yapay zekâdan dönen yapılandırılmış JSON ---
code_b = '''{
  "cilt_analizi": {
    "ton": "Açık-Orta",  "undertone": "Sıcak",
    "hex_tahmini": "#E8B594",  "guven": "Yüksek"
  },
  "makyaj_onerileri": [
    { "kategori": "Fondöten", "ton": "Warm Beige",
      "gerekce": "Sıcak alt tonla uyumlu sarı baz." }
  ],
  "cilt_bakim": {
    "kullanmali": [ { "urun": "SPF 30+", "gerekce": "..." } ],
    "kacinmali":  [ { "urun": "Alkollü tonik", "gerekce": "..." } ]
  },
  "tahmin_edilen_alanlar": ["cilt_tipi"],
  "uyari": "Tıbbi teşhis değildir..."
}'''
code_image(code_b, JsonLexer(), os.path.join(OUT, "code_json.png"),
           title="Claude → yapılandırılmış JSON yanıtı")

print("TAMAM")
