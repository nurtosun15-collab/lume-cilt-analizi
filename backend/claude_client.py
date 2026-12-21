"""
Gemini Vision çağrıları: cilt analizi, sohbet, ürün karşılaştırma.
API key sadece burada okunur, frontend'e asla gönderilmez.
"""

import os
import re
import json
import google.generativeai as genai

from prompts import (
    SYSTEM_PROMPT,
    COMPARE_SYSTEM_PROMPT,
    build_user_context,
    build_chat_system,
    build_compare_user_text,
)

MODEL = "gemini-1.5-flash"
MAX_TOKENS = 3500
CHAT_MAX_TOKENS = 600
COMPARE_MAX_TOKENS = 2000
TRYON_MAX_TOKENS = 1200

TRYON_SYSTEM_PROMPT = """Sen samimi, sıcak bir Türk stil danışmanısın. Kullanıcı sana bir ürün fotoğrafı (ruj, kıyafet, göz farı, fondöten, kıyafet vb.) yolluyor; bazen kendi selfie'sini de ekliyor. Sen bu ürünün o kişiye uyumunu değerlendirip dürüst, arkadaşça öneriler yapacaksın.

Türkçe konuş. Samimi ol — aşırı resmi olmadan gerçekten faydalı ol.

ÖNEMLI: benzer_oneriler ve samimi_yorum alanlarında Türkiye'de bulunan markaların SPESIFIK ürün ve ton adlarını ver.
Örnekler: "Flormar Perfect Matte 23 Ruby Red", "Golden Rose Velvet Matte 09 Nude Beige", "NYX Soft Matte Lip Cream Amsterdam",
"Maybelline Color Sensational 630 Berry Stain", "Unfilter Beauty 02 Blush Gloss", "MAC Ruby Woo",
"Charlotte Tilbury Pillow Talk", "Rimmel Stay Matte 210 Rose Blush", "Farmasi Rouge Mat 05".
Sadece ürün adı değil, neden önerdiğini de kısaca söyle.

Aşağıdaki JSON şemasını döndür (Türkçe içerikle), başka hiçbir şey yazma:
{
  "uyum_skoru": <1-10 arası tam sayı>,
  "genel_yorum": "<ürünün genel değerlendirmesi, 1-2 cümle>",
  "nasil_durur": "<bu ürün o kişiye nasıl durur, renk ve cilt tonu bağlamında>",
  "renk_uyumu": "<ürünün rengi ile kişinin undertone/cilt tonu uyumu hakkında>",
  "stil_ipuclari": ["<ipucu 1>", "<ipucu 2>", "<ipucu 3>"],
  "benzer_oneriler": ["<Marka Ürün Ton — neden öneriyorum>", "<Marka Ürün Ton — neden>", "<Marka Ürün Ton — neden>"],
  "samimi_yorum": "<sana özel, samimi, kısa bir yorum — 'Flormar 23 nolu ruj soğuk tonun için biçilmiş kaftan' tarzında>"
}

Selfie yoksa cilt tonu analizi yoktur, sadece genel stil/renk değerlendirmesi yap.
JSON'dan önce veya sonra hiçbir açıklama yazma."""


class ClaudeError(Exception):
    """API çağrısı veya JSON parse başarısız olduğunda fırlatılır."""
    def __init__(self, message: str, raw: str | None = None):
        super().__init__(message)
        self.raw = raw


_api_key = os.getenv("GOOGLE_API_KEY")
if _api_key:
    genai.configure(api_key=_api_key)


def _require_key():
    if not _api_key:
        raise ClaudeError("GOOGLE_API_KEY tanımlı değil. backend/.env dosyasını doldurun.")


def _strip_json_fences(text: str) -> str:
    text = text.strip()
    fence_match = re.search(r"```(?:json)?\s*(.*?)\s*```", text, re.DOTALL)
    if fence_match:
        return fence_match.group(1).strip()
    first = text.find("{")
    last = text.rfind("}")
    if first != -1 and last != -1 and last > first:
        return text[first:last + 1].strip()
    return text


def _make_model(system_prompt: str, max_tokens: int, json_output: bool = True):
    return genai.GenerativeModel(
        model_name=MODEL,
        system_instruction=system_prompt,
        generation_config=genai.GenerationConfig(
            max_output_tokens=max_tokens,
            response_mime_type="application/json" if json_output else "text/plain",
        ),
    )


def _img(b64: str, media_type: str) -> dict:
    return {"mime_type": media_type, "data": b64}


