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

from flask import Flask, request, jsonify, Response, stream_with_context
from flask_cors import CORS
from claude_client import (
    analyze_skin, chat_followup, compare_products, analyze_tryon,
    analyze_color_match, analyze_color_match_stream, ClaudeError,
)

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


_TR_HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) "
        "AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 "
        "Mobile/15E148 Safari/604.1"
    ),
    "Accept": "text/html,application/xhtml+xml,*/*;q=0.9",
    "Accept-Language": "tr-TR,tr;q=0.9,en;q=0.8",
    "Cookie": "RBT-country=TR; locale=tr; language=tr; storefrontId=1",
    "Referer": "https://www.trendyol.com/",
}

_ERR_LINK = (
    "Bu linkten görsel alınamadı. "
    "Trendyol'da ürün görseline sağ tıklayıp 'Resim Adresini Kopyala' de ve buraya yapıştır, "
    "ya da görseli bu kutuya sürükle."
)


def _fetch_image(img_url: str) -> tuple[bytes, str]:
    req = urllib.request.Request(img_url, headers=_TR_HEADERS)
    with urllib.request.urlopen(req, timeout=15) as r:
        return r.read(), r.headers.get("Content-Type", "image/jpeg")


def _is_direct_image(url: str) -> bool:
    """Direkt görsel URL'i mi? Uzantı veya CDN adresi."""
    if _re.search(r'\.(jpg|jpeg|png|webp|gif)(\?|$|/)', url, _re.IGNORECASE):
        return True
    if "cdn.dsmcdn.com" in url:
        return True
    return False


def _resolve_url(start_url: str) -> tuple[str, str]:
    """Yönlendirmeleri takip et, select-country varsa cb param'ı çöz."""
    current = start_url
    for _ in range(6):
        req = urllib.request.Request(current, headers=_TR_HEADERS)
        with urllib.request.urlopen(req, timeout=15) as r:
            final = r.geturl()
            raw = r.read()

        html = raw.decode("utf-8", errors="ignore")

        if "select-country" in final:
            parsed = urllib.parse.urlparse(final)
            params = urllib.parse.parse_qs(parsed.query)
            cb = params.get("cb", [None])[0]
            if cb:
                decoded = urllib.parse.unquote(cb)
                current = (
                    "https://www.trendyol.com" + decoded
                    if decoded.startswith("/")
                    else decoded
                )
                continue

        return final, html

    return current, ""


