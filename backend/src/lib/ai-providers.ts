/**
 * ai-providers.ts — Multi-provider LLM router dengan auto-fallback.
 *
 * Provider chain (urutan prioritas):
 *   1. Gemini Flash (Google AI Studio — gratis, 1500 req/hari)
 *   2. Groq  (Llama 3.3 70B — gratis, 14400 req/hari, tercepat)
 *   3. OpenRouter :free (Llama / Qwen / Gemini, 200 req/hari, butuh akun)
 *   4. MOCK (fallback deterministic — selalu berhasil)
 *
 * Jika provider A gagal (rate-limit 429, error 500, timeout, dsb.),
 * sistem otomatis pindah ke provider berikutnya tanpa interupsi user.
 *
 * Env vars (semua optional — provider hanya aktif jika key tersedia):
 *   GEMINI_API_KEY    — dari https://aistudio.google.com/app/apikey
 *   GROQ_API_KEY      — dari https://console.groq.com/keys
 *   OPENROUTER_API_KEY — dari https://openrouter.ai/settings/keys
 *   AI_PROVIDER       — "auto" (default) | paksa salah satu: "gemini"|"groq"|"openrouter"|"mock"
 */

import { GoogleGenerativeAI } from "@google/generative-ai";
import Groq from "groq-sdk";
import OpenAI from "openai";
import { SYSTEM_PROMPT } from "./ai-tutor";

// ------------------------------------------------------------------ types
export interface LLMRequest {
  userMessage: string;
  skillName?:  string;
  contextPage?: string;
  history?:    { role: "user" | "model"; text: string }[];
}

export interface LLMResponse {
  text:     string;
  provider: string;
  model:    string;
  fallback: boolean;
}

// ------------------------------------------------------------------ rate-limit tracker
// Simpel in-memory: catat kapan terakhir 429 per provider
const rateLimitUntil: Record<string, number> = {};
const COOLDOWN_MS = 60_000; // 1 menit cooldown setelah 429

function isRateLimited(provider: string): boolean {
  const until = rateLimitUntil[provider];
  return !!until && Date.now() < until;
}

function markRateLimited(provider: string) {
  rateLimitUntil[provider] = Date.now() + COOLDOWN_MS;
  console.warn(`[AI] ${provider} rate-limited, cooldown ${COOLDOWN_MS / 1000}s`);
}

// ------------------------------------------------------------------ build context prompt
function buildPrompt(req: LLMRequest): string {
  const ctx: string[] = [];
  if (req.skillName)   ctx.push(`Skill aktif: ${req.skillName}`);
  if (req.contextPage) ctx.push(`Halaman: ${req.contextPage}`);
  return ctx.length > 0 ? `[Konteks: ${ctx.join(" | ")}]\n\n${req.userMessage}` : req.userMessage;
}

// ------------------------------------------------------------------ provider: Gemini Flash
async function callGemini(req: LLMRequest): Promise<LLMResponse> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error("No GEMINI_API_KEY");
  if (isRateLimited("gemini")) throw new Error("Gemini rate-limited");

  const genAI = new GoogleGenerativeAI(key);
  const model = genAI.getGenerativeModel({
    model: "gemini-2.0-flash-lite",
    systemInstruction: SYSTEM_PROMPT,
    generationConfig: { maxOutputTokens: 300, temperature: 0.7 },
  });

  // Build history untuk multi-turn
  const history = (req.history ?? []).map((h) => ({
    role: h.role === "user" ? "user" as const : "model" as const,
    parts: [{ text: h.text }],
  }));

  const chat = model.startChat({ history });
  const result = await chat.sendMessage(buildPrompt(req));
  const text = result.response.text();
  if (!text) throw new Error("Gemini empty response");
  return { text, provider: "gemini", model: "gemini-2.0-flash-lite", fallback: false };
}

// ------------------------------------------------------------------ provider: Groq
async function callGroq(req: LLMRequest): Promise<LLMResponse> {
  const key = process.env.GROQ_API_KEY;
  if (!key) throw new Error("No GROQ_API_KEY");
  if (isRateLimited("groq")) throw new Error("Groq rate-limited");

  const groq = new Groq({ apiKey: key });
  const messages: Groq.Chat.ChatCompletionMessageParam[] = [
    { role: "system", content: SYSTEM_PROMPT },
  ];

  // Tambahkan history
  for (const h of (req.history ?? [])) {
    messages.push({ role: h.role === "user" ? "user" : "assistant", content: h.text });
  }
  messages.push({ role: "user", content: buildPrompt(req) });

  const completion = await groq.chat.completions.create({
    model: "llama-3.3-70b-versatile",
    messages,
    max_tokens: 300,
    temperature: 0.7,
  });

  const text = completion.choices[0]?.message?.content ?? "";
  if (!text) throw new Error("Groq empty response");
  return { text, provider: "groq", model: "llama-3.3-70b-versatile", fallback: false };
}

