"""
Claude Vision çağrıları: cilt analizi, sohbet, ürün karşılaştırma.
API key sadece burada okunur, frontend'e asla gönderilmez.
"""

import os
import re
import json

from anthropic import Anthropic

from prompts import (
    SYSTEM_PROMPT,
    COMPARE_SYSTEM_PROMPT,
    build_user_context,
    build_chat_system,
    build_compare_user_text,
)

MODEL = "claude-haiku-4-5-20251001"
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
    """Claude çağrısı veya JSON parse başarısız olduğunda fırlatılır."""

    def __init__(self, message: str, raw: str | None = None):
        super().__init__(message)
        self.raw = raw


_api_key = os.getenv("ANTHROPIC_API_KEY")
_client = Anthropic(api_key=_api_key) if _api_key else None


def _require_client():
    if _client is None:
        raise ClaudeError("ANTHROPIC_API_KEY tanımlı değil. backend/.env dosyasını doldurun.")


def _strip_json_fences(text: str) -> str:
    """Claude'un bazen sardığı ```json ``` bloğunu temizler."""
    text = text.strip()
    fence_match = re.search(r"```(?:json)?\s*(.*?)\s*```", text, re.DOTALL)
    if fence_match:
        return fence_match.group(1).strip()
    first = text.find("{")
    last = text.rfind("}")
    if first != -1 and last != -1 and last > first:
        return text[first : last + 1].strip()
    return text


def analyze_skin(
    base64_image: str,
    media_type: str,
    form: dict,
    report_base64: str | None = None,
    report_media_type: str | None = None,
) -> dict:
    """
    Yüz fotoğrafı (+ opsiyonel dermatoloji raporu) + form verisi → analiz JSON.
    Yüz tespit edilemezse ClaudeError fırlatır.
    """
    _require_client()

    user_content = [
        {
            "type": "image",
            "source": {
                "type": "base64",
                "media_type": media_type,
                "data": base64_image,
            },
        }
    ]

    if report_base64:
        user_content.append({
            "type": "image",
            "source": {
                "type": "base64",
                "media_type": report_media_type or "image/jpeg",
                "data": report_base64,
            },
        })

    user_content.append({"type": "text", "text": build_user_context(form)})

    try:
        message = _client.messages.create(
            model=MODEL,
            max_tokens=MAX_TOKENS,
            system=SYSTEM_PROMPT,
            messages=[
                {"role": "user", "content": user_content},
                {"role": "assistant", "content": "{"},
            ],
        )
    except Exception as exc:
        raise ClaudeError(f"Claude API çağrısı başarısız: {exc}") from exc

    raw_text = message.content[0].text if message.content else ""
    raw_text = "{" + raw_text  # prefill tamamlama
    print("=== Claude ham çıktı (analiz) ===")
    print(raw_text[:600])
    print("=================================")

    cleaned = _strip_json_fences(raw_text)
    try:
        data = json.loads(cleaned)
    except json.JSONDecodeError as exc:
        raise ClaudeError("Claude geçerli JSON döndürmedi. Lütfen tekrar deneyin.", raw=raw_text) from exc

    if data.get("hata") == "yuz_yok":
        raise ClaudeError(data.get("mesaj", "Fotoğrafta yüz tespit edilemedi. Lütfen net bir yüz fotoğrafı yükleyin."))

    return data


def chat_followup(conversation_history: list, skin_analysis: dict) -> str:
    """
    Çok turlu sohbet: konuşma geçmişi + cilt analizi bağlamı → asistan yanıtı (düz metin).
    """
    _require_client()

    system_with_context = build_chat_system(skin_analysis)

    try:
        message = _client.messages.create(
            model=MODEL,
            max_tokens=CHAT_MAX_TOKENS,
            system=system_with_context,
            messages=conversation_history,
        )
    except Exception as exc:
        raise ClaudeError(f"Sohbet API çağrısı başarısız: {exc}") from exc

    return message.content[0].text if message.content else ""


def compare_products(skin_analysis: dict, products: list) -> dict:
    """
    Ürün listesi + cilt analizi → karşılaştırma JSON.
    """
    _require_client()

    user_text = build_compare_user_text(skin_analysis, products)

    try:
        message = _client.messages.create(
            model=MODEL,
            max_tokens=COMPARE_MAX_TOKENS,
            system=COMPARE_SYSTEM_PROMPT,
            messages=[{"role": "user", "content": user_text}],
        )
    except Exception as exc:
        raise ClaudeError(f"Karşılaştırma API çağrısı başarısız: {exc}") from exc

    raw_text = message.content[0].text if message.content else ""
    print("=== Claude ham çıktı (karşılaştırma) ===")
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
    """
    Ürün fotoğrafı (+ opsiyonel kullanıcı selfie + cilt analizi) → stil uyum JSON.
    """
    _require_client()

    user_content = [
        {
            "type": "image",
            "source": {
                "type": "base64",
                "media_type": product_media_type,
                "data": product_b64,
            },
        }
    ]

    if user_photo_b64:
        user_content.append({
            "type": "image",
            "source": {
                "type": "base64",
                "media_type": user_photo_media_type or "image/jpeg",
                "data": user_photo_b64,
            },
        })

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

    user_content.append({"type": "text", "text": " ".join(context_parts)})

    try:
        message = _client.messages.create(
            model=MODEL,
            max_tokens=TRYON_MAX_TOKENS,
            system=TRYON_SYSTEM_PROMPT,
            messages=[
                {"role": "user", "content": user_content},
                {"role": "assistant", "content": "{"},
            ],
        )
    except Exception as exc:
        raise ClaudeError(f"Prova API çağrısı başarısız: {exc}") from exc

    raw_text = message.content[0].text if message.content else ""
    raw_text = "{" + raw_text
    print("=== Claude ham çıktı (tryon) ===")
    print(raw_text[:600])
    print("================================")

    cleaned = _strip_json_fences(raw_text)
    try:
        return json.loads(cleaned)
    except json.JSONDecodeError as exc:
        raise ClaudeError("Prova analizi için geçerli JSON alınamadı.", raw=raw_text) from exc
