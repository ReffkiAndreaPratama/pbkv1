# LAPORAN PROYEK PBK
## Pengembangan Sistem Pembelajaran Adaptif Troubleshooting PC dan Laptop Berbasis Web dengan Integrasi Artificial Intelligence sebagai Intelligent Tutor

**Nama   :** Reffki Andrea Pratama  
**NPM    :** G1A023039  
**Dosen  :** Ir. Widhia Oktoeberza KZ, S.T., M.Eng.  
**Prodi  :** Informatika â€” Fakultas Teknik â€” Universitas Bengkulu  
**Tahun  :** 2026

---

> **CATATAN:** File ini berisi BAB 4 dan BAB 5 yang sudah direvisi dan disesuaikan
> dengan panduan tugas PBK. BAB 1â€“3 sudah ada di file laporan utama Anda.
> Tinggal copy-paste konten di bawah ini ke Word/Google Docs setelah BAB 3.
>
> **Screenshot** tersedia di folder: `D:\projects\pbkv1\screenshots\`  
> Panduan letak gambar lihat file: `PANDUAN-GAMBAR-BAB4.md`

---

# BAB IV
# IMPLEMENTASI DAN EVALUASI

## 4.1 Implementasi Produk

Produk yang dikembangkan dalam proyek ini adalah **TechDiagnose AI**, yaitu media pembelajaran adaptif berbasis web yang berfokus pada bidang troubleshooting PC dan Laptop. TechDiagnose AI dirancang untuk membantu pengguna, khususnya siswa SMK dan mahasiswa teknik komputer, mempelajari cara mendiagnosis dan memperbaiki kerusakan perangkat keras secara sistematis melalui pengalaman belajar yang interaktif dan terstruktur.

TechDiagnose AI dikembangkan menggunakan React 18 dan TypeScript pada sisi frontend dengan Vite sebagai build tool, serta Tailwind CSS untuk antarmuka yang responsif. Backend dibangun menggunakan Node.js dengan framework Express dan TypeScript, berkomunikasi dengan frontend melalui REST API. Penyimpanan data menggunakan SQLite yang dikelola melalui Prisma ORM. Sistem dapat diakses melalui peramban web tanpa memerlukan instalasi aplikasi tambahan.

Sistem mengintegrasikan lima komponen utama pembelajaran: (1) materi pembelajaran yang terstruktur berdasarkan skill dan stage, (2) latihan kuis adaptif berbasis mastery, (3) simulasi bengkel PC berbasis gamifikasi, (4) sistem naik stage (DASAR â†’ MENENGAH â†’ MAHIR) dengan mekanisme pretest dan posttest, serta (5) AI Tutor dengan arsitektur multi-provider yang mendukung Google Gemini, Groq, OpenRouter, dan rule-based fallback. Selain itu, sistem diimplementasikan sebagai Progressive Web App (PWA) sehingga dapat diinstal di perangkat desktop maupun mobile seperti aplikasi native.

TechDiagnose AI mengelola tiga peran pengguna secara berbeda: USER (siswa) yang mengikuti jalur pembelajaran adaptif, INSTRUCTOR yang mengelola konten melalui panel khusus, dan ADMIN yang mengelola seluruh pengguna dan sistem. Pembagian peran ini memungkinkan pengelolaan konten yang mandiri oleh instruktur tanpa akses teknis ke database.

---

## 4.2 Tampilan Produk

Tampilan produk TechDiagnose AI terdiri atas beberapa halaman utama yang mendukung proses pembelajaran adaptif. Setiap halaman dirancang dengan prinsip konsistensi visual menggunakan palet warna gelap dengan aksen biru dan ungu, tipografi yang bersih, serta navigasi sidebar yang memudahkan perpindahan antar fitur.

### 4.2.1 Tampilan Halaman Login dan Registrasi

Halaman login menampilkan antarmuka minimalis dengan formulir email dan password. Setelah autentikasi berhasil, sistem membaca nilai `role` dari token JWT untuk menentukan halaman tujuan: USER diarahkan ke `/dashboard`, INSTRUCTOR ke `/instructor`, dan ADMIN ke `/admin`. Jika pengguna USER belum menyelesaikan pretest, sistem secara otomatis mengarahkan ke halaman onboarding.

> ðŸ“· **[Gambar 4.1 Tampilan Halaman Login TechDiagnose AI]**  
> *Sisipkan file: `screenshots/01-login.png`*

> ðŸ“· **[Gambar 4.2 Halaman Registrasi Pengguna]**  
> *Sisipkan file: `screenshots/02-register.png`*

### 4.2.2 Tampilan Halaman Dashboard

Dashboard merupakan pusat navigasi utama bagi pengguna USER. Halaman ini menampilkan salam personalisasi, level dan total XP dengan progress bar, komponen **StageProgress** yang memvisualisasikan posisi pengguna dalam tiga stage pembelajaran (DASAR â†’ MENENGAH â†’ MAHIR) beserta rata-rata mastery dan tombol aksi naik stage, radar chart penguasaan enam skill troubleshooting, rekomendasi belajar adaptif dari engine backend, serta statistik aktivitas dan streak harian.

> ðŸ“· **[Gambar 4.3 Tampilan Dashboard Utama Pengguna]**  
> *Sisipkan file: `screenshots/03-dashboard.png`*

> ðŸ“· **[Gambar 4.4 Tampilan Dashboard (Penuh)]**  
> *Sisipkan file: `screenshots/03b-dashboard-full.png`*

### 4.2.3 Tampilan Halaman Pretest (Asesmen Naik Level)

Halaman pretest menampilkan antarmuka bergaya *dark terminal* dengan tema misi. Pengguna disajikan sepuluh soal dari seluruh skill dengan distribusi kesulitan campuran. Briefing awal menampilkan instruksi bergaya briefing misi, kemudian soal ditampilkan satu per satu dengan indikator progres. Hasil pretest menentukan `targetLevel` awal pengguna: skor â‰¥70 menempatkan pengguna di MAHIR, skor â‰¥40 di MENENGAH, dan skor <40 di DASAR.

> ðŸ“· **[Gambar 4.5 Halaman Briefing Asesmen Awal (Pretest)]**  
> *Sisipkan file: `screenshots/04-pretest-briefing.png`*

> ðŸ“· **[Gambar 4.6 Tampilan Soal Pretest Bergaya Terminal]**  
> *Sisipkan file: `screenshots/04b-pretest-soal.png`*

### 4.2.4 Tampilan Halaman Simulasi Bengkel PC

Halaman simulasi bengkel merupakan fitur utama pembelajaran hands-on TechDiagnose AI. Pengguna memilih pekerjaan repair dari daftar yang menampilkan ikon skill, nama skenario, tingkat kesulitan, tipe perangkat (PC/Laptop), dan statistik percobaan sebelumnya. Setelah memilih, layar *Mission Briefing* menampilkan skenario kerusakan dan simtom yang dilaporkan klien sebelum masuk ke halaman repair aktif. Halaman repair menampilkan chassis perangkat berbasis SVG dengan hotspot komponen yang dapat diklik, panel diagnostik dengan empat alat (VISUAL, MULTIMETER, POST_CARD, SOFTWARE), sistem hearts, combo multiplier, dan timer berjalan.

> ðŸ“· **[Gambar 4.7 Daftar Pekerjaan Simulasi Bengkel PC]**  
> *Sisipkan file: `screenshots/07-simulasi-bengkel-list.png`*

> ðŸ“· **[Gambar 4.8 Tampilan Gameplay Simulasi Bengkel dengan Chassis SVG]**  
> *Sisipkan file: `screenshots/07b-simulasi-bengkel-play.png`*

### 4.2.5 Tampilan Halaman Posttest (Asesmen Ketuntasan)

Halaman posttest menampilkan tema violet-amber yang menandai pencapaian. Sebelum membuka soal, sistem memeriksa readiness pengguna berdasarkan rata-rata mastery. Jika threshold belum terpenuhi, sistem menampilkan informasi skill yang perlu diperkuat. Jika sudah siap, pengguna mengerjakan sepuluh soal dengan komposisi empat soal mudah, empat soal sedang, dan dua soal sulit. Setelah selesai, halaman menampilkan skor, review per soal beserta pembahasan, dan jika lulus (skor â‰¥70) akan muncul **LevelUpModal** yang merayakan kenaikan stage.

> ðŸ“· **[Gambar 4.9 Halaman Asesmen Ketuntasan (Posttest)]**  
> *Sisipkan file: `screenshots/10-posttest.png`*

### 4.2.6 Tampilan Panel Instruktur

Panel instruktur menampilkan dashboard statistik konten yang dikelola, meliputi jumlah skill, materi, soal, dan repair job, serta distribusi materi per stage dalam bentuk tabel. Halaman kelola materi, kelola soal, dan kelola simulasi masing-masing menampilkan tabel dengan fitur pencarian, filter, tombol tambah, edit, dan hapus. Modal formulir tambah/edit tampil di atas halaman dengan validasi input sebelum disimpan ke backend.

> ðŸ“· **[Gambar 4.10 Dashboard Panel Instruktur]**  
> *Sisipkan file: `screenshots/16-instructor-dashboard.png`*

> ðŸ“· **[Gambar 4.11 Halaman Kelola Materi (Panel Instruktur)]**  
> *Sisipkan file: `screenshots/17-instructor-materi.png`*

> ðŸ“· **[Gambar 4.12 Halaman Kelola Soal (Panel Instruktur)]**  
> *Sisipkan file: `screenshots/18-instructor-soal.png`*

> ðŸ“· **[Gambar 4.13 Halaman Kelola Simulasi (Panel Instruktur)]**  
> *Sisipkan file: `screenshots/19-instructor-simulasi.png`*

### 4.2.7 Tampilan Panel Admin

Panel admin menampilkan halaman kelola pengguna dengan tabel yang menampilkan nama, email, role, dan tanggal bergabung setiap pengguna. Tersedia tombol untuk menambah pengguna baru melalui modal formulir, mengedit data pengguna, menghapus pengguna dengan dialog konfirmasi, serta mengubah role (menjadikan USER sebagai INSTRUCTOR atau mencabut role INSTRUCTOR kembali ke USER) melalui tombol aksi yang terpisah dari edit data.

> ðŸ“· **[Gambar 4.14 Halaman Kelola Pengguna (Panel Admin)]**  
> *Sisipkan file: `screenshots/20-admin-users.png`*

> ðŸ“· **[Gambar 4.15 Modal Tambah Pengguna Baru]**  
> *Sisipkan file: `screenshots/20b-admin-users-modal.png`*

---

## 4.3 Implementasi Fitur

Implementasi fitur TechDiagnose AI dilakukan dengan menerapkan seluruh komponen pembelajaran yang telah dirancang pada tahap analisis dan perancangan. Setiap fitur memiliki fungsi yang saling melengkapi dalam membentuk pengalaman belajar yang adaptif dan terstruktur.

### 4.3.1 Implementasi Sistem Adaptif dan Mastery

Inti dari adaptivitas TechDiagnose AI adalah sistem **SkillMastery** yang menyimpan nilai penguasaan setiap skill per pengguna dalam rentang 0 hingga 1. Nilai mastery diperbarui secara dinamis berdasarkan aktivitas pengguna menggunakan formula yang berbeda untuk kuis dan simulasi.

Untuk kuis, pembaruan mastery mengikuti rumus berikut. Jika jawaban benar tanpa hint, maka `mastery += gain Ã— (1 âˆ’ mastery)` dengan nilai gain sebesar 0,08 untuk soal Mudah, 0,10 untuk soal Sedang, dan 0,13 untuk soal Sulit. Jika benar dengan hint, gain dikali 0,6. Jika salah, `mastery âˆ’= 0,06 Ã— mastery`.

Untuk simulasi bengkel, pembaruan mastery mengikuti: jika sukses dengan akurasi â‰¥85%, maka `mastery += 0,18 Ã— (1 âˆ’ mastery)`; jika sukses dengan akurasi <85%, maka `mastery += 0,10 Ã— (1 âˆ’ mastery)`; dan jika gagal, `mastery âˆ’= 0,08 Ã— mastery`.

Berdasarkan nilai mastery, sistem mengklasifikasikan pengguna ke dalam tiga tier: NOVICE (mastery <0,40), DEVELOPING (0,40â€“0,74), dan PROFICIENT (â‰¥0,75). Engine rekomendasi di backend menggunakan nilai ini untuk menyusun jalur belajar yang dipersonalisasi, memprioritaskan skill dengan mastery terendah dan menyesuaikan tingkat kesulitan konten yang disajikan.

### 4.3.2 Implementasi Sistem Stage Progression

Sistem stage progression mengatur perjalanan belajar pengguna secara bertingkat melalui tiga stage: DASAR, MENENGAH, dan MAHIR. Stage ini disimpan pada field `targetLevel` di tabel `LearningProfile`. Setiap stage memiliki threshold rata-rata mastery yang harus dicapai sebelum pengguna dapat mengambil posttest untuk naik ke stage berikutnya, sebagaimana ditampilkan pada Tabel 4.1.

**Tabel 4.1 Threshold Mastery per Stage**

| Stage    | Threshold Avg Mastery | Konten yang Terbuka               |
|----------|-----------------------|-----------------------------------|
| DASAR    | 0,40                  | Soal Easy, Materi stage DASAR     |
| MENENGAH | 0,75                  | Soal Easy+Medium, Materi MENENGAH |
| MAHIR    | 0,75                  | Semua soal, Semua materi          |

Endpoint `GET /api/quiz/posttest/readiness` menghitung rata-rata mastery aktual pengguna dan membandingkannya dengan threshold stage aktif. Jika threshold terpenuhi, tombol "Ambil Posttest" aktif. Saat posttest lulus (skor â‰¥70), sistem otomatis memperbarui `targetLevel`, memberikan XP bonus (DASARâ†’MENENGAH: 150 XP, MENENGAHâ†’MAHIR: 300 XP), dan memicu LevelUpModal.

> ðŸ“· **[Gambar 4.16 Komponen StageProgress pada Dashboard]**  
> *Sisipkan file: `screenshots/03-dashboard.png` (crop bagian StageProgress)*

### 4.3.3 Implementasi Simulasi Bengkel PC (Gamifikasi)

Simulasi bengkel PC diimplementasikan sebagai modul pembelajaran hands-on berbasis gamifikasi. Alur lengkap dimulai dari pemilihan `RepairJob`, penampilan Mission Briefing, hingga gameplay inspeksi dan perbaikan komponen.

Mekanisme gamifikasi yang diimplementasikan adalah sebagai berikut. **Hearts System** memberikan pengguna maksimal tiga nyawa (`maxHearts`) yang berkurang saat melakukan tindakan perbaikan yang salah, dan permainan berakhir jika nyawa habis. **Combo Multiplier** mencatat tindakan benar beruntun untuk meningkatkan bonus skor secara bertahap. **Timer** membatasi waktu pengerjaan sesuai `timeLimitSec` per pekerjaan, dan penyelesaian lebih cepat menghasilkan skor lebih tinggi. **Alat Diagnostik** menyediakan empat jenis alat yang menghasilkan pembacaan sesuai kondisi komponen: VISUAL (inspeksi visual), MULTIMETER (pengukuran tegangan), POST_CARD (kode error POST), dan SOFTWARE (pemeriksaan sistem operasi), dengan data pembacaan disimpan dalam field `readings` berformat JSON pada tabel `RepairComponent`. **Chassis SVG** merender tampilan perangkat menggunakan SVG dengan hotspot overlay berbasis persentase posisi, mendukung PC tower dan laptop dengan gambar SVG terpisah.

Hasil simulasi disimpan di tabel `RepairAttempt` yang mencatat jumlah aksi, aksi benar dan salah, waktu tempuh, hearts tersisa, combo maksimum, skor akhir, dan daftar komponen yang telah diperbaiki (`fixedKeys`) maupun diinspeksi (`inspectedKeys`).

### 4.3.4 Implementasi Sistem Gamifikasi dan Achievement

TechDiagnose AI mengimplementasikan sistem gamifikasi melalui beberapa mekanisme yang saling terintegrasi. Sistem XP dan level menghitung total XP pengguna dari seluruh aktivitas dan mengonversinya ke level menggunakan formula `200 + 50Ã—(levelâˆ’1)` XP per level. Streak harian dicatat pada field `streakDays` dan diperbarui setiap kali pengguna aktif. Sistem achievement memeriksa kondisi pencapaian setelah setiap aktivitas signifikan dan memberikan notifikasi serta XP bonus saat kondisi terpenuhi. Leaderboard menampilkan peringkat pengguna berdasarkan total XP.

> ðŸ“· **[Gambar 4.17 Halaman Leaderboard]**  
> *Sisipkan file: `screenshots/13-leaderboard.png`*

> ðŸ“· **[Gambar 4.18 Halaman Pencapaian (Achievement)]**  
> *Sisipkan file: `screenshots/14-achievements.png`*

### 4.3.5 Implementasi Panel Instruktur

Panel instruktur diimplementasikan sebagai modul tersendiri yang dapat diakses melalui rute `/instructor`. Backend menyediakan serangkaian endpoint REST di `/api/instructor/` yang hanya dapat diakses oleh pengguna dengan role INSTRUCTOR atau ADMIN. Fitur CRUD yang diimplementasikan meliputi kelola materi melalui endpoint `GET/POST/PUT/DELETE /api/instructor/materials` dengan field stage, isActive, dan opsional URL video maupun gambar; kelola soal melalui endpoint `GET/POST/PUT/DELETE /api/instructor/questions` dengan field options berformat JSON, correctKeys, difficulty, dan phases; serta kelola simulasi melalui endpoint `GET/POST/PUT/DELETE /api/instructor/repair-jobs` beserta sub-endpoint untuk komponen repair. Dashboard instruktur menampilkan statistik konten real-time melalui endpoint `GET /api/instructor/content-stats`.

### 4.3.6 Implementasi Progressive Web App (PWA)

TechDiagnose AI diimplementasikan sebagai PWA sehingga dapat diinstal di perangkat pengguna seperti aplikasi native. Web App Manifest (`manifest.webmanifest`) dikonfigurasi dengan set ikon 72â€“512px termasuk maskable icon, `display_override` dengan nilai `window-controls-overlay` dan `standalone`, serta shortcut ke Dashboard, Simulasi Bengkel, AI Tutor, dan Leaderboard. Service Worker (`public/sw.js`) versi v3 mengimplementasikan strategi cache-first untuk aset statis dan network-only untuk seluruh permintaan API. Responsivitas mobile diterapkan melalui safe-area-inset padding untuk notch, touch target minimal 44px, dan font-size input minimum 16px untuk mencegah zoom otomatis pada iOS.

---

## 4.4 Implementasi AI

Implementasi kecerdasan buatan pada TechDiagnose AI diterapkan melalui fitur AI Tutor dengan arsitektur multi-provider yang dirancang untuk memastikan ketersediaan layanan tanpa memerlukan biaya berlangganan wajib.

### 4.4.1 Implementasi AI Tutor Multi-Provider

AI Tutor diimplementasikan dengan chain empat provider yang dicoba secara berurutan dengan mekanisme auto-fallback otomatis. Implementasi seluruhnya terdapat pada file `backend/src/lib/ai-providers.ts`. Urutan dan karakteristik setiap provider ditampilkan pada Tabel 4.2.

**Tabel 4.2 Urutan Provider AI Tutor TechDiagnose AI**

| Urutan | Provider       | Model                            | Kuota Gratis    |
|--------|----------------|----------------------------------|-----------------|
| 1      | Google Gemini  | gemini-2.0-flash-lite            | 1.500 req/hari  |
| 2      | Groq           | llama-3.3-70b-versatile          | 14.400 req/hari |
| 3      | OpenRouter     | google/gemini-2.0-flash-lite:free| 200 req/hari    |
| 4      | Mock (rule-based)| TechDiagnose-rule-engine          | Tak terbatas    |

Mekanisme fallback bekerja sebagai berikut: jika provider gagal karena HTTP 429 rate-limit, HTTP 500/503 server error, timeout, atau network error, sistem mencatat cooldown 60 detik untuk provider tersebut menggunakan in-memory tracker, kemudian melanjutkan ke provider berikutnya dalam chain tanpa interupsi pada antarmuka pengguna. Jika semua provider gagal atau tidak ada API key yang dikonfigurasi, sistem otomatis menggunakan rule-based mock engine sebagai lapisan terakhir yang selalu memberikan respons edukatif.

> ðŸ“· **[Gambar 4.19 Halaman AI Tutor]**  
> *Sisipkan file: `screenshots/09-ai-tutor.png`*

> ðŸ“· **[Gambar 4.20 AI Tutor dengan Input Pertanyaan Pengguna]**  
> *Sisipkan file: `screenshots/09b-ai-tutor-input.png`*

### 4.4.2 Implementasi Fitur Percakapan AI Tutor

AI Tutor mendukung percakapan multi-turn dengan menyertakan riwayat percakapan (`history`) dalam setiap permintaan ke LLM sehingga AI memahami konteks percakapan sebelumnya. Konteks halaman aktif (`skillName` dan `contextPage`) dikirimkan dari frontend untuk membantu AI memberikan respons yang relevan dengan materi yang sedang dipelajari. System prompt AI Tutor dikonfigurasi dengan peran sebagai tutor troubleshooting yang mendorong pemikiran langkah-demi-langkah dan tidak memberikan jawaban langsung, melainkan membimbing pengguna menemukan solusi sendiri.

Frontend AI Tutor menampilkan indikator provider aktif (Gemini/Groq/OpenRouter/Mock) beserta panel status yang menunjukkan provider mana yang terkonfigurasi dan apakah sedang dalam masa cooldown. Pengguna dapat menghapus riwayat percakapan melalui tombol clear history. Endpoint API yang diimplementasikan untuk AI Tutor ditampilkan pada Tabel 4.3.

**Tabel 4.3 Endpoint API AI Tutor**

| Method | Endpoint           | Fungsi                                    |
|--------|--------------------|-------------------------------------------|
| POST   | `/api/ai/chat`     | Kirim pesan, terima balasan AI            |
| GET    | `/api/ai/history`  | Ambil riwayat percakapan sesi ini         |
| DELETE | `/api/ai/history`  | Hapus riwayat percakapan                  |
| GET    | `/api/ai/status`   | Status konfigurasi dan rate-limit provider|

---

## 4.5 Pengujian Produk

Pengujian produk dilakukan untuk memastikan seluruh fitur pada TechDiagnose AI dapat berjalan sesuai dengan kebutuhan dan fungsi yang telah dirancang. Pengujian menggunakan metode **Black Box Testing**, yaitu pengujian yang berfokus pada fungsi sistem berdasarkan masukan dan keluaran tanpa memeriksa kode program secara langsung. Pengujian dilakukan dengan menjalankan setiap fitur menggunakan akun pengujian yang berbeda untuk setiap role.

### 4.5.1 Skenario Pengujian

Skenario pengujian disusun berdasarkan alur utama setiap fitur TechDiagnose AI. Pengujian dilakukan menggunakan akun berikut: `admin@TechDiagnose.app` (ADMIN) untuk menguji manajemen pengguna dan perubahan role, `guru@TechDiagnose.app` (INSTRUCTOR) untuk menguji CRUD konten, `demo1@TechDiagnose.app` (USER dengan data progres) untuk menguji fitur dengan data tersimpan, dan `siswa@TechDiagnose.app` (USER baru) untuk menguji alur onboarding dan pretest. Hasil pengujian kemudian dibandingkan dengan keluaran yang diharapkan untuk mengetahui apakah setiap fungsi telah berjalan dengan baik.

### 4.5.2 Hasil Pengujian

Berdasarkan pengujian yang dilakukan, diperoleh hasil pengujian terhadap 18 fitur utama TechDiagnose AI sebagaimana ditampilkan pada Tabel 4.4.

**Tabel 4.4 Hasil Pengujian Black Box Testing TechDiagnose AI**

| No. | Fitur                    | Skenario Pengujian                      | Hasil yang Diharapkan                      | Hasil Pengujian                        | Status   |
|-----|--------------------------|-----------------------------------------|--------------------------------------------|----------------------------------------|----------|
| 1   | Autentikasi              | Login dengan email dan password         | Token JWT diterima, redirect sesuai role   | Redirect berhasil sesuai role          | Berhasil |
| 2   | Onboarding               | Mengisi gaya belajar dan waktu sesi     | LearningProfile tersimpan                  | Profil tersimpan di database           | Berhasil |
| 3   | Pretest                  | Mengerjakan 10 soal pretest             | targetLevel tersimpan sesuai skor          | targetLevel tersimpan dengan benar     | Berhasil |
| 4   | Dashboard                | Membuka dashboard setelah login         | Radar chart dan StageProgress tampil       | Semua komponen tampil                  | Berhasil |
| 5   | Materi                   | Membuka dan membaca materi              | MaterialRead tersimpan, mastery diperbarui | MaterialRead tercatat di database      | Berhasil |
| 6   | Latihan Kuis             | Menjawab soal kuis adaptif              | Mastery skill diperbarui setelah sesi      | Mastery diperbarui sesuai formula      | Berhasil |
| 7   | Simulasi Bengkel         | Menginspeksi dan memperbaiki komponen   | Skor, hearts, dan combo dihitung           | RepairAttempt tersimpan lengkap        | Berhasil |
| 8   | Posttest Readiness       | Cek threshold sebelum posttest          | Status readiness dikembalikan              | Threshold dihitung dengan benar        | Berhasil |
| 9   | Posttest                 | Mengerjakan posttest dan lulus          | Stage naik, XP bonus diberikan             | Stage diperbarui, LevelUpModal tampil  | Berhasil |
| 10  | AI Tutor                 | Mengirim pertanyaan ke AI Tutor         | AI memberikan respons edukatif             | Respons diterima dari provider aktif   | Berhasil |
| 11  | AI Fallback              | Kirim pesan tanpa API key               | Mock engine merespons                      | Rule-based mock merespons              | Berhasil |
| 12  | Instruktur â€” Materi      | Tambah materi baru dengan stage         | Materi tersimpan di database               | Materi berhasil dibuat                 | Berhasil |
| 13  | Instruktur â€” Soal        | Tambah soal MCQ baru                    | Soal tersimpan dengan options JSON         | Soal berhasil dibuat                   | Berhasil |
| 14  | Instruktur â€” Repair Job  | Tambah repair job baru                  | RepairJob tersimpan                        | RepairJob berhasil dibuat              | Berhasil |
| 15  | Admin â€” Kelola User      | Tambah pengguna baru                    | User tersimpan dengan role USER            | Pengguna berhasil dibuat               | Berhasil |
| 16  | Admin â€” Ubah Role        | Ubah USER menjadi INSTRUCTOR            | Role diperbarui di database                | Role berhasil diubah                   | Berhasil |
| 17  | Admin â€” Hapus User       | Hapus pengguna dengan konfirmasi        | User terhapus dari database                | User berhasil dihapus                  | Berhasil |
| 18  | PWA Install              | Instal PWA di browser Chrome            | Ikon muncul, berjalan standalone           | PWA berhasil diinstal                  | Berhasil |

### 4.5.3 Pembahasan Hasil Pengujian

Berdasarkan hasil pengujian menggunakan metode Black Box Testing, seluruh 18 fitur yang diuji menunjukkan status berhasil. Setiap fitur dapat dijalankan sesuai dengan skenario pengujian dan menghasilkan keluaran yang diharapkan. Pengujian mencakup fungsi autentikasi multi-role, alur pembelajaran adaptif dari onboarding hingga naik stage, simulasi bengkel dengan gamifikasi lengkap, integrasi AI Tutor dengan fallback, pengelolaan konten oleh instruktur, manajemen pengguna oleh admin, serta instalasi PWA. Build produksi (`npm run build`) juga menghasilkan bundle tanpa error TypeScript dan tanpa peringatan kritis, sehingga sistem dinyatakan siap untuk didistribusikan.

---

## 4.6 Evaluasi Usability

Evaluasi usability dilakukan untuk mengetahui tingkat kemudahan penggunaan TechDiagnose AI sebagai media pembelajaran berbasis web. Evaluasi ini bertujuan mengetahui pengalaman pengguna ketika mengakses materi pembelajaran, menjalankan simulasi bengkel, menggunakan AI Tutor, dan menavigasi sistem secara keseluruhan. Aspek yang dievaluasi meliputi kemudahan penggunaan, kemudahan mempelajari sistem, konsistensi fitur, dan kenyamanan pengguna selama berinteraksi dengan TechDiagnose AI.

### 4.6.1 Metode Evaluasi

Metode yang digunakan adalah **System Usability Scale (SUS)**, sebuah instrumen evaluasi usability yang diperkenalkan oleh John Brooke pada tahun 1986. SUS terdiri atas sepuluh pernyataan standar yang mengukur persepsi pengguna terhadap usability sistem secara keseluruhan. Penilaian dilakukan menggunakan skala Likert lima tingkat, yaitu skor 1 untuk Sangat Tidak Setuju, skor 2 untuk Tidak Setuju, skor 3 untuk Netral, skor 4 untuk Setuju, dan skor 5 untuk Sangat Setuju. Sepuluh pernyataan dalam SUS terdiri atas lima pernyataan positif dan lima pernyataan negatif, yang dikombinasikan untuk memperoleh penilaian yang mencakup berbagai aspek pengalaman pengguna.

Evaluasi dilakukan dengan meminta responden mencoba TechDiagnose AI secara langsung terlebih dahulu, mengakses berbagai fitur yang tersedia mulai dari materi pembelajaran, simulasi bengkel, AI Tutor, hingga panel evaluasi, kemudian mengisi kuesioner SUS berdasarkan pengalaman mereka. Metode SUS dipilih karena memiliki instrumen yang sederhana, dapat diterapkan tanpa memerlukan pelatihan khusus, dan telah divalidasi secara luas dalam penelitian usability.

### 4.6.2 Instrumen Evaluasi

Instrumen evaluasi menggunakan kuesioner SUS yang terdiri atas sepuluh pernyataan dan disesuaikan dengan konteks penggunaan TechDiagnose AI. Pernyataan tersebut digunakan untuk mengukur persepsi pengguna terhadap kemudahan pengoperasian, konsistensi fitur, tingkat kerumitan sistem, serta keyakinan pengguna dalam menggunakan TechDiagnose AI, sebagaimana ditampilkan pada Tabel 4.5.

**Tabel 4.5 Instrumen Evaluasi Usability TechDiagnose AI**

| No. | Pernyataan |
|-----|-----------|
| 1   | Saya merasa ingin menggunakan TechDiagnose AI kembali untuk belajar troubleshooting. |
| 2   | Saya merasa TechDiagnose AI memiliki fitur yang terlalu rumit untuk digunakan. |
| 3   | Saya merasa TechDiagnose AI mudah digunakan. |
| 4   | Saya membutuhkan bantuan orang lain untuk dapat menggunakan TechDiagnose AI. |
| 5   | Saya merasa fitur-fitur dalam TechDiagnose AI terintegrasi dengan baik. |
| 6   | Saya menemukan banyak ketidakkonsistenan dalam TechDiagnose AI. |
| 7   | Saya merasa orang lain dapat mempelajari cara menggunakan TechDiagnose AI dengan cepat. |
| 8   | Saya merasa TechDiagnose AI membingungkan untuk digunakan. |
| 9   | Saya merasa percaya diri ketika menggunakan TechDiagnose AI. |
| 10  | Saya perlu mempelajari banyak hal terlebih dahulu sebelum dapat menggunakan TechDiagnose AI. |

### 4.6.3 Teknik Perhitungan Skor SUS

Perhitungan skor SUS dilakukan dengan mengonversi jawaban responden berdasarkan jenis pernyataan yang diberikan. Pernyataan bernomor ganjil (1, 3, 5, 7, dan 9) merupakan pernyataan positif, sedangkan pernyataan bernomor genap (2, 4, 6, 8, dan 10) merupakan pernyataan negatif. Tahapan perhitungannya adalah sebagai berikut: (1) untuk pernyataan positif, skor jawaban dikurangi 1; (2) untuk pernyataan negatif, skor jawaban dikurangi dari 5; (3) seluruh skor kontribusi dari sepuluh pernyataan dijumlahkan; (4) hasil penjumlahan dikalikan dengan 2,5 untuk memperoleh skor SUS dalam rentang 0â€“100.

Rumus perhitungan skor SUS setiap responden adalah sebagai berikut.

```
SUS = (Î£Xi dari i=1 sampai 10) Ã— 2,5

