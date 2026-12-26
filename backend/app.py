"""
Flask: tüm HTTP endpoint'leri ve doğrulama katmanı.

Akış:
  React → POST /api/analyze → Claude Vision → JSON → React
  React → POST /api/chat    → Claude Chat   → metin → React
  React → POST /api/compare → Claude        → JSON → React
"""

import base64
import json as _json
import re as _re
import urllib.request
import urllib.parse
from dotenv import load_dotenv

load_dotenv()

from flask import Flask, request, jsonify
from flask_cors import CORS
from claude_client import analyze_skin, chat_followup, compare_products, analyze_tryon, analyze_color_match, ClaudeError

app = Flask(__name__)

# Demo: tüm originlere izin ver (yerel ağdan telefon erişimi için).
CORS(app)

MAX_IMAGE_BYTES = 5 * 1024 * 1024
app.config["MAX_CONTENT_LENGTH"] = 12 * 1024 * 1024
ALLOWED_MEDIA_TYPES = {"image/jpeg", "image/png"}


def _decode_image(b64_raw: str, field_name: str = "Görsel"):
    """
    base64 string'i doğrular (data: öneki varsa temizler) ve ham byte boyutunu kontrol eder.
    Başarıda temiz base64 string döner. Hata varsa (None, mesaj) döner.
    """
    b64 = b64_raw.strip()
    if b64.lower().startswith("data:") and "," in b64:
        b64 = b64.split(",", 1)[1]
    try:
        raw = base64.b64decode(b64, validate=True)
    except Exception:
        return None, f"{field_name} çözümlenemedi (geçersiz base64)."
    if len(raw) > MAX_IMAGE_BYTES:
        return None, f"{field_name} çok büyük. En fazla 5MB yükleyebilirsiniz."
    return b64, None


@app.get("/api/health")
def health():
    return jsonify({"status": "ok"})


_NO_IMAGE_MSG = (
    "Bu linkten ürün görseli alınamadı. "
    "Trendyol'da ürün görseline sağ tıklayıp 'Resim Adresini Kopyala' de ve buraya yapıştır, "
    "ya da görseli bu kutuya sürükle."
)

# Trendyol Türkiye başlıkları — select-country yönlendirmesini ve JS fallback'i önler
_TR_HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
        "AppleWebKit/537.36 (KHTML, like Gecko) "
        "Chrome/124.0.0.0 Safari/537.36"
    ),
    "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
    "Accept-Language": "tr-TR,tr;q=0.9,en;q=0.8",
    "Cookie": "RBT-country=TR; locale=tr-TR; language=tr; storefrontId=1; countryCode=TR",
    "Referer": "https://www.trendyol.com/",
    "Sec-Fetch-Dest": "document",
    "Sec-Fetch-Mode": "navigate",
    "Sec-Fetch-Site": "none",
}


def _is_product_cdn_url(url: str) -> bool:
    """cdn.dsmcdn.com ürün görseli mi, logo/ikon/varlık mı?"""
    if "cdn.dsmcdn.com" not in url:
        return False
    lower = url.lower()
    bad = ["/assets/", "/logo", "/icon", "favicon", "placeholder",
           "no-image", "default", "og-image", "site-logo", "thumbnail",
           "brand-logo", "store-logo", "seller-logo", "trendyol-logo"]
    return not any(p in lower for p in bad)


