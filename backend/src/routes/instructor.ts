/**
 * Instructor routes — panel kelola konten pembelajaran.
 * Dapat diakses oleh INSTRUCTOR dan ADMIN.
 * TIDAK bisa akses: data user, ubah role, reset progres user.
 */
import { Router } from "express";
import { z } from "zod";
import prisma from "../db";
import { requireAuth, requireInstructor } from "../middleware/auth";

const router = Router();
router.use(requireAuth, requireInstructor);

// ---------------------------------------------------------------- Skills (read-only untuk instructor)
router.get("/skills", async (_req, res) => {
  const skills = await prisma.skill.findMany({
    orderBy: { code: "asc" },
    include: {
      _count: { select: { materials: true, cases: true, questions: true, repairJobs: true } },
    },
  });
  res.json(skills.map((s) => ({
    id: s.id, code: s.code, name: s.name, description: s.description,
    materialCount: s._count.materials,
    caseCount: s._count.cases,
    questionCount: s._count.questions,
    repairJobCount: s._count.repairJobs,
  })));
});

// ---------------------------------------------------------------- Materials
router.get("/materials", async (_req, res) => {
  const materials = await prisma.material.findMany({
    include: {
      skill: { select: { id: true, code: true, name: true } },
      _count: { select: { materialRead: true } },
    },
    orderBy: [{ skill: { code: "asc" } }, { stage: "asc" }, { order: "asc" }],
  });
  res.json(materials.map((m) => ({ ...m, readCount: m._count.materialRead })));
});

router.get("/materials/:id", async (req, res) => {
  const m = await prisma.material.findUnique({ where: { id: req.params.id }, include: { skill: true } });
  if (!m) { res.status(404).json({ error: "Material not found." }); return; }
  res.json(m);
});

const materialSchema = z.object({
  skillId:  z.string(),
  title:    z.string().min(3).max(200),
  summary:  z.string().min(1),
  content:  z.string().min(1),
  order:    z.number().int().min(0).optional(),
  stage:    z.enum(["DASAR", "MENENGAH", "MAHIR"]).optional(),
  isActive: z.boolean().optional(),
  imageUrl: z.string().url().nullable().optional(),
  videoUrl: z.string().url().nullable().optional(),
  links:    z.any().optional(),
});

router.post("/materials", async (req, res) => {
  const data = materialSchema.parse(req.body);
  const m = await prisma.material.create({
    data: {
      skillId:  data.skillId,
      title:    data.title,
      summary:  data.summary,
      content:  data.content,
      order:    data.order ?? 0,
      stage:    data.stage ?? "DASAR",
      isActive: data.isActive ?? true,
      imageUrl: data.imageUrl ?? null,
      videoUrl: data.videoUrl ?? null,
      links:    data.links ?? null,
    },
    include: { skill: { select: { id: true, code: true, name: true } } },
  });
  res.status(201).json(m);
});

router.put("/materials/:id", async (req, res) => {
  const data = materialSchema.partial().parse(req.body);
  const m = await prisma.material.update({
    where: { id: req.params.id },
    data: {
      ...(data.skillId  !== undefined && { skillId:  data.skillId }),
      ...(data.title    !== undefined && { title:    data.title }),
      ...(data.summary  !== undefined && { summary:  data.summary }),
      ...(data.content  !== undefined && { content:  data.content }),
      ...(data.order    !== undefined && { order:    data.order }),
      ...(data.stage    !== undefined && { stage:    data.stage }),
      ...(data.isActive !== undefined && { isActive: data.isActive }),
      ...(data.imageUrl !== undefined && { imageUrl: data.imageUrl }),
      ...(data.videoUrl !== undefined && { videoUrl: data.videoUrl }),
      ...(data.links    !== undefined && { links:    data.links }),
    },
    include: { skill: { select: { id: true, code: true, name: true } } },
  });
  res.json(m);
});

router.delete("/materials/:id", async (req, res) => {
  await prisma.materialRead.deleteMany({ where: { materialId: req.params.id } });
  await prisma.material.delete({ where: { id: req.params.id } });
  res.json({ ok: true });
});

