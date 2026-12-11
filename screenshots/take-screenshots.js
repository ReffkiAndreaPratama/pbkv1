/**
 * Screenshot semua halaman TechDiagnose AI untuk laporan PBK.
 * Jalankan: node screenshots/take-screenshots.js
 */
const { chromium } = require("D:\\projects\\pbkv1\\node_modules\\playwright");
const path = require("path");
const fs = require("fs");

const BASE = "http://localhost:5173";
const OUT  = path.join(__dirname);
const W = 1440, H = 900;

// Credential
const USERS = {
  user:       { email: "siswa@TechDiagnose.app",  pass: "siswa1234" },
  instructor: { email: "guru@TechDiagnose.app",   pass: "guru1234" },
  admin:      { email: "admin@TechDiagnose.app",  pass: "admin1234" },
};

async function login(page, role) {
  await page.goto(`${BASE}/login`, { waitUntil: "networkidle" });
  await page.fill('input[type="email"]', USERS[role].email);
  await page.fill('input[type="password"]', USERS[role].pass);
  await page.click('button[type="submit"]');
  await page.waitForTimeout(2000);
}

async function snap(page, filename, options = {}) {
  const { selector, fullPage = false, wait = 800 } = options;
  await page.waitForTimeout(wait);
  if (selector) {
    const el = page.locator(selector).first();
    await el.waitFor({ timeout: 5000 }).catch(() => {});
    const shot = await el.screenshot({ path: path.join(OUT, filename) }).catch(() => null);
    if (!shot) await page.screenshot({ path: path.join(OUT, filename), fullPage });
  } else {
    await page.screenshot({ path: path.join(OUT, filename), fullPage });
  }
  console.log("✓", filename);
}

