import { Router } from "express";
import prisma from "../db";
import { requireAuth, requireAdmin } from "../middleware/auth";

const router = Router();
router.use(requireAuth, requireAdmin);

// Users overview
router.get("/users", async (_req, res) => {
  const users = await prisma.user.findMany({
    select: { id: true, name: true, email: true, role: true, createdAt: true, profile: { select: { totalXp: true, level: true, pretestDone: true, posttestDone: true, posttestScore: true, streakDays: true, learningStyle: true, targetLevel: true } } },
    orderBy: { createdAt: "desc" },
  });
  const simCounts = await prisma.simulationAttempt.groupBy({ by: ["userId"], _count: true });
  const countMap = new Map(simCounts.map((s) => [s.userId, s._count]));
  const profileDefault = { totalXp: 0, level: 1, pretestDone: false, posttestDone: false, posttestScore: null, streakDays: 0, learningStyle: null, targetLevel: null };
  res.json(users.map((u) => ({ ...u, profile: u.profile ?? profileDefault, simCount: countMap.get(u.id) ?? 0 })));
});

// Detail user
router.get("/users/:id", async (req, res) => {
  const user = await prisma.user.findUnique({
    where: { id: req.params.id },
    select: { id: true, name: true, email: true, role: true, createdAt: true, profile: true },
  });
  if (!user) { res.status(404).json({ error: "User not found." }); return; }
  const mastery = await prisma.skillMastery.findMany({ where: { userId: user.id }, include: { skill: true } });
  const recentSims = await prisma.simulationAttempt.findMany({ where: { userId: user.id }, include: { case: { select: { title: true, difficulty: true, skill: { select: { code: true, name: true } } } } }, orderBy: { startedAt: "desc" }, take: 10 });
  const recentQuizzes = await prisma.quizSession.findMany({ where: { userId: user.id }, orderBy: { startedAt: "desc" }, take: 10 });
  const profileDefault = { totalXp: 0, level: 1, pretestDone: false, posttestDone: false, posttestScore: null, streakDays: 0 };
  res.json({ ...user, profile: user.profile ?? profileDefault, mastery: mastery.map((m) => ({ code: m.skill.code, name: m.skill.name, mastery: m.mastery, attempts: m.attempts, successes: m.successes })), recentSims, recentQuizzes });
});

// Cases management
router.get("/cases", async (_req, res) => {
  const cases = await prisma.caseModel.findMany({ include: { skill: true, _count: { select: { attempts: true } } }, orderBy: { order: "asc" } });
  res.json(cases.map((c) => ({ ...c, attemptCount: c._count.attempts })));
});

router.put("/cases/:id", async (req, res) => {
  const { isActive, difficulty, title } = req.body as { isActive?: boolean; difficulty?: string; title?: string };
  const data: any = {};
  if (typeof isActive === "boolean") data.isActive = isActive;
  if (difficulty && ["EASY", "MEDIUM", "HARD"].includes(difficulty)) data.difficulty = difficulty;
  if (title) data.title = title;
  const updated = await prisma.caseModel.update({ where: { id: req.params.id }, data, include: { skill: true } });
  res.json(updated);
});

// Questions management
router.get("/questions", async (_req, res) => {
  const questions = await prisma.question.findMany({ include: { skill: { select: { code: true, name: true } } }, orderBy: [{ difficulty: "asc" }, { skill: { code: "asc" } }] });
  res.json(questions.map((q) => ({ ...q, correctKeys: q.correctKeys })));
});

router.post("/questions", async (req, res) => {
  const { skillId, prompt, options, correctKeys, difficulty, phases, explanation, imageUrl, videoUrl } = req.body;
  const q = await prisma.question.create({
    data: {
      skillId,
      prompt,
      options,
      correctKeys,
      difficulty,
      phases,
      explanation,
      imageUrl: typeof imageUrl === "string" && imageUrl.trim() ? imageUrl.trim() : null,
      videoUrl: typeof videoUrl === "string" && videoUrl.trim() ? videoUrl.trim() : null,
      isActive: true,
    },
  });
  res.status(201).json(q);
});