// ---------------------------------------------------------------- Questions (Soal Kuis)
router.get("/questions", async (req, res) => {
  const { skillId, phase, difficulty } = req.query as Record<string, string>;
  const where: any = {};
  if (skillId) where.skillId = skillId;
  if (difficulty && ["EASY","MEDIUM","HARD"].includes(difficulty)) where.difficulty = difficulty;

  const questions = await prisma.question.findMany({
    where,
    include: { skill: { select: { code: true, name: true } } },
    orderBy: [{ difficulty: "asc" }, { skill: { code: "asc" } }],
  });

  const filtered = phase
    ? questions.filter((q) => ((q.phases as string[]) ?? []).includes(phase.toUpperCase()))
    : questions;

  res.json(filtered);
});

router.get("/questions/:id", async (req, res) => {
  const q = await prisma.question.findUnique({ where: { id: req.params.id }, include: { skill: true } });
  if (!q) { res.status(404).json({ error: "Question not found." }); return; }
  res.json(q);
});

const questionSchema = z.object({
  skillId:     z.string(),
  prompt:      z.string().min(5),
  options:     z.array(z.object({ key: z.string(), text: z.string() })).min(2).max(6),
  correctKeys: z.array(z.string()).min(1),
  difficulty:  z.enum(["EASY", "MEDIUM", "HARD"]),
  phases:      z.array(z.enum(["PRETEST", "POSTTEST", "ADAPTIVE"])).min(1),
  explanation: z.string().min(1),
  imageUrl:    z.string().url().nullable().optional(),
  videoUrl:    z.string().url().nullable().optional(),
  isActive:    z.boolean().optional(),
});

router.post("/questions", async (req, res) => {
  const data = questionSchema.parse(req.body);
  const q = await prisma.question.create({
    data: {
      skillId:     data.skillId,
      prompt:      data.prompt,
      options:     data.options,
      correctKeys: data.correctKeys,
      difficulty:  data.difficulty,
      phases:      data.phases,
      explanation: data.explanation,
      imageUrl:    data.imageUrl ?? null,
      videoUrl:    data.videoUrl ?? null,
      isActive:    data.isActive ?? true,
    },
    include: { skill: { select: { code: true, name: true } } },
  });
  res.status(201).json(q);
});

router.put("/questions/:id", async (req, res) => {
  const data = questionSchema.partial().parse(req.body);
  const q = await prisma.question.update({
    where: { id: req.params.id },
    data: {
      ...(data.skillId     !== undefined && { skillId:     data.skillId }),
      ...(data.prompt      !== undefined && { prompt:      data.prompt }),
      ...(data.options     !== undefined && { options:     data.options }),
      ...(data.correctKeys !== undefined && { correctKeys: data.correctKeys }),
      ...(data.difficulty  !== undefined && { difficulty:  data.difficulty }),
      ...(data.phases      !== undefined && { phases:      data.phases }),
      ...(data.explanation !== undefined && { explanation: data.explanation }),
      ...(data.imageUrl    !== undefined && { imageUrl:    data.imageUrl }),
      ...(data.videoUrl    !== undefined && { videoUrl:    data.videoUrl }),
      ...(data.isActive    !== undefined && { isActive:    data.isActive }),
    },
  });
  res.json(q);
});

router.delete("/questions/:id", async (req, res) => {
  await prisma.quizAnswer.deleteMany({ where: { questionId: req.params.id } });
  await prisma.question.delete({ where: { id: req.params.id } });
  res.json({ ok: true });
});

// ---------------------------------------------------------------- Simulation Cases
router.get("/cases", async (_req, res) => {
  const cases = await prisma.caseModel.findMany({
    include: {
      skill: true,
      _count: { select: { attempts: true, nodes: true } },
    },
    orderBy: { order: "asc" },
  });
  res.json(cases.map((c) => ({
    id: c.id, title: c.title, scenario: c.scenario, difficulty: c.difficulty,
    skill: c.skill, targetSteps: c.targetSteps, expectedTimeSec: c.expectedTimeSec,
    isActive: c.isActive, order: c.order, createdAt: c.createdAt,
    attemptCount: c._count.attempts, nodeCount: c._count.nodes,
  })));
});

router.put("/cases/:id", async (req, res) => {
  const { isActive, difficulty, title, scenario, targetSteps, expectedTimeSec } = req.body;
  const data: any = {};
  if (typeof isActive === "boolean") data.isActive = isActive;
  if (difficulty && ["EASY","MEDIUM","HARD"].includes(difficulty)) data.difficulty = difficulty;
  if (typeof title === "string" && title.trim()) data.title = title.trim();
  if (typeof scenario === "string") data.scenario = scenario;
  if (typeof targetSteps === "number") data.targetSteps = targetSteps;
  if (typeof expectedTimeSec === "number") data.expectedTimeSec = expectedTimeSec;
  const updated = await prisma.caseModel.update({ where: { id: req.params.id }, data, include: { skill: true } });
  res.json(updated);
});

