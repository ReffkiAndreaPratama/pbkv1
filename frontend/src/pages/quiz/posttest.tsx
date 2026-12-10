/**
 * PosttestPage — Uji Ketuntasan Belajar
 *
 * Berbeda dari pretest (pemetaan awal) maupun exam (ujian formal dengan KKM ketat):
 *  - Framing "uji seberapa jauh kamu berkembang"
 *  - Tema violet/amber — menandai pencapaian
 *  - 10 soal (4 Mudah + 4 Sedang + 2 Sulit)
 *  - Passing score 70 — LULUS / PERLU ULANG
 *  - Review pembahasan setelah selesai
 *  - Jika lulus → modal level-up naik stage
 */
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  CircleCheck,
  CircleX,
  GraduationCap,
  LayoutDashboard,
  Lock,
  Play,
  RotateCcw,
  Star,
  Target,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { api, type SessionUser } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { cn, difficultyLabel, difficultyColor } from "@/lib/utils";
import { embedVideoUrl } from "@/lib/media";
import { useLeaveGuard } from "@/lib/use-leave-guard";
import { ScoreDial } from "./score-dial";
import { LevelUpModal, StageProgress, type StageData } from "@/components/progression/stage-progress";
import type { QuizQuestion, SubmitRes } from "@/lib/types";

const PASS_SCORE = 70;