router.put("/questions/:id", async (req, res) => {
  const { isActive, prompt, difficulty, options, correctKeys, explanation, phases, imageUrl, videoUrl } = req.body;
  const data: any = {};
  if (typeof isActive === "boolean") data.isActive = isActive;
  if (prompt) data.prompt = prompt;
  if (difficulty) data.difficulty = difficulty;
  if (options) data.options = options;
  if (correctKeys) data.correctKeys = correctKeys;
  if (typeof explanation === "string") data.explanation = explanation;
  if (phases) data.phases = phases;
  if (imageUrl !== undefined) data.imageUrl = typeof imageUrl === "string" && imageUrl.trim() ? imageUrl.trim() : null;
  if (videoUrl !== undefined) data.videoUrl = typeof videoUrl === "string" && videoUrl.trim() ? videoUrl.trim() : null;
  const updated = await prisma.question.update({ where: { id: req.params.id }, data });
  res.json(updated);
});

// Materials management
router.get("/skills", async (_req, res) => {
  const skills = await prisma.skill.findMany({ orderBy: { code: "asc" } });
  res.json(skills);
});

router.get("/materials", async (_req, res) => {
  const materials = await prisma.material.findMany({ include: { skill: { select: { id: true, code: true, name: true } }, _count: { select: { materialRead: true } } }, orderBy: [{ skill: { code: "asc" } }, { order: "asc" }] });
  res.json(materials.map((m) => ({ ...m, readCount: m._count.materialRead })));
});

router.put("/materials/:id", async (req, res) => {
  const { isActive, title, summary, content, order, skillId, imageUrl, videoUrl, links } = req.body;
  const data: any = {};
  if (typeof isActive === "boolean") data.isActive = isActive;
  if (typeof title === "string" && title.trim()) data.title = title.trim();
  if (typeof summary === "string") data.summary = summary;
  if (typeof content === "string") data.content = content;
  if (order !== undefined) data.order = Number(order);
  if (typeof skillId === "string") data.skillId = skillId;
  if (imageUrl !== undefined) data.imageUrl = typeof imageUrl === "string" && imageUrl.trim() ? imageUrl.trim() : null;
  if (videoUrl !== undefined) data.videoUrl = typeof videoUrl === "string" && videoUrl.trim() ? videoUrl.trim() : null;
  if (links !== undefined) data.links = links;
  const updated = await prisma.material.update({ where: { id: req.params.id }, data, include: { skill: { select: { id: true, code: true, name: true } } } });
  res.json(updated);
});

// Stats overview
router.get("/stats", async (_req, res) => {
  const [userCount, caseCount, simCount, quizCount, materialCount] = await Promise.all([
    prisma.user.count(),
    prisma.caseModel.count(),
    prisma.simulationAttempt.count(),
    prisma.quizSession.count({ where: { completedAt: { not: null } } }),
    prisma.material.count(),
  ]);
  const successRateData = await prisma.simulationAttempt.groupBy({ by: ["success"], _count: true });
  const successCount = successRateData.find((s) => s.success)?._count ?? 0;
  const failCount = successRateData.find((s) => !s.success)?._count ?? 0;
  const avgScore = await prisma.simulationAttempt.aggregate({ _avg: { score: true }, where: { score: { gt: 0 } } });
  const skillMastery = await prisma.skillMastery.findMany({ include: { skill: true, user: { select: { id: true, name: true } } } });
  const avgBySkill = new Map<string, { name: string; total: number; count: number }>();
  for (const sm of skillMastery) {
    const cur = avgBySkill.get(sm.skillId) ?? { name: sm.skill.name, total: 0, count: 0 };
    cur.total += sm.mastery;
    cur.count += 1;
    avgBySkill.set(sm.skillId, cur);
  }
  const skillAverages = [...avgBySkill.values()].map((v) => ({ name: v.name, avgMastery: v.count > 0 ? Math.round((v.total / v.count) * 1000) / 1000 : 0, count: v.count }));

  res.json({
    totalUsers: userCount,
    totalCases: caseCount,
    totalSims: simCount,
    totalQuizzes: quizCount,
    totalMaterials: materialCount,
    successRate: simCount > 0 ? Math.round((successCount / simCount) * 100) : 0,
    avgSimScore: Math.round(avgScore._avg.score ?? 0),
    skillAverages,
  });
});

