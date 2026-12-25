import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Vite dev sunucusu 5173 portunda çalışır (backend CORS bununla uyumlu).
// /api isteklerini backend'e (Flask, 5000) yönlendir. Tek origin sayesinde
// hem yerel ağda hem de public tunnel arkasında frontend+backend tek adresten çalışır.
const apiProxy = { "/api": "http://localhost:5000" };

export default defineConfig({
  plugins: [react()],
  optimizeDeps: {
    // transformers.js kendi WASM/Worker yönetimini yapar; Vite'ın ön-bundle etmesini engelle
    exclude: ["@huggingface/transformers"],
  },
  server: {
    port: 5173,
    host: true, // 0.0.0.0 → aynı WiFi'daki telefonlar da erişebilir
    proxy: apiProxy,
  },
  preview: {
    host: true,
    proxy: apiProxy,
    // Cloudflare/ngrok gibi tünel adreslerinden gelen isteklere izin ver.
    allowedHosts: true,
  },
});