def _extract_product_img(html: str) -> str | None:
    """HTML'den ürün görsel URL'ini çıkar. Öncelik sırası: JSON-LD > CDN > og:image."""

    # 1. JSON-LD Product şeması — en güvenilir kaynak
    for jm in _re.finditer(
        r'<script[^>]+type=["\']application/ld\+json["\'][^>]*>(.*?)</script>',
        html, _re.DOTALL | _re.IGNORECASE
    ):
        try:
            data = _json.loads(jm.group(1).strip())
            items = data if isinstance(data, list) else [data]
            for item in items:
                typ = item.get("@type", "")
                if "Product" not in typ:  # Product, ProductGroup her ikisi de
                    continue
                img = item.get("image")
                if isinstance(img, list):
                    img = img[0] if img else None
                if isinstance(img, dict):
                    img = img.get("url") or img.get("contentUrl") or img.get("@id")
                if isinstance(img, str) and img.startswith("http") and _is_product_cdn_url(img):
                    return img
        except Exception:
            pass

    # 2. Trendyol CDN ürün URL'leri — ty{n}/prod/ veya ty{n}/product/ (orijinal boyut öncelikli)
    for pattern in [
        r'https://cdn\.dsmcdn\.com/ty\d+/prod(?:uct)?/org/[^\s"\'\\<>]+\.(?:jpg|jpeg|png|webp)',
        r'https://cdn\.dsmcdn\.com/ty\d+/prod(?:uct)?/[^\s"\'\\<>]+_org[^\s"\'\\<>]*\.(?:jpg|jpeg|png|webp)',
        r'https://cdn\.dsmcdn\.com/ty\d+/prod(?:uct)?/[^\s"\'\\<>]+\.(?:jpg|jpeg|png|webp)',
    ]:
        matches = _re.findall(pattern, html, _re.IGNORECASE)
        if matches:
            return matches[0]

    # 3. Gömülü ürün durum verisi (window.__PRODUCT_STATE__ veya benzer)
    m = _re.search(r'"imagePath"\s*:\s*"(https://cdn\.dsmcdn\.com[^"]+)"', html)
    if m and _is_product_cdn_url(m.group(1)):
        return m.group(1)

    m = _re.search(r'"url"\s*:\s*"(https://cdn\.dsmcdn\.com/ty\d+/product/[^"]+\.(?:jpg|jpeg|png|webp))"', html, _re.IGNORECASE)
    if m:
        return m.group(1)

    # 4. og:image — ama sadece CDN ürün URL'iyse kabul et
    for pat in [
        r'<meta[^>]+property=["\']og:image["\'][^>]+content=["\']([^"\']+)["\']',
        r'<meta[^>]+content=["\']([^"\']+)["\'][^>]+property=["\']og:image["\']',
    ]:
        m = _re.search(pat, html, _re.IGNORECASE)
        if m and _is_product_cdn_url(m.group(1)):
            return m.group(1)

    return None


@app.get("/api/fetch-product-image")
def fetch_product_image():
    """
    ty.gl kısa link, Trendyol ürün sayfası veya direkt görsel URL'inden
    ürün görselini çekip base64 döner. Logo/ikon gibi ürün dışı görselleri reddeder.
    """
    url = request.args.get("url", "").strip()
    if not url:
        return jsonify({"error": "url parametresi gerekli"}), 400

    def _resolve_url(start_url: str) -> tuple[str, str]:
        """Yönlendirmeleri takip et, select-country varsa cb param'ını çöz."""
        current = start_url
        for _ in range(8):
            req = urllib.request.Request(current, headers=_TR_HEADERS)
            with urllib.request.urlopen(req, timeout=20) as r:
                final = r.geturl()
                raw = r.read()

            html = raw.decode("utf-8", errors="ignore")

            # select-country sayfasına düşüldüyse cb param'ından gerçek URL'i çek
            if "select-country" in final or "select-country" in html[:2000]:
                parsed = urllib.parse.urlparse(final)
                params = urllib.parse.parse_qs(parsed.query)
                cb = params.get("cb", [None])[0]
                if not cb:
                    # HTML içinde cb değerini ara
                    mc = _re.search(r'[?&]cb=([^&"\']+)', html[:3000])
                    if mc:
                        cb = urllib.parse.unquote(mc.group(1))
                if cb:
                    decoded = urllib.parse.unquote(cb)
                    current = (
                        "https://www.trendyol.com" + decoded
                        if decoded.startswith("/")
                        else decoded
                    )
                    continue
                # cb yoksa ürün URL'ini HTML'den bulmayı dene
                pm = _re.search(r'href=["\']([^"\']*trendyol\.com/[^"\']+/p-\d+[^"\']*)["\']', html)
                if pm:
                    current = pm.group(1)
                    continue

            return final, html

        return current, ""

    def _fetch_image(img_url: str) -> tuple[bytes, str]:
        img_headers = {**_TR_HEADERS, "Accept": "image/avif,image/webp,image/apng,image/*,*/*;q=0.8"}
        req = urllib.request.Request(img_url, headers=img_headers)
        with urllib.request.urlopen(req, timeout=20) as r:
            return r.read(), r.headers.get("Content-Type", "image/jpeg")

    try:
        # Direkt görsel URL'i mi?
        if _re.search(r'\.(jpg|jpeg|png|webp|gif)(\?|$)', url, _re.IGNORECASE):
            img_data, ct = _fetch_image(url)
            media_type = ct.split(";")[0].strip() or "image/jpeg"
            return jsonify({
                "image_base64": base64.b64encode(img_data).decode(),
                "media_type": media_type,
            })

        # Kısa link veya ürün sayfası — URL'i çöz
        final_url, html = _resolve_url(url)

        # Çözümlenen URL direkt görsel mi?
        if _re.search(r'\.(jpg|jpeg|png|webp|gif)(\?|$)', final_url, _re.IGNORECASE):
            img_data, ct = _fetch_image(final_url)
            media_type = ct.split(";")[0].strip() or "image/jpeg"
            return jsonify({
                "image_base64": base64.b64encode(img_data).decode(),
                "media_type": media_type,
            })

        # HTML'den ürün görselini çıkar (logo/ikon doğrulamasıyla)
        img_url = _extract_product_img(html)

        if not img_url:
            # Son çare: sayfa HTML'inde herhangi bir CDN URL'i var mı?
            any_cdn = _re.search(r'(https://cdn\.dsmcdn\.com/[^\s"\'\\<>]+\.(?:jpg|jpeg|png|webp))', html, _re.IGNORECASE)
            if any_cdn and _is_product_cdn_url(any_cdn.group(1)):
                img_url = any_cdn.group(1)

        if not img_url:
            return jsonify({"error": _NO_IMAGE_MSG}), 404

        img_data, ct = _fetch_image(img_url)
        media_type = ct.split(";")[0].strip() or "image/jpeg"
        if not media_type.startswith("image/"):
            media_type = "image/jpeg"

        return jsonify({
            "image_base64": base64.b64encode(img_data).decode(),
            "media_type": media_type,
        })

    except Exception as exc:
        return jsonify({"error": f"{_NO_IMAGE_MSG} (hata: {str(exc)[:80]})"}), 502


