"""
Gemini Vision çağrıları: cilt analizi, sohbet, ürün karşılaştırma.
API key sadece burada okunur, frontend'e asla gönderilmez.
"""

import os
import re
import json
import base64

from google import genai
from google.genai import types

from prompts import (
    SYSTEM_PROMPT,
    COMPARE_SYSTEM_PROMPT,
    build_user_context,
    build_chat_system,
    build_compare_user_text,
)

# Modeller sırayla denenir — 503/404 alınırsa bir sonrakine geçilir
MODELS = [
    "gemini-3.8-flash",
    "gemini-3.5-flash",
    "gemini-3.0-flash",
    "gemini-2.5-flash",
    "gemini-2.5-flash-lite",
    "gemini-2.0-flash-lite",
    "gemini-1.5-flash-latest",
]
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
_client = genai.Client(api_key=_api_key) if _api_key else None


def _require_client():
    if not _client:
        raise ClaudeError("GOOGLE_API_KEY tanımlı değil. backend/.env dosyasını doldurun.")


def _strip_json_fences(text: str) -> str:
    text = text.strip()
    m = re.search(r"```(?:json)?\s*(.*?)\s*```", text, re.DOTALL)
    if m:
        return m.group(1).strip()
    first, last = text.find("{"), text.rfind("}")
    if first != -1 and last > first:
        return text[first:last + 1].strip()
    return text


def _img_part(b64: str, media_type: str) -> types.Part:
    return types.Part.from_bytes(data=base64.b64decode(b64), mime_type=media_type)


def _cfg(system: str, max_tokens: int, json_out: bool = True) -> types.GenerateContentConfig:
    return types.GenerateContentConfig(
        system_instruction=system,
        max_output_tokens=max_tokens,
        response_mime_type="application/json" if json_out else "text/plain",
    )


def _generate(contents, cfg: types.GenerateContentConfig) -> str:
    """Modeller listesini sırayla dener, ilk başarılıyı döner."""
    last_exc = None
    for model in MODELS:
        try:
            resp = _client.models.generate_content(model=model, contents=contents, config=cfg)
            print(f"[OK] model={model}")
            return resp.text
        except Exception as exc:
            msg = str(exc)
            if "503" in msg or "404" in msg or "not found" in msg.lower() or "no longer available" in msg.lower():
                print(f"[SKIP] {model}: {msg[:80]}")
                last_exc = exc
                continue
            raise ClaudeError(f"Gemini API çağrısı başarısız: {exc}") from exc
    raise ClaudeError(f"Hiçbir model yanıt vermedi: {last_exc}")


def analyze_skin(
    base64_image: str,
    media_type: str,
    form: dict,
    report_base64: str | None = None,
    report_media_type: str | None = None,
) -> dict:
    _require_client()
    contents = [_img_part(base64_image, media_type)]
    if report_base64:
        contents.append(_img_part(report_base64, report_media_type or "image/jpeg"))
    contents.append(types.Part.from_text(text=build_user_context(form)))

    try:
        raw = _generate(contents, _cfg(SYSTEM_PROMPT, MAX_TOKENS))
    except ClaudeError:
        raise
    except Exception as exc:
        raise ClaudeError(f"Gemini API çağrısı başarısız: {exc}") from exc

    print("=== Gemini (analiz) ===\n", raw[:400])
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

    # Claude formatı → Gemini history formatı
    history = []
    for msg in conversation_history[:-1]:
        role = "model" if msg["role"] == "assistant" else "user"
        history.append(types.Content(role=role, parts=[types.Part.from_text(text=msg.get("content", ""))]))

    last = conversation_history[-1].get("content", "") if conversation_history else ""

    try:
        chat = _client.chats.create(
            model=MODEL,
            config=_cfg(system, CHAT_MAX_TOKENS, json_out=False),
            history=history,
        )
        resp = chat.send_message(last)
        return resp.text
    except Exception as exc:
        raise ClaudeError(f"Sohbet API çağrısı başarısız: {exc}") from exc


def compare_products(skin_analysis: dict, products: list) -> dict:
    _require_client()
    user_text = build_compare_user_text(skin_analysis, products)

    try:
        raw = _generate([types.Part.from_text(text=user_text)], _cfg(COMPARE_SYSTEM_PROMPT, COMPARE_MAX_TOKENS))
    except ClaudeError:
        raise
    except Exception as exc:
        raise ClaudeError(f"Karşılaştırma API çağrısı başarısız: {exc}") from exc

    print("=== Gemini (karşılaştırma) ===\n", raw[:400])
    cleaned = _strip_json_fences(raw)
    try:
        return json.loads(cleaned)
    except json.JSONDecodeError as exc:
        raise ClaudeError("Karşılaştırma için geçerli JSON alınamadı.", raw=raw) from exc


def analyze_tryon(
    product_b64: str,
    product_media_type: str,
    user_photo_b64: str | None,
    user_photo_media_type: str | None,
    skin_analysis: dict,
) -> dict:
    _require_client()
    contents = [_img_part(product_b64, product_media_type)]
    if user_photo_b64:
        contents.append(_img_part(user_photo_b64, user_photo_media_type or "image/jpeg"))

    ctx = ["Bu ürünü bana analiz et."]
    if skin_analysis:
        ut = skin_analysis.get("undertone") or skin_analysis.get("renk_paleti", {}).get("undertone")
        ct = skin_analysis.get("cilt_tonu") or skin_analysis.get("genel_bakis", {}).get("cilt_tonu")
        if ut: ctx.append(f"Kişinin undertone'u: {ut}")
        if ct: ctx.append(f"Cilt tonu: {ct}")
    if user_photo_b64:
        ctx.append("İkinci fotoğraf kişinin selfie'si.")
    contents.append(types.Part.from_text(text=" ".join(ctx)))

    try:
        raw = _generate(contents, _cfg(TRYON_SYSTEM_PROMPT, TRYON_MAX_TOKENS))
    except ClaudeError:
        raise
    except Exception as exc:
        raise ClaudeError(f"Prova API çağrısı başarısız: {exc}") from exc

    print("=== Gemini (tryon) ===\n", raw[:400])
    cleaned = _strip_json_fences(raw)
    try:
        return json.loads(cleaned)
    except json.JSONDecodeError as exc:
        raise ClaudeError("Prova analizi için geçerli JSON alınamadı.", raw=raw) from exc