// Reset a user's learning progress
router.post("/users/:id/reset", async (req, res) => {
  const user = await prisma.user.findUnique({ where: { id: req.params.id } });
  if (!user) { res.status(404).json({ error: "User not found." }); return; }
  await prisma.$transaction([
    prisma.simulationStep.deleteMany({ where: { attempt: { userId: user.id } } }),
    prisma.simulationAttempt.deleteMany({ where: { userId: user.id } }),
    prisma.quizAnswer.deleteMany({ where: { session: { userId: user.id } } }),
    prisma.quizSession.deleteMany({ where: { userId: user.id } }),
    prisma.skillMastery.deleteMany({ where: { userId: user.id } }),
    prisma.materialRead.deleteMany({ where: { userId: user.id } }),
    prisma.activityLog.deleteMany({ where: { userId: user.id } }),
    prisma.userAchievement.deleteMany({ where: { userId: user.id } }),
    prisma.learningProfile.update({
      where: { userId: user.id },
      data: { totalXp: 0, level: 1, streakDays: 0, lastActiveDate: null, pretestDone: false, posttestDone: false, posttestScore: null, skillPriority: [] },
    }),
  ]);
  res.json({ ok: true });
});

router.delete("/cases/:id", async (req, res) => {
  const c = await prisma.caseModel.findUnique({ where: { id: req.params.id } });
  if (!c) { res.status(404).json({ error: "Case not found." }); return; }
  await prisma.$transaction([
    prisma.simulationStep.deleteMany({ where: { attempt: { caseId: c.id } } }),
    prisma.simulationAttempt.deleteMany({ where: { caseId: c.id } }),
    prisma.caseOption.deleteMany({ where: { caseId: c.id } }),
    prisma.caseNode.deleteMany({ where: { caseId: c.id } }),
  ]);
  await prisma.caseModel.delete({ where: { id: c.id } });
  res.json({ ok: true });
});

router.delete("/questions/:id", async (req, res) => {
  await prisma.quizAnswer.deleteMany({ where: { questionId: req.params.id } });
  const q = await prisma.question.delete({ where: { id: req.params.id } });
  res.json({ ok: true, id: q.id });
});

router.delete("/materials/:id", async (req, res) => {
  await prisma.materialRead.deleteMany({ where: { materialId: req.params.id } });
  const m = await prisma.material.delete({ where: { id: req.params.id } });
  res.json({ ok: true, id: m.id });
});

router.post("/materials", async (req, res) => {
  const { skillId, title, summary, content, order, imageUrl, videoUrl, links } = req.body;
  if (!skillId || !title || !content) { res.status(422).json({ error: "skillId, title, dan content wajib diisi." }); return; }
  const m = await prisma.material.create({
    data: {
      skillId,
      title,
      summary: summary ?? "",
      content,
      order: Number(order) || 1,
      isActive: true,
      imageUrl: typeof imageUrl === "string" && imageUrl.trim() ? imageUrl.trim() : null,
      videoUrl: typeof videoUrl === "string" && videoUrl.trim() ? videoUrl.trim() : null,
      links: links ?? null,
    },
    include: { skill: { select: { id: true, code: true, name: true } } },
  });
  res.status(201).json({ ...m, readCount: 0 });
});

router.post("/cases", async (req, res) => {
  const { skillId, title, scenario, difficulty, targetSteps, expectedTimeSec, order } = req.body;
  if (!skillId || !title) { res.status(422).json({ error: "skillId dan title wajib diisi." }); return; }
  const c = await prisma.caseModel.create({
    data: {
      skillId,
      title,
      scenario: scenario ?? "",
      difficulty: ["EASY", "MEDIUM", "HARD"].includes(difficulty) ? difficulty : "MEDIUM",
      targetSteps: Number(targetSteps) || 1,
      expectedTimeSec: Number(expectedTimeSec) || 600,
      order: Number(order) || 999,
      isActive: true,
    },
    include: { skill: true },
  });
  res.status(201).json({ ...c, attemptCount: 0 });
});

// ---------------------------------------------------------------- User role management (ADMIN only)
router.put("/users/:id/role", async (req, res) => {
  const { role } = req.body as { role: string };
  if (!["USER", "INSTRUCTOR", "ADMIN"].includes(role)) {
    res.status(422).json({ error: "Role tidak valid. Gunakan: USER, INSTRUCTOR, atau ADMIN." });
    return;
  }
  const user = await prisma.user.findUnique({ where: { id: req.params.id } });
  if (!user) { res.status(404).json({ error: "User tidak ditemukan." }); return; }
  const updated = await prisma.user.update({
    where: { id: req.params.id },
    data: { role: role as "USER" | "INSTRUCTOR" | "ADMIN" },
    select: { id: true, name: true, email: true, role: true },
  });
  res.json(updated);
});

