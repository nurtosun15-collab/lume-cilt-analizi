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

  if (response.status === 429) {
    throw new Error(data?.error || "Günlük analiz limitinize ulaştınız. Lütfen yarın tekrar deneyin.");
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

/**
 * Renk yorumunu SSE akışıyla alır.
 * onChunk(text): her metin parçasında çağrılır
 * Dönen promise, akış bitince resolve olur; hata varsa reject eder.
 */
export async function analyzeColorMatchStream(
  { productType, productName, colorName, colorHex, skinSummary },
  onChunk,
  signal,
) {
  const params = new URLSearchParams({
    product_type: productType || "ürün",
    product_name: productName || "",
    color_name: colorName || "",
    color_hex: colorHex || "",
    skin_summary: skinSummary || "",
  });

  const response = await fetch(`${API_URL}/api/analyze-color-stream?${params}`, {
    signal: signal ?? AbortSignal.timeout(60000),
  });

  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new Error(data?.error || "Yorum alınamadı.");
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";

    for (const line of lines) {
      if (!line.startsWith("data: ")) continue;
      const raw = line.slice(6).trim();
      if (raw === "[DONE]") return;
      try {
        const parsed = JSON.parse(raw);
        if (parsed.error) throw new Error(parsed.error);
        if (parsed.text) onChunk(parsed.text);
      } catch (e) {
        if (e.message && !e.message.startsWith("Unexpected")) throw e;
      }
    }
  }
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

/** segformer_b2_clothes ile kıyafet-only segmentasyon. Hata varsa null döner. */
export async function segmentClothes(imageBase64) {
  try {
    const response = await fetch(`${API_URL}/api/segment-clothes`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ image_base64: imageBase64 }),
      signal: AbortSignal.timeout(35000),
    });
    if (!response.ok) return null;
    const data = await response.json();
    if (!data.image_base64) return null;
    return `data:${data.media_type};base64,${data.image_base64}`;
  } catch {
    return null;
  }
}

/**
 * IDM-VTON gerçekçi prova — iş kuyruğu ile.
 * POST ile işi başlatır, 3sn'de bir status pollayarak sonucu bekler.
 * { result: dataUrl|null, errorType: string|null } döner.
 */
export async function realisticTryOn(personImageBase64, garmentImageBase64, onStage, garmentDescription) {
  onStage?.("Sıraya alındı…");

  // İşi başlat
  let startData;
  try {
    const res = await fetch(`${API_URL}/api/realistic-tryon`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        person_image_base64: personImageBase64,
        garment_image_base64: garmentImageBase64,
        garment_description: garmentDescription || "",
      }),
      signal: AbortSignal.timeout(30000),
    });
    if (!res.ok) {
      const d = await res.json().catch(() => ({}));
      return { result: null, errorType: d.error_type || "unavailable" };
    }
    startData = await res.json();
  } catch {
    return { result: null, errorType: "unavailable" };
  }

  const jobId = startData?.job_id;
  if (!jobId) return { result: null, errorType: "unavailable" };

  // 3sn'de bir pollayarak durumu sorgula (maks 70 × 3s = 210sn)
  const MAX_POLLS = 70;
  for (let i = 0; i < MAX_POLLS; i++) {
    await new Promise(r => setTimeout(r, 3000));
    let pollData;
    try {
      const res = await fetch(`${API_URL}/api/realistic-tryon/${jobId}`, {
        signal: AbortSignal.timeout(10000),
      });
      if (!res.ok) continue;
      pollData = await res.json();
    } catch { continue; }

    const { status } = pollData;
    if (status === "queued") {
      onStage?.("Sıraya alındı…");
    } else if (status === "processing") {
      const elapsed = i * 3;
      if (elapsed < 30) onStage?.("Hazırlanıyor…");
      else if (elapsed < 90) onStage?.("Tamamlanıyor… (1-3 dk)");
      else onStage?.("Son işlemler yapılıyor…");
    } else if (status === "done") {
      if (!pollData.image_base64) return { result: null, errorType: "unavailable" };
      return { result: `data:${pollData.media_type};base64,${pollData.image_base64}`, errorType: null };
    } else if (status === "error") {
      return { result: null, errorType: pollData.error_type || "unavailable" };
    }
  }

  return { result: null, errorType: "timeout" };
}