@app.post("/api/analyze")
def analyze():
    """
    Zorunlu: image_base64, media_type
    Opsiyonel: report_base64, report_media_type, form
    """
    data = request.get_json(silent=True) or {}

    image_base64 = data.get("image_base64", "")
    media_type = data.get("media_type", "image/jpeg")
    form = data.get("form", {})
    report_base64_raw = data.get("report_base64")
    report_media_type = data.get("report_media_type", "image/jpeg")

    if not image_base64:
        return jsonify({"error": "Fotoğraf gerekli. Lütfen bir görsel yükleyin."}), 400

    if media_type not in ALLOWED_MEDIA_TYPES:
        return jsonify({"error": "Geçersiz görsel türü. Sadece JPG veya PNG kabul edilir."}), 400

    image_base64, err = _decode_image(image_base64, "Fotoğraf")
    if err:
        return jsonify({"error": err}), 400

    report_base64 = None
    if report_base64_raw:
        report_base64, err = _decode_image(report_base64_raw, "Dermatoloji raporu")
        if err:
            return jsonify({"error": err}), 400

    try:
        result = analyze_skin(image_base64, media_type, form, report_base64, report_media_type)
    except ClaudeError as exc:
        print(f"ClaudeError (analyze): {exc}")
        return jsonify({"error": str(exc)}), 502
    except Exception as exc:
        print(f"Beklenmeyen hata (analyze): {exc}")
        return jsonify({"error": "Sunucuda beklenmeyen bir hata oluştu."}), 500

    return jsonify(result), 200


@app.post("/api/chat")
def chat():
    """
    conversation_history: [{"role": "user"|"assistant", "content": "..."}]
    skin_analysis: analiz JSON (bağlam için)
    """
    data = request.get_json(silent=True) or {}
    conversation_history = data.get("conversation_history", [])
    skin_analysis = data.get("skin_analysis", {})

    if not conversation_history:
        return jsonify({"error": "Mesaj gerekli."}), 400

    try:
        reply = chat_followup(conversation_history, skin_analysis)
    except ClaudeError as exc:
        print(f"ClaudeError (chat): {exc}")
        return jsonify({"error": str(exc)}), 502
    except Exception as exc:
        print(f"Beklenmeyen hata (chat): {exc}")
        return jsonify({"error": "Sunucuda beklenmeyen bir hata oluştu."}), 500

    return jsonify({"reply": reply}), 200


