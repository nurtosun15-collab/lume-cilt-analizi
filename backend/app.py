"""
Flask: tüm HTTP endpoint'leri ve doğrulama katmanı.

Akış:
  React → POST /api/analyze → Claude Vision → JSON → React
  React → POST /api/chat    → Claude Chat   → metin → React
  React → POST /api/compare → Claude        → JSON → React
"""

import base64
import json as _json
import os
import re as _re
import tempfile
import threading
import time
import uuid
import urllib.request
import urllib.parse
from dotenv import load_dotenv

try:
    from PIL import Image, ImageChops, ImageFilter
    _PIL_OK = True
except ImportError:
    _PIL_OK = False

try:
    from gradio_client import Client as _GradioClient, handle_file as _hf_file
    _GRADIO_OK = True
except ImportError:
    _GRADIO_OK = False

load_dotenv()

from flask import Flask, request, jsonify, Response, stream_with_context
from flask_cors import CORS
from flask_limiter import Limiter
from flask_limiter.util import get_remote_address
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

limiter = Limiter(
    get_remote_address,
    app=app,
    default_limits=[],
    storage_uri=os.getenv("RATELIMIT_STORAGE_URI", "memory://"),
)
DAILY_LIMIT          = os.getenv("DAILY_ANALYSIS_LIMIT",          "30 per day")
DAILY_TRYON          = os.getenv("DAILY_TRYON_LIMIT",             "50 per day")
DAILY_REALISTIC_VTON = os.getenv("DAILY_REALISTIC_TRYON_LIMIT",   "5 per day")
DAILY_SEGMENT        = os.getenv("DAILY_SEGMENT_LIMIT",           "60 per day")
DAILY_CHAT           = os.getenv("DAILY_CHAT_LIMIT",              "60 per day")


@app.errorhandler(429)
def ratelimit_handler(e):
    return jsonify({"error": "Günlük kullanım limitine ulaşıldı. Lütfen yarın tekrar deneyin.", "error_type": "quota"}), 429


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


# Chrome masaüstü user-agent — Trendyol'da select-country yönlendirmesini önler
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

_ERR_LINK = (
    "Bu linkten ürün görseli alınamadı. "
    "Trendyol'da ürün görseline sağ tıklayıp 'Resim Adresini Kopyala' de ve buraya yapıştır, "
    "ya da görseli bu kutuya sürükle."
)


def _fetch_image(img_url: str) -> tuple[bytes, str]:
    img_headers = {**_TR_HEADERS, "Accept": "image/avif,image/webp,image/apng,image/*,*/*;q=0.8"}
    req = urllib.request.Request(img_url, headers=img_headers)
    with urllib.request.urlopen(req, timeout=20) as r:
        return r.read(), r.headers.get("Content-Type", "image/jpeg")


def _is_direct_image(url: str) -> bool:
    """Direkt görsel URL'i mi? Uzantı veya CDN adresi."""
    if _re.search(r'\.(jpg|jpeg|png|webp|gif)(\?|$|/)', url, _re.IGNORECASE):
        return True
    if "cdn.dsmcdn.com" in url:
        return True
    return False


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
    """HTML'den ürün görsel URL'ini çıkar. Öncelik: JSON-LD > CDN pattern > og:image."""

    # 1. JSON-LD Product/ProductGroup şeması
    for jm in _re.finditer(
        r'<script[^>]+type=["\']application/ld\+json["\'][^>]*>(.*?)</script>',
        html, _re.DOTALL | _re.IGNORECASE
    ):
        try:
            data = _json.loads(jm.group(1).strip())
            items = data if isinstance(data, list) else [data]
            for item in items:
                typ = item.get("@type", "")
                if "Product" not in typ:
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

    # 3. Gömülü ürün durum verisi
    m = _re.search(r'"imagePath"\s*:\s*"(https://cdn\.dsmcdn\.com[^"]+)"', html)
    if m and _is_product_cdn_url(m.group(1)):
        return m.group(1)

    # 4. og:image — ama sadece CDN ürün URL'iyse kabul et (logo değil)
    for pat in [
        r'<meta[^>]+property=["\']og:image["\'][^>]+content=["\']([^"\']+)["\']',
        r'<meta[^>]+content=["\']([^"\']+)["\'][^>]+property=["\']og:image["\']',
    ]:
        m = _re.search(pat, html, _re.IGNORECASE)
        if m and _is_product_cdn_url(m.group(1)):
            return m.group(1)

    return None


