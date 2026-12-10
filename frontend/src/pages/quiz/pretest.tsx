/**
 * PretestPage — Level Assessment
 *
 * Tampilan yang sengaja dibedakan dari kuis biasa (adaptive/posttest):
 *  - Framing "Asesmen Naik Level" bukan "quiz pengukuran awal"
 *  - Layar briefing sebelum mulai (bukan langsung soal)
 *  - Tema lebih gelap & serius
 *  - Progress bar bergaya "radar scan"
 *  - Layar hasil menampilkan "level yang direkomendasikan" berdasarkan skor
 */
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  ChevronRight,
  CircleCheck,
  CircleX,
  LayoutDashboard,
  Layers,
  Lock,
  Play,
  Radar,
  ShieldCheck,
  Swords,
  Trophy,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import { api, type SessionUser } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { cn, difficultyLabel, difficultyColor } from "@/lib/utils";
import { embedVideoUrl } from "@/lib/media";
import { useLeaveGuard } from "@/lib/use-leave-guard";
import type { QuizQuestion, SubmitRes } from "@/lib/types";

// ------------------------------------------------------------------ helpers
function levelFromScore(score: number): { label: string; desc: string; color: string; icon: React.ReactNode } {
  if (score >= 80) return {
    label: "MAHIR",
    desc: "Penguasaan kamu sudah solid. Fokus ke simulasi kasus sulit dan kasus edge.",
    color: "text-amber-300",
    icon: <Trophy className="h-5 w-5" />,
  };
  if (score >= 55) return {
    label: "MENENGAH",
    desc: "Dasar sudah oke. Lanjutkan dengan materi menengah dan simulasi bertingkat.",
    color: "text-emerald-300",
    icon: <Layers className="h-5 w-5" />,
  };
  return {
    label: "DASAR",
    desc: "Mulai dari fondasi. Pelajari materi dasar lalu coba simulasi kasus mudah.",
    color: "text-sky-300",
    icon: <Zap className="h-5 w-5" />,
  };
}

