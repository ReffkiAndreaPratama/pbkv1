import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import {
  BookOpenText,
  Bot,
  CheckCircle2,
  RefreshCw,
  Send,
  Sparkles,
  Target,
  Trophy,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { getJalur, jalurLabel } from "@/lib/learning-path";
import { PageLoader } from "@/components/ui/feedback";
import { cn } from "@/lib/utils";
import type { SummaryData } from "@/lib/types";

interface ChatMsg {
  role: "user" | "tutor";
  text: string;
  provider?: string;
  model?: string;
  fallback?: boolean;
}

interface ProviderStatus {
  configured: { gemini: boolean; groq: boolean; openrouter: boolean };
  rateLimited: { gemini: boolean; groq: boolean; openrouter: boolean };
  mode: string;
}

const SUGGESTIONS = [
  "Apa itu DHCP dan kenapa penting?",
  "Kenapa komputer tidak mau menyala padahal lampu nyala?",
  "Bagaimana cara memeriksa RAM yang bermasalah?",
  "Jelaskan aliran daya pada PSU",
  "Perbedaan SATA dan NVMe apa?",
  "Cara baca kode POST card untuk diagnosis?",
];

// Label & warna per provider
const PROVIDER_META: Record<string, { label: string; color: string; bg: string }> = {
  gemini:     { label: "Gemini Flash", color: "text-blue-300",   bg: "bg-blue-400/10 border-blue-400/25" },
  groq:       { label: "Groq Llama",   color: "text-orange-300", bg: "bg-orange-400/10 border-orange-400/25" },
  openrouter: { label: "OpenRouter",   color: "text-violet-300", bg: "bg-violet-400/10 border-violet-400/25" },
  mock:       { label: "Mode Offline", color: "text-slate-400",  bg: "bg-slate-400/10 border-slate-400/25" },
};

export function AiTutorPage() {
  const { user }   = useAuth();
  const location   = useLocation();
  const [summary, setSummary]   = useState<SummaryData | null>(null);
  const [providerStatus, setProviderStatus] = useState<ProviderStatus | null>(null);
  const [messages, setMessages] = useState<ChatMsg[]>([
    {
      role: "tutor",
      text: "Halo! Aku TechDiagnose AI. Tanyakan konsep troubleshooting, minta petunjuk kasus, atau diskusi soal. Aku tidak akan memberi jawaban langsung sebelum kamu mencoba.",
    },
  ]);
  const [input, setInput]   = useState("");
  const [loading, setLoading] = useState(false);
  const [tab, setTab]       = useState<"chat" | "panduan">("chat");
  const [activeProvider, setActiveProvider] = useState<string>("auto");
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    api.get<SummaryData>("/api/progress/summary").then(setSummary);
    api.get<ProviderStatus>("/api/ai/status")
      .then(setProviderStatus)
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages, tab]);

  const clearHistory = async () => {
    try {
      await api.del("/api/ai/history");
      setMessages([{
        role: "tutor",
        text: "Percakapan di-reset. Halo lagi! Ada yang mau kamu tanyakan?",
      }]);
      toast.success("Percakapan di-reset.");
    } catch {
      toast.error("Gagal reset percakapan.");
    }
  };

  const send = async (text?: string) => {
    const msg = (text ?? input).trim();
    if (!msg || loading) return;
    setInput("");
    setMessages((m) => [...m, { role: "user", text: msg }]);
    setLoading(true);
    try {
      const res = await api.post<{ reply: string; provider: string; model: string; fallback: boolean }>(
        "/api/ai/chat",
        { message: msg, contextPage: location.pathname }
      );
      setActiveProvider(res.provider);
      setMessages((m) => [...m, {
        role: "tutor",
        text: res.reply,
        provider: res.provider,
        model: res.model,
        fallback: res.fallback,
      }]);
    } catch {
      setMessages((m) => [...m, {
        role: "tutor",
        text: "Maaf, semua provider AI sedang tidak tersedia. Coba lagi dalam beberapa menit.",
        provider: "mock",
        fallback: true,
      }]);
    } finally {
      setLoading(false);
    }
  };

  if (!summary) return <PageLoader />;

  const p = summary.profile;
  const weakest = [...summary.masteryBySkill].sort((a, b) => a.mastery - b.mastery)[0];
  const activeMeta = PROVIDER_META[activeProvider] ?? PROVIDER_META.mock;

  // Hitung provider mana yang aktif/tersedia
  const activeProviders = providerStatus
    ? Object.entries(providerStatus.configured)
        .filter(([, v]) => v)
        .map(([k]) => k)
    : [];

  return (
    <div className="ai-page">
      <div className="page-heading">
        <div>
          <span className="kicker">AI TUTOR</span>
          <h1>TechDiagnose AI</h1>
          <p>Pendamping belajar kontekstual — bertanya, minta petunjuk, atau diskusi konsep.</p>
        </div>
        {/* Provider indicator */}
        <div className="flex flex-col items-end gap-1.5">
          <span className={cn(
            "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[9px] font-bold uppercase tracking-widest",
            activeMeta.bg, activeMeta.color
          )}>
            <Zap className="h-3 w-3" />
            {activeMeta.label}
          </span>
          {activeProviders.length > 0 && (
            <span className="font-mono text-[8px] text-slate-500">
              {activeProviders.length} provider aktif · auto-fallback
            </span>
          )}
        </div>
      </div>

      <div className="ai-layout">
        <section className="ai-panel">
          <div className="ai-head">
            <div className="ai-title">
              <span><Bot size={18} /></span>
              <div>
                <h2>TechDiagnose AI</h2>
                <p>
                  {activeProviders.length > 0
                    ? `${activeProviders.join(", ")} · auto-route aktif`
                    : "Mode deterministik · tambahkan API key untuk LLM nyata"}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="ai-status">● Online</span>
              <button
                type="button"
                onClick={() => void clearHistory()}
                title="Reset percakapan"
                className="flex h-7 w-7 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-slate-400 transition-colors hover:bg-white/10 hover:text-white"
              >
                <RefreshCw className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div className="ai-context">
            <span>KONTEKS BELAJAR</span>
            <div>
              Jalur <strong>{jalurLabel(getJalur())}</strong> <i /> Level <strong>{p.level}</strong> <i /> XP{" "}
              <strong>{p.totalXp}</strong>
              {weakest && (
                <> <i /> Fokus <strong>{weakest.code}</strong></>
              )}
            </div>
          </div>

          <div className="ai-tabs">
            <button className={tab === "chat" ? "active" : ""} onClick={() => setTab("chat")} type="button">
              Percakapan
            </button>
            <button className={tab === "panduan" ? "active" : ""} onClick={() => setTab("panduan")} type="button">
              Panduan Bertanya
            </button>
          </div>

          {tab === "chat" ? (
            <>
              <div className="ai-scroll" ref={scrollRef}>
                {messages.map((m, i) =>
                  m.role === "user" ? (
                    <div className="ai-user-message" key={i}>
                      <div>{m.text}</div>
                    </div>
                  ) : (
                    <div className="ai-message" key={i}>
                      <span><Sparkles size={14} /></span>
                      <div>
                        <div className="flex items-center gap-2">
                          <strong>TechDiagnose AI</strong>
                          {m.provider && m.provider !== "mock" && (
                            <span className={cn(
                              "rounded-full border px-1.5 py-0 font-mono text-[7px] font-bold uppercase tracking-widest",
                              (PROVIDER_META[m.provider] ?? PROVIDER_META.mock).bg,
                              (PROVIDER_META[m.provider] ?? PROVIDER_META.mock).color
                            )}>
                              {(PROVIDER_META[m.provider] ?? PROVIDER_META.mock).label}
                            </span>
                          )}
                          {m.fallback && (
                            <span className="rounded-full bg-slate-400/10 border border-slate-400/20 px-1.5 py-0 font-mono text-[7px] text-slate-500 uppercase tracking-widest">
                              offline mode
                            </span>
                          )}
                        </div>
                        <p>{m.text}</p>
                      </div>
                    </div>
                  )
                )}
                {loading && (
                  <div className="tutor-typing dark">
                    <i /><i /><i /> TechDiagnose sedang berpikir…
                  </div>
                )}
              </div>

              <div className="ai-suggestions">
                {SUGGESTIONS.slice(0, 4).map((s) => (
                  <button key={s} onClick={() => void send(s)} type="button">{s}</button>
                ))}
              </div>

              <div className="ai-composer">
                <span>TANYA TECHDIAGNOSE AI</span>
                <div>
                  <textarea
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); void send(); }
                    }}
                    placeholder="Tulis pertanyaanmu…"
                    rows={1}
                    value={input}
                  />
                  <button disabled={loading || !input.trim()} onClick={() => void send()} type="button">
                    <Send size={15} />
                  </button>
                </div>
                <small>Enter untuk kirim · Shift+Enter untuk baris baru</small>
              </div>
            </>
          ) : (
            <div className="ai-scroll">
              <div className="tutor-welcome dark">
                <span><BookOpenText size={20} /></span>
                <h3>Cara bertanya yang efektif</h3>
                <p>TechDiagnose AI memandu proses berpikir, bukan memberi jawaban jadi.</p>
              </div>
              <div className="tutor-suggestions dark">
                {SUGGESTIONS.map((q) => (
                  <button key={q} onClick={() => { setTab("chat"); setInput(q); }} type="button">
                    <Sparkles size={14} /> {q}
                  </button>
                ))}
              </div>
              <div className="tutor-leading-note dark">
                <Sparkles size={14} /> AI tidak memberi jawaban langsung sebelum kamu mencoba dulu.
              </div>

              {/* Provider status panel */}
              {providerStatus && (
                <div className="m-4 space-y-3">
                  {/* Status */}
                  <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
                    <div className="mb-2 font-mono text-[9px] font-bold uppercase tracking-widest text-slate-500">Status Provider</div>
                    <div className="space-y-1.5">
                      {Object.entries(providerStatus.configured).map(([name, configured]) => {
                        const meta = PROVIDER_META[name] ?? PROVIDER_META.mock;
                        const rl = providerStatus.rateLimited[name as keyof typeof providerStatus.rateLimited];
                        return (
                          <div key={name} className="flex items-center justify-between gap-2">
                            <span className={cn("font-mono text-[10px] font-semibold", meta.color)}>{meta.label}</span>
                            <span className={cn("rounded-full px-2 py-0.5 font-mono text-[8px] font-bold", rl ? "bg-rose-400/10 text-rose-400" : configured ? "bg-emerald-400/10 text-emerald-400" : "bg-slate-400/10 text-slate-500")}>
                              {rl ? "rate-limited" : configured ? "✓ aktif" : "belum ada key"}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Cara dapat API key */}
                  {activeProviders.length === 0 && (
                    <div className="rounded-xl border border-amber-400/20 bg-amber-400/5 p-3">
                      <div className="mb-2 font-mono text-[9px] font-bold uppercase tracking-widest text-amber-400">
                        Aktifkan LLM Nyata (Gratis)
                      </div>
                      <div className="space-y-2.5">
                        {[
                          { name: "Gemini Flash", limit: "1500 req/hari", url: "https://aistudio.google.com/app/apikey", env: "GEMINI_API_KEY", color: "text-blue-300" },
                          { name: "Groq Llama", limit: "14400 req/hari", url: "https://console.groq.com/keys", env: "GROQ_API_KEY", color: "text-orange-300" },
                          { name: "OpenRouter", limit: "200 req/hari", url: "https://openrouter.ai/settings/keys", env: "OPENROUTER_API_KEY", color: "text-violet-300" },
                        ].map((p) => (
                          <div key={p.name} className="rounded-lg border border-white/8 bg-white/[0.03] p-2.5">
                            <div className="flex items-center justify-between gap-2">
                              <span className={cn("font-mono text-[10px] font-bold", p.color)}>{p.name}</span>
                              <span className="font-mono text-[8px] text-slate-500">{p.limit}</span>
                            </div>
                            <div className="mt-1 font-mono text-[9px] text-slate-400">
                              1. Buka: <span className="text-sky-400 underline cursor-pointer" onClick={() => window.open(p.url, "_blank")}>{p.url.replace("https://", "")}</span>
                            </div>
                            <div className="font-mono text-[9px] text-slate-400">
                              2. Buat API key → isi <code className="text-emerald-400">{p.env}</code> di backend <code>.env</code>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </section>

        <aside className="ai-aside">
          <section className="panel competency-card">
            <span className="kicker">KONTEKS AKTIF</span>
            <h3>{user?.name}</h3>
            <div className="context-empty-state">
              <Target size={15} /> Halaman saat ini: <strong>{location.pathname}</strong>
            </div>
            <p>AI tahu di halaman mana kamu berada untuk jawaban yang lebih relevan.</p>
          </section>

          <section className="panel competency-card">
            <span className="kicker">CAPAIANMU</span>
            <div className="summary-stat-list compact">
              <div>
                <span className="mini-icon blue"><Trophy size={16} /></span>
                <div>
                  <strong>Level {p.level}</strong>
                  <small>{p.totalXp} XP</small>
                </div>
              </div>
              <div>
                <span className="mini-icon green"><CheckCircle2 size={16} /></span>
                <div>
                  <strong>{summary.successCases} kasus</strong>
                  <small>berhasil diselesaikan</small>
                </div>
              </div>
            </div>
          </section>

          {/* Provider info card */}
          <section className="panel competency-card">
            <span className="kicker">AI ENGINE</span>
            <div className="mt-2 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] text-muted-foreground">Provider aktif</span>
                <span className={cn("font-mono text-[10px] font-bold", activeMeta.color)}>
                  {activeMeta.label}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] text-muted-foreground">Routing</span>
                <span className="font-mono text-[10px] font-bold text-emerald-400">Auto-fallback</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] text-muted-foreground">Chain</span>
                <span className="font-mono text-[9px] text-slate-500">
                  Gemini → Groq → OpenRouter → Offline
                </span>
              </div>
            </div>
          </section>

          <section className="panel competency-card">
            <span className="kicker">BATASAN AI</span>
            <ul className="ai-limit-list">
              <li>Tidak membocorkan jawaban simulasi.</li>
              <li>Tidak mengerjakan kuis untukmu.</li>
              <li>Menjelaskan konsep dengan bahasa sederhana.</li>
              <li>Mengarahkan ke materi &amp; skill terkait.</li>
            </ul>
          </section>
        </aside>
      </div>
    </div>
  );
}