// CREATE user (admin) — daftarkan user baru dengan role apapun
router.post("/users", async (req, res) => {
  const { name, email, password, role } = req.body as { name: string; email: string; password: string; role?: string };
  if (!name?.trim() || !email?.trim() || !password || password.length < 6) {
    res.status(422).json({ error: "Nama, email, dan password (min 6 karakter) wajib diisi." });
    return;
  }
  const existing = await prisma.user.findUnique({ where: { email: email.trim().toLowerCase() } });
  if (existing) { res.status(409).json({ error: "Email sudah terdaftar." }); return; }
  const bcrypt = (await import("bcryptjs")).default;
  const hashed = await bcrypt.hash(password, 10);
  const user = await prisma.user.create({
    data: {
      name: name.trim(),
      email: email.trim().toLowerCase(),
      password: hashed,
      role: (["USER", "INSTRUCTOR", "ADMIN"].includes(role ?? "") ? role : "USER") as "USER" | "INSTRUCTOR" | "ADMIN",
      profile: { create: {} },
    },
    select: { id: true, name: true, email: true, role: true, createdAt: true },
  });
  res.status(201).json(user);
});

// UPDATE user (admin) — edit nama, email, role
router.put("/users/:id", async (req, res) => {
  const { name, email, role } = req.body as { name?: string; email?: string; role?: string };
  const user = await prisma.user.findUnique({ where: { id: req.params.id } });
  if (!user) { res.status(404).json({ error: "User tidak ditemukan." }); return; }
  const data: any = {};
  if (typeof name === "string" && name.trim()) data.name = name.trim();
  if (typeof email === "string" && email.trim()) {
    const existing = await prisma.user.findUnique({ where: { email: email.trim().toLowerCase() } });
    if (existing && existing.id !== user.id) { res.status(409).json({ error: "Email sudah dipakai user lain." }); return; }
    data.email = email.trim().toLowerCase();
  }
  if (role && ["USER", "INSTRUCTOR", "ADMIN"].includes(role)) data.role = role;
  const updated = await prisma.user.update({
    where: { id: user.id },
    data,
    select: { id: true, name: true, email: true, role: true, createdAt: true },
  });
  res.json(updated);
});

// DELETE user (admin)
router.delete("/users/:id", async (req, res) => {
  const user = await prisma.user.findUnique({ where: { id: req.params.id } });
  if (!user) { res.status(404).json({ error: "User tidak ditemukan." }); return; }
  // Jangan sampai admin menghapus dirinya sendiri
  if (user.id === (req.user as any)?.id) { res.status(422).json({ error: "Tidak bisa menghapus akun sendiri." }); return; }
  await prisma.$transaction([
    prisma.simulationStep.deleteMany({ where: { attempt: { userId: user.id } } }),
    prisma.simulationAttempt.deleteMany({ where: { userId: user.id } }),
    prisma.quizAnswer.deleteMany({ where: { session: { userId: user.id } } }),
    prisma.quizSession.deleteMany({ where: { userId: user.id } }),
    prisma.skillMastery.deleteMany({ where: { userId: user.id } }),
    prisma.materialRead.deleteMany({ where: { userId: user.id } }),
    prisma.activityLog.deleteMany({ where: { userId: user.id } }),
    prisma.userAchievement.deleteMany({ where: { userId: user.id } }),
    prisma.repairAttempt.deleteMany({ where: { userId: user.id } }),
    prisma.learningProfile.deleteMany({ where: { userId: user.id } }),
    prisma.user.delete({ where: { id: user.id } }),
  ]);
  res.json({ ok: true });
});

// Tambah instructor baru oleh admin
router.post("/instructors", async (req, res) => {
  const { userId } = req.body as { userId: string };
  if (!userId) { res.status(422).json({ error: "userId wajib diisi." }); return; }
  const updated = await prisma.user.update({
    where: { id: userId },
    data: { role: "INSTRUCTOR" },
    select: { id: true, name: true, email: true, role: true },
  });
  res.json(updated);
});

// Daftar instructor
router.get("/instructors", async (_req, res) => {
  const instructors = await prisma.user.findMany({
    where: { role: "INSTRUCTOR" },
    select: { id: true, name: true, email: true, createdAt: true },
    orderBy: { createdAt: "desc" },
  });
  res.json(instructors);
});

// ---------------------------------------------------------------- Skill CRUD (admin only)
router.get("/skills-manage", async (_req, res) => {
  const skills = await prisma.skill.findMany({
    orderBy: { code: "asc" },
    include: {
      _count: { select: { materials: true, questions: true, repairJobs: true, cases: true } },
    },
  });
  res.json(skills.map((s) => ({
    id: s.id, code: s.code, name: s.name, description: s.description,
    materialCount:  s._count.materials,
    questionCount:  s._count.questions,
    repairJobCount: s._count.repairJobs,
    caseCount:      s._count.cases,
  })));
});

