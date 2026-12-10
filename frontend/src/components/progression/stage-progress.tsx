/**
 * StageProgress — widget yang menampilkan posisi user dalam sistem naik stage.
 * Dipakai di dashboard, posttest page, dan evaluation.
 *
 * Stage: DASAR → MENENGAH → MAHIR
 * Unlock posttest: avg mastery ≥ threshold per stage.
 */
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  GraduationCap,
  Layers,
  Lock,
  Radar,
  ShieldCheck,
  Trophy,
  Zap,
} from "lucide-react";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";

// ------------------------------------------------------------------ types
export interface StageData {
  stage: "DASAR" | "MENENGAH" | "MAHIR";
  nextStage: "DASAR" | "MENENGAH" | "MAHIR" | null;
  pretestDone: boolean;
  posttestDone: boolean;
  posttestScore: number | null;
  avgMastery: number;         // 0-100
  threshold: number;           // 0-100
  readyForPosttest: boolean;
  skillCount: number;
  skills: { code: string; name: string; mastery: number; tier: "NOVICE" | "DEVELOPING" | "PROFICIENT" }[];
}

// ------------------------------------------------------------------ modal level-up
interface LevelUpModalProps {
  from: string;
  to: string;
  xp: number;
  onClose: () => void;
}

export function LevelUpModal({ from, to, xp, onClose }: LevelUpModalProps) {
  const navigate = useNavigate();

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm">
      <div className="relative w-full max-w-sm overflow-hidden rounded-3xl bg-[#070d1a] text-white shadow-2xl">
        {/* bg particles effect */}
        <div
          className="pointer-events-none absolute inset-0 opacity-30"
          style={{
            backgroundImage:
              "radial-gradient(circle at 30% 20%, rgba(167,139,250,0.4) 0%, transparent 50%), radial-gradient(circle at 70% 80%, rgba(52,211,153,0.3) 0%, transparent 50%)",
          }}
          aria-hidden
        />

        <div className="relative p-8 text-center">
          {/* icon */}
          <div className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 to-emerald-500 shadow-lg shadow-violet-500/30">
            <Trophy className="h-10 w-10 text-white" />
          </div>

          <div className="font-mono text-[9px] font-bold uppercase tracking-[0.3em] text-violet-300">
            Naik Stage!
          </div>
          <h2 className="mt-2 font-display text-3xl font-extrabold">
            Stage{" "}
            <span className="bg-gradient-to-r from-violet-300 to-emerald-300 bg-clip-text text-transparent">
              {to}
            </span>
          </h2>
          <p className="mt-2 text-[13px] text-slate-300">
            Kamu berhasil menuntaskan stage <strong className="text-white">{from}</strong>.
            Konten dan tantangan baru kini terbuka!
          </p>

          {/* XP badge */}
          <div className="mx-auto mt-4 inline-flex items-center gap-2 rounded-full border border-amber-400/30 bg-amber-400/10 px-4 py-2">
            <Zap className="h-4 w-4 text-amber-300" />
            <span className="font-mono text-sm font-bold text-amber-200">+{xp} XP</span>
          </div>

          {/* what's new */}
          <div className="mt-5 rounded-2xl border border-white/10 bg-white/5 p-4 text-left">
            <div className="mb-2 font-mono text-[9px] font-bold uppercase tracking-[0.16em] text-slate-400">Yang terbuka di stage {to}</div>
            <ul className="space-y-1.5">
              {to === "MENENGAH" && (
                <>
                  <li className="flex items-center gap-2 text-[12px] text-emerald-300"><CheckCircle2 className="h-3.5 w-3.5" /> Simulasi kasus tingkat SEDANG</li>
                  <li className="flex items-center gap-2 text-[12px] text-emerald-300"><CheckCircle2 className="h-3.5 w-3.5" /> Simulasi PC/Laptop tingkat SEDANG</li>
                  <li className="flex items-center gap-2 text-[12px] text-emerald-300"><CheckCircle2 className="h-3.5 w-3.5" /> Kuis adaptif soal SEDANG</li>
                </>
              )}
              {to === "MAHIR" && (
                <>
                  <li className="flex items-center gap-2 text-[12px] text-emerald-300"><CheckCircle2 className="h-3.5 w-3.5" /> Simulasi kasus tingkat SULIT</li>
                  <li className="flex items-center gap-2 text-[12px] text-emerald-300"><CheckCircle2 className="h-3.5 w-3.5" /> Simulasi PC/Laptop tingkat SULIT</li>
                  <li className="flex items-center gap-2 text-[12px] text-emerald-300"><CheckCircle2 className="h-3.5 w-3.5" /> Ujian Akhir tersedia</li>
                </>
              )}
            </ul>
          </div>

          <div className="mt-5 flex gap-2">
            <button
              type="button"
              onClick={() => { onClose(); navigate("/dashboard"); }}
              className="flex-1 rounded-xl bg-emerald-500 py-2.5 text-[13px] font-bold text-slate-950 transition-colors hover:bg-emerald-400"
            >
              Lihat Dashboard
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-[13px] font-semibold text-slate-300 transition-colors hover:bg-white/10"
            >
              Tutup
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ stage badge
const STAGE_META = {
  DASAR:    { label: "Dasar",    color: "text-sky-300",    bg: "bg-sky-400/10 border-sky-400/25",    icon: Zap,    bar: "bg-sky-400"    },
  MENENGAH: { label: "Menengah", color: "text-emerald-300", bg: "bg-emerald-400/10 border-emerald-400/25", icon: Layers, bar: "bg-emerald-400" },
  MAHIR:    { label: "Mahir",    color: "text-amber-300",  bg: "bg-amber-400/10 border-amber-400/25",  icon: Trophy, bar: "bg-amber-400"  },
};

const TIER_COLOR = {
  NOVICE:     "bg-slate-400",
  DEVELOPING: "bg-amber-400",
  PROFICIENT: "bg-emerald-400",
};

// ------------------------------------------------------------------ main widget
interface StageProgressProps {
  /** Jika diisi, widget tidak fetch sendiri (pakai data dari parent). */
  data?: StageData;
  /** Tampilkan sebagai card compact (untuk dashboard) atau full (untuk evaluation). */
  compact?: boolean;
  className?: string;
}

export function StageProgress({ data: dataProp, compact = false, className }: StageProgressProps) {
  const navigate = useNavigate();
  const [data, setData] = useState<StageData | null>(dataProp ?? null);
  const [loading, setLoading] = useState(!dataProp);

  useEffect(() => {
    if (dataProp) { setData(dataProp); return; }
    api.get<StageData>("/api/progress/stage")
      .then(setData)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [dataProp]);

  if (loading || !data) {
    return (
      <div className={cn("animate-pulse rounded-2xl border border-white/10 bg-white/[0.03] h-24", className)} />
    );
  }

  const meta = STAGE_META[data.stage];
  const Icon = meta.icon;
  const pct = Math.min(100, Math.round((data.avgMastery / data.threshold) * 100));

  // ---- compact (untuk dashboard sidebar / card) ----
  if (compact) {
    return (
      <div className={cn("rounded-2xl border border-white/10 bg-[#0b1628] p-4 text-white", className)}>
        <div className="flex items-center justify-between gap-2">
          <span className={cn("inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[9px] font-bold uppercase tracking-[0.16em]", meta.bg, meta.color)}>
            <Icon className="h-3 w-3" /> Stage {meta.label}
          </span>
          {data.nextStage && (
            <span className="font-mono text-[9px] text-slate-500">→ {data.nextStage}</span>
          )}
        </div>

        <div className="mt-3">
          <div className="mb-1 flex justify-between font-mono text-[9px] text-slate-500">
            <span>Penguasaan rata-rata</span>
            <span className={data.readyForPosttest ? "text-emerald-400" : ""}>{data.avgMastery}% / {data.threshold}%</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-white/10">
            <div
              className={cn("h-full rounded-full transition-all duration-700", data.readyForPosttest ? "bg-emerald-400" : meta.bar)}
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>

        {data.readyForPosttest && !data.posttestDone ? (
          <button
            type="button"
            onClick={() => navigate("/quiz/posttest")}
            className="mt-3 flex w-full items-center justify-between rounded-xl border border-emerald-400/30 bg-emerald-400/10 px-3 py-2 text-[11px] font-bold text-emerald-300 transition-colors hover:bg-emerald-400/20"
          >
            <span className="flex items-center gap-1.5"><ShieldCheck className="h-3.5 w-3.5" /> Ambil Posttest</span>
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        ) : data.posttestDone && !data.nextStage ? (
          <div className="mt-3 flex items-center gap-1.5 rounded-xl border border-amber-400/25 bg-amber-400/8 px-3 py-2 text-[11px] font-bold text-amber-300">
            <Trophy className="h-3.5 w-3.5" /> Stage tertinggi dicapai!
          </div>
        ) : !data.readyForPosttest ? (
          <div className="mt-3 flex items-center gap-1.5 text-[10px] text-slate-500">
            <Lock className="h-3 w-3" /> Posttest terbuka saat avg mastery ≥ {data.threshold}%
          </div>
        ) : null}
      </div>
    );
  }

  // ---- full view (untuk evaluation / progress page) ----
  const stages: Array<"DASAR" | "MENENGAH" | "MAHIR"> = ["DASAR", "MENENGAH", "MAHIR"];
  const stageIdx = stages.indexOf(data.stage);

  return (
    <div className={cn("space-y-4", className)}>
      {/* stage timeline */}
      <div className="rounded-2xl border border-white/10 bg-[#0b1628] p-5 text-white">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <div className="font-mono text-[9.5px] font-bold uppercase tracking-[0.18em] text-slate-400">Jalur Pembelajaran</div>
            <h3 className="mt-0.5 font-display text-lg font-extrabold">Progres Stage</h3>
          </div>
          <span className={cn("inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 font-mono text-[9px] font-bold uppercase tracking-[0.16em]", meta.bg, meta.color)}>
            <Icon className="h-3 w-3" /> {meta.label}
          </span>
        </div>

        {/* stage steps */}
        <div className="flex items-center gap-0">
          {stages.map((s, i) => {
            const sMeta = STAGE_META[s];
            const SIcon = sMeta.icon;
            const done = i < stageIdx;
            const current = i === stageIdx;
            const locked = i > stageIdx;
            return (
              <div key={s} className="flex flex-1 items-center">
                <div className="flex flex-col items-center gap-1.5">
                  <div className={cn(
                    "flex h-10 w-10 items-center justify-center rounded-full border-2 transition-all",
                    done    ? "border-emerald-400 bg-emerald-400 text-slate-950"
                    : current ? cn("border-current bg-current/10", sMeta.color)
                    : "border-white/15 bg-white/5 text-white/30"
                  )}>
                    {done ? <CheckCircle2 className="h-5 w-5" /> : <SIcon className="h-5 w-5" />}
                  </div>
                  <span className={cn(
                    "font-mono text-[9px] font-bold uppercase tracking-[0.12em]",
                    done ? "text-emerald-400" : current ? sMeta.color : "text-white/25"
                  )}>
                    {sMeta.label}
                  </span>
                </div>
                {i < stages.length - 1 && (
                  <div className={cn(
                    "mx-1 h-0.5 flex-1",
                    done ? "bg-emerald-400" : "bg-white/10"
                  )} />
                )}
              </div>
            );
          })}
        </div>

        {/* current stage progress */}
        <div className="mt-5 rounded-xl border border-white/10 bg-white/[0.04] p-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="font-mono text-[9px] uppercase tracking-[0.14em] text-slate-400">Penguasaan rata-rata</div>
              <div className={cn("mt-0.5 font-display text-2xl font-extrabold", meta.color)}>
                {data.avgMastery}%
              </div>
            </div>
            <div className="text-right">
              <div className="font-mono text-[9px] uppercase tracking-[0.14em] text-slate-400">Target unlock posttest</div>
              <div className="mt-0.5 font-display text-2xl font-extrabold text-white">{data.threshold}%</div>
            </div>
          </div>

          <div className="mt-3 h-3 overflow-hidden rounded-full bg-white/10">
            <div
              className={cn("h-full rounded-full transition-all duration-700", data.readyForPosttest ? "bg-emerald-400" : meta.bar)}
              style={{ width: `${pct}%` }}
            />
          </div>

          {data.readyForPosttest ? (
            <div className="mt-2 flex items-center gap-1.5 font-mono text-[9.5px] text-emerald-400">
              <CheckCircle2 className="h-3 w-3" /> Posttest siap diambil
            </div>
          ) : (
            <div className="mt-2 flex items-center gap-1.5 font-mono text-[9.5px] text-slate-500">
              <Lock className="h-3 w-3" /> Butuh {data.threshold - data.avgMastery}% lagi untuk unlock posttest
            </div>
          )}
        </div>

        {/* CTA */}
        {data.readyForPosttest && !data.posttestDone && (
          <button
            type="button"
            onClick={() => navigate("/quiz/posttest")}
            className="mt-3 flex w-full items-center justify-between rounded-xl border border-emerald-400/30 bg-emerald-400/10 px-4 py-3 text-[12px] font-bold text-emerald-300 transition-colors hover:bg-emerald-400/20"
          >
            <span className="flex items-center gap-2"><ShieldCheck className="h-4 w-4" /> Ambil Posttest Stage {meta.label}</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        )}
        {data.posttestDone && data.nextStage && (
          <div className="mt-3 flex items-center gap-2 rounded-xl border border-emerald-400/25 bg-emerald-400/8 px-4 py-3 text-[12px] font-semibold text-emerald-300">
            <CheckCircle2 className="h-4 w-4" /> Stage {meta.label} tuntas — kamu kini di stage {data.nextStage}
          </div>
        )}
      </div>

      {/* per-skill mastery breakdown */}
      <div className="rounded-2xl border border-white/10 bg-[#0b1628] p-5 text-white">
        <div className="mb-3 font-mono text-[9.5px] font-bold uppercase tracking-[0.18em] text-slate-400">
          Penguasaan per Skill
        </div>
        <div className="space-y-3">
          {data.skills.map((s) => (
            <div key={s.code}>
              <div className="flex items-center justify-between gap-2 mb-1">
                <span className="text-[11.5px] font-semibold text-slate-200">{s.name}</span>
                <div className="flex items-center gap-2">
                  <span className={cn(
                    "rounded-full px-1.5 py-0.5 font-mono text-[8px] font-bold",
                    s.tier === "PROFICIENT" ? "bg-emerald-400/15 text-emerald-300"
                    : s.tier === "DEVELOPING" ? "bg-amber-400/15 text-amber-300"
                    : "bg-slate-400/15 text-slate-400"
                  )}>
                    {s.tier === "PROFICIENT" ? "PROFICIENT" : s.tier === "DEVELOPING" ? "DEVELOPING" : "NOVICE"}
                  </span>
                  <span className="w-8 text-right font-mono text-[10px] font-bold text-slate-300">{s.mastery}%</span>
                </div>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
                <div
                  className={cn("h-full rounded-full transition-all", TIER_COLOR[s.tier])}
                  style={{ width: `${Math.max(2, s.mastery)}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
