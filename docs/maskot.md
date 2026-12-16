# Panduan Maskot Resmi: Tutu (Anak Kura-Kura Pulau)

Dokumen ini menetapkan identitas visual, kepribadian, ekspresi, dan panduan suara untuk **Tutu**, maskot resmi aplikasi **Pulau Kata**. File *character sheet* vektor dapat dibuka langsung di [design/tutu-mascot.figcraft](../design/tutu-mascot.figcraft), dan implementasinya di peta pulau tersedia di [design/pulau-kata.figcraft](../design/pulau-kata.figcraft).

---

## 1. Profil Karakter

* **Nama:** Tutu
* **Jenis:** Anak Kura-Kura Pulau (*Tropical Island Baby Sea Turtle*)
* **Peran:** Sahabat penjelajah yang menemani anak usia 3–7 tahun belajar membaca tanpa rasa takut salah.
* **Kepribadian:** Sabar, hangat, ramah, penuh rasa ingin tahu, dan suportif.
* **Filosofi Psikologis:** *"Tidak apa-apa pelan-pelan, yang penting terus melangkah!"* — membantu anak pra-sekolah membangun rasa percaya diri saat mengeja huruf dan suku kata.
* **Keterhubungan dengan Dunia Pulau Kata:** Tutu bisa berjalan di pantai & bukit serta berenang menyeberangi selat antar pulau. Tempurungnya berfungsi seperti **ransel buku cerita** tempat menyimpan stiker dan kosakata baru.

---

## 2. Identitas Visual & Palet Warna

Siluet Tutu dirancang dari bentuk-bentuk bulat sederhana agar mudah dikenali sejak ukuran kecil di ponsel (`56px`) hingga ukuran besar di layar Android TV (`134px+`):

| Elemen | Nama Warna | Hex | Keterangan |
| :--- | :--- | :--- | :--- |
| Kulit (Kepala, Sirip, Kaki) | Hijau Mint Tutu | `#4ADE80` | Aksen tepi `#15803D`, highlight `#86EFAC` |
| Tempurung / Ransel | Koral Tempurung | `#FB923C` | Bingkai pasir `#FDE68A`, pola `#FDBA74` / `#F97316` |
| Perut | Krem Pasir | `#FEF9C3` | Kontras lembut dengan tali ransel |
| Aksesori (Topi & Tali Ransel) | Biru Laut | `#38BDF8` | Topi pelaut putih + pita biru laut `#0284C7` |
| Pin Bintang & Kancing | Kuning Bintang | `#FBBF24` | Titik fokus ceria di topi & dada |
| Pipi & Ekspresi | Merah Muda Hangat | `#FB7185` | Pipi merona lembut (*opacity* 55%) |

---

## 3. Lima Ekspresi Wajib & Panduan Naskah Suara

Seluruh ekspresi dipetakan langsung ke alur di [user-flow.md](./user-flow.md):

| # | Ekspresi / State | Kapan Muncul | Visual Kunci | Contoh Dialog Narator (*Voice-Over*) |
| :--- | :--- | :--- | :--- | :--- |
| **1** | **Menyapa / Ceria** (`happy`) | Beranda Peta Pulau, Onboarding, Pembuka Bab | Mata bulat berbinar, senyum lebar hangat, sirip kanan melambai | *"Halo penjelajah cilik! Yuk kita main ke Pulau Kata bersama Tutu!"* |
| **2** | **Menyimak / Penasaran** (`curious`) | Menunggu anak menjawab di *Tangkap Gelembung* atau *Rakit Kata* | Topi sedikit miring, mata melirik penuh rasa ingin tahu, mulut bulat kecil + gelembung `?` | *"Hmm... gelembung mana ya yang bunyinya SU?"* |
| **3** | **Menyemangati Lembut** (`encourage`) | Saat anak memilih jawaban belum tepat (*anti-frustrasi*) | Mata tersenyum hangat setengah terpejam, tanpa kerutan marah/kecewa | *"Hampir benar! Itu BA. Yuk coba dengar bunyi SU sekali lagi ya!"* |
| **4** | **Sorak Selebrasi** (`celebrate`) | Kartu *"Sekalian Belajar"*, naik bintang, buka kotak stiker | Mata melengkung tertawa (`^ ^`), kedua sirip terangkat tinggi, bintang berkilau | *"Yeay! Hebat sekali! Kamu dapat stiker Sapi baru!"* |
| **5** | **Mengantuk / Tidur** (`sleepy`) | Layar *Gentle Screen-Time Exit* malam hari | Kelopak mata tertutup tenang, senyum damai, topi merosot lembut + huruf `z Z` | *"Huaam... Tutu sudah ngantuk nih. Hebat mainnya hari ini, kita lanjut besok ya!"* |

---

## 4. Aturan Animasi & Suara (Usia 3–7 Tahun)

* **Gerakan Lembut & Organik:** Gunakan *easing* lembut (`ease-in-out`, durasi 0.4–0.8 detik) — hindari gerakan patah-patah atau kedipan cepat yang membuat anak *overstimulated*.
* **Gaya Suara (*Voice Direction*):** Hangat, artikulasi vokal & suku kata Bahasa Indonesia sangat jelas, tempo sedikit lebih lambat dari percakapan dewasa (sekitar `0.9x`), dan intonasi selalu apresiatif.
* **Adaptasi Android TV (10-Foot UI):** Saat tombol/bab difokuskan dengan D-Pad remote, Tutu berganti ke pose **Selebrasi/Antusias** disertai pantulan lembut agar fokus visual jelas terlihat dari jarak 3 meter.
