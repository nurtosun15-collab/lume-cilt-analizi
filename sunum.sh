#!/usr/bin/env bash
#
# sunum.sh — Tek komutla sunum kurulumu.
#   ./sunum.sh        → yerel ağ modu (herkes AYNI WiFi'da olmalı)
#   ./sunum.sh net    → public tunnel modu (Cloudflare; herkes KENDİ internetinden girer)
#
# Ne yapar:
#   1. Backend'i (Flask, :5000) başlatır.
#   2. Frontend'i production build alıp hızlı modda (:4173) yayınlar.
#   3. "net" modunda Cloudflare tüneli açar → https://xxxx.trycloudflare.com adresi verir.
#      Bu adrese herkes kendi mobil verisinden/internetinden girebilir, senin ağına
#      bağlanmasına gerek yoktur.
#   4. Telefondan okutman için adresi ve QR kodu terminale basar.
#   5. Ctrl+C ile hepsini düzgünce kapatır.
#
# Frontend backend'i otomatik bulduğu için (api.js + /api proxy), IP'yi hiçbir yere
# elle yazman gerekmez. Sadece bu script'i çalıştır.

set -e
cd "$(dirname "$0")"
ROOT="$(pwd)"
PORT_FRONT=4173
PORT_BACK=5000
MODE="${1:-lan}"   # "net" → Cloudflare tunnel; aksi halde yerel ağ

# --- Renkler ---
B="\033[1m"; G="\033[1;32m"; Y="\033[1;33m"; C="\033[1;36m"; R="\033[0m"

# --- 1) Yerel IP'yi bul ---
IP=$(ipconfig getifaddr en0 2>/dev/null || ipconfig getifaddr en1 2>/dev/null || true)
if [ -z "$IP" ]; then
  IP=$(ifconfig 2>/dev/null | awk '/inet / && $2 != "127.0.0.1" {print $2; exit}')
fi
if [ -z "$IP" ]; then
  echo -e "${Y}Uyarı:${R} Yerel IP bulunamadı. WiFi/hotspot bağlı mı? localhost ile devam ediliyor."
  IP="localhost"
fi

FRONT_URL="http://${IP}:${PORT_FRONT}"

# --- Kapatma: arka plandaki süreçleri öldür ---
BACK_PID=""; FRONT_PID=""; TUNNEL_PID=""
cleanup() {
  echo -e "\n${Y}Kapatılıyor...${R}"
  [ -n "$TUNNEL_PID" ] && kill "$TUNNEL_PID" 2>/dev/null || true
  [ -n "$FRONT_PID" ]  && kill "$FRONT_PID"  2>/dev/null || true
  [ -n "$BACK_PID" ]   && kill "$BACK_PID"   2>/dev/null || true
  exit 0
}
trap cleanup INT TERM

echo -e "${B}== Sunum kurulumu başlıyor ==${R}\n"

# --- 2) Backend ---
echo -e "${C}1/3${R} Backend başlatılıyor (port ${PORT_BACK})..."
cd "$ROOT/backend"
# venv python'u doğrudan kullan (activate gerekmez)
PYTHON="$ROOT/backend/venv/bin/python"
[ -x "$PYTHON" ] || PYTHON="python3"
"$PYTHON" app.py > "$ROOT/backend.log" 2>&1 &
BACK_PID=$!

# --- 3) Frontend: production build (hız için) ---
echo -e "${C}2/3${R} Frontend derleniyor (production build — hız için)..."
cd "$ROOT/frontend"
npm run build > "$ROOT/frontend-build.log" 2>&1

echo -e "${C}3/3${R} Frontend yayınlanıyor (port ${PORT_FRONT})..."
npm run preview -- --host --port "$PORT_FRONT" > "$ROOT/frontend.log" 2>&1 &
FRONT_PID=$!

# Sunucuların ayağa kalkması için kısa bekleme
sleep 3

# --- Backend gerçekten ayakta mı? ---
if ! curl -s "http://localhost:${PORT_BACK}/api/health" | grep -q "ok"; then
  echo -e "${Y}Uyarı:${R} Backend yanıt vermiyor. backend.log dosyasına bak."
fi

# --- 3.5) Public tunnel (sadece "net" modunda) ---
if [ "$MODE" = "net" ]; then
  if ! command -v cloudflared >/dev/null 2>&1; then
    echo -e "${Y}Uyarı:${R} cloudflared kurulu değil. 'brew install cloudflared' çalıştır."
  else
    echo -e "${C}+ ${R}Public tunnel açılıyor (Cloudflare)..."
    cloudflared tunnel --url "http://localhost:${PORT_FRONT}" \
      > "$ROOT/tunnel.log" 2>&1 &
    TUNNEL_PID=$!
    # trycloudflare.com adresi log'a düşene kadar bekle (en fazla ~20 sn)
    for i in $(seq 1 20); do
      TUNNEL_URL=$(grep -oE 'https://[a-z0-9-]+\.trycloudflare\.com' "$ROOT/tunnel.log" | head -1 || true)
      [ -n "$TUNNEL_URL" ] && break
      sleep 1
    done
    if [ -n "$TUNNEL_URL" ]; then
      FRONT_URL="$TUNNEL_URL"
    else
      echo -e "${Y}Uyarı:${R} Tunnel adresi alınamadı. tunnel.log dosyasına bak. Yerel ağ adresiyle devam."
    fi
  fi
fi

# --- 4) Adres + QR ---
echo ""
echo -e "${G}✓ Hazır!${R}"
echo -e "  Telefon (QR ya da elle):  ${B}${FRONT_URL}${R}"
echo -e "  Bu bilgisayar:            ${B}http://localhost:${PORT_FRONT}${R}"
echo ""
echo -e "${B}Telefonla okut:${R}"
"$PYTHON" - "$FRONT_URL" <<'PYQR'
import sys, qrcode
qr = qrcode.QRCode(border=1)
qr.add_data(sys.argv[1])
qr.make()
qr.print_ascii(invert=True)
PYQR

echo ""
if [ "$MODE" = "net" ] && [ -n "$TUNNEL_URL" ]; then
  echo -e "${G}Bu adrese herkes KENDİ internetinden girebilir — senin ağına bağlanmaları gerekmez.${R}"
else
  echo -e "${Y}Telefon ile bilgisayar AYNI WiFi'da (ya da telefonun hotspot'unda) olmalı.${R}"
  echo -e "İnternete bağlanmadan herkesin erişmesi için: ${B}./sunum.sh net${R}"
fi
echo -e "Durdurmak için ${B}Ctrl+C${R}."
echo ""

# Süreçler kapanana kadar bekle
wait
