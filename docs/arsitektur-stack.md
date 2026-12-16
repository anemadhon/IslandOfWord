# Arsitektur & Tech Stack: Pulau Kata (Next.js + Rust)

Dokumen ini merancang arsitektur teknis aplikasi **Pulau Kata** menggunakan **Next.js (TypeScript)** di sisi frontend dan **Rust** di sisi backend, dengan target lintas perangkat sejak awal: **Mobile First → Tablet → Android TV**.

Referensi terkait: [konsep-aplikasi.md](./konsep-aplikasi.md), [kurikulum.md](./kurikulum.md), [user-flow.md](./user-flow.md), dan [maskot.md](./maskot.md).

---

## 1. Ringkasan Tech Stack

| Layer | Pilihan Teknologi | Alasan Utama |
| :--- | :--- | :--- |
| **Frontend Web & App** | **Next.js (App Router) + TypeScript + Tailwind CSS** | Komponen responsif *mobile-first*, animasi halus, PWA *offline-first*, dan mudah dibungkus ke Android/Android TV. |
| **Animasi & Canvas** | **Framer Motion / SVG + HTML5 Canvas** | Animasi lembut untuk Tutu & pulau, serta *tracing* huruf (*Jejak Ajaib*) yang mulus di sentuhan jari maupun pointer. |
| **Audio Engine** | **Howler.js / Web Audio API + Pre-recorded Voice (ID)** | Latensi rendah untuk efek bunyi fonik/suku kata & narasi Bahasa Indonesia (dengan fallback Web Speech saat dev). |
| **Distribusi Mobile & TV** | **PWA + Capacitor / Trusted Web Activity (TWA)** | Satu basis kode Next.js untuk Web, Android Phone/Tablet, dan **Android TV** (dengan Leanback launcher & D-Pad). |
| **Backend API** | **Rust (`axum` + `tokio` + `serde`)** | Super cepat, hemat memori, *type-safe*, cocok untuk *adaptive learning engine* dan sinkronisasi progres multi-perangkat. |
| **Database** | **PostgreSQL (`sqlx`)** *(atau SQLite untuk mode lokal/dev)* | Query *compile-time checked*, struktur relasional rapi untuk profil anak, riwayat latihan, dan analitik orang tua. |
| **Offline Storage (Client)** | **IndexedDB (Dexie/idb) + Service Worker Cache** | Materi Pulau, audio, dan progres tetap berjalan penuh tanpa internet, lalu sinkron otomatis saat online. |
| **Desain & Aset Vektor** | **FigCraft (`.figcraft`) → SVG / PNG export** | Aset pulau, ikon, dan ekspresi Tutu diekspor bersih via `figcraft-cli export` langsung ke `apps/web/public/assets/`. |

---

## 2. Struktur Monorepo yang Direkomendasikan

```text
Learn/
├── design/                       # Sumber desain native FigCraft
│   ├── pulau-kata.figcraft       # Peta pulau (Mobile, Tablet, Android TV)
│   └── tutu-mascot.figcraft      # Character sheet & 5 ekspresi Tutu
├── packages/
│   └── curriculum/               # Konten & skema JSON versi kurikulum (shared)
│       ├── schema.json
│       ├── pulau-1.json
│       ├── pulau-2.json
│       └── stories/
├── apps/
│   └── web/                      # Next.js (App Router, Mobile-First + Tablet + Android TV)
│       ├── src/
│       │   ├── app/              # Routing: /, /play/[lessonId], /pulauku, /story, /parent
│       │   ├── components/
│       │   │   ├── island/       # SVG Pulau, Jembatan, Node Bab, Awan, Matahari
│       │   │   ├── mascot/       # Komponen Tutu (5 state ekspresi + animasi)
│       │   │   ├── games/        # TracingCanvas, BubblePop, WordBuilder, DiscoveryCard
│       │   │   └── tv/           # FocusManager (D-Pad), TVSafeArea, RemoteLegend
│       │   ├── hooks/            # useSpatialNav, useAudio, useOfflineSync, useScreenTime
│       │   └── lib/              # API client, IndexedDB store
│       └── public/assets/        # Hasil ekspor SVG/PNG dari FigCraft + audio MP3/OGG
└── services/
    └── api/                      # Rust Backend (Axum + Tokio + SQLx)
        ├── Cargo.toml
        ├── migrations/           # SQLx migrations
        └── src/
            ├── main.rs
            ├── config.rs
            ├── routes/           # profiles, curriculum, sessions, stickers, parent
            ├── domain/           # adaptive_engine.rs (spaced repetition & mastery)
            └── db/               # Repository queries
```

---

## 3. Strategi Responsif Lintas Perangkat (Mobile → Tablet → Android TV)

Satu aplikasi Next.js beradaptasi melalui *breakpoint* dan deteksi mode input (`touch` vs `dpad`):

