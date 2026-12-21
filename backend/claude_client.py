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
