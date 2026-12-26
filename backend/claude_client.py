"""
Groq Vision + Text çağrıları: cilt analizi, sohbet, ürün karşılaştırma.
Groq ücretsiz — günde 14.400 istek, kredi kartı gerekmez.
"""

import os
import re
import json
import time
import hashlib
import threading
from groq import Groq

from prompts import (
    SYSTEM_PROMPT,
    COMPARE_SYSTEM_PROMPT,
    build_user_context,
    build_chat_system,
    build_compare_user_text,
)

VISION_MODEL          = "qwen/qwen3.8-27b"                          # görsel analiz (birincil)
VISION_FALLBACK_MODEL = "meta-llama/llama-4-scout-17b-16e-instruct"  # görsel yedek (Groq ücretsiz)
TEXT_MODEL            = "openai/gpt-oss-120b"                        # metin (birincil)
TEXT_FALLBACK_MODEL   = "llama-3.3-70b-versatile"                   # metin yedek (Groq ücretsiz)
FAST_TEXT_MODEL       = "llama-3.1-8b-instant"                      # hafif, hızlı metin (renk yorumu)
MAX_TOKENS        = 3500
CHAT_MAX_TOKENS   = 600
COMPARE_MAX_TOKENS= 2000
TRYON_MAX_TOKENS  = 800   # Groq ücretsiz: dakikada max 1000 token çıktı
COLOR_MAX_TOKENS  = 450   # 3-4 Türkçe cümle ≈ 200-350 token; buffer ekli

TRYON_SYSTEM_PROMPT = """Sen samimi, sıcak bir Türk stil danışmanısın. Kullanıcı sana bir ürün fotoğrafı (ruj, kıyafet, göz farı, fondöten, kıyafet vb.) yolluyor; bazen kendi selfie'sini de ekliyor. Sen bu ürünün o kişiye uyumunu değerlendirip dürüst, arkadaşça öneriler yapacaksın.

Türkçe konuş. Samimi ol — aşırı resmi olmadan gerçekten faydalı ol.

ÖNEMLI: benzer_oneriler ve samimi_yorum alanlarında Türkiye'de bulunan markaların SPESIFIK ürün ve ton adlarını ver.
Örnekler: "Flormar Perfect Matte 23 Ruby Red", "Golden Rose Velvet Matte 09 Nude Beige", "NYX Soft Matte Lip Cream Amsterdam",
"Maybelline Color Sensational 630 Berry Stain", "MAC Ruby Woo", "Charlotte Tilbury Pillow Talk".

Aşağıdaki JSON şemasını döndür (Türkçe içerikle), başka hiçbir şey yazma:
{
  "uyum_skoru": <1-10 arası tam sayı>,
  "genel_yorum": "<ürünün genel değerlendirmesi, 1-2 cümle>",
  "nasil_durur": "<bu ürün o kişiye nasıl durur, renk ve cilt tonu bağlamında>",
  "renk_uyumu": "<ürünün rengi ile kişinin undertone/cilt tonu uyumu hakkında>",
  "stil_ipuclari": ["<ipucu 1>", "<ipucu 2>", "<ipucu 3>"],
  "benzer_oneriler": ["<Marka Ürün Ton — neden öneriyorum>", "<Marka Ürün Ton — neden>", "<Marka Ürün Ton — neden>"],
  "samimi_yorum": "<sana özel, samimi, kısa bir yorum>"
}

Selfie yoksa cilt tonu analizi yoktur, sadece genel stil/renk değerlendirmesi yap.
JSON'dan önce veya sonra hiçbir açıklama yazma."""


class ClaudeError(Exception):
    def __init__(self, message: str, raw: str | None = None):
        super().__init__(message)
        self.raw = raw


_api_key = os.getenv("GROQ_API_KEY")
_client  = Groq(api_key=_api_key) if _api_key else None

# Max 2 concurrent AI calls; others wait up to timeout then get "Sıradasın" error
_ai_sem = threading.Semaphore(2)
# Color match cache: md5(product_type|color_name|color_hex|skin_summary[:80]) → text
_color_cache: dict = {}
_color_cache_lock = threading.Lock()


def _require_client():
    if not _client:
        raise ClaudeError("GROQ_API_KEY tanımlı değil. backend/.env dosyasını doldurun.")