router.post("/skills-manage", async (req, res) => {
  const { code, name, description } = req.body as { code: string; name: string; description: string };
  if (!code?.trim() || !name?.trim()) {
    res.status(422).json({ error: "Kode dan nama skill wajib diisi." }); return;
  }
  const existing = await prisma.skill.findUnique({ where: { code: code.trim().toUpperCase() } });
  if (existing) { res.status(409).json({ error: "Kode skill sudah ada." }); return; }
  const skill = await prisma.skill.create({
    data: { code: code.trim().toUpperCase(), name: name.trim(), description: description?.trim() ?? "" },
  });
  res.status(201).json(skill);
});

router.put("/skills-manage/:id", async (req, res) => {
  const { name, description } = req.body as { name?: string; description?: string };
  const data: any = {};
  if (typeof name === "string" && name.trim()) data.name = name.trim();
  if (typeof description === "string") data.description = description.trim();
  if (!Object.keys(data).length) { res.status(422).json({ error: "Tidak ada data yang diubah." }); return; }
  const updated = await prisma.skill.update({ where: { id: req.params.id }, data });
  res.json(updated);
});

router.delete("/skills-manage/:id", async (req, res) => {
  // Cegah hapus skill yang masih punya konten
  const counts = await prisma.skill.findUnique({
    where: { id: req.params.id },
    include: { _count: { select: { materials: true, questions: true, repairJobs: true } } },
  });
  if (!counts) { res.status(404).json({ error: "Skill tidak ditemukan." }); return; }
  const total = counts._count.materials + counts._count.questions + counts._count.repairJobs;
  if (total > 0) {
    res.status(409).json({ error: `Skill masih memiliki ${total} konten. Hapus semua konten skill ini terlebih dahulu.` });
    return;
  }
  await prisma.skill.delete({ where: { id: req.params.id } });
  res.json({ ok: true });
});

// ---------------------------------------------------------------- Repair jobs management (admin lihat semua)
router.get("/repair-jobs", async (_req, res) => {
  const jobs = await prisma.repairJob.findMany({
    include: {
      skill: { select: { id: true, code: true, name: true } },
      _count: { select: { attempts: true, components: true } },
    },
    orderBy: { order: "asc" },
  });
  res.json(jobs.map((j) => ({
    id: j.id, title: j.title, symptom: j.symptom, deviceType: j.deviceType,
    difficulty: j.difficulty, timeLimitSec: j.timeLimitSec, maxHearts: j.maxHearts,
    isActive: j.isActive, order: j.order, skill: j.skill,
    attemptCount: j._count.attempts, componentCount: j._count.components,
  })));
});

export default router;

// ================================================================
// CONTENT MANAGEMENT (dipindah dari instructor routes)
// Semua endpoint di bawah hanya bisa diakses ADMIN
// ================================================================
import { z } from "zod";

// ---- Skills (read untuk dropdown form) ----
router.get("/content/skills", async (_req, res) => {
  const skills = await prisma.skill.findMany({
    orderBy: { code: "asc" },
    include: { _count: { select: { materials: true, cases: true, questions: true, repairJobs: true } } },
  });
  res.json(skills.map((s) => ({
    id: s.id, code: s.code, name: s.name, description: s.description,
    materialCount: s._count.materials, caseCount: s._count.cases,
    questionCount: s._count.questions, repairJobCount: s._count.repairJobs,
  })));
});