@app.post("/api/compare")
def compare():
    """
    products: karşılaştırılacak ürün objeleri listesi (2-3 ürün)
    skin_analysis: analiz JSON (bağlam için)
    """
    data = request.get_json(silent=True) or {}
    products = data.get("products", [])
    skin_analysis = data.get("skin_analysis", {})

    if not products or len(products) < 2:
        return jsonify({"error": "Karşılaştırma için en az 2 ürün seçin."}), 400

    if len(products) > 3:
        return jsonify({"error": "En fazla 3 ürün karşılaştırabilirsiniz."}), 400

    try:
        result = compare_products(skin_analysis, products)
    except ClaudeError as exc:
        print(f"ClaudeError (compare): {exc}")
        return jsonify({"error": str(exc)}), 502
    except Exception as exc:
        print(f"Beklenmeyen hata (compare): {exc}")
        return jsonify({"error": "Sunucuda beklenmeyen bir hata oluştu."}), 500

    return jsonify(result), 200


@app.post("/api/tryon")
def tryon():
    """
    Zorunlu: product_image_base64, product_media_type
    Opsiyonel: user_photo_base64, user_photo_media_type, skin_analysis
    """
    data = request.get_json(silent=True) or {}

    product_b64_raw = data.get("product_image_base64", "")
    product_media_type = data.get("product_media_type", "image/jpeg")
    user_photo_raw = data.get("user_photo_base64")
    user_photo_media_type = data.get("user_photo_media_type", "image/jpeg")
    skin_analysis = data.get("skin_analysis", {})

    selected_color_name = data.get("selected_color_name")
    selected_color_hex = data.get("selected_color_hex")

    if not product_b64_raw:
        return jsonify({"error": "Ürün fotoğrafı gerekli."}), 400

    if product_media_type not in ALLOWED_MEDIA_TYPES:
        return jsonify({"error": "Geçersiz görsel türü. Sadece JPG veya PNG kabul edilir."}), 400

    product_b64, err = _decode_image(product_b64_raw, "Ürün fotoğrafı")
    if err:
        return jsonify({"error": err}), 400

    user_photo_b64 = None
    if user_photo_raw:
        user_photo_b64, err = _decode_image(user_photo_raw, "Kullanıcı fotoğrafı")
        if err:
            return jsonify({"error": err}), 400

    try:
        result = analyze_tryon(
            product_b64, product_media_type, user_photo_b64, user_photo_media_type, skin_analysis,
            selected_color_name, selected_color_hex,
        )
    except ClaudeError as exc:
        print(f"ClaudeError (tryon): {exc}")
        return jsonify({"error": str(exc)}), 502
    except Exception as exc:
        print(f"Beklenmeyen hata (tryon): {exc}")
        return jsonify({"error": "Sunucuda beklenmeyen bir hata oluştu."}), 500

    return jsonify(result), 200


@app.post("/api/analyze-color")
def analyze_color():
    """
    Hafif metin tabanlı renk uyum analizi — görsel gönderilmez.
    Renk değişimlerinde hızlı yorum için kullanılır.
    """
    data = request.get_json(silent=True) or {}
    product_type = data.get("product_type", "ürün")
    product_name = data.get("product_name", "")
    color_name = data.get("color_name", "")
    color_hex = data.get("color_hex", "")
    skin_summary = data.get("skin_summary", "")

    if not color_name:
        return jsonify({"error": "color_name gerekli"}), 400

    try:
        result = analyze_color_match(product_type, product_name, color_name, color_hex, skin_summary)
    except ClaudeError as exc:
        return jsonify({"error": str(exc)}), 502
    except Exception as exc:
        return jsonify({"error": "Renk analizi yapılamadı."}), 500

    return jsonify(result), 200


@app.errorhandler(413)
def too_large(_e):
    return jsonify({"error": "Fotoğraf çok büyük. En fazla 5MB yükleyebilirsiniz."}), 413


if __name__ == "__main__":
    # threaded=True → birden çok kullanıcı aynı anda analiz yapabilir (sunum için kritik).
    # debug=False → reloader sunum sırasında süreci yeniden başlatmaz; daha kararlı.
    app.run(host="0.0.0.0", port=5000, threaded=True, debug=False)