def _strip_json_fences(text: str) -> str:
    text = text.strip()
    # Qwen3 thinking tags
    text = re.sub(r"<think>.*?</think>", "", text, flags=re.DOTALL).strip()
    m = re.search(r"```(?:json)?\s*(.*?)\s*```", text, re.DOTALL)
    if m:
        return m.group(1).strip()
    first, last = text.find("{"), text.rfind("}")
    if first != -1 and last > first:
        return text[first:last + 1].strip()
    return text


def _is_rate_limit(exc: Exception) -> bool:
    s = str(exc)
    return "429" in s or "rate_limit" in s.lower() or "RateLimitError" in type(exc).__name__


def _vision(system: str, user_parts: list, max_tokens: int, model: str | None = None) -> str:
    target = model or VISION_MODEL
    try:
        resp = _client.chat.completions.create(
            model=target,
            messages=[
                {"role": "system", "content": system},
                {"role": "user",   "content": user_parts},
            ],
            max_tokens=max_tokens,
        )
        return resp.choices[0].message.content or ""
    except Exception as exc:
        if _is_rate_limit(exc):
            raise ClaudeError("rate_limit") from exc
        raise ClaudeError("Şu an bir sorun yaşıyoruz, lütfen tekrar dene.") from exc


def _text(system: str, user_text: str, max_tokens: int, json_mode: bool = True) -> str:
    for model in [TEXT_MODEL, TEXT_FALLBACK_MODEL]:
        for use_json in ([True, False] if json_mode else [False]):
            kwargs = {"response_format": {"type": "json_object"}} if use_json else {}
            try:
                resp = _client.chat.completions.create(
                    model=model,
                    messages=[
                        {"role": "system", "content": system},
                        {"role": "user",   "content": user_text},
                    ],
                    max_tokens=max_tokens,
                    **kwargs,
                )
                return resp.choices[0].message.content or ""
            except Exception as exc:
                if _is_rate_limit(exc):
                    break  # try next model
                if use_json and "json" in str(exc).lower():
                    continue  # JSON mode desteklenmiyor, onsuz dene
                if model == TEXT_FALLBACK_MODEL:
                    raise ClaudeError("Şu an bir sorun yaşıyoruz, lütfen tekrar dene.") from exc
                break  # first model error → try fallback
        else:
            # inner loop ended without break → JSON fallback exhausted, try next model
            continue
        # break was hit → rate limit or error, go to next model
        if model == TEXT_FALLBACK_MODEL:
            raise ClaudeError("Şu an yoğunluk var, lütfen 1 dakika sonra tekrar dene.")
    raise ClaudeError("Şu an bir sorun yaşıyoruz, lütfen tekrar dene.")


_RETRY_DELAYS = [2, 5]


def _retry_vision(system: str, user_parts: list, max_tokens: int) -> str:
    """3 retries on VISION_MODEL with backoff, then 3 retries on VISION_FALLBACK_MODEL."""
    for model in [VISION_MODEL, VISION_FALLBACK_MODEL]:
        for attempt in range(3):
            try:
                return _vision(system, user_parts, max_tokens, model=model)
            except ClaudeError as exc:
                if "rate_limit" in str(exc) and attempt < 2:
                    time.sleep(_RETRY_DELAYS[attempt])
                    continue
                if "rate_limit" in str(exc) and attempt == 2:
                    break  # exhausted retries for this model → try fallback
                raise  # non-rate-limit error: propagate immediately
    raise ClaudeError("Şu an yoğunluk var, lütfen 1 dakika sonra tekrar dene.")


def analyze_skin(
    base64_image: str,
    media_type: str,
    form: dict,
    report_base64: str | None = None,
    report_media_type: str | None = None,
) -> dict:
    _require_client()

    user_parts = [
        {"type": "image_url", "image_url": {"url": f"data:{media_type};base64,{base64_image}"}},
    ]
    if report_base64:
        user_parts.append({"type": "image_url", "image_url": {"url": f"data:{report_media_type or 'image/jpeg'};base64,{report_base64}"}})
    user_parts.append({"type": "text", "text": build_user_context(form)})

    acquired = _ai_sem.acquire(timeout=30)
    if not acquired:
        raise ClaudeError("Sıradasın, birkaç saniye bekleyip tekrar dene.")
    try:
        raw = _retry_vision(SYSTEM_PROMPT, user_parts, MAX_TOKENS)
    finally:
        _ai_sem.release()
    print("=== Groq (analiz) ===\n", raw[:400])

    cleaned = _strip_json_fences(raw)
    try:
        data = json.loads(cleaned)
    except json.JSONDecodeError as exc:
        raise ClaudeError("Geçerli JSON alınamadı. Lütfen tekrar deneyin.", raw=raw) from exc

    if data.get("hata") == "yuz_yok":
        raise ClaudeError(data.get("mesaj", "Fotoğrafta yüz tespit edilemedi."))
    return data


