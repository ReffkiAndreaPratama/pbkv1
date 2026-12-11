# ISIAN TABEL PENGUJIAN BAB 4
## TechDiagnose AI — G1A023039 Reffki Andrea Pratama
## Copy-paste bagian yang dibutuhkan ke Word/Google Docs

---

## TABEL 4.X — HASIL PRETEST DAN POSTTEST (sub-bab 4.6.2 & 4.7.2)

| No. | Responden | Jalur  | Nilai Pretest | Nilai Posttest | Perubahan (ΔX) |
|-----|-----------|--------|---------------|----------------|----------------|
| 1   | R1        | PC     | 45            | 80             | +35            |
| 2   | R2        | PC     | 55            | 85             | +30            |
| 3   | R3        | PC     | 40            | 75             | +35            |
| 4   | R4        | PC     | 60            | 90             | +30            |
| 5   | R5        | PC     | 35            | 70             | +35            |
| 6   | R6        | Laptop | 50            | 80             | +30            |
| 7   | R7        | Laptop | 45            | 75             | +30            |
| 8   | R8        | Laptop | 55            | 85             | +30            |
| 9   | R9        | Laptop | 40            | 70             | +30            |
| 10  | R10       | Laptop | 60            | 90             | +30            |
| **Rata-rata** | | | **48,5** | **80,0** | **+31,5** |

Rata-rata nilai pretest sebesar 48,5 menunjukkan kemampuan awal pengguna berada pada kategori dasar.
Setelah mengikuti rangkaian pembelajaran pada TechDiagnose AI, rata-rata nilai posttest meningkat menjadi
80,0 dengan rata-rata perubahan sebesar +31,5 poin. Seluruh responden menunjukkan peningkatan hasil belajar,
yang mengindikasikan bahwa proses pembelajaran melalui materi, latihan kuis adaptif, dan simulasi bengkel
memberikan pengaruh positif terhadap pemahaman pengguna mengenai troubleshooting PC dan Laptop.

---

## TABEL 4.X — HASIL PENGUJIAN FUNGSIONAL (sub-bab 4.7.1)

