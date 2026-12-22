# IslandOfWord (Pulau Kata) 🏝️🐢

**IslandOfWord (Pulau Kata)** adalah aplikasi edukasi membaca untuk anak usia pra-sekolah hingga awal SD (**3–7 tahun**) dengan pendekatan *play-based learning* (belajar sambil bermain), *audio-first*, dan ramah anak.

Anak berpetualang menjelajahi kepulauan penuh warna bersama **Tutu** (anak kura-kura pulau) untuk mengenal bunyi huruf, merakit suku kata, membaca buku cerita interaktif, sekaligus belajar pengetahuan umum (*"Sekalian Belajar"*) dan menghias pulaunya sendiri.

---

## Fitur Utama

* **Kurikulum Bertahap 4 Pulau (Metode Fonik + Suku Kata *Decodable*):**
  * **Pulau 1 (3–4 Thn):** Bunyi & Huruf (`a i u e o`, konsonan bertahap dengan pemisahan huruf mirip seperti `b`/`d`).
  * **Pulau 2 (4–5 Thn):** Suku Kata Terbuka (`sa-si-su`, `bo-la`, `ku-da`, hingga 3 suku kata).
  * **Pulau 3 (5–6 Thn):** Akhiran konsonan (`KVK`), digraf (`ng, ny, sy, kh`), diftong (`ai, au, oi`), dan variasi bunyi `e`.
  * **Pulau 4 (6–7 Thn):** Kalimat pendek, tanda baca (`.`, `?`, `!`), dan buku cerita berjenjang.
* **Maskot Resmi — Tutu (Anak Kura-Kura Pulau):**
  * Sabar, hangat, dan suportif (*"Tidak apa-apa pelan-pelan, yang penting terus melangkah!"*).
  * Memiliki 5 ekspresi standar: *Menyapa*, *Menyimak*, *Menyemangati Lembut*, *Sorak Selebrasi*, dan *Mode Tidur (Gentle Exit)*.
* **Desain Lintas Perangkat (Mobile First → Tablet → Android TV):**
  * **Mobile First (`390×844`):** Navigasi jempol, 1 pulau vertikal penuh.
  * **Tablet (`1024×768`):** Panorama 2 pulau dihubungkan jembatan kayu.
  * **Android TV (`1920×1080`):** 10-foot UI dengan *5% overscan safe area*, *D-Pad focus ring*, navigasi remote (`◀ ▶ OK Back`), dan tipografi besar.
* **Parent Zone & Keamanan Anak:**
  * *Parental Gate*, laporan *Sudah Lancar vs Perlu Latihan* dari *Adaptive Engine*, tips aktivitas *offline* di rumah, dan *Screen-Time Gentle Exit* anti-tantrum.

---

## Tech Stack

| Layer | Teknologi |
| :--- | :--- |
| **Frontend** | **Next.js (App Router)**, React 19, TypeScript, Tailwind CSS |
| **Backend API** | **Rust** (`axum`, `tokio`, `serde`, `tower-http`) + *Adaptive Mastery Engine* |
| **Shared Curriculum** | Terstruktur dalam JSON (`packages/curriculum/`) siap sinkron *offline-first* |
| **Desain UI & Maskot** | **FigCraft** native (`.figcraft`) dengan layer vektor editable |
| **Prototipe Cepat** | Web interaktif HTML/CSS/JS murni (`prototype/`) dengan Web Speech ID & Canvas *Tracing* |

---

## Struktur Proyek

