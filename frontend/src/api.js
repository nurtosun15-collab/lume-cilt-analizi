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

// Sayfa açılınca backend'i uyandır — Render cold start 60 sn sürebilir.
export async function warmupBackend() {
  for (let i = 0; i < 20; i++) {
    try {
      const res = await fetch(`${API_URL}/api/health`, { signal: AbortSignal.timeout(10000) });
      if (res.ok) return true;
    } catch (_) {}
    await new Promise((r) => setTimeout(r, 3000));
  }
  return false;
}

async function _post(path, body) {
  let response;
  try {
    // /api/analyze için 85 sn timeout — Render free tier 90 sn'de keser
    const timeoutMs = path.includes("analyze") ? 85000 : 30000;
    response = await fetch(`${API_URL}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (err) {
    if (err.name === "TimeoutError" || err.name === "AbortError") {
      throw new Error("Analiz çok uzun sürdü. Lütfen tekrar deneyin.");
    }
    throw new Error("Sunucuya bağlanılamadı. Lütfen birkaç saniye bekleyip tekrar deneyin.");
  }

  let data;
  try {
    data = await response.json();
  } catch (err) {
    if (err.name === "TimeoutError" || err.name === "AbortError") {
      throw new Error("Analiz çok uzun sürdü. Lütfen tekrar deneyin.");
    }
    throw new Error(`Sunucudan geçersiz yanıt alındı (HTTP ${response.status}). Lütfen tekrar deneyin.`);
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

export async function fetchProductImage(url) {
  const response = await fetch(
    `${API_URL}/api/fetch-product-image?url=${encodeURIComponent(url)}`,
    { signal: AbortSignal.timeout(20000) }
  );
  const data = await response.json();
  if (!response.ok) throw new Error(data?.error || "Görsel getirilemedi.");
  return data; // { image_base64, media_type }
}

export async function analyzeColorMatch({
  productType,
  productName,
  colorName,
  colorHex,
  skinSummary,
}) {
  return _post("/api/analyze-color", {
    product_type: productType || "ürün",
    product_name: productName || "",
    color_name: colorName || "",
    color_hex: colorHex || "",
    skin_summary: skinSummary || "",
  });
}

export async function analyzeProductMatch({
  productImageBase64,
  productMediaType,
  userPhotoBase64,
  userPhotoMediaType,
  skinAnalysis,
  selectedColorName,
  selectedColorHex,
}) {
  return _post("/api/tryon", {
    product_image_base64: productImageBase64,
    product_media_type: productMediaType,
    user_photo_base64: userPhotoBase64 || null,
    user_photo_media_type: userPhotoMediaType || null,
    skin_analysis: skinAnalysis,
    selected_color_name: selectedColorName || null,
    selected_color_hex: selectedColorHex || null,
  });
}