router.delete("/cases/:id", async (req, res) => {
  const c = await prisma.caseModel.findUnique({ where: { id: req.params.id } });
  if (!c) { res.status(404).json({ error: "Kasus tidak ditemukan." }); return; }
  await prisma.$transaction([
    prisma.simulationStep.deleteMany({ where: { attempt: { caseId: c.id } } }),
    prisma.simulationAttempt.deleteMany({ where: { caseId: c.id } }),
    prisma.caseOption.deleteMany({ where: { caseId: c.id } }),
    prisma.caseNode.deleteMany({ where: { caseId: c.id } }),
    prisma.caseModel.delete({ where: { id: c.id } }),
  ]);
  res.json({ ok: true });
});

// ---------------------------------------------------------------- Repair Jobs
router.get("/repair-jobs", async (_req, res) => {
  const jobs = await prisma.repairJob.findMany({
    include: {
      skill: true,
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

router.get("/repair-jobs/:id", async (req, res) => {
  const job = await prisma.repairJob.findUnique({
    where: { id: req.params.id },
    include: { skill: { select: { id: true, code: true, name: true } } },
  });
  if (!job) { res.status(404).json({ error: "Misi tidak ditemukan." }); return; }
  res.json(job);
});

router.put("/repair-jobs/:id", async (req, res) => {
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

// CREATE repair job — misi baru (komponen diisi via komponen seed atau tambah manual di bawah)
router.post("/repair-jobs", async (req, res) => {
  const { skillId, title, scenario, symptom, deviceType, difficulty, timeLimitSec, maxHearts, order, components } = req.body;
  if (!skillId || !title?.trim() || !symptom?.trim()) {
    res.status(422).json({ error: "skillId, title, dan symptom wajib diisi." });
    return;
  }
  const job = await prisma.repairJob.create({
    data: {
      skillId,
      title: title.trim(),
      scenario: scenario ?? "",
      symptom: symptom.trim(),
      deviceType: deviceType === "LAPTOP" ? "LAPTOP" : "PC",
      difficulty: ["EASY","MEDIUM","HARD"].includes(difficulty) ? difficulty : "MEDIUM",
      timeLimitSec: Number(timeLimitSec) || 180,
      maxHearts: Number(maxHearts) || 3,
      order: Number(order) || 999,
      isActive: true,
      ...(Array.isArray(components) && components.length > 0 && {
        components: {
          create: components.map((c: any) => ({
            key: c.key, name: c.name, category: c.category ?? "CORE", slot: c.slot ?? c.key,
            isFaulty: !!c.isFaulty, fixType: c.fixType ?? "REPLACE", faultLabel: c.faultLabel ?? null,
            inspectClue: c.inspectClue ?? "Tidak ada anomali visual.", readings: c.readings ?? {},
            replacementName: c.replacementName ?? null,
          })),
        },
      }),
    },
    include: { skill: true, components: true },
  });
  res.status(201).json(job);
});

// DELETE repair job beserta attempts
router.delete("/repair-jobs/:id", async (req, res) => {
  const job = await prisma.repairJob.findUnique({ where: { id: req.params.id } });
  if (!job) { res.status(404).json({ error: "Misi tidak ditemukan." }); return; }
  await prisma.$transaction([
    prisma.repairAttempt.deleteMany({ where: { jobId: job.id } }),
    prisma.repairComponent.deleteMany({ where: { jobId: job.id } }),
    prisma.repairJob.delete({ where: { id: job.id } }),
  ]);
  res.json({ ok: true });
});

// ---------------------------------------------------------------- Repair Components (sub-resource dari RepairJob)

router.get("/repair-jobs/:jobId/components", async (req, res) => {
  const components = await prisma.repairComponent.findMany({
    where: { jobId: req.params.jobId },
    orderBy: { key: "asc" },
  });
  res.json(components);
});

const componentSchema = z.object({
  key:             z.string().min(1).max(50),
  name:            z.string().min(1).max(100),
  category:        z.string().min(1).max(50),
  slot:            z.string().min(1).max(50),
  isFaulty:        z.boolean().optional(),
  fixType:         z.enum(["REPLACE", "RESEAT", "CLEAN", "RECONNECT"]),
  faultLabel:      z.string().nullable().optional(),
  inspectClue:     z.string().min(1),
  readings:        z.record(z.string()).optional(),
  replacementName: z.string().nullable().optional(),
});

router.post("/repair-jobs/:jobId/components", async (req, res) => {
  const data = componentSchema.parse(req.body);
  // pastikan job ada
  const job = await prisma.repairJob.findUnique({ where: { id: req.params.jobId } });
  if (!job) { res.status(404).json({ error: "Repair job tidak ditemukan." }); return; }
  // pastikan key unik dalam job
  const existing = await prisma.repairComponent.findUnique({
    where: { jobId_key: { jobId: req.params.jobId, key: data.key } },
  });
  if (existing) { res.status(409).json({ error: `Key "${data.key}" sudah ada di misi ini.` }); return; }

  const comp = await prisma.repairComponent.create({
    data: {
      jobId:           req.params.jobId,
      key:             data.key,
      name:            data.name,
      category:        data.category,
      slot:            data.slot,
      isFaulty:        data.isFaulty ?? false,
      fixType:         data.fixType,
      faultLabel:      data.faultLabel ?? null,
      inspectClue:     data.inspectClue,
      readings:        data.readings ?? {},
      replacementName: data.replacementName ?? null,
    },
  });
  res.status(201).json(comp);
});

router.put("/repair-jobs/:jobId/components/:compId", async (req, res) => {
  const data = componentSchema.partial().parse(req.body);
  const comp = await prisma.repairComponent.findUnique({ where: { id: req.params.compId } });
  if (!comp || comp.jobId !== req.params.jobId) {
    res.status(404).json({ error: "Komponen tidak ditemukan." }); return;
  }
  const updated = await prisma.repairComponent.update({
    where: { id: req.params.compId },
    data: {
      ...(data.name            !== undefined && { name:            data.name }),
      ...(data.category        !== undefined && { category:        data.category }),
      ...(data.slot            !== undefined && { slot:            data.slot }),
      ...(data.isFaulty        !== undefined && { isFaulty:        data.isFaulty }),
      ...(data.fixType         !== undefined && { fixType:         data.fixType }),
      ...(data.faultLabel      !== undefined && { faultLabel:      data.faultLabel }),
      ...(data.inspectClue     !== undefined && { inspectClue:     data.inspectClue }),
      ...(data.readings        !== undefined && { readings:        data.readings }),
      ...(data.replacementName !== undefined && { replacementName: data.replacementName }),
    },
  });
  res.json(updated);
});

router.delete("/repair-jobs/:jobId/components/:compId", async (req, res) => {
  const comp = await prisma.repairComponent.findUnique({ where: { id: req.params.compId } });
  if (!comp || comp.jobId !== req.params.jobId) {
    res.status(404).json({ error: "Komponen tidak ditemukan." }); return;
  }
  await prisma.repairComponent.delete({ where: { id: req.params.compId } });
  res.json({ ok: true });
});

// ---------------------------------------------------------------- Stats ringkasan konten (bukan user)
router.get("/content-stats", async (_req, res) => {
  const [matCount, qCount, caseCount, repairCount, skillCount] = await Promise.all([
    prisma.material.count(),
    prisma.question.count({ where: { isActive: true } }),
    prisma.caseModel.count({ where: { isActive: true } }),
    prisma.repairJob.count({ where: { isActive: true } }),
    prisma.skill.count(),
  ]);

  const matByStage = await prisma.material.groupBy({ by: ["stage"], _count: true });
  const qByPhase = await prisma.question.findMany({ where: { isActive: true }, select: { phases: true } });
  const phaseCounts: Record<string, number> = { PRETEST: 0, POSTTEST: 0, ADAPTIVE: 0 };
  for (const q of qByPhase) {
    for (const p of (q.phases as string[]) ?? []) {
      if (p in phaseCounts) phaseCounts[p]++;
    }
  }

  res.json({
    skillCount, matCount, qCount, caseCount, repairCount,
    materialsByStage: Object.fromEntries(matByStage.map((r) => [r.stage, r._count])),
    questionsByPhase: phaseCounts,
  });
});

export default router;