// ---- Materials ----
router.get("/content/materials", async (_req, res) => {
  const materials = await prisma.material.findMany({
    include: { skill: { select: { id: true, code: true, name: true } }, _count: { select: { materialRead: true } } },
    orderBy: [{ skill: { code: "asc" } }, { stage: "asc" }, { order: "asc" }],
  });
  res.json(materials.map((m) => ({ ...m, readCount: m._count.materialRead })));
});
router.get("/content/materials/:id", async (req, res) => {
  const m = await prisma.material.findUnique({ where: { id: req.params.id }, include: { skill: true } });
  if (!m) { res.status(404).json({ error: "Material not found." }); return; }
  res.json(m);
});
const materialSchema = z.object({
  skillId: z.string(), title: z.string().min(3).max(200), summary: z.string().min(1),
  content: z.string().min(1), order: z.number().int().min(0).optional(),
  stage: z.enum(["DASAR","MENENGAH","MAHIR"]).optional(), isActive: z.boolean().optional(),
  imageUrl: z.string().url().nullable().optional(), videoUrl: z.string().url().nullable().optional(),
  links: z.any().optional(),
});
router.post("/content/materials", async (req, res) => {
  const data = materialSchema.parse(req.body);
  const m = await prisma.material.create({
    data: { skillId: data.skillId, title: data.title, summary: data.summary, content: data.content,
      order: data.order ?? 0, stage: data.stage ?? "DASAR", isActive: data.isActive ?? true,
      imageUrl: data.imageUrl ?? null, videoUrl: data.videoUrl ?? null, links: data.links ?? null },
    include: { skill: { select: { id: true, code: true, name: true } } },
  });
  res.status(201).json(m);
});
router.put("/content/materials/:id", async (req, res) => {
  const data = materialSchema.partial().parse(req.body);
  const m = await prisma.material.update({
    where: { id: req.params.id },
    data: {
      ...(data.skillId  !== undefined && { skillId: data.skillId }),
      ...(data.title    !== undefined && { title: data.title }),
      ...(data.summary  !== undefined && { summary: data.summary }),
      ...(data.content  !== undefined && { content: data.content }),
      ...(data.order    !== undefined && { order: data.order }),
      ...(data.stage    !== undefined && { stage: data.stage }),
      ...(data.isActive !== undefined && { isActive: data.isActive }),
      ...(data.imageUrl !== undefined && { imageUrl: data.imageUrl }),
      ...(data.videoUrl !== undefined && { videoUrl: data.videoUrl }),
      ...(data.links    !== undefined && { links: data.links }),
    },
    include: { skill: { select: { id: true, code: true, name: true } } },
  });
  res.json(m);
});
router.delete("/content/materials/:id", async (req, res) => {
  await prisma.materialRead.deleteMany({ where: { materialId: req.params.id } });
  await prisma.material.delete({ where: { id: req.params.id } });
  res.json({ ok: true });
});

// ---- Questions ----
router.get("/content/questions", async (req, res) => {
  const { skillId, phase, difficulty } = req.query as Record<string, string>;
  const where: any = {};
  if (skillId) where.skillId = skillId;
  if (difficulty && ["EASY","MEDIUM","HARD"].includes(difficulty)) where.difficulty = difficulty;
  const questions = await prisma.question.findMany({
    where, include: { skill: { select: { code: true, name: true } } },
    orderBy: [{ difficulty: "asc" }, { skill: { code: "asc" } }],
  });
  const filtered = phase ? questions.filter((q) => ((q.phases as string[]) ?? []).includes(phase.toUpperCase())) : questions;
  res.json(filtered);
});
router.get("/content/questions/:id", async (req, res) => {
  const q = await prisma.question.findUnique({ where: { id: req.params.id }, include: { skill: true } });
  if (!q) { res.status(404).json({ error: "Question not found." }); return; }
  res.json(q);
});
const questionSchema = z.object({
  skillId: z.string(), prompt: z.string().min(5),
  options: z.array(z.object({ key: z.string(), text: z.string() })).min(2).max(6),
  correctKeys: z.array(z.string()).min(1), difficulty: z.enum(["EASY","MEDIUM","HARD"]),
  phases: z.array(z.enum(["PRETEST","POSTTEST","ADAPTIVE"])).min(1),
  explanation: z.string().min(1), imageUrl: z.string().url().nullable().optional(),
  videoUrl: z.string().url().nullable().optional(), isActive: z.boolean().optional(),
});
router.post("/content/questions", async (req, res) => {
  const data = questionSchema.parse(req.body);
  const q = await prisma.question.create({
    data: { skillId: data.skillId, prompt: data.prompt, options: data.options, correctKeys: data.correctKeys,
      difficulty: data.difficulty, phases: data.phases, explanation: data.explanation,
      imageUrl: data.imageUrl ?? null, videoUrl: data.videoUrl ?? null, isActive: data.isActive ?? true },
    include: { skill: { select: { code: true, name: true } } },
  });
  res.status(201).json(q);
});
router.put("/content/questions/:id", async (req, res) => {
  const data = questionSchema.partial().parse(req.body);
  const q = await prisma.question.update({
    where: { id: req.params.id },
    data: {
      ...(data.skillId     !== undefined && { skillId: data.skillId }),
      ...(data.prompt      !== undefined && { prompt: data.prompt }),
      ...(data.options     !== undefined && { options: data.options }),
      ...(data.correctKeys !== undefined && { correctKeys: data.correctKeys }),
      ...(data.difficulty  !== undefined && { difficulty: data.difficulty }),
      ...(data.phases      !== undefined && { phases: data.phases }),
      ...(data.explanation !== undefined && { explanation: data.explanation }),
      ...(data.imageUrl    !== undefined && { imageUrl: data.imageUrl }),
      ...(data.videoUrl    !== undefined && { videoUrl: data.videoUrl }),
      ...(data.isActive    !== undefined && { isActive: data.isActive }),
    },
  });
  res.json(q);
});
router.delete("/content/questions/:id", async (req, res) => {
  await prisma.quizAnswer.deleteMany({ where: { questionId: req.params.id } });
  await prisma.question.delete({ where: { id: req.params.id } });
  res.json({ ok: true });
});

