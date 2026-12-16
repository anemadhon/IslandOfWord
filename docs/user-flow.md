# User Flow & Arsitektur Layar: Aplikasi Edukasi Membaca Anak (Usia 3–7 Tahun)

Dokumen ini merinci alur pengguna (*user flow*), interaksi ramah anak, dan sketsa tata letak layar sebagai lanjutan dari [konsep-aplikasi.md](./konsep-aplikasi.md) dan [kurikulum.md](./kurikulum.md).

---

## 1. Prinsip Navigasi & Orientasi

* **Orientasi Utama:** **Landscape (Mendatar)** — ideal untuk peta pulau horizontal, area *tracing* huruf, merakit balok suku kata, dan membaca buku cerita bergambar di ponsel maupun tablet.
* **Zero-Friction & Audio-First:** Anak usia 3 tahun harus bisa langsung bermain dengan 1 ketukan tanpa membaca teks menu; seluruh instruksi dipandu suara narator/maskot.
* **Fail-Safe Interaction:** Tidak ada tombol keluar yang mudah tersentuh tidak sengaja, tidak ada *dead end*, dan kesalahan selalu dibantu secara halus.

---

## 2. Peta Alur Utama (End-to-End)

```text
[Splash Screen]
      │
      ├── (Belum ada profil) ──→ [Onboarding Orang Tua] ──→ [Buat Profil Anak]
      │                                                           │
      │                                                           ▼
      │                                             [Pilih Level / Tebak Cepat 1 Menit]
      │                                                           │
      ├── (Lebih dari 1 profil) ─→ [Pilih Avatar Anak] ───────────┤
      │                                                           ▼
      └── (1 profil tersimpan) ─────────────────────────→ [Beranda: Peta Pulau]
                                                                  │
             ┌────────────────────┬───────────────────────┬───────┴──────────────┐
             ▼                    ▼                       ▼                      ▼
       [Main Bab Aktif]     [Pulauku (Stiker)]     [Rak Buku Cerita]      [Parental Gate]
             │                    │                       │                      │
             ▼                    ▼                       ▼                      ▼
     [Core Learning Loop]   [Dekorasi Bebas]      [Buku Interaktif]       [Parent Zone]
             │
             ▼
    [Perayaan & Stiker Baru] ──→ (Kembali ke Peta / Tempel di Pulauku)
```

---

## 3. Rincian Alur per Fitur

### Flow 1: Onboarding & Penempatan Awal (1–2 Menit)
*Dirancang ringkas agar anak bisa segera masuk ke permainan.*

1. **Layar Sambutan (Orang Tua):** 1 layar singkat yang menjelaskan fokus aplikasi (*belajar membaca sambil bermain, aman & bebas iklan*) + tombol **Mulai**.
2. **Buat Profil Anak:**
   * Pilih avatar karakter.
   * Masukkan nama panggilan (opsional).
   * Pilih rentang usia (`3–4`, `4–5`, `5–6`, `6–7`).
3. **Penentuan Titik Awal:**
   * **Opsi A — Ikuti Usia:** Langsung diarahkan ke Pulau rekomendasi.
   * **Opsi B — Tebak Cepat 1 Menit (Untuk Anak):** 3 tantangan cepat:
     1. Cek Pulau 1: *"Sentuh huruf `a`!"*
     2. Cek Pulau 2: *"Mana kata `bo-la`?"*
     3. Cek Pulau 3: *"Mana kata `ku-cing`?"*
     * Hasil menempatkan anak di Pulau yang sesuai (orang tua tetap dapat mengubahnya kapan saja di *Parent Zone*).
4. **Masuk Peta Pulau:** Disambut animasi dan suara maskot Kiko.

---

### Flow 2: Beranda / Peta Pulau (*Child Home*)
*Maksimal 4 titik interaksi utama di layar agar tidak membingungkan anak usia 3–4 tahun.*

