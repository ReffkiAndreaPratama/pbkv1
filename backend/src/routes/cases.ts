import { Router } from "express";
import prisma from "../db";
import { requireAuth } from "../middleware/auth";
import { recommendPath, loadMastery, allowedDifficulty, tierOf } from "../lib/adaptive";
import { gradeOf, starsOf } from "../lib/scoring";
import { touchStreak } from "../lib/gamification";

const router = Router();
router.use(requireAuth);

router.get("/", async (req: any, res) => {
  const userId = req.user!.id;
  const cases = await prisma.caseModel.findMany({ where: { isActive: true }, orderBy: { order: "asc" }, include: { skill: true } });
  const mastery = await loadMastery(userId);
  const attemptsMap = new Map<string, number>();
  const allAttempts = await prisma.simulationAttempt.groupBy({ by: ["caseId"], where: { userId, success: true }, _count: true });
  allAttempts.forEach((a) => attemptsMap.set(a.caseId, a._count));

  const bestRows = await prisma.simulationAttempt.groupBy({
    by: ["caseId"],
    where: { userId, score: { not: null }, status: { not: "ABANDONED" } },
    _max: { score: true },
  });
  const bestMap = new Map<string, number>();
  for (const r of bestRows) {
    if (r._max.score != null) bestMap.set(r.caseId, r._max.score);
  }

  const totalRows = await prisma.simulationAttempt.groupBy({
    by: ["caseId"],
    where: { userId, status: { not: "IN_PROGRESS" } },
    _count: true,
  });
  const totalMap = new Map<string, number>();
  for (const r of totalRows) totalMap.set(r.caseId, r._count);

  // Satu misi berjalan per kasus; ambil yang paling baru agar bisa dilanjutkan.
  const activeRows = await prisma.simulationAttempt.findMany({
    where: { userId, status: "IN_PROGRESS" },
    orderBy: { startedAt: "desc" },
    select: { id: true, caseId: true, startedAt: true },
  });
  const activeMap = new Map<string, { id: string; startedAt: Date }>();
  for (const a of activeRows) {
    if (!activeMap.has(a.caseId)) activeMap.set(a.caseId, { id: a.id, startedAt: a.startedAt });
  }

  const result = cases.map((c) => {
    const m = mastery.get(c.skill.code)!;
    const cap = allowedDifficulty(m.mastery);
    const locked = c.difficulty === "HARD" && m.mastery < 0.4 || (c.difficulty === "MEDIUM" && m.mastery < 0.25);
    const tries = attemptsMap.get(c.id) ?? 0;
    const active = activeMap.get(c.id) ?? null;
    const bestScore = bestMap.get(c.id) ?? null;
    const priority = (req.user as any).profile?.skillPriority?.includes(c.skill.code) ? 1 : 0;
    const gap = 1 - m.mastery;
    const urgency = Math.round(gap * 60 + (tries === 0 ? 15 : 5) + priority * 25);
    return {
      id: c.id,
      title: c.title,
      difficulty: c.difficulty,
      skill: { code: c.skill.code, name: c.skill.name },
      targetSteps: c.targetSteps,
      locked,
      tries,
      attempts: totalMap.get(c.id) ?? 0,
      bestScore,
      bestGrade: bestScore != null ? gradeOf(bestScore) : null,
      bestStars: bestScore != null ? starsOf(bestScore) : null,
      urgency,
      tier: tierOf(m.mastery),
      activeAttemptId: active?.id ?? null,
      activeStartedAt: active?.startedAt ?? null,
    };
  });
  result.sort((a, b) => b.urgency - a.urgency);
  res.json(result);
});

router.get("/path", async (req: any, res) => {
  const items = await recommendPath(req.user!.id);
  res.json(items);
});

router.get("/history", async (req: any, res) => {
  const rows = await prisma.simulationAttempt.findMany({ where: { userId: req.user!.id }, include: { case: { include: { skill: true } } }, orderBy: { startedAt: "desc" }, take: 50 });
  res.json(rows.map((a) => ({
    id: a.id,
    caseTitle: a.case.title,
    skill: { code: a.case.skill.code, name: a.case.skill.name },
    difficulty: a.case.difficulty,
    score: a.score,
    accuracy: a.accuracy,
    success: a.success,
    status: a.status,
    timeSec: a.timeSec,
    hintsUsed: a.hintsUsed,
    startedAt: a.startedAt,
  })));
});

