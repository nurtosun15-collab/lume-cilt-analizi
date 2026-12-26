# TenLab · Cilt Tonu & Renk Analizi

Kullanıcının yüz fotoğrafını yükleyip cilt tonunu ve mevsimsel renk tipini analiz eden; buna uygun **makyaj** ve **cilt bakım** önerileri sunan bir web uygulaması.

Analiz motoru olarak **Groq API** (Qwen3, Llama4) kullanılır. Fotoğraf ve form verisi backend (Flask) üzerinden modele gönderilir; model yapılandırılmış JSON döner, frontend bunu kartlar halinde gösterir.

> Bitirme projesidir. Tıbbi teşhis amacı taşımaz.

---

## Mimari

```
React (Vite + Tailwind)  ──POST /api/analyze──►  Flask Backend  ──►  Groq API (Qwen3 / Llama4)
        ▲                  (foto base64 + form)   (API key gizli)         │
        └──────────────────  yapılandırılmış JSON  ◄────────────────────┘
```

**API key asla frontend'e konmaz.** Sadece backend'in `.env` dosyasında durur.

---

## Klasör Yapısı

```
tenlab/
├── backend/           # Flask API
│   ├── app.py             # route'lar + doğrulama
│   ├── claude_client.py   # Groq çağrısı + JSON parse + retry/cache
│   ├── prompts.py         # sistem promptları
│   ├── requirements.txt
│   ├── Procfile           # Render (Gunicorn)
│   └── .env.example
└── frontend/          # React + Vite + Tailwind
    ├── src/
    │   ├── App.jsx
    │   ├── api.js
    │   ├── components/
    │   ├── pages/
    │   └── data/products.json
    └── vercel.json        # SPA rewrites
```

---

## API Key Alma

1. https://console.groq.com adresine git.
2. **API Keys** bölümünden ücretsiz bir anahtar oluştur.
3. Anahtarı backend'in `.env` dosyasına yapıştır.

---

## Kurulum & Çalıştırma

Uygulamayı çalıştırmak için **iki terminal** gerekir: biri backend, biri frontend.

### 1) Backend (Flask)

```bash
cd backend
python -m venv venv
source venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
# .env içindeki GROQ_API_KEY satırını kendi anahtarınla doldur
python app.py
```

### 2) Frontend (React + Vite)

```bash
cd frontend
npm install
npm run dev
```

Tarayıcıda **http://localhost:5173** aç.

---

## Deployment

- **Backend**: Render.com (Gunicorn, `--workers 2 --threads 4`)
- **Frontend**: Vercel (Vite build, SPA rewrites)

---

## Özellikler

- Cilt tonu analizi (sıcak/soğuk/nötr)
- Mevsimsel renk tipi belirleme (Bahar/Yaz/Sonbahar/Kış)
- Kişiselleştirilmiş makyaj ve cilt bakım önerileri
- Ürün karşılaştırma sayfası (164 ürün)
- Sanal prova: kıyafet, makyaj ve saç rengi modları (MediaPipe)
- Mevsimsel saç rengi önerileri