(async () => {
  const browser = await chromium.launch({ headless: true, args: ["--no-sandbox"] });
  const ctx = await browser.newContext({ viewport: { width: W, height: H } });
  const page = await ctx.newPage();

  // ---- 1. Halaman Login ----
  await page.goto(`${BASE}/login`, { waitUntil: "networkidle" });
  await snap(page, "01-login.png");

  // ---- 2. Halaman Landing / Register ----
  await page.goto(`${BASE}/register`, { waitUntil: "networkidle" });
  await snap(page, "02-register.png");

  // ======================= USER FLOW =======================
  await login(page, "user");

  // 3. Dashboard
  await page.goto(`${BASE}/dashboard`, { waitUntil: "networkidle" });
  await snap(page, "03-dashboard.png", { fullPage: false, wait: 1200 });

  // 4. Dashboard full (scroll)
  await snap(page, "03b-dashboard-full.png", { fullPage: true, wait: 500 });

  // 5. Pretest (Asesmen Naik Level)
  await page.goto(`${BASE}/pretest`, { waitUntil: "networkidle" });
  await snap(page, "04-pretest-briefing.png", { wait: 1000 });

  // Klik mulai jika ada tombol
  const mulaiBtn = page.locator("button", { hasText: /mulai|start|lanjut/i }).first();
  await mulaiBtn.click().catch(() => {});
  await snap(page, "04b-pretest-soal.png", { wait: 1000 });

  // 6. Materi
  await page.goto(`${BASE}/materials`, { waitUntil: "networkidle" });
  await snap(page, "05-materi-list.png", { wait: 1200 });

  // 7. Detail materi (klik materi pertama)
  const firstMat = page.locator("a[href*='/materials/'], button").filter({ hasText: /baca|buka|lihat|detail/i }).first();
  await firstMat.click().catch(async () => {
    // fallback: coba klik card pertama
    await page.locator("[class*='card'], article, [data-testid]").first().click().catch(() => {});
  });
  await snap(page, "05b-materi-detail.png", { wait: 1000 });

  // 8. Latihan / Kuis
  await page.goto(`${BASE}/practice`, { waitUntil: "networkidle" });
  await snap(page, "06-latihan-kuis.png", { wait: 1200 });

  // 9. Simulasi Bengkel — list
  await page.goto(`${BASE}/repair`, { waitUntil: "networkidle" });
  await snap(page, "07-simulasi-bengkel-list.png", { wait: 1500 });

  // 10. Simulasi Bengkel — play (klik pertama)
  const repairCard = page.locator("button", { hasText: /mulai|kerjakan|mainkan|play/i }).first();
  await repairCard.click().catch(() => {});
  await page.waitForTimeout(1500);
  await snap(page, "07b-simulasi-bengkel-play.png", { wait: 800 });

  // 11. Simulasi Kasus (decision tree)
  await page.goto(`${BASE}/simulation`, { waitUntil: "networkidle" });
  await snap(page, "08-simulasi-kasus-list.png", { wait: 1200 });

  // 12. AI Tutor
  await page.goto(`${BASE}/ai-tutor`, { waitUntil: "networkidle" });
  await snap(page, "09-ai-tutor.png", { wait: 1000 });
  // Ketik pesan demo
  const chatInput = page.locator("textarea, input[placeholder*='pesan'], input[placeholder*='tanya']").first();
  await chatInput.fill("Bagaimana cara mendiagnosis PC yang tidak menyala?").catch(() => {});
  await snap(page, "09b-ai-tutor-input.png");

  // 13. Posttest
  await page.goto(`${BASE}/posttest`, { waitUntil: "networkidle" });
  await snap(page, "10-posttest.png", { wait: 1200 });

  // 14. Evaluasi / Progres
  await page.goto(`${BASE}/evaluation`, { waitUntil: "networkidle" });
  await snap(page, "11-evaluasi.png", { fullPage: false, wait: 1200 });
  await snap(page, "11b-evaluasi-full.png", { fullPage: true, wait: 500 });

  // 15. Progress
  await page.goto(`${BASE}/progress`, { waitUntil: "networkidle" });
  await snap(page, "12-progress.png", { wait: 1200 });

  // 16. Leaderboard
  await page.goto(`${BASE}/leaderboard`, { waitUntil: "networkidle" });
  await snap(page, "13-leaderboard.png", { wait: 1000 });

  // 17. Achievement
  await page.goto(`${BASE}/achievements`, { waitUntil: "networkidle" });
  await snap(page, "14-achievements.png", { wait: 1000 });

  // 18. Profil
  await page.goto(`${BASE}/profile`, { waitUntil: "networkidle" });
  await snap(page, "15-profile.png", { wait: 1000 });

  // ======================= INSTRUCTOR FLOW =======================
  await ctx.clearCookies();
  await page.evaluate(() => localStorage.clear());
  await login(page, "instructor");

  // 19. Dashboard Instruktur
  await page.goto(`${BASE}/instructor`, { waitUntil: "networkidle" });
  await snap(page, "16-instructor-dashboard.png", { wait: 1200 });

  // 20. Kelola Materi
  await page.goto(`${BASE}/instructor/materials`, { waitUntil: "networkidle" });
  await snap(page, "17-instructor-materi.png", { wait: 1200 });

  // 21. Kelola Soal
  await page.goto(`${BASE}/instructor/questions`, { waitUntil: "networkidle" });
  await snap(page, "18-instructor-soal.png", { wait: 1200 });

  // 22. Kelola Simulasi
  await page.goto(`${BASE}/instructor/repair-jobs`, { waitUntil: "networkidle" });
  await snap(page, "19-instructor-simulasi.png", { wait: 1200 });

  // ======================= ADMIN FLOW =======================
  await ctx.clearCookies();
  await page.evaluate(() => localStorage.clear());
  await login(page, "admin");

  // 23. Admin — Kelola Pengguna
  await page.goto(`${BASE}/admin/users`, { waitUntil: "networkidle" });
  await snap(page, "20-admin-users.png", { wait: 1200 });

  // 24. Modal tambah pengguna (klik tombol tambah)
  const addBtn = page.locator("button", { hasText: /tambah|add|buat/i }).first();
  await addBtn.click().catch(() => {});
  await snap(page, "20b-admin-users-modal.png", { wait: 800 });
  await page.keyboard.press("Escape");

  await browser.close();

  // Daftar file yang dihasilkan
  const files = fs.readdirSync(OUT).filter(f => f.endsWith(".png")).sort();
  console.log("\n=== Screenshot selesai ===");
  console.log("Lokasi:", OUT);
  console.log("Total:", files.length, "gambar");
  files.forEach(f => console.log(" -", f));
})();