// ------------------------------------------------------------------ provider: OpenRouter (OpenAI-compatible)
async function callOpenRouter(req: LLMRequest): Promise<LLMResponse> {
  const key = process.env.OPENROUTER_API_KEY;
  if (!key) throw new Error("No OPENROUTER_API_KEY");
  if (isRateLimited("openrouter")) throw new Error("OpenRouter rate-limited");

  const client = new OpenAI({
    baseURL: "https://openrouter.ai/api/v1",
    apiKey: key,
    defaultHeaders: {
      "HTTP-Referer": "https://TechDiagnose.app",
      "X-Title": "TechDiagnose AI Tutor",
    },
  });

  const messages: OpenAI.Chat.ChatCompletionMessageParam[] = [
    { role: "system", content: SYSTEM_PROMPT },
  ];
  for (const h of (req.history ?? [])) {
    messages.push({ role: h.role === "user" ? "user" : "assistant", content: h.text });
  }
  messages.push({ role: "user", content: buildPrompt(req) });

  const completion = await client.chat.completions.create({
    // Model gratis di OpenRouter (coba urutan: gemini flash → llama → qwen)
    model: "google/gemini-2.0-flash-lite:free",
    messages,
    max_tokens: 300,
    temperature: 0.7,
  });

  const text = completion.choices[0]?.message?.content ?? "";
  if (!text) throw new Error("OpenRouter empty response");
  return { text, provider: "openrouter", model: "google/gemini-2.0-flash-lite:free", fallback: false };
}

// ------------------------------------------------------------------ fallback: mock
import { respondToUser } from "./ai-tutor";

function callMock(req: LLMRequest): LLMResponse {
  const { reply } = respondToUser({ message: req.userMessage, skillName: req.skillName, contextPage: req.contextPage });
  return { text: reply, provider: "mock", model: "TechDiagnose-rule-engine", fallback: true };
}

// ------------------------------------------------------------------ helper: is retriable error
function isRetriable(err: unknown): boolean {
  if (!err) return false;
  const msg = String((err as any)?.message ?? "").toLowerCase();
  const status = (err as any)?.status ?? (err as any)?.statusCode ?? 0;
  // Rate limit, server error, timeout, quota
  if (status === 429 || status === 500 || status === 503) return true;
  if (msg.includes("rate limit") || msg.includes("quota") || msg.includes("too many") ||
      msg.includes("timeout") || msg.includes("econnreset") || msg.includes("network")) return true;
  return false;
}

// ------------------------------------------------------------------ main router
/**
 * Urutan provider berdasarkan env var AI_PROVIDER:
 * - "auto" (default): coba semua yang ada API key-nya, fallback ke mock
 * - "gemini" / "groq" / "openrouter": paksa provider itu, fallback ke mock
 * - "mock": langsung mock
 */
export async function callLLM(req: LLMRequest): Promise<LLMResponse> {
  const mode = (process.env.AI_PROVIDER ?? "auto").toLowerCase();

  if (mode === "mock") return callMock(req);

  // Daftar provider yang akan dicoba berurutan
  type ProviderFn = (r: LLMRequest) => Promise<LLMResponse>;
  const chain: { name: string; fn: ProviderFn }[] = [];

  if (mode === "auto") {
    // Auto: pakai semua yang ada key-nya, prioritas: gemini > groq > openrouter
    if (process.env.GEMINI_API_KEY)      chain.push({ name: "gemini",      fn: callGemini });
    if (process.env.GROQ_API_KEY)        chain.push({ name: "groq",        fn: callGroq });
    if (process.env.OPENROUTER_API_KEY)  chain.push({ name: "openrouter",  fn: callOpenRouter });
  } else {
    // Paksa satu provider, lalu fallback ke mock
    if (mode === "gemini")     chain.push({ name: "gemini",     fn: callGemini });
    if (mode === "groq")       chain.push({ name: "groq",       fn: callGroq });
    if (mode === "openrouter") chain.push({ name: "openrouter", fn: callOpenRouter });
  }

  // Kalau tidak ada provider yang terkonfigurasi, langsung mock
  if (chain.length === 0) return callMock(req);

  for (const { name, fn } of chain) {
    try {
      const result = await fn(req);
      console.log(`[AI] provider=${name} model=${result.model}`);
      return result;
    } catch (err: unknown) {
      const isRL = isRetriable(err);
      const status = (err as any)?.status ?? (err as any)?.statusCode ?? 0;
      if (status === 429 || String((err as any)?.message ?? "").includes("rate limit") || String((err as any)?.message ?? "").includes("quota")) {
        markRateLimited(name);
      }
      console.warn(`[AI] ${name} failed (retriable=${isRL}):`, (err as any)?.message ?? err);
      // Lanjut ke provider berikutnya
    }
  }

  // Semua provider gagal → mock
  console.warn("[AI] All providers failed, using mock fallback");
  return callMock(req);
}

// ------------------------------------------------------------------ expose provider status (untuk debug endpoint)
export function getProviderStatus() {
  const now = Date.now();
  return {
    configured: {
      gemini:      !!process.env.GEMINI_API_KEY,
      groq:        !!process.env.GROQ_API_KEY,
      openrouter:  !!process.env.OPENROUTER_API_KEY,
    },
    rateLimited: {
      gemini:      isRateLimited("gemini"),
      groq:        isRateLimited("groq"),
      openrouter:  isRateLimited("openrouter"),
    },
    cooldownRemaining: {
      gemini:     Math.max(0, Math.round((( rateLimitUntil["gemini"] ?? 0) - now) / 1000)),
      groq:       Math.max(0, Math.round(((rateLimitUntil["groq"] ?? 0) - now) / 1000)),
      openrouter: Math.max(0, Math.round(((rateLimitUntil["openrouter"] ?? 0) - now) / 1000)),
    },
    mode: process.env.AI_PROVIDER ?? "auto",
  };
}