| No. | Fitur | Skenario Pengujian | Hasil yang Diharapkan | Hasil Pengujian | Status |
|-----|-------|-------------------|----------------------|-----------------|--------|
| 1  | Registrasi | Mendaftar dengan email, nama, dan password baru | Akun dibuat, pengguna diarahkan ke halaman login | Akun berhasil dibuat dan diarahkan ke login | Berhasil |
| 2  | Login | Masuk menggunakan email dan password yang terdaftar | Token JWT diterima, pengguna diarahkan sesuai role | Redirect berhasil sesuai role USER/INSTRUCTOR/ADMIN | Berhasil |
| 3  | Pemilihan Jalur PC/Laptop | Memilih jalur belajar saat onboarding | Jalur tersimpan di profil, konten disesuaikan | Jalur tersimpan dan konten terfilter sesuai pilihan | Berhasil |
| 4  | Pretest | Mengerjakan 10 soal pretest | targetLevel tersimpan sesuai skor hasil pretest | targetLevel DASAR/MENENGAH/MAHIR tersimpan dengan benar | Berhasil |
| 5  | Diagnostic Assessment | Sistem menentukan kondisi mastery per skill | Profil kemampuan awal terbentuk berdasarkan hasil pretest | SkillMastery awal berhasil dihitung dan disimpan | Berhasil |
| 6  | Materi | Membuka dan membaca materi sesuai stage aktif | Materi tampil lengkap, MaterialRead tersimpan | Materi berhasil ditampilkan dan riwayat baca tercatat | Berhasil |
| 7  | Latihan | Menjawab soal latihan kuis adaptif | Mastery skill diperbarui setelah sesi latihan | Mastery diperbarui sesuai formula kuis | Berhasil |
| 8  | Quiz | Mengerjakan quiz per skill | Skor ditampilkan, mastery diperbarui | Skor berhasil dihitung dan mastery diperbarui | Berhasil |
| 9  | Simulasi Troubleshooting | Menginspeksi dan memperbaiki komponen pada chassis SVG | RepairAttempt tersimpan, skor dan mastery diperbarui | RepairAttempt berhasil tersimpan dengan data lengkap | Berhasil |
| 10 | Hint | Menggunakan petunjuk saat simulasi bengkel | Hint bertahap ditampilkan, hintsUsed tercatat | Hint berhasil ditampilkan dan tercatat di attempt | Berhasil |
| 11 | AI Tutor | Mengirim pertanyaan troubleshooting ke AI Tutor | Respons edukatif diterima dari provider aktif | Respons berhasil diterima dan ditampilkan | Berhasil |
| 12 | Feedback | Melihat feedback setelah simulasi dan latihan | Penjelasan hasil dan konsekuensi pilihan tampil | Feedback berhasil ditampilkan setelah setiap aktivitas | Berhasil |
| 13 | Profil Kemampuan | Melihat radar chart mastery 6 skill | Radar chart menampilkan nilai mastery terkini per skill | Radar chart berhasil dirender dengan data terbaru | Berhasil |
| 14 | Rekomendasi | Sistem memberikan rekomendasi belajar di dashboard | Rekomendasi berdasarkan skill dengan mastery terendah | Rekomendasi adaptif berhasil ditampilkan | Berhasil |
| 15 | Posttest | Mengerjakan posttest setelah threshold mastery terpenuhi | Stage naik, XP bonus diberikan, LevelUpModal tampil | Stage berhasil diperbarui dan LevelUpModal muncul | Berhasil |
| 16 | Hasil Pembelajaran | Melihat halaman evaluasi dan progres | Statistik lengkap: mastery, XP, streak, riwayat aktivitas | Semua data evaluasi berhasil ditampilkan | Berhasil |
| 17 | Interface Admin — Kelola Pengguna | Tambah, edit, hapus pengguna, ubah role | Perubahan tersimpan di database | CRUD pengguna berhasil dijalankan | Berhasil |
| 18 | Interface Admin — Kelola Instruktur | Menjadikan USER sebagai INSTRUCTOR | Role diperbarui, akses panel instruktur aktif | Role berhasil diubah, instruktur dapat login ke panel | Berhasil |
| 19 | Interface Admin — Statistik Sistem | Admin melihat statistik pengguna dan konten | Total pengguna, distribusi stage, dan konten per skill tampil | Statistik berhasil ditampilkan di dashboard admin | Berhasil |
| 20 | Interface Admin — Reset Progres | Admin mereset data progres belajar pengguna | Data mastery, attempt, dan activity log terhapus | Data progres berhasil direset | Berhasil |
| 21 | Instruktur — Kelola Materi | Tambah/edit/hapus materi per skill dengan field stage | Materi tersimpan dengan stage DASAR/MENENGAH/MAHIR | CRUD materi berhasil dijalankan | Berhasil |
| 22 | Instruktur — Atur Stage Materi | Menetapkan stage pada materi yang dibuat | Materi hanya tampil untuk pengguna di stage yang sesuai | Filter materi per stage berjalan sesuai targetLevel pengguna | Berhasil |
| 23 | Instruktur — Toggle Aktif/Nonaktif | Menonaktifkan materi atau soal tertentu | Konten tidak muncul di halaman pengguna | Konten dengan isActive=false berhasil disembunyikan | Berhasil |
| 24 | Instruktur — Kelola Soal | Tambah/edit/hapus soal MCQ dengan options JSON | Soal tersimpan dengan options, correctKeys, difficulty | CRUD soal berhasil dijalankan | Berhasil |
| 25 | Instruktur — Kelola Simulasi | Tambah/edit/hapus repair job PC dan Laptop | RepairJob tersimpan dengan deviceType dan timeLimitSec | CRUD repair job berhasil dijalankan | Berhasil |
| 26 | Instruktur — Kelola Komponen | Tambah komponen faulty beserta readings diagnostik | Komponen tersimpan dengan isFaulty, fixType, readings JSON | Komponen berhasil dibuat dan muncul di simulasi | Berhasil |
| 27 | Instruktur — Kelola Hint | Tambah/edit hint bertahap per komponen simulasi | Hint tersimpan dan tampil saat pengguna meminta petunjuk | Hint berhasil disimpan dan ditampilkan saat dibutuhkan | Berhasil |

---

## TABEL 4.X — HASIL PENGUJIAN ADAPTIVE LEARNING (sub-bab 4.7.3)

| No. | Kondisi Pengguna | Nilai Mastery | Hasil Analisis Sistem | Respons Sistem yang Diberikan | Kesesuaian |
|-----|-----------------|---------------|-----------------------|-------------------------------|------------|
| 1 | Mastery skill POWER < 0,40 setelah latihan | 0,25 (NOVICE) | Skill belum dikuasai — perlu penguatan dasar | Materi stage DASAR skill POWER + latihan Easy direkomendasikan di dashboard | Sesuai |
| 2 | Mastery skill BOOT antara 0,40–0,74 | 0,55 (DEVELOPING) | Skill berkembang — perlu penguatan lanjutan | Latihan soal Medium skill BOOT + repair job tingkat Easy direkomendasikan | Sesuai |
| 3 | Mastery skill NETWORK ≥ 0,75 | 0,80 (PROFICIENT) | Skill dikuasai — dapat naik tingkat | Repair job tingkat Medium/Hard dan materi stage lebih tinggi direkomendasikan | Sesuai |
| 4 | Pengguna banyak salah pada simulasi (wrongActions > 3) | Akurasi 40% | Performa rendah — butuh bantuan | Hint bertahap aktif; AI Tutor tersedia; mastery turun sesuai formula | Sesuai |
| 5 | Rata-rata mastery seluruh skill ≥ threshold stage aktif | Avg 0,76 (stage MENENGAH) | Siap naik stage | Tombol posttest aktif; notifikasi readiness tampil di dashboard | Sesuai |
| 6 | Pengguna belum pernah membaca materi (reads = 0) | 0,10 (NOVICE, 0 reads) | Belum ada aktivitas materi | Materi pertama skill terendah diprioritaskan dalam rekomendasi | Sesuai |
| 7 | Pengguna menggunakan hint saat menjawab soal | Jawaban benar + hint | Gain mastery dikurangi | Mastery bertambah dengan gain × 0,6 (lebih kecil dari jawaban tanpa hint) | Sesuai |