// ---- Repair Jobs ----
router.get("/content/repair-jobs", async (_req, res) => {
  const jobs = await prisma.repairJob.findMany({
    include: { skill: true, _count: { select: { attempts: true, components: true } } },
    orderBy: { order: "asc" },
  });
  res.json(jobs.map((j) => ({
    id: j.id, title: j.title, symptom: j.symptom, deviceType: j.deviceType,
    difficulty: j.difficulty, timeLimitSec: j.timeLimitSec, maxHearts: j.maxHearts,
    isActive: j.isActive, order: j.order, skill: j.skill,
    attemptCount: j._count.attempts, componentCount: j._count.components,
  })));
});
router.get("/content/repair-jobs/:id", async (req, res) => {
  const job = await prisma.repairJob.findUnique({
    where: { id: req.params.id },
    include: { skill: { select: { id: true, code: true, name: true } } },
  });
  if (!job) { res.status(404).json({ error: "Misi tidak ditemukan." }); return; }
  res.json(job);
});
router.post("/content/repair-jobs", async (req, res) => {
  const { skillId, title, scenario, symptom, deviceType, difficulty, timeLimitSec, maxHearts, order, components } = req.body;
  if (!skillId || !title?.trim() || !symptom?.trim()) { res.status(422).json({ error: "skillId, title, dan symptom wajib diisi." }); return; }
  const job = await prisma.repairJob.create({
    data: {
      skillId, title: title.trim(), scenario: scenario ?? "", symptom: symptom.trim(),
      deviceType: deviceType === "LAPTOP" ? "LAPTOP" : "PC",
      difficulty: ["EASY","MEDIUM","HARD"].includes(difficulty) ? difficulty : "MEDIUM",
      timeLimitSec: Number(timeLimitSec) || 180, maxHearts: Number(maxHearts) || 3,
      order: Number(order) || 999, isActive: true,
      ...(Array.isArray(components) && components.length > 0 && {
        components: { create: components.map((c: any) => ({
          key: c.key, name: c.name, category: c.category ?? "CORE", slot: c.slot ?? c.key,
          isFaulty: !!c.isFaulty, fixType: c.fixType ?? "REPLACE", faultLabel: c.faultLabel ?? null,
          inspectClue: c.inspectClue ?? "Tidak ada anomali visual.", readings: c.readings ?? {},
          replacementName: c.replacementName ?? null,
        }))},
      }),
    },
    include: { skill: true, components: true },
  });
  res.status(201).json(job);
});
router.put("/content/repair-jobs/:id", async (req, res) => {
  const { isActive, difficulty, title, symptom, timeLimitSec, maxHearts } = req.body;
  const data: any = {};
  if (typeof isActive === "boolean") data.isActive = isActive;
  if (difficulty && ["EASY","MEDIUM","HARD"].includes(difficulty)) data.difficulty = difficulty;
  if (typeof title === "string" && title.trim()) data.title = title.trim();
  if (typeof symptom === "string") data.symptom = symptom;
  if (typeof timeLimitSec === "number") data.timeLimitSec = timeLimitSec;
  if (typeof maxHearts === "number") data.maxHearts = maxHearts;
  const updated = await prisma.repairJob.update({ where: { id: req.params.id }, data, include: { skill: true } });
  res.json(updated);
});
router.delete("/content/repair-jobs/:id", async (req, res) => {
  const job = await prisma.repairJob.findUnique({ where: { id: req.params.id } });
  if (!job) { res.status(404).json({ error: "Misi tidak ditemukan." }); return; }
  await prisma.$transaction([
    prisma.repairAttempt.deleteMany({ where: { jobId: job.id } }),
    prisma.repairComponent.deleteMany({ where: { jobId: job.id } }),
    prisma.repairJob.delete({ where: { id: job.id } }),
  ]);
  res.json({ ok: true });
});