router.get("/:id", async (req: any, res) => {
  const c = await prisma.caseModel.findUnique({ where: { id: req.params.id }, include: { skill: true, nodes: { include: { options: { include: { nextNode: true } } }, orderBy: { nodeKey: "asc" } } } });
  if (!c) { res.status(404).json({ error: "Case not found." }); return; }
  const nodes = c.nodes.map((n) => ({
    nodeKey: n.nodeKey,
    type: n.type,
    text: n.text,
    detail: n.detail,
    isOnBestPath: n.isOnBestPath,
    options: n.options.map((o) => ({
      optionId: o.id,
      label: o.label,
      targetNodeKey: o.nextNode?.nodeKey ?? null,
      isCorrect: o.isCorrect,
      condition: o.condition ?? null,
      effect: o.effect ?? null,
      feedbackText: o.feedbackText ?? null,
    })),
  }));
  const active = await prisma.simulationAttempt.findFirst({
    where: { userId: req.user!.id, caseId: c.id, status: "IN_PROGRESS" },
    orderBy: { startedAt: "desc" },
    select: { id: true, startedAt: true },
  });

  const [pastAttempts, mastery] = await Promise.all([
    prisma.simulationAttempt.findMany({
      where: { userId: req.user!.id, caseId: c.id, status: { not: "IN_PROGRESS" } },
      orderBy: [{ completedAt: "desc" }, { startedAt: "desc" }],
      select: {
        id: true,
        status: true,
        success: true,
        score: true,
        accuracy: true,
        timeSec: true,
        hintsUsed: true,
        completedAt: true,
      },
    }),
    prisma.skillMastery.findUnique({
      where: { userId_skillId: { userId: req.user!.id, skillId: c.skillId } },
    }),
  ]);

  const scored = pastAttempts.filter((a) => a.score !== null && a.status !== "ABANDONED");
  let best: (typeof pastAttempts)[number] | null = null;
  for (const a of scored) {
    if (!best || (a.score ?? 0) > (best.score ?? 0)) best = a;
  }
  const successes = pastAttempts.filter((a) => a.success === true);
  const bestTime = successes
    .filter((a) => a.timeSec > 0)
    .reduce<number | null>((min, a) => (min === null || a.timeSec < min ? a.timeSec : min), null);

  res.json({
    id: c.id,
    title: c.title,
    scenario: c.scenario,
    difficulty: c.difficulty,
    skill: { id: c.skill.id, code: c.skill.code, name: c.skill.name },
    targetSteps: c.targetSteps,
    expectedTimeSec: c.expectedTimeSec,
    nodes,
    activeAttemptId: active?.id ?? null,
    activeStartedAt: active?.startedAt ?? null,
    stats: {
      attempts: pastAttempts.length,
      successes: successes.length,
      bestScore: best?.score ?? null,
      bestGrade: best?.score != null ? gradeOf(best.score) : null,
      bestStars: best?.score != null ? starsOf(best.score) : null,
      bestTimeSec: bestTime,
      mastery: Math.round((mastery?.mastery ?? 0) * 100),
      lastAttemptId: pastAttempts[0]?.id ?? null,
      lastStatus: pastAttempts[0]?.status ?? null,
      lastCompletedAt: pastAttempts[0]?.completedAt ?? null,
      history: pastAttempts.slice(0, 4).map((a) => ({
        id: a.id,
        status: a.status,
        success: a.success,
        score: a.score,
        accuracy: a.accuracy,
        timeSec: a.timeSec,
        hintsUsed: a.hintsUsed,
        completedAt: a.completedAt,
      })),
    },
  });
});

// --- Simulator ---
router.post("/:id/start", async (req: any, res) => {
  const userId = req.user!.id;
  const caseItem = await prisma.caseModel.findUnique({ where: { id: req.params.id }, include: { nodes: true, skill: true } });
  if (!caseItem) { res.status(404).json({ error: "Case not found." }); return; }

  // Hard-lock berdasarkan mastery skill
  const mastery = await prisma.skillMastery.findFirst({ where: { userId, skillId: caseItem.skillId } });
  const m = mastery?.mastery ?? 0;
  const isHardLocked = (caseItem.difficulty === "HARD" && m < 0.4) || (caseItem.difficulty === "MEDIUM" && m < 0.25);
  if (isHardLocked) {
    res.status(403).json({
      error: "Kasus ini belum terbuka.",
      reason: `Penguasaan ${caseItem.skill.name} kamu masih ${Math.round(m * 100)}%. ` +
        (caseItem.difficulty === "HARD" ? "Butuh minimal 40% untuk kasus SULIT." : "Butuh minimal 25% untuk kasus SEDANG."),
    });
    return;
  }

  const startNode = caseItem.nodes.find((n) => n.type === "START");
  if (!startNode) { res.status(500).json({ error: "Case has no START node." }); return; }

  // Lanjutkan misi yang masih berjalan, kecuali pemain meminta attempt baru.
  const fresh = req.body?.fresh === true;
  if (!fresh) {
    const existing = await prisma.simulationAttempt.findFirst({
      where: { userId, caseId: caseItem.id, status: "IN_PROGRESS" },
      orderBy: { startedAt: "desc" },
    });
    if (existing) {
      res.json({ attemptId: existing.id, resumed: true });
      return;
    }
  }

  await touchStreak(userId);
  const attempt = await prisma.simulationAttempt.create({
    data: { userId, caseId: caseItem.id, signalState: {} },
  });
  res.status(201).json({ attemptId: attempt.id, resumed: false, currentNode: { nodeKey: startNode.nodeKey, type: startNode.type, text: startNode.text, detail: startNode.detail }, signalState: {} });
});

export default router;