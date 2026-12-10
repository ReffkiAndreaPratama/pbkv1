/**
 * SimulationPage — game-style diagnostic mission.
 *
 * Tampilan sepenuhnya dark, bergaya terminal/cockpit:
 *  - Full-screen dark canvas dengan grid background
 *  - Node scenario tampil seperti briefing layar misi
 *  - Pilihan bergaya "command menu" dengan nomor hotkey (1-4)
 *  - Sinyal sistem real-time di panel kanan (seperti dashboard sensor)
 *  - Feedback animasi — benar → hijau flash, salah → merah shake
 *  - Hint panel bergaya log diagnostik
 *  - Keyboard shortcut: 1-4 pilih opsi, H hint, Esc exit
 */
import { useEffect, useRef, useState, useCallback } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ChevronRight,
  CircleCheck,
  CircleX,
  Clock,
  Cpu,
  HelpCircle,
  Lightbulb,
  LogOut,
  Radio,
  RotateCcw,
  Save,
  ShieldAlert,
  ShieldCheck,
  Star,
  Terminal,
  X,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { useLeaveGuard } from "@/lib/use-leave-guard";
import { NextStepsPanel } from "@/components/simulation/next-steps";
import { cn, difficultyColor, difficultyLabel, formatTime } from "@/lib/utils";
import type { SimNode, SimSubmitResponse, SimResult, CaseOption, SimDebriefStep, SimDebrief } from "@/lib/types";

interface AttemptLoad {
  status: string;
  caseId?: string;
  caseTitle?: string;
  elapsedSec?: number;
  targetSteps?: number;
  expectedTimeSec?: number;
  totalMoves?: number;
  wrongMoves?: number;
  hintsUsed?: number;
  currentNode: SimNode;
  signalState: Record<string, string | boolean | number>;
}

// ---- signal helpers ----
function signalStatus(v: string | boolean | number): "ok" | "warn" | "crit" {
  if (v === true || String(v).toLowerCase() === "ok" || String(v).toLowerCase() === "normal") return "ok";
  if (/fail|error|dead|burnt|short|missing|bad|rusak|mati|kritis/i.test(String(v))) return "crit";
  return "warn";
}

// ---- single option button ----
function CommandOption({ option, index, disabled, lastFeedback, onPick }: {
  option: CaseOption;
  index: number;
  disabled: boolean;
  lastFeedback: { optionId: string; correct: boolean } | null;
  onPick: () => void;
}) {
  const locked = option.available === false;
  const wasPicked = lastFeedback?.optionId === option.optionId;
  const correct  = wasPicked && lastFeedback?.correct;
  const wrong    = wasPicked && !lastFeedback?.correct;

  return (
    <button
      type="button"
      disabled={disabled || locked}
      onClick={onPick}
      className={cn(
        "group relative flex w-full items-start gap-3 overflow-hidden rounded-xl border px-4 py-3.5 text-left",
        "transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400",
        correct  && "border-emerald-400/60 bg-emerald-400/10 animate-[pulse_0.4s_ease-in-out]",
        wrong    && "border-rose-400/60 bg-rose-400/10 animate-[shake_0.3s_ease-in-out]",
        locked   && "cursor-not-allowed border-white/5 bg-white/[0.02] opacity-50",
        !wasPicked && !locked && !disabled
                 && "border-white/10 bg-white/[0.04] hover:border-emerald-400/40 hover:bg-emerald-400/5 hover:shadow-[0_0_0_1px_rgba(52,211,153,0.15),0_8px_24px_rgba(0,0,0,0.3)]",
        disabled && !wasPicked && "opacity-60 cursor-not-allowed"
      )}
    >
      {/* hotkey badge */}
      <span className={cn(
        "flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border font-mono text-[12px] font-bold transition-all",
        correct  ? "border-emerald-400 bg-emerald-400 text-slate-950"
        : wrong  ? "border-rose-400 bg-rose-400 text-white"
        : locked ? "border-white/10 bg-white/5 text-white/20"
        : "border-white/15 bg-white/5 text-slate-300 group-hover:border-emerald-400/60 group-hover:bg-emerald-400/10 group-hover:text-emerald-300"
      )}>
        {index + 1}
      </span>

      <div className="min-w-0 flex-1">
        <p className={cn(
          "text-[13.5px] font-semibold leading-snug",
          correct ? "text-emerald-200" : wrong ? "text-rose-200" : locked ? "text-white/25" : "text-slate-100"
        )}>
          {option.label}
        </p>
        {locked && (
          <p className="mt-0.5 font-mono text-[9px] uppercase tracking-widest text-white/20">
            Terkunci — kondisi sinyal belum terpenuhi
          </p>
        )}
      </div>

      {/* result icon */}
      {correct && <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />}
      {wrong   && <CircleX    className="mt-0.5 h-5 w-5 shrink-0 text-rose-400" />}

      {/* hover arrow */}
      {!wasPicked && !locked && (
        <ChevronRight className="mt-0.5 h-4 w-4 shrink-0 text-slate-600 opacity-0 transition-opacity group-hover:opacity-100" />
      )}
    </button>
  );
}