def _resolve_url(start_url: str) -> tuple[str, str]:
    """Yönlendirmeleri takip et, select-country varsa cb param'ını çöz."""
    current = start_url
    for _ in range(8):
        req = urllib.request.Request(current, headers=_TR_HEADERS)
        with urllib.request.urlopen(req, timeout=20) as r:
            final = r.geturl()
            raw = r.read()

        html = raw.decode("utf-8", errors="ignore")

        if "select-country" in final or "select-country" in html[:2000]:
            parsed = urllib.parse.urlparse(final)
            params = urllib.parse.parse_qs(parsed.query)
            cb = params.get("cb", [None])[0]
            if not cb:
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
            pm = _re.search(r'href=["\']([^"\']*trendyol\.com/[^"\']+/p-\d+[^"\']*)["\']', html)
            if pm:
                current = pm.group(1)
                continue

        return final, html

    return current, ""


@app.get("/api/fetch-product-image")
def fetch_product_image():
    """
    ty.gl kısa link, Trendyol ürün sayfası, cdn.dsmcdn.com veya direkt görsel
    URL'inden ürün görselini çekip base64 döner. Logo/ikon görselleri reddeder.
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
            if not media_type.startswith("image/"):
                media_type = "image/jpeg"
            return jsonify({
                "image_base64": base64.b64encode(img_data).decode(),
                "media_type": media_type,
            })

        # Kısa link veya ürün sayfası — yönlendirmeleri takip et
        final_url, html = _resolve_url(url)
        print(f"[fetch-product-image] Final URL: {final_url[:120]}, HTML: {len(html)} byte")

        # Yönlendirme sonrası direkt görsel
        if _is_direct_image(final_url):
            print("[fetch-product-image] Final URL direkt görsel")
            img_data, ct = _fetch_image(final_url)
            media_type = ct.split(";")[0].strip() or "image/jpeg"
            if not media_type.startswith("image/"):
                media_type = "image/jpeg"
            return jsonify({
                "image_base64": base64.b64encode(img_data).decode(),
                "media_type": media_type,
            })

        # HTML'den ürün görselini akıllı çıkar (logo/ikon doğrulamasıyla)
        img_url = _extract_product_img(html)
        print(f"[fetch-product-image] _extract_product_img: {img_url[:80] if img_url else 'YOK'}")

        # Son çare: ürün numarasından API denemesi
        if not img_url:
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
                        img_m = _re.search(
                            r'(https://cdn\.dsmcdn\.com[^"\'\\<>\s]+(?:\.jpg|\.png|\.webp|\d))',
                            api_text
                        )
                        if img_m and _is_product_cdn_url(img_m.group(1)):
                            img_url = img_m.group(1)
                            print(f"[fetch-product-image] API'den görsel: {img_url[:80]}")
                            break
                    except Exception as api_exc:
                        print(f"[fetch-product-image] API hatası: {api_exc}")

        if not img_url:
            print("[fetch-product-image] Görsel bulunamadı")
            return jsonify({"error": _ERR_LINK}), 404

        img_data, ct = _fetch_image(img_url)
        media_type = ct.split(";")[0].strip() or "image/jpeg"
        if not media_type.startswith("image/"):
            media_type = "image/jpeg"

        return jsonify({
            "image_base64": base64.b64encode(img_data).decode(),
            "media_type": media_type,
        })

    except Exception as exc:
        print(f"[fetch-product-image] Hata: {exc}")
        return jsonify({"error": _ERR_LINK}), 502


@app.post("/api/analyze")
@limiter.limit(DAILY_LIMIT)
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
@limiter.limit(DAILY_CHAT)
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
@limiter.limit(DAILY_TRYON)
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


_CLOTHES_LABELS = {"Upper-clothes", "Skirt", "Dress", "Scarf", "Belt"}
_HF_SEG_URL = "https://api-inference.huggingface.co/models/mattmdjaga/segformer_b2_clothes"


def _hf_segment_clothes(image_b64: str, hf_token: str | None) -> list:
    """HF Inference API → segformer_b2_clothes segmentasyon sonucu döner."""
    img_bytes = base64.b64decode(image_b64)
    headers = {"Content-Type": "application/octet-stream"}
    if hf_token:
        headers["Authorization"] = f"Bearer {hf_token}"
    req = urllib.request.Request(_HF_SEG_URL, data=img_bytes, headers=headers, method="POST")
    with urllib.request.urlopen(req, timeout=30) as r:
        return _json.loads(r.read())


def _make_clothes_mask_png(image_b64: str, segments: list) -> str | None:
    """Kıyafet sınıflarının maskelerini birleştirip temizlenmiş PNG maskesi döner."""
    if not _PIL_OK:
        return None
    import io

    img_bytes = base64.b64decode(image_b64)
    orig = Image.open(io.BytesIO(img_bytes)).convert("RGBA")
    W, H = orig.size

    combined = Image.new("L", (W, H), 0)
    found_any = False
    for seg in segments:
        if seg.get("label") not in _CLOTHES_LABELS:
            continue
        mask_data = seg.get("mask", "")
        if not mask_data:
            continue
        if mask_data.startswith("data:"):
            mask_data = mask_data.split(",", 1)[1]
        try:
            mask_bytes = base64.b64decode(mask_data)
            m = Image.open(io.BytesIO(mask_bytes)).convert("L").resize((W, H), Image.LANCZOS)
            combined = ImageChops.lighter(combined, m)
            found_any = True
        except Exception:
            continue

    if not found_any:
        return None

    # Erozyon: 2 geçiş → 2 piksel kenar kırpma
    cleaned = combined.filter(ImageFilter.MinFilter(3))
    cleaned = cleaned.filter(ImageFilter.MinFilter(3))
    # Delik doldurma: MaxFilter ile açılma
    cleaned = cleaned.filter(ImageFilter.MaxFilter(3))
    # Kenar yumuşatma
    cleaned = cleaned.filter(ImageFilter.GaussianBlur(1.5))

    # Maskeyi orijinal görsele uygula
    orig.putalpha(cleaned)
    buf = io.BytesIO()
    orig.save(buf, format="PNG")
    return base64.b64encode(buf.getvalue()).decode()


@app.post("/api/segment-clothes")
@limiter.limit(DAILY_SEGMENT)
def segment_clothes():
    """
    Kıyafet segmentasyonu — segformer_b2_clothes sınıf etiketleri.
    Sadece Upper-clothes, Dress, Skirt, Scarf, Belt sınıflarını tutar.
    Döner: { "image_base64": "<png>", "media_type": "image/png" }
    """
    data = request.get_json(silent=True) or {}
    image_b64_raw = data.get("image_base64", "")
    if not image_b64_raw:
        return jsonify({"error": "image_base64 gerekli"}), 400

    image_b64, err = _decode_image(image_b64_raw, "Görsel")
    if err:
        return jsonify({"error": err}), 400

    hf_token = os.environ.get("HF_TOKEN")

    try:
        segments = _hf_segment_clothes(image_b64, hf_token)
    except Exception as exc:
        print(f"[segment-clothes] HF API hatası: {exc}")
        return jsonify({"error": "Segmentasyon servisi şu an kullanılamıyor."}), 503

    result_b64 = _make_clothes_mask_png(image_b64, segments)
    if not result_b64:
        return jsonify({"error": "Kıyafet maskesi oluşturulamadı."}), 422

    return jsonify({"image_base64": result_b64, "media_type": "image/png"})


# IDM-VTON — Gerçekçi sanal prova
_VTON_SPACES = ["yisol/IDM-VTON"]
_VTON_JOB_TTL = 600  # saniye — 10 dk sonra bellekten sil

# İş kuyruğu: { job_id: { status, result_b64, error, error_type, started_at } }
_VTON_JOBS: dict = {}
_VTON_JOB_LOCK = threading.Lock()


def _vton_cleanup():
    """10 dakikadan eski işleri bellekten temizle."""
    cutoff = time.time() - _VTON_JOB_TTL
    with _VTON_JOB_LOCK:
        old_ids = [jid for jid, j in _VTON_JOBS.items() if j["started_at"] < cutoff]
        for jid in old_ids:
            _VTON_JOBS.pop(jid, None)


def _call_vton_space(person_path: str, garment_path: str, hf_token: str | None, garment_des: str = "casual garment") -> str:
    """Gradio Space'e bağlanıp giydirilmiş sonucu PNG yolu olarak döner."""
    for space in _VTON_SPACES:
        try:
            # gradio_client >= 1.0 uses token=, older versions use hf_token=
            try:
                client = _GradioClient(space, token=hf_token)
            except TypeError:
                client = _GradioClient(space, hf_token=hf_token)

            # Space uses ImageEditor for person image — wrap with dict
            result = client.predict(
                **{
                    "dict": {
                        "background": _hf_file(person_path),
                        "layers": [],
                        "composite": None,
                    }
                },
                garm_img=_hf_file(garment_path),
                garment_des=garment_des,
                is_checked=True,
                is_checked_crop=True,
                denoise_steps=25,
                seed=42,
                api_name="/tryon",
            )
            # result = (output_img_path, masked_person_path)
            return result[0] if isinstance(result, (list, tuple)) else result
        except Exception as exc:
            print(f"[realistic-tryon] {space} hatası ({type(exc).__name__}): {exc}")
    raise RuntimeError("Hiçbir IDM-VTON Space yanıt vermedi")