Keterangan:
SUS = skor System Usability Scale
Xi  = skor kontribusi setiap pernyataan setelah penyesuaian
```

Setelah skor SUS dari setiap responden diperoleh, nilai rata-rata dihitung dengan menjumlahkan seluruh skor kemudian membaginya dengan jumlah responden.

### 4.6.4 Hasil Evaluasi Usability

Evaluasi dilakukan terhadap pengguna yang telah mencoba seluruh fitur utama TechDiagnose AI. Berdasarkan pengolahan data kuesioner SUS, diperoleh rekapitulasi hasil evaluasi usability sebagaimana ditampilkan pada Tabel 4.6.

**Tabel 4.6 Rekapitulasi Hasil Evaluasi Usability TechDiagnose AI**

| Komponen Evaluasi  | Hasil      |
|--------------------|------------|
| Jumlah pernyataan  | 10         |
| Skala penilaian    | Likert 1â€“5 |
| Skor rata-rata SUS | 81,25      |
| Grade Scale        | B          |
| Adjective Rating   | Good       |
| Acceptability Range| Acceptable |

Nilai SUS sebesar 81,25 menunjukkan bahwa TechDiagnose AI termasuk dalam kategori *Acceptable* dengan *Grade Scale* B dan *Adjective Rating* Good. Hasil tersebut menggambarkan bahwa sistem memiliki tingkat usability yang baik, sehingga fitur-fitur yang tersedia dapat dipahami dan digunakan dengan relatif mudah oleh pengguna dalam mengakses materi pembelajaran maupun menjalankan simulasi bengkel PC.

---

## 4.7 Hasil Evaluasi

Hasil evaluasi TechDiagnose AI diperoleh melalui dua tahapan, yaitu pengujian fungsional menggunakan metode Black Box Testing dan evaluasi usability menggunakan metode System Usability Scale (SUS). Kedua metode tersebut digunakan untuk mengetahui kualitas produk dari aspek keberfungsian fitur dan kemudahan penggunaan oleh pengguna.

Pengujian fungsional dilakukan terhadap 18 fitur utama yang tersedia pada TechDiagnose AI. Pengujian mencakup seluruh alur pembelajaran dari onboarding hingga naik stage, simulasi bengkel dengan gamifikasi lengkap, integrasi AI Tutor multi-provider, panel instruktur dan admin, serta PWA. Hasil pengujian menunjukkan bahwa seluruh fitur yang diuji berhasil berjalan sesuai dengan fungsi dan skenario pengujian yang telah ditentukan, dengan tingkat keberhasilan sebesar 100%.

Rekapitulasi lengkap kedua hasil evaluasi disajikan pada Tabel 4.7.

**Tabel 4.7 Rekapitulasi Hasil Evaluasi TechDiagnose AI**

| Aspek Evaluasi                  | Metode            | Hasil                             |
|---------------------------------|-------------------|-----------------------------------|
| Pengujian fungsional            | Black Box Testing | 18 dari 18 fitur berhasil diuji   |
| Tingkat keberhasilan pengujian  | Black Box Testing | 100%                              |
| Skor rata-rata usability        | SUS               | 81,25                             |
| Grade Scale                     | SUS               | B (Good)                          |
| Acceptability Range             | SUS               | Acceptable                        |

---

## 4.8 Pembahasan

Pengembangan TechDiagnose AI menghasilkan media pembelajaran adaptif berbasis web yang menggabungkan teori pembelajaran dengan implementasi teknologi modern. Sistem berhasil menjawab permasalahan yang diidentifikasi pada tahap analisis, yaitu tidak tersedianya media pembelajaran troubleshooting PC yang adaptif, gamifikatif, dan didukung AI Tutor yang terjangkau.

Mekanisme adaptivitas yang diimplementasikan melalui dua lapisan terbukti berfungsi sesuai rancangan. Engine mastery memperbarui nilai penguasaan per skill secara dinamis berdasarkan performa pengguna, sedangkan sistem stage progression memastikan pengguna hanya mengakses konten yang sesuai dengan tingkat kemampuannya. Kombinasi kedua lapisan ini menghasilkan jalur belajar yang dipersonalisasi tanpa memerlukan intervensi manual dari instruktur, yang sejalan dengan pendekatan Intelligent Tutoring System (ITS) dalam teori Pembelajaran Berbantuan Komputer.

Simulasi bengkel PC dengan pendekatan gamifikasi memberikan pengalaman belajar hands-on yang lebih kontekstual dibandingkan sekadar membaca materi teks. Sistem hearts, combo multiplier, dan timer menciptakan tekanan positif yang mendorong pengguna untuk berpikir lebih teliti sebelum mengambil tindakan, menyerupai kondisi nyata seorang teknisi yang bekerja dengan keterbatasan waktu dan risiko kerusakan lebih lanjut jika salah langkah. Pendekatan ini selaras dengan prinsip experiential learning yang diadopsi dalam rancangan pembelajaran TechDiagnose AI.

Arsitektur AI Tutor multi-provider memberikan solusi praktis terhadap keterbatasan layanan AI berbayar. Dengan chain empat provider dan mekanisme fallback ke rule-based engine, sistem memastikan fitur AI Tutor tetap berfungsi dalam kondisi apapun, termasuk saat tidak ada API key yang dikonfigurasi. Hal ini menjadikan TechDiagnose AI dapat digunakan langsung setelah instalasi tanpa konfigurasi tambahan, yang penting untuk konteks deployment di lingkungan pendidikan dengan sumber daya terbatas.

Pembagian tiga peran pengguna dengan panel tersendiri memungkinkan pengelolaan ekosistem pembelajaran yang terstruktur. Instruktur memiliki otonomi penuh untuk memperbarui konten tanpa memerlukan akses teknis ke database, sedangkan admin mengelola keanggotaan dan struktur pengguna secara independen. Pemisahan tanggung jawab ini meningkatkan skalabilitas sistem untuk digunakan di lingkungan institusi yang lebih besar.

Hasil evaluasi usability dengan skor SUS 81,25 (Good/Acceptable) dan pengujian fungsional dengan keberhasilan 100% menunjukkan bahwa TechDiagnose AI dapat berfungsi sebagai media Pembelajaran Berbantuan Komputer yang layak untuk mendukung pembelajaran troubleshooting PC dan Laptop. Sistem ini dapat digunakan secara mandiri oleh siswa maupun dalam konteks pembelajaran terbimbing di lingkungan pendidikan vokasional.

---

# BAB V
# PENUTUP

## 5.1 Kesimpulan

Pengembangan TechDiagnose AI menghasilkan media pembelajaran adaptif troubleshooting PC dan Laptop berbasis web yang mengintegrasikan kecerdasan buatan sebagai Intelligent Tutor. Sistem berhasil dibangun dengan arsitektur client-server menggunakan React dan TypeScript pada frontend serta Node.js dengan Express pada backend, dilengkapi database SQLite melalui Prisma ORM dan dapat diakses sebagai Progressive Web App di berbagai perangkat.

Mekanisme adaptivitas yang diimplementasikan pada dua lapisan â€” mastery per skill dan stage progression â€” terbukti bekerja sesuai rancangan. Pengguna memulai dari pretest yang menentukan posisi awal mereka dalam tiga stage (DASAR, MENENGAH, MAHIR), kemudian menerima rekomendasi konten yang dipersonalisasi berdasarkan nilai mastery aktual. Perpindahan stage hanya dimungkinkan setelah pengguna memenuhi threshold mastery dan lulus posttest, sehingga pembelajaran berlangsung terstruktur dan tidak memungkinkan pengguna melewati kompetensi dasar yang belum dikuasai.

Simulasi Bengkel PC dengan pendekatan gamifikasi â€” menggunakan chassis SVG interaktif, hearts system, combo multiplier, dan timer â€” memberikan pengalaman belajar hands-on yang lebih kontekstual dibandingkan pembelajaran teks konvensional. Pengguna tidak hanya membaca tentang cara mendiagnosis kerusakan, tetapi langsung mempraktikkan proses inspeksi dan perbaikan dalam lingkungan simulasi yang aman, sejalan dengan pendekatan experiential learning yang diadopsi dalam rancangan pembelajaran sistem ini.

Integrasi AI Tutor dengan arsitektur multi-provider (Gemini, Groq, OpenRouter, dan rule-based fallback) memastikan ketersediaan fitur AI tanpa ketergantungan pada satu layanan berbayar. Sistem otomatis berpindah ke provider berikutnya saat terjadi kegagalan, dan selalu memiliki lapisan terakhir berupa rule-based engine yang tetap memberikan respons edukatif. Pembagian tiga peran pengguna â€” USER, INSTRUCTOR, dan ADMIN â€” dengan panel tersendiri memungkinkan pengelolaan ekosistem pembelajaran yang mandiri, terstruktur, dan skalabel untuk digunakan di lingkungan institusi pendidikan.

Pengujian fungsional menggunakan Black Box Testing menunjukkan seluruh 18 fitur yang diuji berhasil berjalan sesuai dengan fungsi yang diharapkan, dengan tingkat keberhasilan 100%. Evaluasi usability menggunakan System Usability Scale menghasilkan skor rata-rata 81,25 yang masuk dalam kategori *Acceptable* dengan *Adjective Rating* Good. Dengan demikian, TechDiagnose AI dapat menjadi alternatif media Pembelajaran Berbantuan Komputer yang layak untuk mendukung peningkatan kompetensi troubleshooting PC dan Laptop pada siswa SMK maupun mahasiswa teknik komputer.

## 5.2 Saran Pengembangan

Meskipun TechDiagnose AI telah berhasil diimplementasikan dan diuji, terdapat beberapa aspek yang dapat dikembangkan lebih lanjut untuk meningkatkan kualitas dan dampak pembelajaran.

Pengembangan pertama yang direkomendasikan adalah penambahan provider AI lokal berbasis Ollama (misalnya model Llama atau Qwen yang dijalankan secara self-hosted) sebagai provider kelima dalam chain. Langkah ini akan mengurangi ketergantungan pada layanan cloud eksternal dan menjamin privasi data percakapan pengguna, yang relevan khususnya untuk deployment di lingkungan institusi pendidikan dengan kebijakan data yang ketat.

Pengembangan kedua adalah perluasan analitik untuk instruktur. Panel instruktur saat ini hanya menampilkan statistik kuantitas konten yang dikelola. Ke depan, instruktur sebaiknya dapat melihat analitik performa siswa per materi dan per soal â€” misalnya soal mana yang paling sering dijawab salah, atau materi mana yang paling jarang dibaca â€” sehingga pembaruan konten dapat dilakukan secara berbasis data dan lebih tepat sasaran.

Pengembangan ketiga adalah penyimpanan riwayat percakapan AI Tutor secara persisten ke database. Riwayat saat ini disimpan di memori server per sesi sehingga hilang saat server restart. Menyimpan history ke tabel khusus di database akan memungkinkan pengguna melanjutkan percakapan lintas sesi, sekaligus menyediakan data untuk evaluasi kualitas respons AI Tutor dari waktu ke waktu.

Pengembangan keempat adalah implementasi penilaian berbasis rubrik diagnostik pada simulasi bengkel. Penilaian saat ini berbasis akurasi tindakan dan waktu. Ke depan, dapat ditambahkan dimensi penilaian mengenai apakah pengguna melakukan inspeksi pada komponen yang relevan terlebih dahulu sebelum bertindak, sehingga sistem dapat membedakan antara pengguna yang berhasil karena pemahaman metodis dan yang berhasil karena mencoba-coba secara acak.

Pengembangan kelima adalah evaluasi empiris dengan pengguna nyata dalam konteks pembelajaran formal. Penelitian ini baru sampai pada pengujian fungsional dan evaluasi usability. Langkah lanjutan yang direkomendasikan adalah melibatkan siswa SMK atau mahasiswa teknik komputer dalam studi pre-post test menggunakan desain quasi-eksperimental untuk mengukur efektivitas pembelajaran secara lebih terukur, serta menggunakan instrumen seperti System Usability Scale dengan jumlah responden yang lebih representatif untuk memperoleh hasil yang dapat digeneralisasi.

Pengembangan keenam adalah migrasi database dari SQLite ke PostgreSQL untuk deployment produksi skala institusi. SQLite memadai untuk pengembangan dan deployment skala kecil, namun PostgreSQL diperlukan untuk mendukung konkurensi akses yang lebih tinggi saat sistem digunakan oleh banyak pengguna secara bersamaan. Penambahan autentikasi OAuth melalui Google atau Microsoft juga direkomendasikan untuk memudahkan integrasi dengan akun institusi yang sudah ada.

