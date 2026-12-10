import { Router } from "express";
import { z } from "zod";
import { SYSTEM_PROMPT } from "../lib/ai-tutor";
import { callLLM, getProviderStatus } from "../lib/ai-providers";
import { requireAuth } from "../middleware/auth";

const router = Router();
router.use(requireAuth);

// Simpan history percakapan per user (in-memory, max 10 pesan)
// Key: userId, Value: array pesan terakhir
const conversationHistory = new Map<string, { role: "user" | "model"; text: string }[]>();
const MAX_HISTORY = 10; // 5 user + 5 model

const chatSchema = z.object({
  message: z.string().min(1).max(2000),
  skillId: z.string().optional(),
  skillName: z.string().optional(),
  contextPage: z.string().optional(),
  clearHistory: z.boolean().optional(),
});

router.post("/chat", async (req: any, res) => {
  const userId = req.user!.id;
  const { message, skillName, contextPage, clearHistory } = chatSchema.parse(req.body);

  // Reset history jika diminta
  if (clearHistory) conversationHistory.delete(userId);

  const history = conversationHistory.get(userId) ?? [];

  try {
    const result = await callLLM({
      userMessage: message,
      skillName,
      contextPage,
      history,
    });

    // Simpan ke history (rolling window)
    history.push({ role: "user", text: message });
    history.push({ role: "model", text: result.text });
    // Trim ke MAX_HISTORY
    while (history.length > MAX_HISTORY) history.shift();
    conversationHistory.set(userId, history);

    res.json({
      reply: result.text,
      provider: result.provider,
      model: result.model,
      fallback: result.fallback,
    });
  } catch (err: any) {
    res.status(500).json({ error: "AI tidak tersedia saat ini.", detail: err?.message });
  }
});

// Clear history user
router.delete("/history", (req: any, res) => {
  conversationHistory.delete(req.user!.id);
  res.json({ ok: true });
});

// Status provider — berguna untuk debug / UI indicator
router.get("/status", (_req, res) => {
  res.json(getProviderStatus());
});

router.get("/system-prompt", (_req, res) => {
  res.json({ prompt: SYSTEM_PROMPT });
});

export default router;