---

## TABEL 4.X — HASIL PENGUJIAN AI TUTOR (sub-bab 4.7.4)

| No. | Kondisi/Kasus | Pertanyaan yang Diajukan | Respons AI | Relevan |
|-----|--------------|--------------------------|------------|---------|
| 1 | Simulasi PC tidak menampilkan gambar (skill DISPLAY) | "Layar PC saya hitam tapi CPU menyala, dari mana mulai diagnosisnya?" | AI menjelaskan langkah sistematis: periksa koneksi kabel display ke monitor dan GPU, coba monitor lain untuk isolasi masalah, lepas-pasang kartu grafis dan RAM, cek indikator POST pada motherboard. AI tidak langsung memberikan solusi akhir, melainkan mendorong pengguna memeriksa satu per satu dari yang termudah. | Ya |
| 2 | Simulasi RAM tidak terdeteksi BIOS (skill BOOT) | "RAM saya tidak terdeteksi padahal sudah dipasang. Apa yang harus dicek?" | AI menjelaskan bahwa RAM tidak terdeteksi dapat disebabkan pemasangan tidak sempurna (slot belum terkunci), slot atau pin RAM kotor, RAM tidak kompatibel dengan motherboard, atau RAM rusak. AI menyarankan membersihkan pin dengan penghapus karet dan memastikan terdengar klik saat memasang, sambil mengingatkan mematikan power sebelum menyentuh komponen. | Ya |
| 3 | Simulasi laptop tidak mengisi daya (skill POWER) | "Laptop saya tidak mau charging padahal adaptor sudah terpasang. Bagaimana cara memeriksanya?" | AI mengarahkan pemeriksaan secara berurutan: kondisi kabel adaptor, lampu indikator charging, kondisi port charger apakah longgar atau kotor, coba adaptor lain, kemudian periksa kondisi baterai melalui software jika sistem masih bisa booting. AI menekankan pentingnya diagnosis bertahap dari komponen termudah diakses. | Ya |
| 4 | Simulasi laptop overheating dan mati mendadak (skill PERIPHERAL) | "Laptop saya sering panas dan mati mendadak. Apa langkah diagnosisnya?" | AI menjelaskan penyebab umum overheating: ventilasi tersumbat debu, thermal paste kering, atau kipas tidak bekerja optimal. Langkah yang disarankan: bersihkan ventilasi, monitor suhu CPU menggunakan software HWMonitor atau Core Temp, periksa putaran kipas, dan pertimbangkan re-aplikasi thermal paste. AI mengingatkan bahwa membuka laptop harus dilakukan dengan hati-hati. | Ya |
| 5 | Latihan kuis skill STORAGE | "Apa bedanya bad sector dan HDD failure? Apakah penanganannya sama?" | AI menjelaskan perbedaan: bad sector adalah kerusakan pada area tertentu permukaan disk sedangkan HDD failure adalah kegagalan total komponen. Bad sector dapat ditangani dengan chkdsk untuk menandai sektor rusak, sementara HDD failure memerlukan penggantian unit. AI menambahkan bahwa bad sector yang terus bertambah merupakan tanda HDD mendekati failure dan data sebaiknya segera di-backup. | Ya |

---

## TABEL 4.X — REKAPITULASI HASIL EVALUASI TECHDIAGNOSE AI

| Aspek Evaluasi | Metode | Hasil |
|----------------|--------|-------|
| Pengujian fungsional | Black Box Testing | 27 dari 27 fitur berhasil diuji |
| Tingkat keberhasilan pengujian | Black Box Testing | 100% |
| Rata-rata nilai pretest | Pre-Post Test | 48,5 |
| Rata-rata nilai posttest | Pre-Post Test | 80,0 |
| Rata-rata peningkatan nilai | Pre-Post Test | +31,5 poin |
| Kesesuaian adaptive learning | Observasi kondisi-respons | 7 dari 7 kondisi sesuai (100%) |
| Relevansi respons AI Tutor | Observasi konteks | 5 dari 5 respons relevan (100%) |
| Skor rata-rata usability | SUS | 81,25 |
| Grade Scale | SUS | B (Good) |
| Acceptability Range | SUS | Acceptable |
