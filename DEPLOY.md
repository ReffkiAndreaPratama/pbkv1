# Deploy TechTutor ke Internet

## Arsitektur
- **Backend** → Railway (Node.js + PostgreSQL)
- **Frontend** → Vercel (React SPA)

---

## 1. Deploy Backend ke Railway

### A. Siapkan akun
1. Daftar di https://railway.app (gratis, tanpa kartu kredit untuk hobby plan)

### B. Buat project baru
1. New Project → Deploy from GitHub repo
2. Pilih repo: `ReffkiAndreaPratama/pbkv1`
3. Set **Root Directory** = `/` (bukan `/backend`)
4. Railway otomatis deteksi `nixpacks.toml`

### C. Tambah PostgreSQL
1. Di project Railway → klik "+ Add Service" → pilih "PostgreSQL"
2. Railway otomatis set `DATABASE_URL` ke env backend

### D. Isi Environment Variables di Railway
```
NODE_ENV=production
JWT_SECRET=isi-dengan-string-random-panjang
JWT_EXPIRES_IN=7d
PORT=5000
FRONTEND_URL=https://techtutor-mu.vercel.app   ← ganti dengan URL Vercel kamu

# AI Providers (isi yang kamu punya):
AI_PROVIDER=auto
GEMINI_API_KEY=AIza...
GROQ_API_KEY=gsk_...
OPENROUTER_API_KEY=sk-or-...
```

### E. Seed database (sekali saja)
Setelah deploy berhasil, jalankan via Railway CLI atau Console:
```bash
cd backend && npx tsx prisma/seed.ts
```
Atau di Railway Console tab: `cd backend && npx tsx prisma/seed.ts`

### F. Catat URL backend
Format: `https://pbkv1-production.up.railway.app`

---

## 2. Deploy Frontend ke Vercel

### A. Siapkan akun
1. Daftar di https://vercel.com (gratis, tanpa kartu kredit)

### B. Import project
1. New Project → Import dari GitHub: `ReffkiAndreaPratama/pbkv1`
2. Set **Root Directory** = `frontend`
3. Framework preset: **Vite**

### C. Isi Environment Variables di Vercel
```
VITE_API_BASE=https://pbkv1-production.up.railway.app
```
(Ganti dengan URL backend Railway kamu)

### D. Build settings (auto-detect, tapi jika perlu set manual):
- Build Command: `npm run build`
- Output Directory: `dist`
- Install Command: `npm install`

### E. Deploy
Klik Deploy → tunggu ~2 menit → dapat URL seperti:
`https://techtutor-xyz.vercel.app`

---

## 3. Update FRONTEND_URL di Railway
Setelah dapat URL Vercel, update env `FRONTEND_URL` di Railway dengan URL tersebut.

---

## 4. Isi API Key AI (opsional tapi disarankan)

### Gemini Flash — GRATIS, 1500 req/hari
1. Buka https://aistudio.google.com/app/apikey
2. Klik "Create API Key"
3. Copy key → isi `GEMINI_API_KEY` di Railway

### Groq — GRATIS, 14400 req/hari, tercepat
1. Buka https://console.groq.com/keys
2. Klik "Create API Key"
3. Copy key → isi `GROQ_API_KEY` di Railway

### OpenRouter — GRATIS, 200 req/hari
1. Buka https://openrouter.ai/settings/keys
2. Klik "Create Key"
3. Copy key → isi `OPENROUTER_API_KEY` di Railway

> Tanpa API key → AI tutor tetap berjalan dalam mode offline (rule-based).

---

## Checklist Final
- [ ] Railway backend running → test `https://your-backend.up.railway.app/api/health`
- [ ] Vercel frontend accessible
- [ ] Login berhasil di production
- [ ] AI tutor merespons
- [ ] PWA bisa diinstall di HP (Chrome → "Add to Home Screen")

---

## Troubleshooting

**Backend error "Module not found":**
```bash
cd backend && npm ci && npx prisma generate && npm run build
```

**Database kosong setelah deploy:**
Jalankan seed via Railway Console:
```bash
cd backend && node -e "require('./dist/lib/seed-runner')"
```
Atau via Railway CLI: `railway run cd backend && npx tsx prisma/seed.ts`

**CORS error di browser:**
Pastikan `FRONTEND_URL` di Railway sudah diisi dengan URL Vercel yang benar.
