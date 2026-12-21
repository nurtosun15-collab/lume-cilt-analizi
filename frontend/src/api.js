// Backend ile tüm iletişim tek bir yerde.
// Backend adresi otomatik bulunur: sayfa hangi host'tan açıldıysa (localhost ya da
// telefonun gördüğü 192.168.x.x gibi bir IP), backend de aynı host'un 5000 portundadır.
// Böylece ağ/IP değişse bile .env düzenlemeye gerek kalmaz. İstersen VITE_API_URL ile
// elle override edebilirsin.

function resolveApiUrl() {
  if (import.meta.env.VITE_API_URL) return import.meta.env.VITE_API_URL;
  // Aynı origin: istekler "/api/..." olarak gider, sunucu (vite preview) bunu
  // backend'e (localhost:5000) proxy'ler. Böylece localhost, yerel ağ IP'si ve
  // public tunnel (trycloudflare.com) adreslerinin hepsinde aynı şekilde çalışır.
  return "";
}

const API_URL = resolveApiUrl();

// Sayfa açılınca backend'i uyandır; Promise döner — hazır olana kadar beklenebilir.
export async function warmupBackend() {
  for (let i = 0; i < 5; i++) {
    try {
      const res = await fetch(`${API_URL}/api/health`, { signal: AbortSignal.timeout(12000) });
      if (res.ok) return true;
    } catch (_) {}
    await new Promise((r) => setTimeout(r, 3000));
  }
  return false;
}

async function _post(path, body) {
  let response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error("Sunucuya bağlanılamadı. Backend'in çalıştığından emin olun.");
  }

  let data;
  try {
    data = await response.json();
  } catch {
    throw new Error("Sunucudan geçersiz yanıt alındı.");
  }

  if (!response.ok) {
    throw new Error(data?.error || "Bir hata oluştu.");
  }

  return data;
}

export async function analyzeImage({ imageBase64, mediaType, form, reportBase64, reportMediaType }) {
  return _post("/api/analyze", {
    image_base64: imageBase64,
    media_type: mediaType,
    form,
    ...(reportBase64 && { report_base64: reportBase64, report_media_type: reportMediaType }),
  });
}

export async function sendChatMessage({ conversationHistory, skinAnalysis }) {
  return _post("/api/chat", {
    conversation_history: conversationHistory,
    skin_analysis: skinAnalysis,
  });
}

export async function compareProducts({ products, skinAnalysis }) {
  return _post("/api/compare", {
    products,
    skin_analysis: skinAnalysis,
  });
}
