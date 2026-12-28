import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

// Vite dev sunucusu 5173 portunda çalışır (backend CORS bununla uyumlu).
// /api isteklerini backend'e (Flask, 5000) yönlendir. Tek origin sayesinde
// hem yerel ağda hem de public tunnel arkasında frontend+backend tek adresten çalışır.
const apiProxy = { "/api": "http://localhost:5000" };

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: "autoUpdate",
      manifest: {
        name: "TenLab — Cilt Tonu Analizi",
        short_name: "TenLab",
        description: "Yapay zeka destekli cilt tonu analizi ve kişisel makyaj önerileri.",
        theme_color: "#c4556a",
        background_color: "#ffffff",
        display: "standalone",
        start_url: "/",
        lang: "tr",
        icons: [
          { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
          { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
          { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
      },
      workbox: {
        globPatterns: ["**/*.{js,css,html,svg}"],
        runtimeCaching: [
          {
            urlPattern: /^\/product_images\//,
            handler: "CacheFirst",
            options: {
              cacheName: "product-images",
              expiration: { maxEntries: 200, maxAgeSeconds: 7 * 24 * 60 * 60 },
            },
          },
        ],
        navigateFallback: "/index.html",
      },
    }),
  ],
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
