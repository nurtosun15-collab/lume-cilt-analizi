export function getFavorites() {
  try { return JSON.parse(localStorage.getItem("tenlab_favorites") || "[]"); } catch { return []; }
}

export function isFavorite(id) {
  return getFavorites().includes(id);
}

export function toggleFavorite(id) {
  const favs = getFavorites();
  const idx = favs.indexOf(id);
  if (idx >= 0) {
    favs.splice(idx, 1);
  } else {
    favs.push(id);
  }
  localStorage.setItem("tenlab_favorites", JSON.stringify(favs));
  return idx < 0; // true = added, false = removed
}

export function getLastAnalysis() {
  try { return JSON.parse(localStorage.getItem("skin_analysis") || "null"); } catch { return null; }
}

export function saveAnalysis(data) {
  try { localStorage.setItem("skin_analysis", JSON.stringify(data)); } catch {}
}