def chat_followup(conversation_history: list, skin_analysis: dict) -> str:
    _require_client()
    system = build_chat_system(skin_analysis)

    # Geçmişi Groq formatına çevir (content string olmalı)
    messages = [{"role": "system", "content": system}]
    for msg in conversation_history:
        role = "assistant" if msg["role"] == "assistant" else "user"
        messages.append({"role": role, "content": msg.get("content", "")})

    for model in [TEXT_MODEL, TEXT_FALLBACK_MODEL]:
        try:
            resp = _client.chat.completions.create(
                model=model,
                messages=messages,
                max_tokens=CHAT_MAX_TOKENS,
            )
            return resp.choices[0].message.content or ""
        except Exception as exc:
            if _is_rate_limit(exc):
                if model == TEXT_FALLBACK_MODEL:
                    raise ClaudeError("Şu an yoğunluk var, lütfen 1 dakika sonra tekrar dene.") from exc
                continue  # try fallback model
            raise ClaudeError("Şu an bir sorun yaşıyoruz, lütfen tekrar dene.") from exc
    raise ClaudeError("Şu an yoğunluk var, lütfen 1 dakika sonra tekrar dene.")


def compare_products(skin_analysis: dict, products: list) -> dict:
    _require_client()
    user_text = build_compare_user_text(skin_analysis, products)
    raw = _text(COMPARE_SYSTEM_PROMPT, user_text, COMPARE_MAX_TOKENS)
    print("=== Groq (karşılaştırma) ===\n", raw[:400])
    cleaned = _strip_json_fences(raw)
    try:
        return json.loads(cleaned)
    except json.JSONDecodeError as exc:
        raise ClaudeError("Karşılaştırma için geçerli JSON alınamadı.", raw=raw) from exc


COLOR_MATCH_SYSTEM = """Sen samimi, sıcak bir Türk stil danışmanısın. Kullanıcıya ürünün seçilen renginin tenine ve stiline nasıl yakışacağını 3-4 cümleyle anlat. Renk adını mutlaka belirt; rengin tene nasıl duracağını, neyle kombine edilebileceğini ve kısa bir öneriyi söyle. Sadece düz metin yaz — JSON, liste veya başlık kullanma."""


def _color_user_text(product_type: str, product_name: str, color_name: str, color_hex: str, skin_summary: str) -> str:
    lines = [
        f"Ürün türü: {product_type}",
        f"Ürün adı: {product_name}" if product_name else "",
        f"Seçilen renk: {color_name} ({color_hex})",
        f"Kullanıcı cilt özeti: {skin_summary}" if skin_summary else "Cilt analizi yok.",
        "Bu rengi bu ürün için kısa değerlendir.",
    ]
    return "\n".join(l for l in lines if l)


def analyze_color_match_stream(
    product_type: str,
    product_name: str,
    color_name: str,
    color_hex: str,
    skin_summary: str,
):
    """Generator: returns buffered text as a single SSE chunk.

    Checks cache first; on cache miss acquires semaphore (max 2 concurrent)
    and retries up to 3× on rate-limit with exponential back-off.
    """
    _require_client()

    cache_key = hashlib.md5(
        f"{product_type}|{color_name}|{color_hex}|{skin_summary[:80]}".encode("utf-8")
    ).hexdigest()
    with _color_cache_lock:
        cached = _color_cache.get(cache_key)
    if cached:
        yield cached
        return

    acquired = _ai_sem.acquire(timeout=25)
    if not acquired:
        raise ClaudeError("Sıradasın, birkaç saniye bekleyip tekrar dene.")

    try:
        user_text = _color_user_text(product_type, product_name, color_name, color_hex, skin_summary)
        full_text = ""

        for attempt in range(3):
            try:
                for model in [FAST_TEXT_MODEL, TEXT_MODEL]:
                    try:
                        stream = _client.chat.completions.create(
                            model=model,
                            messages=[
                                {"role": "system", "content": COLOR_MATCH_SYSTEM},
                                {"role": "user", "content": user_text},
                            ],
                            max_tokens=COLOR_MAX_TOKENS,
                            stream=True,
                        )
                        buf = []
                        for chunk in stream:
                            delta = chunk.choices[0].delta.content or ""
                            if delta:
                                buf.append(delta)
                        full_text = "".join(buf)
                        break  # model succeeded
                    except Exception as exc:
                        if _is_rate_limit(exc):
                            raise ClaudeError("rate_limit") from exc
                        if model == TEXT_MODEL:
                            raise ClaudeError("Şu an bir sorun yaşıyoruz, lütfen tekrar dene.") from exc
                        continue  # try next model
                break  # attempt succeeded
            except ClaudeError as exc:
                if "rate_limit" in str(exc) and attempt < 2:
                    time.sleep(_RETRY_DELAYS[attempt])
                    continue
                raise

        with _color_cache_lock:
            _color_cache[cache_key] = full_text
        yield full_text

    finally:
        _ai_sem.release()