| Dimensi | Mobile First (`< 768px`) | Tablet (`768px – 1279px`) | Android TV (`>= 1280px` / TV Mode) |
| :--- | :--- | :--- | :--- |
| **Layout Pulau** | 1 pulau vertikal penuh + switcher Pulau 1/2 | Panorama 2 pulau + jembatan kayu | Panorama 3 pulau sekaligus (16:9 vista) |
| **Safe Area** | `env(safe-area-inset-*)` notch/gesture bar | Padding nyaman di tepi layar | **5% Overscan Safe Area** (`padding: 54px 96px` pada 1080p) |
| **Input Utama** | Sentuh jari (Tap + Drag) | Sentuh dua tangan (Tap + Drag) | **D-Pad Remote** (`Arrow*`, `Enter/OK`, `Back`) |
| **Interaksi Game di TV** | *Tracing* jari & *drag* balok | *Tracing* jari & *drag* balok | Mode ramah remote: pilih balok/gelembung dengan `◀ ▶` + `OK`, *tracing* otomatis jadi mode **Tebak Bentuk / Ikuti Jalur** agar tetap seru tanpa layar sentuh |
| **Tipografi & Fokus** | Tombol ≥ 48px | Tombol ≥ 56px | Font ≥ 22px, **Focus Ring putih + aura kuning** + kartu aksi `OK MAIN` |

---

## 4. Desain Backend Rust (`services/api`)

### Modul Inti
1. **`profiles`** — Multi-profil anak per akun keluarga (nama panggilan, avatar, rentang usia, Pulau aktif, batas waktu layar).
2. **`curriculum`** — Menyajikan paket Pulau, Bab, kata *decodable*, fakta *"Sekalian Belajar"*, buku cerita, dan manifest versi untuk unduhan *offline*.
3. **`sessions` & `adaptive_engine`** — Menerima log aktivitas tiap sesi dan menghitung skor penguasaan (*mastery*) per huruf/suku kata:
   * Menyimpan metrik per simbol (misalnya `b`, `d`, `su`, `sa`): jumlah benar, salah, dan waktu respons.
   * Mengklasifikasikan simbol ke **`mastered`** (Sudah Lancar) vs **`needs_practice`** (Perlu Latihan) untuk ditampilkan di *Parent Zone* dan disisipkan sebagai review pemanasan otomatis (rasio 70% baru : 30% review).
4. **`stickers`** — Koleksi stiker yang terbuka dan koordinat posisi stiker anak di kanvas **Pulauku**.
5. **`parent`** — Laporan progres anak, rekomendasi **Tips Aktivitas Offline di Rumah** sesuai bab terakhir, dan pengaturan *Screen-Time*.

### Kontrak API Utama (MVP)

```text
GET  /api/v1/health
GET  /api/v1/curriculum/manifest               # Versi & daftar paket Pulau untuk cache offline
GET  /api/v1/curriculum/islands/:island_id     # Detail Bab, kosakata, fakta, dan stiker

POST /api/v1/profiles                          # Buat profil anak + hasil Tebak Cepat
GET  /api/v1/profiles/:child_id                # Ambil profil, progres, dan pengaturan screen-time
PUT  /api/v1/profiles/:child_id/settings       # Update level awal & batas waktu layar (Parent Zone)

POST /api/v1/profiles/:child_id/sessions       # Kirim hasil 1 sesi (bintang, pola benar/salah)
GET  /api/v1/profiles/:child_id/parent-report  # Ringkasan Lancar vs Perlu Latihan + Tips Offline

GET  /api/v1/profiles/:child_id/pulauku        # Ambil stiker terbuka & posisi dekorasi pulau
PUT  /api/v1/profiles/:child_id/pulauku        # Simpan tata letak stiker di Pulauku
```

---

## 5. Sinkronisasi Offline-First

Karena keluarga Indonesia sering menggunakan aplikasi saat perjalanan atau sinyal tidak stabil:
1. Saat membuka Pulau pertama kali, Next.js mengunduh **paket JSON + audio Pulau** ke *Cache Storage* & *IndexedDB*.
2. Semua hasil sesi bermain disimpan lebih dulu secara lokal di *IndexedDB* (respons instan tanpa *loading spinner*).
3. *Background sync* mengirim antrean event sesi (`POST /sessions`) ke API Rust saat perangkat kembali online (*idempotent* berbasis `session_uuid`).

---

## 6. Rencana Implementasi Bertahap (Next.js + Rust)

### Sprint 1 — Fondasi Monorepo & MVP Core
- [ ] Inisialisasi `apps/web` (Next.js App Router + Tailwind + komponen **Tutu** & visual **Pulau** sesuai FigCraft).
- [ ] Inisialisasi `services/api` (Rust Axum + SQLx + migrasi tabel `profiles`, `lesson_progress`, `symbol_mastery`, `pulauku_stickers`).
- [ ] Pindahkan data `kurikulum.md` ke `packages/curriculum/` sebagai JSON tervalidasi.
- [ ] Implementasi penuh **Mobile First → Tablet → Android TV (D-Pad Focus)** untuk Beranda Peta Pulau & Bab `1.1–2.2`.

### Sprint 2 — Retensi, Cerita & Parent Zone
- [ ] Integrasi **Pulauku (Sticker Sandbox)** & **Buku Cerita Interaktif** tersinkron dengan Rust API.
- [ ] Aktifkan **Adaptive Engine** di Rust untuk laporan *Sudah Lancar vs Perlu Latihan*.
- [ ] Implementasi **Screen-Time Timer** + layar *Gentle Exit* Tutu tidur.
- [ ] Mode *Offline* (PWA Service Worker + IndexedDB sync).

### Sprint 3 — Packaging Android & Android TV + Audio Studio
- [ ] Ganti TTS browser dengan rekaman *voice-over* manusia Bahasa Indonesia yang hangat.
- [ ] Packaging Android & Android TV (Capacitor / TWA + Leanback manifest + uji remote D-Pad).
- [ ] Tambah Pulau 3 & Pulau 4 sesuai [kurikulum.md](file:///Users/macbook/madhon/rnd/Learn/kurikulum.md).
