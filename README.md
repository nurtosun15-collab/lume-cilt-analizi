# 💄 Cilt Tonu Analizi & Makyaj/Bakım Öneri Sistemi

Kullanıcının yüz fotoğrafını yükleyip cilt tonunu analiz eden ve buna uygun
**makyaj** + **cilt bakım** önerileri üreten bir demo web uygulaması.

Analiz motoru olarak **Claude API (Vision)** kullanılır. Fotoğraf ve form verisi
backend (Flask) üzerinden Claude'a gönderilir; Claude yapılandırılmış JSON döner,
frontend bunu kartlar halinde gösterir.

> Bu bir okul/demo projesidir. Kullanıcı veritabanı, kimlik doğrulama ve üretim
> ölçeği **gerekmez**. Odak: temiz çalışan demo + profesyonel görünüm.

---

## 🏗️ Mimari

```
React (Vite + Tailwind)  ──POST /api/analyze──►  Flask Backend  ──►  Claude Haiku (Vision)
        ▲                  (foto base64 + form)   (API key gizli)         │
        └──────────────────  yapılandırılmış JSON  ◄────────────────────┘
```

**API key asla frontend'e konmaz.** Sadece backend'in `.env` dosyasında durur.

---

## 📁 Klasör Yapısı

```
makeup-advisor/
├── backend/          # Flask API
│   ├── app.py            # route'lar + doğrulama
│   ├── claude_client.py  # Claude çağrısı + JSON parse
│   ├── prompts.py        # SYSTEM_PROMPT + form->metin
│   ├── requirements.txt
│   └── .env.example
└── frontend/         # React + Vite + Tailwind
    ├── src/
    │   ├── App.jsx
    │   ├── api.js
    │   └── components/ (UploadForm, ResultView, Loader)
    └── .env.example
```

---

## 🔑 API Key Alma

1. https://console.anthropic.com adresine git.
2. **API Keys** bölümünden yeni bir anahtar oluştur.
3. Anahtarı backend'in `.env` dosyasına yapıştır (aşağıya bak).

---

## ⚙️ Kurulum & Çalıştırma

Uygulamayı çalıştırmak için **iki terminal** gerekir: biri backend, biri frontend.

### 1) Backend (Flask)

```bash
cd backend

# Sanal ortam oluştur ve etkinleştir
python -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate

# Bağımlılıkları yükle
pip install -r requirements.txt

# .env oluştur ve API key'ini gir
cp .env.example .env
#  -> .env içindeki ANTHROPIC_API_KEY satırını kendi anahtarınla doldur

# Sunucuyu başlat (http://localhost:5000)
python app.py
```

> Alternatif başlatma:
> `flask --app app run --port 5000`

### 2) Frontend (React + Vite)

Yeni bir terminal aç:

```bash
cd frontend

# Bağımlılıkları yükle
npm install

# .env oluştur (varsayılan değer çoğu durumda yeterli)
cp .env.example .env
#  -> VITE_API_URL=http://localhost:5000

# Dev sunucusunu başlat (http://localhost:5173)
npm run dev
```

Tarayıcıda **http://localhost:5173** adresini aç. 🎉

---

## 🔌 API Sözleşmesi

### `POST /api/analyze`

İstek gövdesi:

```json
{
  "image_base64": "....",
  "media_type": "image/jpeg",
  "form": {
    "cilt_tipi": "kuru | yagli | karma | normal | bilmiyorum",
    "hassasiyet": "serbest metin",
    "yas_araligi": "18_alti | 18_25 | 26_35 | 35_arti | ''",
    "cilt_sorunlari": ["akne", "kizariklik"]
  }
}
```

Başarılı yanıt (`200`): Claude analiz JSON'u (cilt_analizi, makyaj_onerileri,
cilt_bakim, tahmin_edilen_alanlar, uyari).

Hata kodları:

| Kod | Anlamı |
|-----|--------|
| 400 | Eksik/geçersiz fotoğraf |
| 413 | Fotoğraf çok büyük (>5MB) |
| 502 | Claude geçerli JSON döndürmedi |
| 500 | Beklenmeyen sunucu hatası |

### `GET /api/health`

```json
{ "status": "ok" }
```

---

## 📝 Notlar / Varsayımlar

- **Cilt tonu** fotoğraftan okunur; **cilt tipi** (yağlı/kuru/karma) güvenilir
  okunamadığı için kullanıcıdan formla istenir.
- Her form alanında "**Bilmiyorum / Claude tahmin etsin**" seçeneği vardır.
  Kullanıcı bilgi vermezse Claude tahmin eder ve sonuçta `tahmini` rozeti gösterilir.
- Model: `claude-haiku-4-5-20251001` (Vision destekli, hızlı, ucuz).
- CORS yalnızca `http://localhost:5173` (Vite dev) için açıktır.
- Tıbbi teşhis amacı taşımaz; ciddi cilt sorunlarında dermatoloğa danışılması önerilir.

---

## 🚀 İleride Eklenebilecekler (demo için gereksiz)

- Kullanıcı geçmişi / hesap sistemi
- Önerilen ürünleri gerçek e-ticaret linklerine bağlama
- Çoklu fotoğraf / farklı ışık koşulları
- Sonuç PDF raporu indirme