def analyze_color_match(
    product_type: str,
    product_name: str,
    color_name: str,
    color_hex: str,
    skin_summary: str,
) -> dict:
    """Streaming kullanılamadığında fallback: tam metin döner."""
    _require_client()
    user_text = _color_user_text(product_type, product_name, color_name, color_hex, skin_summary)

    for model in [FAST_TEXT_MODEL, TEXT_MODEL]:
        try:
            resp = _client.chat.completions.create(
                model=model,
                messages=[
                    {"role": "system", "content": COLOR_MATCH_SYSTEM},
                    {"role": "user", "content": user_text},
                ],
                max_tokens=COLOR_MAX_TOKENS,
            )
            raw = (resp.choices[0].message.content or "").strip()
            return {"yorum": raw}
        except Exception as exc:
            if _is_rate_limit(exc):
                raise ClaudeError("Şu an yoğunluk var, lütfen 1 dakika sonra tekrar dene.") from exc
            if model == TEXT_MODEL:
                raise ClaudeError("Şu an bir sorun yaşıyoruz, lütfen tekrar dene.") from exc
            continue
    raise ClaudeError("Şu an bir sorun yaşıyoruz, lütfen tekrar dene.")


def analyze_tryon(
    product_b64: str,
    product_media_type: str,
    user_photo_b64: str | None,
    user_photo_media_type: str | None,
    skin_analysis: dict,
    selected_color_name: str | None = None,
    selected_color_hex: str | None = None,
) -> dict:
    _require_client()

    user_parts = [
        {"type": "image_url", "image_url": {"url": f"data:{product_media_type};base64,{product_b64}"}},
    ]
    if user_photo_b64:
        user_parts.append({"type": "image_url", "image_url": {"url": f"data:{user_photo_media_type or 'image/jpeg'};base64,{user_photo_b64}"}})

    ctx = ["Bu ürünü bana analiz et."]
    if skin_analysis:
        ut = skin_analysis.get("undertone") or skin_analysis.get("renk_paleti", {}).get("undertone")
        ct = skin_analysis.get("cilt_tonu") or skin_analysis.get("genel_bakis", {}).get("cilt_tonu")
        if ut: ctx.append(f"Kişinin undertone'u: {ut}")
        if ct: ctx.append(f"Cilt tonu: {ct}")
    if user_photo_b64:
        ctx.append("İkinci fotoğraf kişinin selfie'si.")
    if selected_color_name:
        hex_info = f" ({selected_color_hex})" if selected_color_hex else ""
        ctx.append(
            f"Kullanıcı bu ürünü '{selected_color_name}'{hex_info} renginde denemek istiyor. "
            f"Renk uyumunu ve stil değerlendirmeni '{selected_color_name}' rengine göre yap; "
            f"analizinde bu renk adını açıkça belirt."
        )
    user_parts.append({"type": "text", "text": " ".join(ctx)})

    acquired = _ai_sem.acquire(timeout=30)
    if not acquired:
        raise ClaudeError("Sıradasın, birkaç saniye bekleyip tekrar dene.")
    try:
        raw = _retry_vision(TRYON_SYSTEM_PROMPT, user_parts, TRYON_MAX_TOKENS)
    finally:
        _ai_sem.release()
    print("=== Groq (tryon) ===\n", raw[:400])
    cleaned = _strip_json_fences(raw)
    try:
        return json.loads(cleaned)
    except json.JSONDecodeError as exc:
        raise ClaudeError("Prova analizi için geçerli JSON alınamadı.", raw=raw) from exc