@app.post("/api/realistic-tryon")
@limiter.limit(DAILY_REALISTIC_VTON)
def realistic_tryon_start():
    """
    IDM-VTON işini kuyruğa alır; hemen { job_id, status } döner.
    Frontend 3sn'de bir GET /api/realistic-tryon/<job_id> ile durumu sorgular.
    """
    if not _GRADIO_OK:
        print("[realistic-tryon] HATA: gradio_client kurulu değil")
        return jsonify({"error": "gradio_client kurulu değil", "error_type": "unavailable"}), 503

    data = request.get_json(silent=True) or {}
    person_raw = data.get("person_image_base64", "")
    garment_raw = data.get("garment_image_base64", "")
    garment_des = (data.get("garment_description") or "casual garment")[:120]

    if not person_raw or not garment_raw:
        return jsonify({"error": "person_image_base64 ve garment_image_base64 gerekli."}), 400

    person_b64, err = _decode_image(person_raw, "Selfie")
    if err:
        return jsonify({"error": err}), 400
    garment_b64, err = _decode_image(garment_raw, "Kıyafet")
    if err:
        return jsonify({"error": err}), 400

    _vton_cleanup()

    job_id = str(uuid.uuid4())
    hf_token = os.environ.get("HF_TOKEN")

    with _VTON_JOB_LOCK:
        _VTON_JOBS[job_id] = {
            "status": "queued",
            "result_b64": None,
            "error": None,
            "error_type": None,
            "started_at": time.time(),
        }

    def _worker():
        # Geçici dosyaları yaz
        try:
            with tempfile.NamedTemporaryFile(suffix=".jpg", delete=False) as pf:
                pf.write(base64.b64decode(person_b64))
                person_path = pf.name
            with tempfile.NamedTemporaryFile(suffix=".jpg", delete=False) as gf:
                gf.write(base64.b64decode(garment_b64))
                garment_path = gf.name
        except Exception as e:
            with _VTON_JOB_LOCK:
                _VTON_JOBS[job_id].update({"status": "error", "error": str(e), "error_type": "unavailable"})
            return

        with _VTON_JOB_LOCK:
            if job_id in _VTON_JOBS:
                _VTON_JOBS[job_id]["status"] = "processing"

        result_path = None
        exc_msg = None
        try:
            result_path = _call_vton_space(person_path, garment_path, hf_token, garment_des)
        except Exception as e:
            exc_msg = str(e)

        for p in (person_path, garment_path):
            try:
                os.unlink(p)
            except Exception:
                pass

        if exc_msg or not result_path:
            msg = exc_msg or "Sonuç alınamadı"
            err_lower = msg.lower()
            if any(k in err_lower for k in ["quota", "zerogpu", "run limit", "daily limit", "exceeded", "rate"]):
                error_type = "quota"
            elif "timeout" in err_lower or "timed out" in err_lower:
                error_type = "timeout"
            else:
                error_type = "unavailable"
            print(f"[realistic-tryon] {job_id[:8]} Hata ({error_type}): {msg}")
            with _VTON_JOB_LOCK:
                if job_id in _VTON_JOBS:
                    _VTON_JOBS[job_id].update({"status": "error", "error": msg, "error_type": error_type})
            return

        try:
            with open(result_path, "rb") as f:
                result_bytes = f.read()
            try:
                os.unlink(result_path)
            except Exception:
                pass
            result_b64 = base64.b64encode(result_bytes).decode()
            print(f"[realistic-tryon] {job_id[:8]} Tamamlandı ({len(result_bytes)//1024}KB)")
            with _VTON_JOB_LOCK:
                if job_id in _VTON_JOBS:
                    _VTON_JOBS[job_id].update({"status": "done", "result_b64": result_b64})
        except Exception as e:
            with _VTON_JOB_LOCK:
                if job_id in _VTON_JOBS:
                    _VTON_JOBS[job_id].update({"status": "error", "error": str(e), "error_type": "unavailable"})

    threading.Thread(target=_worker, daemon=True).start()
    print(f"[realistic-tryon] {job_id[:8]} Kuyruğa alındı")
    return jsonify({"job_id": job_id, "status": "queued"})


@app.get("/api/realistic-tryon/<job_id>")
def realistic_tryon_status(job_id: str):
    """İş durumunu sorgula."""
    with _VTON_JOB_LOCK:
        job = _VTON_JOBS.get(job_id)
    if not job:
        return jsonify({"status": "not_found"}), 404
    resp: dict = {"status": job["status"]}
    if job["status"] == "done":
        resp["image_base64"] = job["result_b64"]
        resp["media_type"] = "image/png"
    elif job["status"] == "error":
        resp["error"] = job["error"]
        resp["error_type"] = job["error_type"]
    return jsonify(resp)


@app.errorhandler(413)
def too_large(_e):
    return jsonify({"error": "Fotoğraf çok büyük. En fazla 5MB yükleyebilirsiniz."}), 413


if __name__ == "__main__":
    # threaded=True → birden çok kullanıcı aynı anda analiz yapabilir (sunum için kritik).
    # debug=False → reloader sunum sırasında süreci yeniden başlatmaz; daha kararlı.
    app.run(host="0.0.0.0", port=5000, threaded=True, debug=False)