// ---- signal panel row ----
function SignalRow({ k, v }: { k: string; v: string | boolean | number }) {
  const st = signalStatus(v);
  return (
    <div className="flex items-center gap-2 rounded-lg border border-white/5 bg-white/[0.03] px-2.5 py-1.5">
      <span className={cn(
        "h-1.5 w-1.5 shrink-0 rounded-full",
        st === "ok"   && "bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.9)]",
        st === "warn" && "bg-amber-400  shadow-[0_0_6px_rgba(251,191,36,0.9)]",
        st === "crit" && "bg-rose-400   shadow-[0_0_6px_rgba(248,113,113,0.9)] animate-pulse",
      )} />
      <span className="min-w-0 flex-1 truncate font-mono text-[10px] text-slate-400">{k}</span>
      <span className={cn(
        "shrink-0 font-mono text-[10px] font-bold",
        st === "ok"   && "text-emerald-300",
        st === "warn" && "text-amber-300",
        st === "crit" && "text-rose-300",
      )}>
        {String(v)}
      </span>
    </div>
  );
}

// ==================================================================
export function SimulationPage() {
  const { attemptId } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading]     = useState(true);
  const [error, setError]         = useState<string | null>(null);
  const [node, setNode]           = useState<SimNode | null>(null);
  const [signals, setSignals]     = useState<Record<string, string | boolean | number>>({});
  const [lastFeedback, setLastFeedback] = useState<{ optionId: string; correct: boolean; text: string | null } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [hinting, setHinting]     = useState(false);
  const [hint, setHint]           = useState<{ level: number; text: string; fullAnswer: boolean } | null>(null);
  const [result, setResult]       = useState<{ success: boolean; score: SimResult; xpGained: number; debrief?: SimDebriefStep[] } | null>(null);
  const [completed, setCompleted] = useState<SimDebrief | null>(null);
  const [elapsed, setElapsed]     = useState(0);
  const [hintCount, setHintCount] = useState(0);
  const [wrongCount, setWrongCount] = useState(0);
  const [moves, setMoves]         = useState(0);
  const [timeline, setTimeline]   = useState<SimDebriefStep[]>([]);
  const [caseTitle, setCaseTitle] = useState("Simulasi Misi");
  const [caseId, setCaseId]       = useState<string | null>(null);
  const [targetSteps, setTargetSteps] = useState<number | null>(null);
  const [expectedTimeSec, setExpectedTimeSec] = useState<number | null>(null);
  const [exitOpen, setExitOpen]   = useState(false);
  const [leaving, setLeaving]     = useState(false);
  const timerStart = useRef<number>(Date.now());

  useLeaveGuard(!loading && result === null && completed === null);

  // clear feedback after 1.5s
  useEffect(() => {
    if (!lastFeedback) return;
    const t = setTimeout(() => setLastFeedback(null), 1500);
    return () => clearTimeout(t);
  }, [lastFeedback]);

  // Load
  const load = useCallback(async () => {
    setLoading(true);
    setCompleted(null); setResult(null); setHint(null);
    setLastFeedback(null); setTimeline([]); setMoves(0); setWrongCount(0); setHintCount(0);
    try {
      const res = await api.get<AttemptLoad>(`/api/simulation/${attemptId}`);
      if (res.status !== "IN_PROGRESS" || !res.currentNode) {
        const debrief = await api.get<SimDebrief>(`/api/simulation/${attemptId}/debrief`);
        setCompleted(debrief);
        setCaseId(debrief.caseId);
        setCaseTitle(debrief.caseTitle ?? "Simulasi Misi");
        setTargetSteps(debrief.targetSteps ?? null);
        setExpectedTimeSec(debrief.expectedTimeSec ?? null);
        return;
      }
      setNode(res.currentNode);
      setSignals(res.signalState ?? {});
      setCaseId(res.caseId ?? null);
      setCaseTitle(res.caseTitle ?? "Simulasi Misi");
      setTargetSteps(res.targetSteps ?? null);
      setExpectedTimeSec(res.expectedTimeSec ?? null);
      setMoves(res.totalMoves ?? 0);
      setWrongCount(res.wrongMoves ?? 0);
      setHintCount(res.hintsUsed ?? 0);
      const elapsedSec = res.elapsedSec ?? 0;
      timerStart.current = Date.now() - elapsedSec * 1000;
      setElapsed(elapsedSec);
    } catch (e: any) {
      setError(e.message || "Gagal memuat simulasi.");
    } finally {
      setLoading(false);
    }
  }, [attemptId]);

  useEffect(() => { void load(); }, [load]);

  // Timer
  useEffect(() => {
    if (loading || result || completed) return;
    const t = setInterval(() => setElapsed(Math.floor((Date.now() - timerStart.current) / 1000)), 1000);
    return () => clearInterval(t);
  }, [loading, result, completed]);

  // Keyboard shortcuts
  useEffect(() => {
    if (!node?.options || submitting || result || completed) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === "Escape") { setExitOpen(true); return; }
      if (e.key.toLowerCase() === "h" && !hinting && hintCount < 4) { void requestHint(); return; }
      const i = parseInt(e.key) - 1;
      if (i >= 0 && i < (node.options?.length ?? 0)) {
        const opt = node.options![i];
        if (opt && opt.available !== false) void submit(opt.optionId);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [node, submitting, result, completed, hintCount, hinting]);

  const submit = async (optionId: string) => {
    if (submitting || !node?.options) return;
    setSubmitting(true);
    setHint(null);
    try {
      const chosen = node.options.find((o) => o.optionId === optionId);
      const res = await api.post<SimSubmitResponse>(`/api/simulation/${attemptId}/submit`, {
        optionId,
        hintLevel: hint?.level ?? 0,
      });
      const wasCorrect = !!res.wasCorrect;
      const step: SimDebriefStep = {
        step: timeline.length + 1,
        nodeKey: node.nodeKey,
        nodeText: node.text,
        nodeType: node.type,
        optionLabel: chosen?.label ?? "",
        wasCorrect,
        hintLevel: hint?.level ?? 0,
        at: new Date().toISOString(),
      };
      setMoves((m) => m + 1);
      if (!wasCorrect) setWrongCount((c) => c + 1);
      setLastFeedback({ optionId, correct: wasCorrect, text: res.feedbackText ?? null });

      if (!res.terminal && res.nextNode) {
        setTimeline((p) => [...p, step]);
        setNode(res.nextNode);
        setSignals(res.signalState ?? {});
      } else {
        setTimeline((p) => [...p, step]);
        setResult({ success: !!res.success, score: res.score!, xpGained: res.xpGained ?? 0, debrief: res.debrief ?? [...timeline, step] });
      }
    } catch (e: any) {
      toast.error(e.message || "Pilihan tidak valid.");
    } finally {
      setSubmitting(false);
    }
  };

  const requestHint = async () => {
    if (hinting) return;
    setHinting(true);
    try {
      const res = await api.post<{ level: number; text: string; fullAnswer: boolean }>(`/api/simulation/${attemptId}/hint`);
      setHint(res);
      setHintCount(res.level);
    } catch (e: any) {
      toast.error(e.message || "Gagal memuat hint.");
    } finally {
      setHinting(false);
    }
  };

  const abandon = async () => {
    setLeaving(true);
    try {
      await api.post(`/api/simulation/${attemptId}/abandon`);
      navigate("/cases");
    } catch (e: any) {
      toast.error(e.message || "Gagal meninggalkan misi.");
      setLeaving(false);
    }
  };

  const saveAndExit = () => { setExitOpen(false); navigate("/cases"); };

  const startFresh = async () => {
    if (!caseId) { navigate("/cases"); return; }
    setLoading(true);
    try {
      const res = await api.post<{ attemptId: string }>(`/api/cases/${caseId}/start`, { fresh: true });
      navigate(`/simulation/${res.attemptId}`);
    } catch (e: any) {
      toast.error(e.message || "Gagal memulai misi baru.");
      setLoading(false);
    }
  };

  // ---- loading / error ----
  if (loading) return (
    <div className="fixed inset-0 flex items-center justify-center bg-[#060c18]">
      <div className="flex flex-col items-center gap-4">
        <div className="relative h-16 w-16">
          <span className="absolute inset-0 animate-ping rounded-full bg-emerald-400/20" />
          <span className="absolute inset-2 animate-spin rounded-full border-2 border-transparent border-t-emerald-400" />
          <Cpu className="absolute inset-4 h-8 w-8 text-emerald-400" />
        </div>
        <span className="font-mono text-[10px] uppercase tracking-[0.3em] text-emerald-400/70">Memuat misi…</span>
      </div>
    </div>
  );

  if (error) return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4">
      <AlertTriangle className="h-10 w-10 text-rose-400" />
      <p className="text-sm font-medium text-rose-400">{error}</p>
      <button type="button" onClick={() => navigate("/cases")} className="rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-sm font-semibold text-slate-200 hover:bg-white/10">
        Kembali ke Kasus
      </button>
    </div>
  );

  if (completed) return <CompletedDebrief data={completed} onRestart={() => void startFresh()} onExit={() => navigate("/cases")} />;

  if (result) return (
    <ResultScreen
      result={result}
      attemptId={attemptId ?? null}
      moves={moves}
      elapsed={elapsed}
      targetSteps={targetSteps}
      expectedTimeSec={expectedTimeSec}
      onRestart={() => void startFresh()}
      onExit={() => navigate("/cases")}
    />
  );

  if (!node) return null;

  // ---- signal analysis ----
  const signalEntries = Object.entries(signals);
  const riskyCount = signalEntries.filter(([, v]) => signalStatus(v) !== "ok").length;
  const risk = signalEntries.length ? Math.round((riskyCount / signalEntries.length) * 100) : 0;
  const riskLabel = !signalEntries.length ? "NO DATA" : risk >= 60 ? "KRITIS" : risk >= 30 ? "WASPADA" : "STABIL";
  const riskColor = !signalEntries.length ? "text-slate-500" : risk >= 60 ? "text-rose-400" : risk >= 30 ? "text-amber-400" : "text-emerald-400";
  const accuracy = moves ? Math.round(((moves - wrongCount) / moves) * 100) : 100;

  return (
    // Full-screen dark game canvas
    <div className="-mx-[14px] -mb-[92px] -mt-[18px] min-h-screen bg-[#060c18] px-3 pb-24 pt-3 text-slate-100 sm:-mx-[18px] sm:px-4 lg:-mx-[34px] lg:-mb-[56px] lg:px-5 lg:pt-4">
      {/* bg grid */}
      <div
        className="pointer-events-none fixed inset-0 -z-10"
        style={{
          background: "radial-gradient(ellipse 80% 50% at 50% -20%, rgba(16,185,129,0.08), transparent)",
          backgroundImage: "linear-gradient(rgba(16,185,129,0.03) 1px,transparent 1px), linear-gradient(90deg,rgba(16,185,129,0.03) 1px,transparent 1px)",
          backgroundSize: "auto, 40px 40px, 40px 40px",
        }}
        aria-hidden
      />

      {/* ============ TOP HUD ============ */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/8 bg-[#0a1420]/90 px-3 py-2.5 backdrop-blur-sm">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setExitOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 font-mono text-[9px] font-bold uppercase tracking-widest text-slate-400 transition-colors hover:border-white/20 hover:text-white"
          >
            <ArrowLeft className="h-3 w-3" /> Keluar
          </button>
          <div className="hidden h-5 w-px bg-white/10 sm:block" aria-hidden />
          <span className="hidden items-center gap-1.5 font-mono text-[9px] font-bold uppercase tracking-widest text-slate-500 sm:inline-flex">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" /> SIMULASI BERJALAN
          </span>
        </div>

        <span className="max-w-xs truncate text-center font-mono text-[10px] font-bold text-emerald-300">{caseTitle}</span>

        <div className="flex items-center gap-3 font-mono text-[10px] font-bold text-slate-400">
          <span className="flex items-center gap-1"><Clock className="h-3 w-3" /> {formatTime(elapsed)}</span>
          <span className="flex items-center gap-1"><Zap className="h-3 w-3 text-amber-400" /> {moves}{targetSteps ? `/${targetSteps}` : ""}</span>
          <span className={cn("flex items-center gap-1", accuracy >= 80 ? "text-emerald-400" : accuracy >= 60 ? "text-amber-400" : "text-rose-400")}>
            <Activity className="h-3 w-3" /> {accuracy}%
          </span>
          <button
            type="button"
            onClick={() => void requestHint()}
            disabled={hinting || hintCount >= 4}
            title="Minta hint (H)"
            className={cn(
              "flex items-center gap-1 rounded-lg border px-2 py-1 transition-colors",
              hintCount >= 4
                ? "border-white/5 bg-white/[0.02] text-white/20"
                : "border-amber-400/30 bg-amber-400/8 text-amber-400 hover:bg-amber-400/15"
            )}
          >
            <Lightbulb className="h-3 w-3" /> {hintCount}/4
          </button>
        </div>
      </div>

      {/* ============ MAIN GRID ============ */}
      <div className="grid gap-3 lg:grid-cols-[1fr_280px]">

        {/* ---- LEFT: scenario + options ---- */}
        <div className="space-y-3">

          {/* Scenario card */}
          <div className="relative overflow-hidden rounded-2xl border border-white/8 bg-[#0a1420]/80 backdrop-blur-sm">
            {/* top accent */}
            <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-emerald-400/50 to-transparent" aria-hidden />

            <div className="flex items-center gap-2 border-b border-white/8 px-4 py-2.5">
              <span className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 font-mono text-[9px] font-bold uppercase tracking-widest",
                node.type === "ACTION"
                  ? "border-amber-400/30 bg-amber-400/8 text-amber-300"
                  : "border-sky-400/30 bg-sky-400/8 text-sky-300"
              )}>
                <Terminal className="h-3 w-3" />
                {node.type === "ACTION" ? "Tindakan" : "Diagnosis"}
              </span>
              <span className="ml-auto font-mono text-[8px] uppercase tracking-[0.2em] text-slate-600">
                step {moves + 1}
              </span>
            </div>

            <div className="p-5 sm:p-6">
              <h2 className="font-display text-lg font-extrabold leading-snug text-white sm:text-xl">
                {node.text}
              </h2>
              {node.detail && (
                <p className="mt-2.5 text-[13px] leading-relaxed text-slate-300">{node.detail}</p>
              )}
            </div>
          </div>

          {/* Options */}
          <div className="space-y-2">
            <div className="flex items-center justify-between px-1">
              <span className="font-mono text-[9px] font-bold uppercase tracking-[0.2em] text-slate-500">
                Pilih tindakanmu
              </span>
              <span className="font-mono text-[8px] text-slate-600">tekan 1–{(node.options?.length ?? 0)} atau klik</span>
            </div>

            {(node.options ?? []).map((o, i) => (
              <CommandOption
                key={o.optionId}
                option={o}
                index={i}
                disabled={submitting}
                lastFeedback={lastFeedback ? { optionId: lastFeedback.optionId, correct: lastFeedback.correct } : null}
                onPick={() => void submit(o.optionId)}
              />
            ))}

            {(node.options ?? []).length === 0 && (
              <div className="rounded-xl border border-white/8 bg-white/[0.03] p-4 text-center font-mono text-[11px] text-slate-500">
                Tidak ada opsi tersedia — lanjutkan ke langkah berikutnya.
              </div>
            )}
          </div>

          {/* Feedback bar */}
          {lastFeedback?.text && (
            <div className={cn(
              "flex items-start gap-3 rounded-xl border p-3.5 text-[12.5px] leading-relaxed",
              lastFeedback.correct
                ? "border-emerald-400/25 bg-emerald-400/8 text-emerald-200"
                : "border-rose-400/25 bg-rose-400/8 text-rose-200"
            )}>
              {lastFeedback.correct
                ? <CircleCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                : <CircleX    className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
              }
              <div>
                <span className={cn("mr-1.5 font-mono text-[9px] font-bold uppercase tracking-widest", lastFeedback.correct ? "text-emerald-400/70" : "text-rose-400/70")}>
                  {lastFeedback.correct ? "sinyal membaik ·" : "sinyal memburuk ·"}
                </span>
                {lastFeedback.text}
              </div>
            </div>
          )}

          {/* Hint display */}
          {hint && (
            <div className="rounded-xl border border-amber-400/20 bg-amber-400/5 p-4">
              <div className="mb-2 flex items-center gap-2">
                <Lightbulb className="h-3.5 w-3.5 text-amber-400" />
                <span className="font-mono text-[9px] font-bold uppercase tracking-widest text-amber-400">
                  Hint Level {hint.level}/4{hint.fullAnswer && " · Jawaban Ditampilkan"}
                </span>
              </div>
              <p className="text-[12.5px] leading-relaxed text-amber-100/80">{hint.text}</p>
            </div>
          )}
        </div>

        {/* ---- RIGHT: signals + telemetry ---- */}
        <div className="space-y-3 lg:sticky lg:top-20 lg:self-start">
          {/* Risk indicator */}
          <div className="rounded-2xl border border-white/8 bg-[#0a1420]/80 p-4 backdrop-blur-sm">
            <div className="mb-3 flex items-center justify-between">
              <span className="font-mono text-[9px] font-bold uppercase tracking-widest text-slate-500">Status Sistem</span>
              <span className={cn("flex items-center gap-1 font-mono text-[9px] font-bold", riskColor)}>
                {risk >= 60 ? <ShieldAlert className="h-3 w-3" /> : risk >= 30 ? <AlertTriangle className="h-3 w-3" /> : <ShieldCheck className="h-3 w-3" />}
                {riskLabel}
              </span>
            </div>
            <div className="mb-2 h-2 overflow-hidden rounded-full bg-white/8">
              <div
                className={cn(
                  "h-full rounded-full transition-all duration-700",
                  risk >= 60 ? "bg-rose-400" : risk >= 30 ? "bg-amber-400" : "bg-emerald-400"
                )}
                style={{ width: `${signalEntries.length ? Math.max(3, risk) : 3}%` }}
              />
            </div>
            {signalEntries.length === 0 ? (
              <p className="font-mono text-[10px] text-slate-600">Belum ada sinyal terpantau.</p>
            ) : (
              <div className="space-y-1.5 max-h-56 overflow-y-auto">
                {signalEntries.map(([k, v]) => (
                  <SignalRow key={k} k={k} v={v} />
                ))}
              </div>
            )}
          </div>

          {/* Telemetry */}
          <div className="rounded-2xl border border-white/8 bg-[#0a1420]/80 p-4 backdrop-blur-sm">
            <div className="mb-3 font-mono text-[9px] font-bold uppercase tracking-widest text-slate-500">Telemetri Misi</div>
            <div className="space-y-2.5">
              {[
                { label: "Langkah", value: `${moves}${targetSteps ? ` / ${targetSteps}` : ""}`, color: "text-white" },
                { label: "Akurasi", value: `${accuracy}%`, color: accuracy >= 80 ? "text-emerald-400" : accuracy >= 60 ? "text-amber-400" : "text-rose-400" },
                { label: "Hint dipakai", value: `${hintCount}/4`, color: hintCount === 0 ? "text-emerald-400" : "text-amber-400" },
                { label: "Waktu", value: `${formatTime(elapsed)}${expectedTimeSec ? ` / ${formatTime(expectedTimeSec)}` : ""}`, color: "text-sky-300" },
              ].map((row) => (
                <div key={row.label} className="flex items-center justify-between">
                  <span className="font-mono text-[10.5px] text-slate-500">{row.label}</span>
                  <span className={cn("font-mono text-[10.5px] font-bold", row.color)}>{row.value}</span>
                </div>
              ))}
            </div>
            <p className="mt-3 font-mono text-[9px] leading-relaxed text-slate-600">
              Skor = akurasi × efisiensi × waktu − penalti hint
            </p>
          </div>

          {/* Keyboard shortcuts */}
          <div className="rounded-xl border border-white/5 bg-white/[0.02] p-3">
            <div className="mb-2 font-mono text-[8px] font-bold uppercase tracking-widest text-slate-600">Pintasan keyboard</div>
            <div className="space-y-1 font-mono text-[9px] text-slate-600">
              <div className="flex justify-between"><span>1 – {node.options?.length ?? 4}</span><span>Pilih opsi</span></div>
              <div className="flex justify-between"><span>H</span><span>Minta hint</span></div>
              <div className="flex justify-between"><span>Esc</span><span>Keluar</span></div>
            </div>
          </div>
        </div>
      </div>

      {/* ============ EXIT MODAL ============ */}
      {exitOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md overflow-hidden rounded-2xl border border-white/10 bg-[#0a1420] text-white shadow-2xl">
            <div className="flex items-start justify-between gap-3 border-b border-white/10 px-5 py-4">
              <div>
                <div className="font-mono text-[9px] font-bold uppercase tracking-widest text-amber-400">Keluar dari misi</div>
                <h2 className="mt-0.5 font-display text-lg font-extrabold">Simpan progresmu?</h2>
              </div>
              <button type="button" onClick={() => setExitOpen(false)} className="rounded-lg p-1 text-slate-400 hover:text-white">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-2 p-5">
              <p className="text-[12px] text-slate-400">
                Semua langkah tersimpan otomatis. Lanjutkan kapan saja dari halaman Kasus.
              </p>
              <button type="button" onClick={saveAndExit} disabled={leaving}
                className="flex w-full items-center gap-3 rounded-xl border border-emerald-400/25 bg-emerald-400/8 p-3 transition-colors hover:bg-emerald-400/15 disabled:opacity-60">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-500 text-slate-950"><Save className="h-4 w-4" /></span>
                <span>
                  <span className="block text-[12.5px] font-bold">Simpan &amp; keluar</span>
                  <span className="block text-[10.5px] text-slate-400">Misi bisa dilanjutkan nanti.</span>
                </span>
              </button>
              <button type="button" onClick={() => void abandon()} disabled={leaving}
                className="flex w-full items-center gap-3 rounded-xl border border-rose-400/25 bg-rose-400/8 p-3 transition-colors hover:bg-rose-400/15 disabled:opacity-60">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-rose-500 text-white"><LogOut className="h-4 w-4" /></span>
                <span>
                  <span className="block text-[12.5px] font-bold">Tinggalkan misi</span>
                  <span className="block text-[10.5px] text-slate-400">Skor 0 — riwayat tetap tersimpan.</span>
                </span>
              </button>
            </div>
            <div className="flex justify-end border-t border-white/10 bg-white/[0.03] px-5 py-3">
              <button type="button" onClick={() => setExitOpen(false)} disabled={leaving}
                className="rounded-lg border border-white/10 bg-white/5 px-4 py-2 text-[12px] font-semibold text-slate-300 hover:bg-white/10">
                Batal
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================ helpers
function HudCell({ label, value }: { label: string; value: string }) {
  return (
    <div className="px-2 py-2.5">
      <div className="font-mono text-[9px] font-bold uppercase tracking-widest text-slate-500">{label}</div>
      <div className="mt-0.5 font-mono text-sm font-extrabold text-white">{value}</div>
    </div>
  );
}

// ============================================================ result screen
const GRADE_META: Record<string, { label: string; head: string; color: string }> = {
  S: { label: "Misi Sempurna",      head: "Diagnosis Presisi!",    color: "text-amber-300" },
  A: { label: "Diagnosis Presisi",  head: "Simulasi Berhasil!",    color: "text-emerald-300" },
  B: { label: "Solusi Akurat",      head: "Simulasi Berhasil!",    color: "text-emerald-300" },
  C: { label: "Cukup Baik",         head: "Misi Berhasil!",        color: "text-sky-300" },
  D: { label: "Perlu Latihan Lagi", head: "Misi Belum Sempurna",   color: "text-rose-300" },
};

function ResultScreen({ result, attemptId, moves, elapsed, targetSteps, expectedTimeSec, onRestart, onExit }: {
  result: { success: boolean; score: SimResult; xpGained: number; debrief?: SimDebriefStep[] };
  attemptId: string | null;
  moves: number;
  elapsed: number;
  targetSteps: number | null;
  expectedTimeSec: number | null;
  onRestart: () => void;
  onExit: () => void;
}) {
  const s     = result.score;
  const grade = GRADE_META[s.grade] ?? GRADE_META["D"]!;
  const debrief = result.debrief ?? [];

  return (
    <div className="-mx-[14px] -mb-[92px] -mt-[18px] min-h-screen bg-[#060c18] px-4 py-8 sm:-mx-[18px] lg:-mx-[34px] lg:-mb-[56px] lg:px-8">
      <div className="mx-auto max-w-2xl space-y-5">
        {/* hero */}
        <div className={cn(
          "relative overflow-hidden rounded-3xl border p-8 text-white",
          result.success
            ? "border-emerald-400/20 bg-gradient-to-br from-emerald-900/30 to-[#060c18]"
            : "border-rose-400/20 bg-gradient-to-br from-rose-900/20 to-[#060c18]"
        )}>
          <div className="pointer-events-none absolute inset-0 opacity-20" style={{ backgroundImage: "linear-gradient(rgba(16,185,129,0.06) 1px,transparent 1px),linear-gradient(90deg,rgba(16,185,129,0.06) 1px,transparent 1px)", backgroundSize: "32px 32px" }} aria-hidden />

          <div className="relative flex flex-col items-center text-center">
            {/* grade ring */}
            <div className="relative mb-5">
              <div className={cn("flex h-24 w-24 items-center justify-center rounded-2xl ring-4", result.success ? "bg-emerald-500/20 ring-emerald-400/40" : "bg-rose-500/20 ring-rose-400/40")}>
                <span className={cn("font-display text-5xl font-extrabold", grade.color)}>{s.grade}</span>
              </div>
            </div>

            <div className={cn("font-mono text-[10px] font-bold uppercase tracking-[0.3em]", grade.color)}>{grade.label}</div>
            <h1 className="mt-2 font-display text-2xl font-extrabold sm:text-3xl">{result.success ? grade.head : "Simulasi Belum Berhasil"}</h1>
            <p className="mt-2 max-w-sm text-[13px] text-slate-300">
              {result.success ? "Langkahmu mengarah ke solusi yang benar." : "Kegagalan adalah bagian dari diagnosis. Coba lagi!"}
            </p>

            {/* stars */}
            <div className="mt-4 flex gap-2">
              {[1,2,3,4].map((i) => (
                <Star key={i} className={cn("h-7 w-7", i <= s.stars ? "fill-amber-400 text-amber-400 drop-shadow-[0_0_8px_rgba(251,191,36,0.6)]" : "text-white/15")} />
              ))}
            </div>

            {/* score */}
            <div className="mt-5 text-5xl font-display font-extrabold text-white">{s.score}</div>
            <div className="mt-1 font-mono text-[9px] uppercase tracking-[0.2em] text-slate-500">skor akhir</div>

            {/* xp */}
            <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-amber-400/25 bg-amber-400/8 px-4 py-2">
              <Zap className="h-4 w-4 text-amber-400" />
              <span className="font-mono text-sm font-bold text-amber-300">+{result.xpGained} XP</span>
            </div>

            {/* stats grid */}
            <div className="mt-5 grid w-full grid-cols-2 gap-2 sm:grid-cols-4">
              {[
                { label: "Akurasi", value: `${Math.round(s.accuracy * 100)}%` },
                { label: "Efisiensi", value: `${Math.round(s.efficiency * 100)}%` },
                { label: "Langkah", value: targetSteps ? `${moves}/${targetSteps}` : String(moves) },
                { label: "Waktu", value: formatTime(elapsed) },
              ].map((m) => (
                <div key={m.label} className="rounded-xl border border-white/8 bg-white/[0.04] p-3">
                  <div className="font-mono text-[8px] uppercase tracking-widest text-slate-500">{m.label}</div>
                  <div className="mt-1 font-mono text-sm font-bold text-white">{m.value}</div>
                </div>
              ))}
            </div>

            {/* actions */}
            <div className="mt-5 flex gap-2.5">
              <button type="button" onClick={onRestart}
                className="inline-flex h-10 items-center gap-2 rounded-xl bg-emerald-500 px-5 text-[12px] font-bold text-slate-950 hover:bg-emerald-400">
                <RotateCcw className="h-4 w-4" /> Coba Lagi
              </button>
              <button type="button" onClick={onExit}
                className="inline-flex h-10 items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-5 text-[12px] font-semibold text-slate-200 hover:bg-white/10">
                Ke Daftar Kasus
              </button>
            </div>
          </div>
        </div>

        {/* debrief */}
        {debrief.length > 0 && (
          <div className="rounded-2xl border border-white/8 bg-[#0a1420] p-5 text-white">
            <div className="mb-3 flex items-center justify-between">
              <div>
                <div className="font-mono text-[9px] font-bold uppercase tracking-widest text-slate-500">Debrief</div>
                <h3 className="font-display text-base font-extrabold">Timeline langkahmu</h3>
              </div>
              <span className="font-mono text-[9px] text-slate-600">{debrief.length} langkah</span>
            </div>
            <ol className="space-y-2">
              {debrief.map((step) => (
                <li key={step.step} className={cn(
                  "flex gap-2.5 rounded-xl border p-2.5",
                  step.wasCorrect ? "border-emerald-400/15 bg-emerald-400/5" : "border-rose-400/15 bg-rose-400/5"
                )}>
                  <span className={cn(
                    "flex h-6 w-6 shrink-0 items-center justify-center rounded-lg font-mono text-[9px] font-bold",
                    step.wasCorrect ? "bg-emerald-500 text-white" : "bg-rose-500 text-white"
                  )}>{step.step}</span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-mono text-[9px] uppercase tracking-wider text-slate-500">{step.nodeText}</div>
                    <div className="text-[11.5px] font-semibold text-slate-200">{step.optionLabel}</div>
                  </div>
                  {step.hintLevel > 0 && (
                    <span className="shrink-0 font-mono text-[8px] text-amber-500">hint {step.hintLevel}</span>
                  )}
                </li>
              ))}
            </ol>
          </div>
        )}

        {/* next steps */}
        {attemptId && <NextStepsPanel attemptId={attemptId} />}
      </div>
    </div>
  );
}

function CompletedDebrief({ data, onRestart, onExit }: { data: SimDebrief; onRestart: () => void; onExit: () => void }) {
  return (
    <div className="-mx-[14px] -mb-[92px] -mt-[18px] min-h-screen bg-[#060c18] px-4 py-8 text-white sm:-mx-[18px] lg:-mx-[34px] lg:-mb-[56px] lg:px-8">
      <div className="mx-auto max-w-2xl space-y-5">
        <div className="rounded-2xl border border-white/8 bg-[#0a1420] p-6">
          <div className="mb-1 font-mono text-[9px] font-bold uppercase tracking-widest text-slate-500">Misi Selesai</div>
          <h2 className="font-display text-xl font-extrabold">{data.caseTitle}</h2>
          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
            <div className="rounded-xl border border-white/8 bg-white/[0.04] p-3">
              <div className="font-mono text-[8px] uppercase tracking-widest text-slate-500">Status</div>
              <div className={cn("mt-1 font-mono text-sm font-bold", data.success ? "text-emerald-400" : data.status === "ABANDONED" ? "text-slate-400" : "text-rose-400")}>
                {data.success ? "SUKSES" : data.status === "ABANDONED" ? "DITINGGAL" : "GAGAL"}
              </div>
            </div>
            <div className="rounded-xl border border-white/8 bg-white/[0.04] p-3">
              <div className="font-mono text-[8px] uppercase tracking-widest text-slate-500">Skor</div>
              <div className="mt-1 font-mono text-sm font-bold">{data.score ?? "—"}</div>
            </div>
            <div className="rounded-xl border border-white/8 bg-white/[0.04] p-3">
              <div className="font-mono text-[8px] uppercase tracking-widest text-slate-500">Langkah</div>
              <div className="mt-1 font-mono text-sm font-bold">{data.totalMoves}/{data.targetSteps}</div>
            </div>
            <div className="rounded-xl border border-white/8 bg-white/[0.04] p-3">
              <div className="font-mono text-[8px] uppercase tracking-widest text-slate-500">Waktu</div>
              <div className="mt-1 font-mono text-sm font-bold">{formatTime(data.timeSec ?? 0)}</div>
            </div>
          </div>
          <div className="mt-4 flex gap-2">
            <button type="button" onClick={onRestart} className="inline-flex h-9 items-center gap-2 rounded-xl bg-emerald-500 px-4 text-[12px] font-bold text-slate-950 hover:bg-emerald-400">
              <RotateCcw className="h-4 w-4" /> Ulang Misi
            </button>
            <button type="button" onClick={onExit} className="inline-flex h-9 items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 text-[12px] font-semibold text-slate-200 hover:bg-white/10">
              Ke Daftar Kasus
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