```text
+-------------------------------------------------------------------+
| [Avatar Anak]         PULAU 2: SUKU KATA             [🔒 Ortu]    |
|                                                                   |
|     (✓ 2.1) -----> [ ⭐ 2.2 AKTIF + KIKO ] -----> (🔒 2.3)        |
|                        (berdenyut/glow)                           |
|                                                                   |
| [🏝️ Pulauku]                                       [📖 Cerita]    |
+-------------------------------------------------------------------+
```

* **Titik Bab Aktif (Tengah):** Berdenyut lembut dengan maskot berdiri di atasnya; **1 ketuk langsung masuk sesi belajar**.
* **Geser Horizontal:** Melihat bab yang sudah selesai (dapat diulang kapan saja) atau berpindah antar Pulau.
* **Avatar Anak (Kiri Atas):** Membuka layar ganti profil berbasis gambar besar (*"Siapa yang mau main hari ini?"*).
* **Pulauku (Kiri Bawah):** Masuk ke kanvas dekorasi stiker.
* **Rak Cerita (Kanan Bawah):** Masuk ke daftar buku cerita yang sudah terbuka.
* **Ikon Orang Tua (Kanan Atas):** Ukuran lebih kecil dan terkunci di balik *Parental Gate*.

---

### Flow 3: Core Learning Loop (1 Sesi Belajar — 5–7 Menit)

```text
[Intro Cerita] ─→ [Kenalan Bunyi / Tracing] ─→ [Mini-Game 1: Tangkap Suara]
                                                          │
[Perayaan & Stiker Baru] ◄─ [Kartu "Sekalian Belajar"] ◄─ [Mini-Game 2: Rakit Kata]
```

**Sketsa Layar Mini-Game (Rakit Suku Kata):**
```text
+-------------------------------------------------------------------+
| [← Tahan]        ●●●○○ (Progress Bar Visual)        [🔊 Ulang]    |
|                                                                   |
|                   [ Gambar Bayangan Sapi ]                        |
|                    [   SA   ] + [  ____  ]                        |
|                                                                   |
|             (  MA  )      (  PI  )      (  BO  )                  |
+-------------------------------------------------------------------+
```

**Aturan Ergonomi & Penanganan Kesalahan:**
* **Tombol Ulang Suara (`🔊`):** Selalu tersedia agar anak bebas mengulang instruksi atau bunyi target.
* **Dukung *Tap* dan *Drag*:** Anak usia 3–4 tahun kerap kesulitan *drag-and-drop* jarak jauh. Di game merakit suku kata, balok dapat diseret **atau** cukup diketuk agar otomatis melompat ke slot.
* **Panduan Tracing (*Ghost Hand*):** Pada aktivitas menulis huruf, animasi tangan transparan menunjukkan arah guratan sebelum anak mencoba.
* **Smart Hint (Anti-Frustrasi):**
  * Salah ke-1: Respon lembut + ulang suara target.
  * Salah ke-2: Pilihan yang benar otomatis berkilau/membesar sedikit sebagai petunjuk visual halus.
* **Proteksi Keluar Tidak Sengaja:** Tombol kembali di pojok kiri atas memerlukan **tahan 1,5 detik**.
* **Layar Perayaan:** Konfeti lembut, bintang apresiasi (minimal 1 bintang setiap selesai), dan pembukaan kotak hadiah berisi **1 Stiker Baru** dengan dua pilihan tombol visual: **[Tempel di Pulauku]** atau **[Lanjut ke Peta]**.

---

### Flow 4: Buku Cerita Interaktif
*Terbuka sebagai hadiah akhir bab dan dapat diakses ulang dari Rak Buku Cerita.*

1. **Pilih Mode Baca (Ikon Sederhana):**
   * **🔊 Bacakan untukku:** Narator membacakan cerita sambil menyorot (*highlight*) tiap kata mengikuti audio (cocok untuk usia 3–5 tahun).
   * **📖 Aku baca sendiri:** Anak membaca mandiri; mengetuk kata tertentu akan memutar pemenggalan suku katanya (`ku - cing`).