@app.get("/api/fetch-product-image")
def fetch_product_image():
    """
    ty.gl kısa link, Trendyol ürün sayfası, cdn.dsmcdn.com veya direkt görsel
    URL'inden ürün görselini çekip base64 döner.
    """
    url = request.args.get("url", "").strip()
    if not url:
        return jsonify({"error": "url parametresi gerekli"}), 400

    print(f"[fetch-product-image] İstek: {url[:120]}")

    try:
        # Direkt görsel URL'i veya CDN adresi
        if _is_direct_image(url):
            print("[fetch-product-image] Direkt görsel URL'i, indiriliyor")
            img_data, ct = _fetch_image(url)
            media_type = ct.split(";")[0].strip() or "image/jpeg"
            if "text" in media_type:
                media_type = "image/jpeg"
            return jsonify({
                "image_base64": base64.b64encode(img_data).decode(),
                "media_type": media_type,
            })

        # Kısa link veya ürün sayfası — yönlendirmeleri takip et
        final_url, html = _resolve_url(url)
        print(f"[fetch-product-image] Final URL: {final_url[:120]}, HTML uzunluğu: {len(html)}")

        # Yönlendirme sonrası direkt görsel
        if _is_direct_image(final_url):
            print("[fetch-product-image] Final URL direkt görsel")
            img_data, ct = _fetch_image(final_url)
            media_type = ct.split(";")[0].strip() or "image/jpeg"
            if "text" in media_type:
                media_type = "image/jpeg"
            return jsonify({
                "image_base64": base64.b64encode(img_data).decode(),
                "media_type": media_type,
            })

        # HTML'den og:image çek
        m = _re.search(
            r'<meta[^>]+property=["\']og:image["\'][^>]+content=["\']([^"\']+)["\']',
            html, _re.IGNORECASE
        ) or _re.search(
            r'<meta[^>]+content=["\']([^"\']+)["\'][^>]+property=["\']og:image["\']',
            html, _re.IGNORECASE
        )

        # JSON-LD içinde image URL'i
        if not m:
            m = _re.search(r'"image"\s*:\s*"(https?://[^"]+\.(jpg|jpeg|png|webp))', html)

        # Trendyol CDN fallback (uzantısız URL'ler dahil)
        if not m:
            m = _re.search(r'(https://cdn\.dsmcdn\.com[^\s"\'\\<>]+)', html)

        print(f"[fetch-product-image] og:image bulundu: {bool(m)}, eşleşme: {m.group(1)[:80] if m else 'yok'}")

        # Ürün numarasından API denemesi
        if not m:
            pid_m = _re.search(r'-p-(\d+)', url) or _re.search(r'-p-(\d+)', final_url)
            if pid_m:
                pid = pid_m.group(1)
                print(f"[fetch-product-image] Ürün ID'si: {pid}, API deneniyor")
                for api_url in [
                    f"https://www.trendyol.com/api/product/detail?productContentId={pid}",
                    f"https://apigw.trendyol.com/discovery-web-productgw-service/api/productDetail/{pid}",
                ]:
                    try:
                        req = urllib.request.Request(api_url, headers=_TR_HEADERS)
                        with urllib.request.urlopen(req, timeout=8) as r:
                            api_text = r.read().decode("utf-8", errors="ignore")
                        img_m = _re.search(r'(https://cdn\.dsmcdn\.com[^"\'\\<>\s]+(?:\.jpg|\.png|\.webp|\d))', api_text)
                        if img_m:
                            img_url = img_m.group(1)
                            print(f"[fetch-product-image] API'den görsel: {img_url[:80]}")
                            img_data, ct = _fetch_image(img_url)
                            media_type = ct.split(";")[0].strip() or "image/jpeg"
                            if "text" not in media_type:
                                return jsonify({
                                    "image_base64": base64.b64encode(img_data).decode(),
                                    "media_type": media_type,
                                })
                    except Exception as api_exc:
                        print(f"[fetch-product-image] API hatası ({api_url[:60]}): {api_exc}")

        if not m:
            print("[fetch-product-image] Görsel bulunamadı")
            return jsonify({"error": _ERR_LINK}), 404

        img_url = m.group(1)
        img_data, ct = _fetch_image(img_url)
        media_type = ct.split(";")[0].strip() or "image/jpeg"
        if "text" in media_type:
            media_type = "image/jpeg"

        return jsonify({
            "image_base64": base64.b64encode(img_data).decode(),
            "media_type": media_type,
        })

    except Exception as exc:
        print(f"[fetch-product-image] Hata: {exc}")
        return jsonify({"error": _ERR_LINK}), 502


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


@app.get("/api/analyze-color-stream")
def analyze_color_stream():
    """Renk yorumu — SSE ile düz metin akışı."""
    product_type = request.args.get("product_type", "ürün")
    product_name = request.args.get("product_name", "")
    color_name = request.args.get("color_name", "")
    color_hex = request.args.get("color_hex", "")
    skin_summary = request.args.get("skin_summary", "")

    if not color_name:
        return jsonify({"error": "color_name gerekli"}), 400

    def generate():
        try:
            for chunk in analyze_color_match_stream(
                product_type, product_name, color_name, color_hex, skin_summary
            ):
                yield f"data: {_json.dumps({'text': chunk}, ensure_ascii=False)}\n\n"
        except ClaudeError as exc:
            yield f"data: {_json.dumps({'error': str(exc)}, ensure_ascii=False)}\n\n"
        except Exception:
            yield f"data: {_json.dumps({'error': 'Şu an bir sorun yaşıyoruz, lütfen tekrar dene.'}, ensure_ascii=False)}\n\n"
        yield "data: [DONE]\n\n"

    return Response(
        stream_with_context(generate()),
        content_type="text/event-stream; charset=utf-8",
        headers={
            "Cache-Control": "no-cache",
            "X-Accel-Buffering": "no",
            "Access-Control-Allow-Origin": "*",
        },
    )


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
