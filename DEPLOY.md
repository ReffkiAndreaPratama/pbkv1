# Deploy Gratis: Vercel + Render + Neon

Panduan deploy tanpa biaya untuk TechDiagnose AI.

| Bagian | Layanan | Free tier |
|---|---|---|
| Frontend (React/Vite) | [Vercel](https://vercel.com) | Hobby, gratis non-komersial |
| Backend (Express) | [Render](https://render.com) | Web Service gratis, 750 jam/bulan |
| Database (PostgreSQL) | [Neon](https://neon.tech) | Gratis permanen, 1 GB |

> Catatan: backend gratis Render **tidur setelah 15 menit tidak ada akses**. Request pertama setelah tidur butuh ±1 menit untuk bangun. Ini normal.

---

## 0. Persiapan

1. Repo sudah ada di GitHub.
2. Node.js 20+ terpasang di komputer (untuk seeding manual jika perlu).

---

## 1. Database: Neon (gratis permanen)

1. Buka https://neon.tech → daftar (GitHub/Google, **tanpa kartu kredit**).
2. **Create project** → pilih region terdekat (mis. Singapore).
3. Salin **connection string**, bentuknya:
   ```
   postgresql://user:password@ep-xxxx.ap-southeast-1.aws.neon.tech/neondb?sslmode=require
   ```
4. Simpan string ini — nanti dipakai sebagai `DATABASE_URL`.

> Jangan pakai free Postgres Render: datanya dihapus setelah 30 hari.

---

## 2. Backend: Render

File `render.yaml` di root repo sudah disiapkan.

1. Buka https://render.com → daftar dengan GitHub.
2. **New +** → **Blueprint** → pilih repo ini.
3. Render membaca `render.yaml`. Isi env yang diminta:
   - `DATABASE_URL` → connection string Neon dari langkah 1
   - `FRONTEND_URL` → sementara isi `https://placeholder.vercel.app` (diperbarui nanti)
   - `GEMINI_API_KEY` / `GROQ_API_KEY` / `OPENROUTER_API_KEY` → opsional, boleh dikosongkan
   - `JWT_SECRET` dibuat otomatis oleh Render
4. Klik **Apply / Deploy** dan tunggu sampai **Live**.
5. Catat URL backend, mis. `https://techdiagnose-api.onrender.com`.
6. Tes: buka `https://techdiagnose-api.onrender.com/api/health` → harus muncul `{"ok":true,...}`.

Build yang dijalankan Render:
- menyalin `schema.prod.prisma` (PostgreSQL) menjadi `schema.prisma`
- `prisma generate` + `npm run build`
- start: `prisma db push` (aman, idempoten) lalu `node dist/index.js`

### Seed database (sekali saja)

Setelah backend Live, isi database dengan data awal:

- Render Dashboard → service backend → tab **Shell**, jalankan:
  ```bash
  npx tsx prisma/seed.ts
  ```

Jika Shell tidak tersedia di plan gratis, jalankan dari komputer (pakai PowerShell):

```powershell
cd backend
$env:DATABASE_URL="postgresql://...connection-string-neon..."
Copy-Item prisma/schema.prod.prisma prisma/schema.prisma
npx prisma generate
npx prisma db push
npx tsx prisma/seed.ts
# kembalikan ke SQLite untuk development lokal:
git checkout -- prisma/schema.prisma
npx prisma generate
```

> ⚠️ `seed.ts` **menghapus semua data** lalu mengisi ulang. Jangan jalankan di database yang sudah dipakai.

Akun hasil seed:
- Admin: `admin@TechDiagnose.app` / `admin1234`
- Siswa: `demo1@TechDiagnose.app` / `demo1234`

---

## 3. Frontend: Vercel

1. Buka https://vercel.com → daftar dengan GitHub.
2. **Add New → Project** → import repo ini.
3. Setting:
   - **Root Directory**: `frontend`
   - **Framework Preset**: Vite
   - Build Command: `npm run build`
   - Output Directory: `dist`
4. **Environment Variables**:
   ```
   VITE_API_BASE=https://techdiagnose-api.onrender.com
   ```
   (ganti dengan URL Render kamu)
5. **Deploy** → catat URL, mis. `https://TechDiagnose-xyz.vercel.app`.

`frontend/vercel.json` sudah menangani SPA routing, cache asset, service worker PWA, dan header keamanan.

---

## 4. Sambungkan backend dan frontend

Kembali ke Render → service backend → **Environment** → ubah:

```
FRONTEND_URL=https://TechDiagnose-xyz.vercel.app
```

Simpan → Render restart otomatis. Ini diperlukan agar CORS mengizinkan frontend.

---

## 5. API key AI (opsional)

Tanpa key, AI tutor tetap jalan dalam mode offline (rule-based).

- **Gemini** (gratis): https://aistudio.google.com/app/apikey
- **Groq** (gratis): https://console.groq.com/keys
- **OpenRouter** (gratis): https://openrouter.ai/settings/keys

Isi salah satu/semua di Environment Variables Render, lalu restart service.

---

## Checklist

- [ ] Neon project dibuat, connection string disalin
- [ ] Render backend Live dan `/api/health` OK
- [ ] Seed database berhasil
- [ ] Vercel frontend Live
- [ ] `VITE_API_BASE` di Vercel benar
- [ ] `FRONTEND_URL` di Render benar
- [ ] Login admin berhasil dari URL Vercel
- [ ] AI tutor merespons (jika key diisi)

---

## Troubleshooting

**Backend lambat saat pertama dibuka**
Free service tidur setelah 15 menit idle. Tunggu ±1 menit, lalu refresh.

**CORS error di browser**
Pastikan `FRONTEND_URL` di Render persis sama dengan URL Vercel (tanpa trailing slash).

**Database error / Prisma cannot connect**
Pastikan `DATABASE_URL` Neon lengkap dan ada `?sslmode=require`.

**Build gagal di Render: Prisma Client belum ada**
Render harus menjalankan `npx prisma generate` di build command (sudah ada di `render.yaml`).

**Login gagal setelah deploy**
Database belum di-seed → jalankan seed (lihat langkah 2).

**Frontend menembak `localhost:5000`**
`VITE_API_BASE` belum diisi di Vercel → isi lalu redeploy.