2. **Halaman Cerita (3–5 Halaman):**
   * Navigasi panah kiri/kanan berukuran besar.
   * Setiap halaman memuat 1–2 elemen ilustrasi interaktif (menyentuh benda/hewan memicu animasi dan efek suara).
3. **Kuis Pemahaman Ringan (Halaman Terakhir):**
   * 1–2 pertanyaan berbasis pilihan gambar (*"Tadi Kiko minum apa di teras?"*).
   * Selesai → mendapatkan stiker spesial buku cerita.

---

### Flow 5: Pulauku (*Sandbox & Reward Loop*)
*Reward kreatif yang sekaligus menjadi pengulangan kosakata secara alami.*

1. Anak membuka kanvas pulau miliknya.
2. Baki (*tray*) di bagian bawah menampilkan stiker hewan, buah, dan benda yang sudah dibuka dari sesi belajar.
3. Anak menyeret atau mengetuk stiker untuk ditempatkan di pulau.
4. Setiap kali stiker disentuh di pulau, stiker beranimasi, mengeluarkan suara efek, dan menampilkan teks + pelafalan katanya secara singkat (misalnya *"SA-PI"* + suara *"Moo!"*).

---

### Flow 6: Parent Zone & *Gentle Screen-Time Exit*

**Akses Parent Zone:**
* Ketuk ikon 🔒 → **Parental Gate** (tahan 3 detik atau jawab soal hitung sederhana seperti `4 + 3 = ?`).

**Menu Utama Parent Zone:**
1. **Ringkasan Progres:**
   * Grafik penguasaan per Pulau.
   * Daftar huruf/suku kata dalam kategori **Sudah Lancar** vs **Perlu Latihan**.
   * **Tips Aktivitas Offline:** Saran pendampingan di rumah sesuai materi terakhir anak.
2. **Kelola Profil & Level:** Tambah/edit profil anak, ubah avatar, atau atur ulang/lompat Pulau secara manual.
3. **Pengatur Waktu Layar (*Screen-Time Timer*):** Pilih batas durasi harian (`10 / 15 / 20 / 30 menit / Tanpa Batas`).
4. **Audio & Mode Offline:** Pengaturan volume terpisah (musik latar vs narator) serta manajemen unduhan paket Pulau.

**Alur Saat Waktu Layar Habis (*Gentle Exit* — Anti Tantrum):**
1. Timer **tidak memutus** anak di tengah mini-game; menunggu aktivitas saat ini selesai.
2. Layar berubah menjadi suasana malam yang tenang: maskot Kiko menguap dan masuk tidur (*"Huaam... Kiko sudah ngantuk nih. Hebat sekali mainnya hari ini! Kita lanjut lagi besok ya!"*).
3. Layar masuk mode istirahat hingga hari berikutnya (dapat dibuka sementara oleh orang tua melalui *Parental Gate*).

---

## 4. Ringkasan Inventaris Layar (Scope MVP vs Fase 2)

| Layar | Fase | Keterangan |
| :--- | :--- | :--- |
| Splash & Pilih Profil | MVP | 1 profil langsung masuk Beranda |
| Onboarding & Tebak Cepat | MVP | Setup cepat + penempatan Pulau |
| Beranda / Peta Pulau | MVP | Fokus Pulau 1 & Pulau 2 terlebih dahulu |
| Sesi Belajar (Intro + 3 Mini-Game + Perayaan) | MVP | Kenal Bunyi/Tracing, Tangkap Suara, Rakit Kata |
| Kartu "Sekalian Belajar" | MVP | Animasi + 1 fakta singkat per kata |
| Parental Gate & Parent Dashboard Dasar | MVP | Progres dasar & ganti level |
| Pulauku (Dekorasi Stiker) | Fase 2 | Kanvas interaktif + tray stiker |
| Rak & Buku Cerita Interaktif | Fase 2 | 2 mode baca + kuis pemahaman |
| Screen-Time Timer & Mode Offline | Fase 2 | Gentle exit malam + unduh paket Pulau |