// ---- Repair Components ----
const componentSchema = z.object({
  key: z.string().min(1).max(50), name: z.string().min(1).max(100),
  category: z.string().min(1).max(50), slot: z.string().min(1).max(50),
  isFaulty: z.boolean().optional(), fixType: z.enum(["REPLACE","RESEAT","CLEAN","RECONNECT"]),
  faultLabel: z.string().nullable().optional(), inspectClue: z.string().min(1),
  readings: z.record(z.string()).optional(), replacementName: z.string().nullable().optional(),
});
router.get("/content/repair-jobs/:jobId/components", async (req, res) => {
  const components = await prisma.repairComponent.findMany({ where: { jobId: req.params.jobId }, orderBy: { key: "asc" } });
  res.json(components);
});
router.post("/content/repair-jobs/:jobId/components", async (req, res) => {
  const data = componentSchema.parse(req.body);
  const job = await prisma.repairJob.findUnique({ where: { id: req.params.jobId } });
  if (!job) { res.status(404).json({ error: "Repair job tidak ditemukan." }); return; }
  const existing = await prisma.repairComponent.findUnique({ where: { jobId_key: { jobId: req.params.jobId, key: data.key } } });
  if (existing) { res.status(409).json({ error: `Key "${data.key}" sudah ada di misi ini.` }); return; }
  const comp = await prisma.repairComponent.create({
    data: { jobId: req.params.jobId, key: data.key, name: data.name, category: data.category,
      slot: data.slot, isFaulty: data.isFaulty ?? false, fixType: data.fixType,
      faultLabel: data.faultLabel ?? null, inspectClue: data.inspectClue,
      readings: data.readings ?? {}, replacementName: data.replacementName ?? null },
  });
  res.status(201).json(comp);
});
router.put("/content/repair-jobs/:jobId/components/:compId", async (req, res) => {
  const data = componentSchema.partial().parse(req.body);
  const comp = await prisma.repairComponent.findUnique({ where: { id: req.params.compId } });
  if (!comp || comp.jobId !== req.params.jobId) { res.status(404).json({ error: "Komponen tidak ditemukan." }); return; }
  const updated = await prisma.repairComponent.update({
    where: { id: req.params.compId },
    data: {
      ...(data.name            !== undefined && { name: data.name }),
      ...(data.category        !== undefined && { category: data.category }),
      ...(data.slot            !== undefined && { slot: data.slot }),
      ...(data.isFaulty        !== undefined && { isFaulty: data.isFaulty }),
      ...(data.fixType         !== undefined && { fixType: data.fixType }),
      ...(data.faultLabel      !== undefined && { faultLabel: data.faultLabel }),
      ...(data.inspectClue     !== undefined && { inspectClue: data.inspectClue }),
      ...(data.readings        !== undefined && { readings: data.readings }),
      ...(data.replacementName !== undefined && { replacementName: data.replacementName }),
    },
  });
  res.json(updated);
});
router.delete("/content/repair-jobs/:jobId/components/:compId", async (req, res) => {
  const comp = await prisma.repairComponent.findUnique({ where: { id: req.params.compId } });
  if (!comp || comp.jobId !== req.params.jobId) { res.status(404).json({ error: "Komponen tidak ditemukan." }); return; }
  await prisma.repairComponent.delete({ where: { id: req.params.compId } });
  res.json({ ok: true });
});

// ---- Content Stats ----
router.get("/content/stats", async (_req, res) => {
  const [matCount, qCount, caseCount, repairCount, skillCount] = await Promise.all([
    prisma.material.count(), prisma.question.count({ where: { isActive: true } }),
    prisma.caseModel.count({ where: { isActive: true } }), prisma.repairJob.count({ where: { isActive: true } }),
    prisma.skill.count(),
  ]);
  const matByStage = await prisma.material.groupBy({ by: ["stage"], _count: true });
  const qByPhase = await prisma.question.findMany({ where: { isActive: true }, select: { phases: true } });
  const phaseCounts: Record<string, number> = { PRETEST: 0, POSTTEST: 0, ADAPTIVE: 0 };
  for (const q of qByPhase) {
    for (const p of (q.phases as string[]) ?? []) { if (p in phaseCounts) phaseCounts[p]++; }
  }
  res.json({
    skillCount, matCount, qCount, caseCount, repairCount,
    materialsByStage: Object.fromEntries(matByStage.map((r) => [r.stage, r._count])),
    questionsByPhase: phaseCounts,
  });
});