```text
IslandOfWord/
├── README.md                        # Penjelasan proyek (dokumen ini)
├── docs/                            # Dokumentasi produk, kurikulum & teknis
│   ├── konsep-aplikasi.md           # Visi, konsep besar, UX/UI & roadmap MVP
│   ├── kurikulum.md                 # Kurikulum detail 4 Pulau + 100% decodable words
│   ├── user-flow.md                 # Alur layar (Onboarding, Mini-Game, Cerita, Parent Zone)
│   ├── maskot.md                    # Panduan karakter Tutu, palet warna & 5 ekspresi
│   └── arsitektur-stack.md          # Blueprint teknis Next.js + Rust & Android TV
├── design/                          # File desain native FigCraft
│   ├── pulau-kata.figcraft          # Peta Pulau (Mobile First, Tablet, Android TV)
│   └── tutu-mascot.figcraft         # Character sheet & 5 ekspresi Tutu
├── packages/
│   └── curriculum/                  # Data kurikulum JSON terstruktur (Pulau 1 & 2)
├── apps/
│   └── web/                         # Frontend Next.js (Mobile, Tablet & Android TV D-Pad) + Dockerfile & docker-compose
├── services/
│   └── api/                         # Backend Rust Axum (Repository Pattern + Adaptive Mastery Engine) + Dockerfile & docker-compose
└── prototype/                       # Prototipe MVP interaktif (tanpa build step)
```

---

## Cara Menjalankan Secara Lokal

### 1. Menjalankan Backend Rust (`services/api`)
```bash
cd services/api
PORT=4000 cargo run
# Berjalan di http://127.0.0.1:4000 (mendukung dynamic $PORT, SIGINT/SIGTERM, STORAGE_BACKEND=json|memory)
# Cek health & ready:
#   curl http://127.0.0.1:4000/api/v1/health
#   curl http://127.0.0.1:4000/ready
```
Menjalankan unit & integration test (*Adaptive Mastery Engine*, *Repository Pattern*, & API):
```bash
cd services/api
cargo test
```

### 1b. Menjalankan Mandiri via Docker Compose *(Opsional / Produksi)*
- **API (`services/api`)**: `cd services/api && docker compose up --build` *(tambahkan `--profile postgres` untuk PostgreSQL lokal di port `5433`)*
- **Web (`apps/web`)**: `cd apps/web && docker compose up --build`

### 2. Menjalankan Shared Platform Services *(Opsional tapi Direkomendasikan)*
```bash
# Shared Identity Service (Profil Anak lintas app & TV QR Pairing, port 8786)
cd ../edtech-identity-service
PORT=8786 PAIR_BASE_URL="http://localhost:3000/pair" go run ./cmd/server

# Shared Audio Service (Neural TTS kalimat panduan, fakta & buku cerita, port 8788)
cd ../edtech-audio-service
.venv/bin/uvicorn app.main:app --host 0.0.0.0 --port 8788
```
*(Jika tidak dijalankan, profil otomatis fallback ke penyimpanan lokal `services/api`, klip fonik `.m4a` tetap aktif, dan kalimat fallback ke Web Speech API browser.)*

### 3. Menjalankan Frontend Next.js (`apps/web`)
```bash
cd apps/web
npm install
npm run dev
# Buka http://localhost:3000 (rewrite otomatis /api/v1/tts -> :8788, /api/v1/auth/device/* -> :8786, & /api/v1/* -> :4000)
# Halaman pairing TV orang tua: http://localhost:3000/pair
# Gunakan tombol Panah Kiri/Kanan + Enter untuk uji navigasi D-Pad Android TV
```

### 4. Menjalankan Prototipe Interaktif MVP (`prototype/`)
```bash
python3 -m http.server 4173 --directory prototype
# Buka http://localhost:4173
```

### 5. Membuka Desain Vektor di FigCraft
Buka langsung file berikut menggunakan **FigCraft.app**:
* `design/pulau-kata.figcraft`
* `design/tutu-mascot.figcraft`

---

## Dokumentasi Lengkap

* [Konsep Aplikasi](docs/konsep-aplikasi.md)
* [Rancangan Kurikulum 4 Pulau](docs/kurikulum.md)
* [User Flow & Inventaris Layar](docs/user-flow.md)
* [Panduan Maskot Tutu](docs/maskot.md)
* [Arsitektur & Tech Stack (Next.js + Rust)](docs/arsitektur-stack.md)