// ------------------------------------------------------------------ briefing screen
function BriefingScreen({ onStart, onSkip }: { onStart: () => void; onSkip: () => void }) {
  return (
    <div className="animate-fade-in">
      <div className="relative overflow-hidden rounded-3xl bg-[#070d1a] text-white shadow-2xl">
        {/* bg grid */}
        <div
          className="pointer-events-none absolute inset-0 opacity-30"
          style={{
            backgroundImage:
              "linear-gradient(rgba(56,189,248,0.07) 1px,transparent 1px),linear-gradient(90deg,rgba(56,189,248,0.07) 1px,transparent 1px)",
            backgroundSize: "32px 32px",
          }}
          aria-hidden
        />
        {/* glow blobs */}
        <div className="pointer-events-none absolute -left-32 -top-32 h-96 w-96 rounded-full bg-sky-500/15 blur-3xl" aria-hidden />
        <div className="pointer-events-none absolute -right-24 bottom-0 h-72 w-72 rounded-full bg-violet-500/12 blur-3xl" aria-hidden />

        <div className="relative p-8 sm:p-12 lg:p-16">
          {/* kicker */}
          <div className="inline-flex items-center gap-2 rounded-full border border-sky-400/25 bg-sky-400/10 px-3 py-1.5">
            <Radar className="h-3.5 w-3.5 animate-pulse text-sky-400" />
            <span className="font-mono text-[9.5px] font-bold uppercase tracking-[0.22em] text-sky-300">
              Asesmen Tingkat Kemampuan
            </span>
          </div>

          <h1 className="mt-5 max-w-2xl font-display text-3xl font-extrabold leading-[1.1] tracking-tight sm:text-4xl lg:text-5xl">
            Sebelum belajar, kita ukur{" "}
            <span className="bg-gradient-to-r from-sky-300 to-violet-300 bg-clip-text text-transparent">
              titik awalmu.
            </span>
          </h1>
          <p className="mt-4 max-w-xl text-[13.5px] leading-relaxed text-slate-300">
            Asesmen ini terdiri dari <strong className="text-white">10 soal</strong> pilihan ganda seputar troubleshooting IT.
            Jawab sesuai kemampuanmu saat ini — tidak ada lulus/gagal, hasilnya hanya digunakan untuk
            menyesuaikan jalur belajar dan rekomendasi materi yang paling cocok untukmu.
          </p>

          <div className="mt-8 grid gap-3 sm:grid-cols-3">
            {[
              { icon: <Lock className="h-4 w-4 text-sky-300" />, title: "Tanpa tekanan", desc: "Tidak ada nilai minimum. Jawab sejujurnya." },
              { icon: <Radar className="h-4 w-4 text-violet-300" />, title: "Pemetaan otomatis", desc: "Jalur belajarmu disusun dari hasil asesmen ini." },
              { icon: <ShieldCheck className="h-4 w-4 text-emerald-300" />, title: "Sekali cukup", desc: "Asesmen hanya perlu dilakukan satu kali." },
            ].map((item) => (
              <div
                key={item.title}
                className="rounded-2xl border border-white/8 bg-white/[0.04] p-4"
              >
                <div className="mb-2 flex h-8 w-8 items-center justify-center rounded-xl bg-white/[0.06]">
                  {item.icon}
                </div>
                <div className="text-[12px] font-bold text-white">{item.title}</div>
                <div className="mt-0.5 text-[11px] leading-relaxed text-slate-400">{item.desc}</div>
              </div>
            ))}
          </div>

          <div className="mt-10 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onStart}
              className="inline-flex h-12 items-center gap-2.5 rounded-2xl bg-sky-500 px-7 text-[13px] font-bold text-slate-950 shadow-lg shadow-sky-500/25 transition-all hover:bg-sky-400 hover:shadow-sky-400/30 active:scale-[0.98]"
            >
              <Play className="h-4 w-4" /> Mulai Asesmen
            </button>
            <button
              type="button"
              onClick={onSkip}
              className="inline-flex h-12 items-center gap-2 rounded-2xl border border-white/10 bg-white/5 px-5 text-[12px] font-semibold text-slate-300 transition-colors hover:bg-white/10 hover:text-white"
            >
              <ArrowLeft className="h-4 w-4" /> Lewati dulu
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ result screen
function ResultScreen({ result, navigate }: { result: SubmitRes & { initialStage?: string }; navigate: ReturnType<typeof useNavigate> }) {
  const score = Math.round(result.score);
  const rec   = levelFromScore(score);
  const stage = result.initialStage ?? rec.label;
  const review = result.review ?? [];
  const r      = (size: number) => (size - 8) / 2;
  const c      = 2 * Math.PI * r(120);
  const safe   = Math.min(100, Math.max(0, score));

  return (
    <div className="animate-fade-in space-y-6">
      {/* hero */}
      <div className="relative overflow-hidden rounded-3xl bg-[#070d1a] text-white shadow-2xl">
        <div
          className="pointer-events-none absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              "linear-gradient(rgba(56,189,248,0.07) 1px,transparent 1px),linear-gradient(90deg,rgba(56,189,248,0.07) 1px,transparent 1px)",
            backgroundSize: "32px 32px",
          }}
          aria-hidden
        />
        <div className="pointer-events-none absolute -left-32 -top-20 h-72 w-72 rounded-full bg-sky-500/12 blur-3xl" aria-hidden />
        <div className="pointer-events-none absolute -right-20 bottom-0 h-64 w-64 rounded-full bg-violet-500/10 blur-3xl" aria-hidden />

        <div className="relative grid gap-8 p-6 sm:p-8 lg:grid-cols-[1.4fr_0.8fr] lg:p-12">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-sky-400/25 bg-sky-400/10 px-3 py-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-sky-400" />
              <span className="font-mono text-[9px] font-bold uppercase tracking-[0.22em] text-sky-300">
                Asesmen Selesai
              </span>
            </div>

            <h1 className="mt-4 max-w-lg font-display text-3xl font-extrabold leading-[1.1] tracking-tight sm:text-4xl">
              Stage awalmu:{" "}
              <span className={cn("", rec.color)}>{stage}</span>
            </h1>
            <p className="mt-3 max-w-lg text-[13px] leading-relaxed text-slate-300">{rec.desc}</p>

            <div className="mt-6 flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => navigate("/path")}
                className="inline-flex h-10 items-center gap-2 rounded-xl bg-sky-500 px-5 text-[12px] font-bold text-slate-950 transition-colors hover:bg-sky-400"
              >
                Lihat jalur belajarku <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => navigate("/dashboard")}
                className="inline-flex h-10 items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 text-[12px] font-semibold text-slate-200 transition-colors hover:bg-white/10"
              >
                <LayoutDashboard className="h-4 w-4" /> Dashboard
              </button>
            </div>
          </div>

          {/* score terminal */}
          <div className="relative self-center">
            <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-5 backdrop-blur-sm">
              <div className="mb-3 flex items-center justify-between border-b border-white/10 pb-3">
                <div className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-rose-400/80" />
                  <span className="h-2 w-2 rounded-full bg-amber-300/80" />
                  <span className="h-2 w-2 rounded-full bg-sky-400/80" />
                  <span className="ml-2 font-mono text-[9px] uppercase tracking-[0.18em] text-slate-400">
                    assessment.result
                  </span>
                </div>
                <span className={cn("rounded-full px-2 py-0.5 font-mono text-[9px] font-bold bg-sky-400/15", rec.color)}>
                  {rec.label}
                </span>
              </div>

              <div className="flex items-center gap-4">
                {/* score dial */}
                <div className="relative shrink-0" style={{ width: 120, height: 120 }}>
                  <svg width={120} height={120} className="-rotate-90">
                    <circle cx={60} cy={60} r={r(120)} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth={8} />
                    <circle
                      cx={60} cy={60} r={r(120)} fill="none"
                      stroke="url(#dialGrad)"
                      strokeWidth={8}
                      strokeLinecap="round"
                      strokeDasharray={c}
                      strokeDashoffset={c * (1 - safe / 100)}
                    />
                    <defs>
                      <linearGradient id="dialGrad" x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0%" stopColor="#38bdf8" />
                        <stop offset="100%" stopColor="#818cf8" />
                      </linearGradient>
                    </defs>
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="font-display text-3xl font-extrabold leading-none text-white">{safe}</span>
                    <span className="mt-0.5 font-mono text-[8px] uppercase tracking-[0.18em] text-slate-500">skor</span>
                  </div>
                </div>

                <div className="min-w-0 flex-1 space-y-2">
                  <div className="rounded-lg border border-white/10 bg-black/30 px-2.5 py-1.5">
                    <div className="font-mono text-[8px] uppercase tracking-[0.14em] text-slate-500">Benar</div>
                    <div className="font-mono text-[11px] font-bold text-emerald-300">
                      {result.correctCount} / {result.totalCount}
                    </div>
                  </div>
                  <div className="rounded-lg border border-white/10 bg-black/30 px-2.5 py-1.5">
                    <div className="font-mono text-[8px] uppercase tracking-[0.14em] text-slate-500">Level</div>
                    <div className={cn("font-mono text-[11px] font-bold", rec.color)}>
                      {rec.label}
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-3 font-mono text-[9.5px] text-slate-500">
                <span className="text-sky-400">$</span> jalur belajar diperbarui
                <span className="ml-0.5 inline-block h-3 w-1.5 animate-pulse bg-sky-400 align-middle" />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* review */}
      {review.length > 0 && (
        <section className="mx-auto max-w-3xl">
          <div className="mb-4 flex items-end justify-between">
            <div>
              <div className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-slate-500">
                Pembahasan
              </div>
              <h2 className="mt-0.5 font-display text-xl font-extrabold">Tinjau jawabanmu</h2>
            </div>
            <span className="text-[11px] font-semibold text-slate-500">{review.length} soal</span>
          </div>

          <div className="space-y-3">
            {review.map((r, i) => (
              <article key={i} className="overflow-hidden rounded-2xl border border-white/8 bg-[#0b1628] text-white shadow-soft">
                <div className="flex items-center justify-between gap-2 border-b border-white/8 bg-white/[0.03] px-4 py-2.5">
                  <span className="inline-flex items-center gap-2">
                    <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-black/40 font-mono text-[9px] font-bold text-sky-300">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <span className="font-mono text-[9.5px] font-bold uppercase tracking-[0.14em] text-slate-400">
                      Soal {i + 1}
                    </span>
                  </span>
                  {r.isCorrect ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-400/10 px-2 py-0.5 text-[9px] font-bold text-emerald-300">
                      <CircleCheck className="h-3 w-3" /> Benar
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-rose-400/10 px-2 py-0.5 text-[9px] font-bold text-rose-300">
                      <CircleX className="h-3 w-3" /> Salah
                    </span>
                  )}
                </div>
                <div className="p-4">
                  <p className="text-[13.5px] font-bold leading-snug text-white">{r.prompt}</p>
                  <div className="mt-3 space-y-2">
                    {r.options.map((opt) => {
                      const isSelected = r.selectedKeys.includes(opt.key);
                      const isKey = r.correctKeys.includes(opt.key);
                      return (
                        <div
                          key={opt.key}
                          className={cn(
                            "flex items-start gap-2.5 rounded-xl border px-3 py-2.5",
                            isKey
                              ? "border-emerald-400/30 bg-emerald-400/10"
                              : isSelected
                              ? "border-rose-400/30 bg-rose-400/10"
                              : "border-white/8 bg-white/[0.03]"
                          )}
                        >
                          <span
                            className={cn(
                              "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md font-mono text-[10px] font-bold",
                              isKey ? "bg-emerald-500 text-white"
                              : isSelected ? "bg-rose-500 text-white"
                              : "bg-white/10 text-slate-400"
                            )}
                          >
                            {opt.key.toUpperCase()}
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className={cn("text-[12px] font-medium leading-snug",
                              isKey ? "text-emerald-200" : isSelected ? "text-rose-200" : "text-slate-300"
                            )}>{opt.text}</p>
                            {(isKey || isSelected) && (
                              <div className="mt-1">
                                {isKey && <span className="text-[9.5px] font-bold text-emerald-400">✓ Kunci jawaban</span>}
                                {isSelected && !isKey && <span className="text-[9.5px] font-bold text-rose-400">✗ Jawabanmu</span>}
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  {r.explanation && (
                    <div className="mt-3 rounded-xl border border-sky-400/15 bg-sky-400/[0.06] px-3.5 py-2.5 text-[11.5px] leading-relaxed text-slate-300">
                      <span className="font-bold text-sky-300">Penjelasan: </span>
                      {r.explanation}
                    </div>
                  )}
                </div>
              </article>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

// ------------------------------------------------------------------ main page
export function PretestPage() {
  const navigate     = useNavigate();
  const { setUser }  = useAuth();
  const [phase, setPhase]         = useState<"briefing" | "quiz" | "done">("briefing");
  const [questions, setQuestions] = useState<QuizQuestion[] | null>(null);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [idx, setIdx]             = useState(0);
  const [selected, setSelected]   = useState<string[]>([]);
  const [locked, setLocked]       = useState(false);
  const [answers, setAnswers]     = useState<{ questionId: string; selectedKeys: string[] }[]>([]);
  const [result, setResult]       = useState<(SubmitRes & { initialStage?: string }) | null>(null);
  const [videoOpen, setVideoOpen] = useState(false);
  const [loading, setLoading]     = useState(false);

  useLeaveGuard(phase === "quiz" && result === null);

  useEffect(() => { setVideoOpen(false); }, [idx]);

  const handleSkip = () => navigate("/dashboard");

  const startQuiz = async () => {
    setLoading(true);
    try {
      const [qs, s] = await Promise.all([
        api.get<QuizQuestion[]>("/api/quiz/pretest"),
        api.post<{ sessionId: string }>("/api/quiz/pretest/start"),
      ]);
      setQuestions(qs);
      setSessionId(s.sessionId);
      setPhase("quiz");
    } catch (e: any) {
      toast.error(e.message || "Gagal memuat soal asesmen.");
    } finally {
      setLoading(false);
    }
  };

  const toggle = (key: string) => {
    if (locked) return;
    setSelected((p) => p.includes(key) ? p.filter((k) => k !== key) : [...p, key]);
  };

  const finish = async () => {
    if (!sessionId || !questions) return;
    const q   = questions[idx];
    const all = [...answers];
    if (!all.some((a) => a.questionId === q.id)) all.push({ questionId: q.id, selectedKeys: selected });
    try {
      const res = await api.post<SubmitRes & { initialStage?: string }>("/api/quiz/pretest/submit", { sessionId, answers: all });
      setResult(res);
      setPhase("done");
      try {
        const me = await api.get<SessionUser>("/api/auth/me");
        setUser(me);
      } catch { /* best effort */ }
      toast.success("Asesmen selesai!");
    } catch (e: any) {
      toast.error(e.message || "Gagal mengirim jawaban.");
      setLocked(false);
    }
  };

  const submitAnswer = () => {
    if (selected.length === 0 || locked || !questions) return;
    setLocked(true);
    setAnswers((a) => [...a, { questionId: questions[idx].id, selectedKeys: selected }]);
    setTimeout(() => {
      if (idx === questions.length - 1) {
        void finish();
      } else {
        setIdx((i) => i + 1);
        setSelected([]);
        setLocked(false);
      }
    }, 350);
  };

  // ---- phases ----
  if (phase === "briefing") return <BriefingScreen onStart={() => void startQuiz()} onSkip={handleSkip} />;
  if (phase === "done" && result) return <ResultScreen result={result} navigate={navigate} />;
  if (!questions || !sessionId) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <Radar className="h-8 w-8 animate-pulse text-sky-400" />
          <span className="font-mono text-[10px] uppercase tracking-widest text-slate-500">
            {loading ? "Menyiapkan asesmen…" : "Memuat…"}
          </span>
        </div>
      </div>
    );
  }

  const q        = questions[idx];
  const isLast   = idx === questions.length - 1;
  const options  = (q.options ?? []) as { key: string; text: string }[];
  const progress = Math.round(((idx + 1) / questions.length) * 100);

  return (
    <div className="animate-fade-in space-y-4">
      {/* assessment HUD */}
      <section className="relative overflow-hidden rounded-3xl bg-[#070d1a] text-white shadow-2xl">
        <div
          className="pointer-events-none absolute inset-0 opacity-25"
          style={{
            backgroundImage:
              "linear-gradient(rgba(56,189,248,0.08) 1px,transparent 1px),linear-gradient(90deg,rgba(56,189,248,0.08) 1px,transparent 1px)",
            backgroundSize: "32px 32px",
          }}
          aria-hidden
        />
        <div className="pointer-events-none absolute -left-24 -top-20 h-64 w-64 rounded-full bg-sky-500/15 blur-3xl" aria-hidden />
        <div className="pointer-events-none absolute -right-16 bottom-0 h-56 w-56 rounded-full bg-violet-500/10 blur-3xl" aria-hidden />

        <div className="relative p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => navigate("/path")}
              className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400 transition-colors hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Keluar asesmen
            </button>
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-400/25 bg-sky-400/10 px-2.5 py-1 font-mono text-[9px] font-bold uppercase tracking-[0.16em] text-sky-200">
                <Radar className="h-3 w-3 animate-pulse" /> Asesmen
              </span>
              <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1 font-mono text-[9.5px] font-bold text-slate-300">
                {idx + 1} / {questions.length}
              </span>
            </div>
          </div>

          <div className="mt-4">
            <div className="flex items-end justify-between gap-2">
              <h1 className="font-display text-xl font-extrabold tracking-tight sm:text-2xl">
                Pemetaan Kemampuan
              </h1>
              <span className="font-mono text-[10px] font-bold text-slate-500">{progress}% selesai</span>
            </div>
            <p className="mt-1 text-[11.5px] text-slate-400">
              Jawab berdasarkan kemampuanmu sekarang — tidak ada yang benar atau salah sepenuhnya.
            </p>
          </div>

          {/* radar-style progress bar */}
          <div className="mt-4 flex gap-1">
            {questions.map((_, i) => (
              <span
                key={i}
                className={cn(
                  "relative h-1.5 flex-1 overflow-hidden rounded-full transition-all duration-500",
                  i < idx
                    ? "bg-sky-400"
                    : i === idx
                    ? "bg-sky-400/40"
                    : "bg-white/8"
                )}
              >
                {i === idx && (
                  <span className="absolute inset-0 animate-[shimmer_1.2s_ease-in-out_infinite] bg-gradient-to-r from-transparent via-sky-300/70 to-transparent" />
                )}
              </span>
            ))}
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-3xl space-y-4">
        {/* question card */}
        <article className="overflow-hidden rounded-2xl border border-white/8 bg-[#0b1628] text-white shadow-lift">
          <div className="flex items-center justify-between gap-2 border-b border-white/8 bg-white/[0.03] px-4 py-2.5">
            <span className="inline-flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-sky-500/20 font-mono text-[9px] font-bold text-sky-300">
                {String(idx + 1).padStart(2, "0")}
              </span>
              <span className="font-mono text-[9.5px] font-bold uppercase tracking-[0.14em] text-slate-400">
                Pertanyaan
              </span>
            </span>
            <span className={cn("rounded-full px-2 py-0.5 text-[9px] font-bold", difficultyColor(q.difficulty))}>
              {difficultyLabel(q.difficulty)}
            </span>
          </div>

          <div className="p-5 sm:p-7">
            <h2 className="font-display text-[19px] font-extrabold leading-snug text-white sm:text-[21px]">
              {q.prompt}
            </h2>

            {(q.imageUrl || q.videoUrl) && (
              <div className="mt-4 space-y-3">
                {q.imageUrl && (
                  <div className="overflow-hidden rounded-2xl border border-white/10">
                    <img src={q.imageUrl} alt="Ilustrasi soal" className="h-44 w-full object-cover sm:h-56" loading="lazy" />
                  </div>
                )}
                {q.videoUrl && embedVideoUrl(q.videoUrl) && (
                  <div>
                    <button
                      type="button"
                      onClick={() => setVideoOpen((v) => !v)}
                      className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-[11px] font-semibold text-slate-300 transition-colors hover:bg-white/10"
                    >
                      <Play size={14} className="text-sky-400" />
                      {videoOpen ? "Sembunyikan video" : "Tonton video pendukung"}
                    </button>
                    {videoOpen && (
                      <div className="mt-2 aspect-video overflow-hidden rounded-2xl border border-white/10 bg-black">
                        <iframe
                          src={embedVideoUrl(q.videoUrl)!}
                          title="Video pendukung soal"
                          className="h-full w-full"
                          allowFullScreen
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        />
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            <div className="mt-5 space-y-2.5">
              {options.map((opt) => {
                const active = selected.includes(opt.key);
                return (
                  <button
                    key={opt.key}
                    type="button"
                    disabled={locked}
                    onClick={() => toggle(opt.key)}
                    aria-pressed={active}
                    className={cn(
                      "group flex w-full items-center gap-3 rounded-xl border px-3.5 py-3.5 text-left transition-all",
                      active
                        ? "border-sky-400/50 bg-sky-400/10 shadow-[inset_0_0_0_1px_rgba(56,189,248,0.2)]"
                        : "border-white/8 bg-white/[0.03] hover:border-white/15 hover:bg-white/[0.06]",
                      locked && "opacity-70"
                    )}
                  >
                    <span
                      className={cn(
                        "flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border font-mono text-[11px] font-bold transition-colors",
                        active
                          ? "border-sky-400 bg-sky-400/20 text-sky-200"
                          : "border-white/15 bg-white/5 text-slate-400 group-hover:border-white/25"
                      )}
                    >
                      {opt.key.toUpperCase()}
                    </span>
                    <span className="flex-1 text-[13px] font-medium leading-snug text-slate-200">{opt.text}</span>
                    {active && (
                      <Swords className="h-4 w-4 shrink-0 text-sky-400" />
                    )}
                  </button>
                );
              })}
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-white/8 pt-4">
              <span className="text-[10.5px] text-slate-500">
                {selected.length === 0
                  ? "Pilih jawaban untuk melanjutkan."
                  : "Siap melanjutkan ke soal berikutnya."}
              </span>
              <button
                type="button"
                onClick={submitAnswer}
                disabled={selected.length === 0 || locked}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-sky-500 px-5 text-xs font-bold text-slate-950 shadow-md shadow-sky-500/20 transition-all hover:bg-sky-400 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isLast ? "Selesaikan Asesmen" : "Soal Berikutnya"}
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </article>

        {/* footer bar */}
        <div className="flex items-center justify-between rounded-2xl border border-white/8 bg-[#0b1628] px-4 py-2.5">
          <span className="inline-flex items-center gap-1.5 font-mono text-[9.5px] font-bold uppercase tracking-[0.14em] text-slate-500">
            <Radar className="h-3.5 w-3.5 text-sky-400" /> 10 soal · pemetaan kemampuan
          </span>
          <span className="font-mono text-[9.5px] font-bold text-slate-500">
            {questions.length - idx - 1} soal tersisa
          </span>
        </div>
      </div>
    </div>
  );
}