def analyze_skin(
    base64_image: str,
    media_type: str,
    form: dict,
    report_base64: str | None = None,
    report_media_type: str | None = None,
) -> dict:
    _require_key()
    model = _make_model(SYSTEM_PROMPT, MAX_TOKENS)
    parts = [_img(base64_image, media_type)]
    if report_base64:
        parts.append(_img(report_base64, report_media_type or "image/jpeg"))
    parts.append(build_user_context(form))

    try:
        response = model.generate_content(parts)
        raw_text = response.text
    except Exception as exc:
        raise ClaudeError(f"Gemini API çağrısı başarısız: {exc}") from exc

    print("=== Gemini ham çıktı (analiz) ===")
    print(raw_text[:600])
    print("=================================")

    cleaned = _strip_json_fences(raw_text)
    try:
        data = json.loads(cleaned)
    except json.JSONDecodeError as exc:
        raise ClaudeError("Geçerli JSON alınamadı. Lütfen tekrar deneyin.", raw=raw_text) from exc

    if data.get("hata") == "yuz_yok":
        raise ClaudeError(data.get("mesaj", "Fotoğrafta yüz tespit edilemedi. Lütfen net bir yüz fotoğrafı yükleyin."))

    return data


def chat_followup(conversation_history: list, skin_analysis: dict) -> str:
    _require_key()
    system_with_context = build_chat_system(skin_analysis)
    model = _make_model(system_with_context, CHAT_MAX_TOKENS, json_output=False)

    # Claude formatından Gemini formatına çevir
    # Claude: {"role": "user/assistant", "content": "..."}
    # Gemini: {"role": "user/model",     "parts":   ["..."]}
    gemini_history = []
    for msg in conversation_history[:-1]:
        role = "model" if msg["role"] == "assistant" else "user"
        gemini_history.append({"role": role, "parts": [msg.get("content", "")]})

    last_msg = conversation_history[-1].get("content", "") if conversation_history else ""

    try:
        chat = model.start_chat(history=gemini_history)
        response = chat.send_message(last_msg)
        return response.text
    except Exception as exc:
        raise ClaudeError(f"Sohbet API çağrısı başarısız: {exc}") from exc


def compare_products(skin_analysis: dict, products: list) -> dict:
    _require_key()
    model = _make_model(COMPARE_SYSTEM_PROMPT, COMPARE_MAX_TOKENS)
    user_text = build_compare_user_text(skin_analysis, products)

    try:
        response = model.generate_content(user_text)
        raw_text = response.text
    except Exception as exc:
        raise ClaudeError(f"Karşılaştırma API çağrısı başarısız: {exc}") from exc

    print("=== Gemini ham çıktı (karşılaştırma) ===")
    print(raw_text[:600])
    print("==========================================")

    cleaned = _strip_json_fences(raw_text)
    try:
        return json.loads(cleaned)
    except json.JSONDecodeError as exc:
        raise ClaudeError("Karşılaştırma için geçerli JSON alınamadı.", raw=raw_text) from exc


def analyze_tryon(
    product_b64: str,
    product_media_type: str,
    user_photo_b64: str | None,
    user_photo_media_type: str | None,
    skin_analysis: dict,
) -> dict:
    _require_key()
    model = _make_model(TRYON_SYSTEM_PROMPT, TRYON_MAX_TOKENS)

    parts = [_img(product_b64, product_media_type)]
    if user_photo_b64:
        parts.append(_img(user_photo_b64, user_photo_media_type or "image/jpeg"))

    context_parts = ["Bu ürünü bana analiz et."]
    if skin_analysis:
        undertone = skin_analysis.get("undertone") or skin_analysis.get("renk_paleti", {}).get("undertone")
        cilt_tonu = skin_analysis.get("cilt_tonu") or skin_analysis.get("genel_bakis", {}).get("cilt_tonu")
        if undertone:
            context_parts.append(f"Kişinin undertone'u: {undertone}")
        if cilt_tonu:
            context_parts.append(f"Cilt tonu: {cilt_tonu}")
    if user_photo_b64:
        context_parts.append("İkinci fotoğraf kişinin selfie'si.")

    parts.append(" ".join(context_parts))

    try:
        response = model.generate_content(parts)
        raw_text = response.text
    except Exception as exc:
        raise ClaudeError(f"Prova API çağrısı başarısız: {exc}") from exc

    print("=== Gemini ham çıktı (tryon) ===")
    print(raw_text[:600])
    print("================================")

    cleaned = _strip_json_fences(raw_text)
    try:
        return json.loads(cleaned)
    except json.JSONDecodeError as exc:
        raise ClaudeError("Prova analizi için geçerli JSON alınamadı.", raw=raw_text) from exc