// ------------------------------------------------------------------ result
function ResultScreen({ result, onRetry, navigate, onStageUp }: {
  result: SubmitRes & { stageUp?: boolean; newStage?: string | null };
  onRetry: () => void;
  navigate: ReturnType<typeof useNavigate>;
  onStageUp?: (newStage: string) => void;
}) {
  const score   = Math.round(result.score);
  const passed  = score >= PASS_SCORE;
  const review  = result.review ?? [];

  return (
    <div className="animate-fade-in space-y-6">
      {/* hero */}
      <section className="relative overflow-hidden rounded-3xl bg-[#0d0a1f] text-white shadow-2xl">
        <div
          className="pointer-events-none absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              "linear-gradient(rgba(167,139,250,0.08) 1px,transparent 1px),linear-gradient(90deg,rgba(167,139,250,0.08) 1px,transparent 1px)",
            backgroundSize: "32px 32px",
          }}
          aria-hidden
        />
        <div
          className={cn(
            "pointer-events-none absolute -left-32 -top-20 h-72 w-72 rounded-full blur-3xl",
            passed ? "bg-emerald-500/15" : "bg-rose-500/12"
          )}
          aria-hidden
        />
        <div className="pointer-events-none absolute -right-20 bottom-0 h-64 w-64 rounded-full bg-violet-500/12 blur-3xl" aria-hidden />

        <div className="relative grid gap-8 p-6 sm:p-8 lg:grid-cols-[1.4fr_0.8fr] lg:p-12">
          <div>
            <div className={cn(
              "inline-flex items-center gap-2 rounded-full border px-3 py-1.5",
              passed
                ? "border-emerald-400/25 bg-emerald-400/10"
                : "border-rose-400/25 bg-rose-400/10"
            )}>
              {passed
                ? <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                : <XCircle className="h-3.5 w-3.5 text-rose-400" />
              }
              <span className={cn(
                "font-mono text-[9px] font-bold uppercase tracking-[0.22em]",
                passed ? "text-emerald-300" : "text-rose-300"
              )}>
                Posttest · {passed ? "Lulus" : "Perlu Ulang"}
              </span>
            </div>

            <h1 className="mt-4 max-w-lg font-display text-3xl font-extrabold leading-[1.1] tracking-tight sm:text-4xl">
              {passed ? (
                <>Kamu telah berkembang —{" "}<span className="text-emerald-300">ketuntasan tercapai.</span></>
              ) : (
                <>Belum tuntas,{" "}<span className="text-amber-300">tapi progresmu nyata.</span></>
              )}
            </h1>
            <p className="mt-3 max-w-lg text-[13px] leading-relaxed text-slate-300">
              {passed
                ? "Skor kamu melewati batas ketuntasan 70. Lanjutkan ke ujian akhir untuk membuktikan penguasaanmu."
                : "Skor minimal ketuntasan adalah 70. Tinjau pembahasan di bawah, pelajari ulang materi yang lemah, lalu coba lagi."}
            </p>

            <div className="mt-6 flex flex-wrap gap-2.5">
              {passed ? (
                <button
                  type="button"
                  onClick={() => navigate("/exam")}
                  className="inline-flex h-10 items-center gap-2 rounded-xl bg-emerald-500 px-5 text-[12px] font-bold text-slate-950 transition-colors hover:bg-emerald-400"
                >
                  Ke Ujian Akhir <ArrowRight className="h-4 w-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onRetry}
                  className="inline-flex h-10 items-center gap-2 rounded-xl bg-violet-500 px-5 text-[12px] font-bold text-white transition-colors hover:bg-violet-400"
                >
                  <RotateCcw className="h-4 w-4" /> Coba Lagi
                </button>
              )}
              <button
                type="button"
                onClick={() => navigate("/dashboard")}
                className="inline-flex h-10 items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 text-[12px] font-semibold text-slate-200 transition-colors hover:bg-white/10"
              >
                <LayoutDashboard className="h-4 w-4" /> Dashboard
              </button>
              {!passed && (
                <button
                  type="button"
                  onClick={() => navigate("/materials")}
                  className="inline-flex h-10 items-center gap-1.5 px-2 text-[11.5px] font-semibold text-slate-400 transition-colors hover:text-white"
                >
                  Pelajari ulang materi <ArrowRight className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* score terminal */}
          <div className="relative self-center">
            <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-5 backdrop-blur-sm">
              <div className="mb-3 flex items-center justify-between border-b border-white/10 pb-3">
                <div className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-rose-400/80" />
                  <span className="h-2 w-2 rounded-full bg-amber-300/80" />
                  <span className="h-2 w-2 rounded-full bg-violet-400/80" />
                  <span className="ml-2 font-mono text-[9px] uppercase tracking-[0.18em] text-slate-400">posttest.result</span>
                </div>
                <span className={cn(
                  "rounded-full px-2 py-0.5 font-mono text-[9px] font-bold",
                  passed ? "bg-emerald-400/15 text-emerald-300" : "bg-rose-400/15 text-rose-300"
                )}>
                  {passed ? "LULUS" : "REVIEW"}
                </span>
              </div>

              <div className="flex items-center gap-4">
                <ScoreDial value={score} from="#a78bfa" to={passed ? "#34d399" : "#fb7185"} size={120} />
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="rounded-lg border border-white/10 bg-black/30 px-2.5 py-1.5">
                    <div className="font-mono text-[8px] uppercase tracking-[0.14em] text-slate-500">Benar</div>
                    <div className="font-mono text-[11px] font-bold text-emerald-300">
                      {result.correctCount} / {result.totalCount}
                    </div>
                  </div>
                  <div className="rounded-lg border border-white/10 bg-black/30 px-2.5 py-1.5">
                    <div className="font-mono text-[8px] uppercase tracking-[0.14em] text-slate-500">KKM</div>
                    <div className="font-mono text-[11px] font-bold text-amber-300">70 poin</div>
                  </div>
                </div>
              </div>

              {/* pass bar */}
              <div className="mt-3 space-y-1">
                <div className="flex justify-between font-mono text-[9px] text-slate-500">
                  <span>skor kamu</span>
                  <span>{score} / 100</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-white/10">
                  <div
                    className={cn("h-full rounded-full transition-all", passed ? "bg-emerald-400" : "bg-rose-400")}
                    style={{ width: `${score}%` }}
                  />
                </div>
                {/* KKM marker */}
                <div className="relative h-2">
                  <div
                    className="absolute top-0 h-3 w-0.5 -translate-y-0.5 bg-amber-400"
                    style={{ left: `${PASS_SCORE}%` }}
                    title="Batas ketuntasan"
                  />
                  <span
                    className="absolute font-mono text-[7px] text-amber-400"
                    style={{ left: `${PASS_SCORE}%`, transform: "translateX(-50%)" }}
                  >
                    KKM
                  </span>
                </div>
              </div>

              {/* stars */}
              <div className="mt-4 flex items-center justify-between rounded-xl border border-white/10 bg-black/30 px-3 py-2">
                <span className="font-mono text-[10px] text-slate-400">Bintang</span>
                <div className="flex gap-1">
                  {[1,2,3,4].map((i) => (
                    <Star
                      key={i}
                      className={cn("h-4 w-4", i <= Math.round(score / 25) ? "fill-amber-400 text-amber-400" : "text-white/15")}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* review */}
      {review.length > 0 && (
        <section className="mx-auto max-w-3xl space-y-4">
          <div className="flex items-end justify-between">
            <div>
              <div className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-slate-500">Pembahasan</div>
              <h2 className="mt-0.5 font-display text-xl font-extrabold">Tinjau jawabanmu</h2>
            </div>
            <span className="text-[11px] font-semibold text-slate-500">{review.length} soal</span>
          </div>

          {review.map((r, i) => (
            <article key={i} className="overflow-hidden rounded-2xl border border-border/70 bg-card shadow-soft">
              <div className="flex items-center justify-between gap-2 border-b border-border/60 bg-muted/20 px-4 py-2.5">
                <span className="inline-flex items-center gap-2">
                  <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-slate-900 font-mono text-[9px] font-bold text-violet-300">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span className="font-mono text-[9.5px] font-bold uppercase tracking-[0.14em] text-muted-foreground">Soal {i + 1}</span>
                </span>
                {r.isCorrect ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[9px] font-bold text-emerald-700">
                    <CircleCheck className="h-3 w-3" /> Benar
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2 py-0.5 text-[9px] font-bold text-rose-700">
                    <CircleX className="h-3 w-3" /> Salah
                  </span>
                )}
              </div>
              <div className="p-4">
                <p className="text-[13.5px] font-bold leading-snug">{r.prompt}</p>
                <div className="mt-3 space-y-2">
                  {r.options.map((opt) => {
                    const isSel = r.selectedKeys.includes(opt.key);
                    const isKey = r.correctKeys.includes(opt.key);
                    return (
                      <div key={opt.key} className={cn(
                        "flex items-start gap-2.5 rounded-xl border px-3 py-2.5",
                        isKey ? "border-emerald-300 bg-emerald-50/70"
                        : isSel ? "border-rose-300 bg-rose-50/70"
                        : "border-border/60 bg-muted/20"
                      )}>
                        <span className={cn(
                          "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md font-mono text-[10px] font-bold",
                          isKey ? "bg-emerald-500 text-white" : isSel ? "bg-rose-500 text-white" : "bg-muted text-muted-foreground"
                        )}>
                          {opt.key.toUpperCase()}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="text-[12px] font-medium leading-snug text-slate-700">{opt.text}</p>
                          {(isKey || isSel) && (
                            <div className="mt-1">
                              {isKey && <span className="text-[9.5px] font-bold text-emerald-700">✓ Kunci jawaban</span>}
                              {isSel && !isKey && <span className="text-[9.5px] font-bold text-rose-700">✗ Jawabanmu</span>}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
                {r.explanation && (
                  <div className="mt-3 rounded-xl border border-primary/15 bg-primary/[0.04] px-3.5 py-2.5 text-[11.5px] leading-relaxed text-slate-700">
                    <span className="font-bold text-primary">Penjelasan: </span>
                    {r.explanation}
                  </div>
                )}
              </div>
            </article>
          ))}
        </section>
      )}
    </div>
  );
}

// ------------------------------------------------------------------ main page
export function PosttestPage() {
  const navigate    = useNavigate();
  const { setUser } = useAuth();

  const [readiness, setReadiness]   = useState<StageData | null>(null);
  const [readinessErr, setReadinessErr] = useState<string | null>(null);
  const [phase, setPhase]           = useState<"checking" | "quiz" | "done">("checking");
  const [questions, setQuestions]   = useState<QuizQuestion[] | null>(null);
  const [sessionId, setSessionId]   = useState<string | null>(null);
  const [idx, setIdx]               = useState(0);
  const [selected, setSelected]     = useState<string[]>([]);
  const [locked, setLocked]         = useState(false);
  const [answers, setAnswers]       = useState<{ questionId: string; selectedKeys: string[] }[]>([]);
  const [result, setResult]         = useState<(SubmitRes & { stageUp?: boolean; newStage?: string | null }) | null>(null);
  const [videoOpen, setVideoOpen]   = useState(false);
  const [levelUpModal, setLevelUpModal] = useState<{ from: string; to: string; xp: number } | null>(null);

  useLeaveGuard(phase === "quiz" && !result);
  useEffect(() => { setVideoOpen(false); }, [idx]);

  // Fetch readiness pertama kali
  useEffect(() => {
    api.get<StageData>("/api/progress/stage")
      .then((data) => {
        setReadiness(data);
        setPhase("checking");
      })
      .catch(() => setReadinessErr("Gagal memeriksa status stage."));
  }, []);

  const load = async () => {
    setQuestions(null); setSessionId(null); setIdx(0);
    setSelected([]); setLocked(false); setAnswers([]); setResult(null);
    try {
      const [qs, s] = await Promise.all([
        api.get<QuizQuestion[]>("/api/quiz/posttest"),
        api.post<{ sessionId: string }>("/api/quiz/posttest/start"),
      ]);
      setQuestions(qs);
      setSessionId(s.sessionId);
      setPhase("quiz");
    } catch (e: any) {
      toast.error(e.message || "Gagal memuat soal posttest.");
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
      const res = await api.post<SubmitRes & { stageUp?: boolean; newStage?: string | null }>(
        "/api/quiz/posttest/submit", { sessionId, answers: all }
      );
      setResult(res);
      setPhase("done");
      try { const me = await api.get<SessionUser>("/api/auth/me"); setUser(me); } catch { /* best effort */ }
      toast.success(res.stageUp ? `🎉 Naik ke stage ${res.newStage}!` : "Posttest selesai!");
      // Set modal level-up jika naik stage
      if (res.stageUp && res.newStage) {
        setLevelUpModal({
          from: readiness?.stage ?? "DASAR",
          to: res.newStage,
          xp: res.newStage === "MENENGAH" ? 150 : res.newStage === "MAHIR" ? 300 : 100,
        });
      }
      // Refresh readiness untuk reflect stage baru
      const newReadiness = await api.get<StageData>("/api/progress/stage").catch(() => null);
      if (newReadiness) setReadiness(newReadiness);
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
      if (idx === questions.length - 1) void finish();
      else { setIdx((i) => i + 1); setSelected([]); setLocked(false); }
    }, 350);
  };

  // ---- check phase: tampilkan status sebelum mulai ----
  if (phase === "checking" || (phase !== "quiz" && !result)) {
    if (readinessErr) return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <p className="text-sm text-rose-500">{readinessErr}</p>
      </div>
    );
    if (!readiness) return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <GraduationCap className="h-8 w-8 animate-pulse text-violet-400" />
          <span className="font-mono text-[10px] uppercase tracking-widest text-slate-500">Memeriksa status…</span>
        </div>
      </div>
    );

    // Belum pretest
    if (!readiness.pretestDone) return (
      <div className="mx-auto max-w-lg animate-fade-in space-y-4">
        <div className="rounded-3xl border border-white/10 bg-[#0d0a1f] p-8 text-center text-white">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-500/15">
            <Lock className="h-7 w-7 text-rose-400" />
          </div>
          <h2 className="font-display text-xl font-extrabold">Selesaikan Pretest Dulu</h2>
          <p className="mt-2 text-[13px] text-slate-300">Pretest diperlukan untuk menyusun jalur belajarmu sebelum mengambil posttest.</p>
          <button type="button" onClick={() => navigate("/quiz/pretest")} className="mt-5 inline-flex h-10 items-center gap-2 rounded-xl bg-sky-500 px-5 text-[12px] font-bold text-slate-950 hover:bg-sky-400">
            Ke Pretest <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    );

    // Belum siap posttest
    if (!readiness.readyForPosttest) return (
      <div className="mx-auto max-w-2xl animate-fade-in space-y-4">
        <div className="rounded-3xl border border-white/10 bg-[#0d0a1f] p-6 text-white">
          <div className="mb-4 flex items-center gap-2">
            <Lock className="h-5 w-5 text-amber-400" />
            <span className="font-mono text-[9.5px] font-bold uppercase tracking-[0.18em] text-amber-300">Posttest Belum Terbuka</span>
          </div>
          <h2 className="font-display text-xl font-extrabold">
            Tingkatkan penguasaan skill dulu
          </h2>
          <p className="mt-2 text-[13px] text-slate-300">
            Rata-rata penguasaan skill kamu saat ini <strong className="text-white">{readiness.avgMastery}%</strong>.
            Posttest stage <strong className="text-white">{readiness.stage}</strong> terbuka setelah mencapai <strong className="text-white">{readiness.threshold}%</strong>.
          </p>
          <div className="mt-3 flex items-center gap-3">
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-amber-400 transition-all"
                style={{ width: `${Math.min(100, Math.round((readiness.avgMastery / readiness.threshold) * 100))}%` }}
              />
            </div>
            <span className="font-mono text-[10px] font-bold text-amber-300 whitespace-nowrap">
              {readiness.avgMastery} / {readiness.threshold}%
            </span>
          </div>
          <div className="mt-4 flex gap-2">
            <button type="button" onClick={() => navigate("/cases")} className="inline-flex h-9 items-center gap-2 rounded-xl bg-emerald-500 px-4 text-[11.5px] font-bold text-slate-950 hover:bg-emerald-400">
              Simulasi Kasus <ArrowRight className="h-3.5 w-3.5" />
            </button>
            <button type="button" onClick={() => navigate("/practice")} className="inline-flex h-9 items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 text-[11.5px] font-semibold text-slate-200 hover:bg-white/10">
              Latihan Quiz
            </button>
          </div>
        </div>
        <StageProgress data={readiness} />
      </div>
    );

    // Siap — tampilkan tombol mulai dengan info stage
    return (
      <div className="mx-auto max-w-2xl animate-fade-in space-y-4">
        <div className="relative overflow-hidden rounded-3xl bg-[#0d0a1f] text-white shadow-2xl">
          <div className="pointer-events-none absolute inset-0 opacity-20" style={{ backgroundImage: "linear-gradient(rgba(167,139,250,0.08) 1px,transparent 1px),linear-gradient(90deg,rgba(167,139,250,0.08) 1px,transparent 1px)", backgroundSize: "32px 32px" }} aria-hidden />
          <div className="pointer-events-none absolute -left-24 -top-16 h-56 w-56 rounded-full bg-violet-500/15 blur-3xl" aria-hidden />
          <div className="relative p-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-violet-400/25 bg-violet-400/10 px-3 py-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
              <span className="font-mono text-[9px] font-bold uppercase tracking-[0.22em] text-emerald-300">Siap Posttest</span>
            </div>
            <h2 className="mt-4 font-display text-2xl font-extrabold">
              Uji Ketuntasan Stage <span className="text-violet-300">{readiness.stage}</span>
            </h2>
            <p className="mt-2 text-[13px] text-slate-300">
              Penguasaan rata-rata kamu <strong className="text-white">{readiness.avgMastery}%</strong> — melewati threshold {readiness.threshold}%.
              Selesaikan posttest ini untuk naik ke stage berikutnya.
            </p>
            <div className="mt-4 flex flex-wrap gap-2.5 text-[11.5px] text-slate-400">
              <span className="flex items-center gap-1.5"><Target className="h-3.5 w-3.5" /> KKM 70 poin</span>
              <span className="flex items-center gap-1.5"><GraduationCap className="h-3.5 w-3.5" /> 10 soal · 4 mudah + 4 sedang + 2 sulit</span>
            </div>
            <button type="button" onClick={() => void load()} className="mt-5 inline-flex h-11 items-center gap-2 rounded-xl bg-violet-500 px-6 text-[13px] font-bold text-white shadow-md shadow-violet-500/25 hover:bg-violet-400">
              <Play className="h-4 w-4" /> Mulai Posttest
            </button>
          </div>
        </div>
        <StageProgress data={readiness} />
      </div>
    );
  }

  if (phase === "done" && result) {
    return (
      <>
        <ResultScreen
          result={result}
          onRetry={() => {
            setPhase("checking");
            setResult(null);
            api.get<StageData>("/api/progress/stage").then(setReadiness).catch(() => {});
          }}
          navigate={navigate}
        />
        {levelUpModal && (
          <LevelUpModal
            from={levelUpModal.from}
            to={levelUpModal.to}
            xp={levelUpModal.xp}
            onClose={() => setLevelUpModal(null)}
          />
        )}
      </>
    );
  }

  if (!questions || !sessionId) return (
    <div className="flex min-h-[50vh] items-center justify-center">
      <div className="flex flex-col items-center gap-3">
        <GraduationCap className="h-8 w-8 animate-pulse text-violet-400" />
        <span className="font-mono text-[10px] uppercase tracking-widest text-slate-500">Menyiapkan soal posttest…</span>
      </div>
    </div>
  );

  const q        = questions[idx];
  const isLast   = idx === questions.length - 1;
  const options  = (q.options ?? []) as { key: string; text: string }[];
  const progress = Math.round(((idx + 1) / questions.length) * 100);

  return (
    <div className="animate-fade-in space-y-4">
      {/* HUD */}
      <section className="relative overflow-hidden rounded-3xl bg-[#0d0a1f] text-white shadow-2xl">
        <div
          className="pointer-events-none absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              "linear-gradient(rgba(167,139,250,0.08) 1px,transparent 1px),linear-gradient(90deg,rgba(167,139,250,0.08) 1px,transparent 1px)",
            backgroundSize: "32px 32px",
          }}
          aria-hidden
        />
        <div className="pointer-events-none absolute -left-24 -top-16 h-56 w-56 rounded-full bg-violet-500/15 blur-3xl" aria-hidden />
        <div className="pointer-events-none absolute -right-16 bottom-0 h-48 w-48 rounded-full bg-amber-400/10 blur-3xl" aria-hidden />

        <div className="relative p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => navigate("/evaluation")}
              className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400 transition-colors hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Keluar
            </button>
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-violet-400/25 bg-violet-400/10 px-2.5 py-1 font-mono text-[9px] font-bold uppercase tracking-[0.16em] text-violet-200">
                <Target className="h-3 w-3" /> Posttest
              </span>
              <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1 font-mono text-[9.5px] font-bold text-slate-300">
                {idx + 1} / {questions.length}
              </span>
            </div>
          </div>

          <div className="mt-4">
            <div className="flex items-end justify-between gap-2">
              <h1 className="font-display text-xl font-extrabold tracking-tight sm:text-2xl">Uji Ketuntasan Belajar</h1>
              <span className="font-mono text-[10px] font-bold text-slate-500">{progress}% selesai</span>
            </div>
            <p className="mt-1 text-[11.5px] text-slate-400">
              Minimal {PASS_SCORE} poin untuk lulus. Soal: 4 mudah · 4 sedang · 2 sulit.
            </p>
          </div>

          <div className="relative mt-4">
            {/* progress bar with KKM marker */}
            <div className="flex gap-1">
              {questions.map((_, i) => (
                <span key={i} className={cn(
                  "h-1.5 flex-1 rounded-full transition-all duration-500",
                  i < idx ? "bg-violet-400" : i === idx ? "bg-violet-400/40" : "bg-white/8"
                )} />
              ))}
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-3xl space-y-4">
        <article className="overflow-hidden rounded-2xl border border-border/70 bg-card shadow-soft">
          <div className="flex items-center justify-between gap-2 border-b border-border/60 bg-muted/20 px-4 py-2.5">
            <span className="inline-flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-violet-100 font-mono text-[9px] font-bold text-violet-700">
                {String(idx + 1).padStart(2, "0")}
              </span>
              <span className="font-mono text-[9.5px] font-bold uppercase tracking-[0.14em] text-muted-foreground">Pertanyaan</span>
            </span>
            <span className={cn("rounded-full px-2 py-0.5 text-[9px] font-bold", difficultyColor(q.difficulty))}>
              {difficultyLabel(q.difficulty)}
            </span>
          </div>

          <div className="p-5 sm:p-7">
            <h2 className="font-display text-[19px] font-extrabold leading-snug sm:text-[21px]">{q.prompt}</h2>

            {(q.imageUrl || q.videoUrl) && (
              <div className="mt-4 space-y-3">
                {q.imageUrl && (
                  <div className="overflow-hidden rounded-2xl border border-border/60 bg-muted/30">
                    <img src={q.imageUrl} alt="Ilustrasi soal" className="h-44 w-full object-cover sm:h-56" loading="lazy" />
                  </div>
                )}
                {q.videoUrl && embedVideoUrl(q.videoUrl) && (
                  <div>
                    <button
                      type="button"
                      onClick={() => setVideoOpen((v) => !v)}
                      className="inline-flex items-center gap-2 rounded-xl border border-border/70 bg-muted/50 px-3 py-2 text-[11px] font-semibold transition-colors hover:border-primary/40"
                    >
                      <Play size={14} className="text-violet-500" />
                      {videoOpen ? "Sembunyikan video" : "Tonton video pendukung"}
                    </button>
                    {videoOpen && (
                      <div className="mt-2 aspect-video overflow-hidden rounded-2xl border border-border/60 bg-black">
                        <iframe src={embedVideoUrl(q.videoUrl)!} title="Video soal" className="h-full w-full" allowFullScreen allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" />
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
                        ? "border-violet-400/50 bg-violet-400/8 shadow-[inset_0_0_0_1px_rgba(167,139,250,0.2)]"
                        : "border-border/70 bg-card hover:border-slate-300 hover:bg-muted/30",
                      locked && "opacity-70"
                    )}
                  >
                    <span className={cn(
                      "flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border font-mono text-[11px] font-bold transition-colors",
                      active ? "border-violet-400 bg-violet-400/15 text-violet-700" : "border-border bg-muted/40 text-muted-foreground group-hover:border-slate-300"
                    )}>
                      {opt.key.toUpperCase()}
                    </span>
                    <span className="flex-1 text-[13px] font-medium leading-snug text-slate-700">{opt.text}</span>
                    {active && <CheckCircle2 className="h-4 w-4 shrink-0 text-violet-500" />}
                  </button>
                );
              })}
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-border/60 pt-4">
              <span className="text-[10.5px] text-muted-foreground">
                {selected.length === 0 ? "Pilih jawaban untuk melanjutkan." : "Siap ke soal berikutnya."}
              </span>
              <button
                type="button"
                onClick={submitAnswer}
                disabled={selected.length === 0 || locked}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-violet-500 px-5 text-xs font-bold text-white shadow-md shadow-violet-500/20 transition-all hover:bg-violet-400 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isLast ? "Kumpulkan Posttest" : "Soal Berikutnya"}
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </article>

        <div className="flex items-center justify-between rounded-2xl border border-border/70 bg-card px-4 py-2.5 shadow-soft">
          <span className="inline-flex items-center gap-1.5 font-mono text-[9.5px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
            <GraduationCap className="h-3.5 w-3.5 text-violet-500" /> KKM {PASS_SCORE} · 10 soal
          </span>
          <span className="font-mono text-[9.5px] font-bold text-muted-foreground">
            {questions.length - idx - 1} soal tersisa
          </span>
        </div>
      </div>
    </div>
  );
}
