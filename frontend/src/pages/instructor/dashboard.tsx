import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowRight,
  BookOpenText,
  ClipboardList,
  FileQuestion,
  Layers,
  MonitorCog,
  Wrench,
} from "lucide-react";
import { api } from "@/lib/api";
import { PageLoader } from "@/components/ui/feedback";
import { cn } from "@/lib/utils";

interface ContentStats {
  skillCount: number;
  matCount: number;
  qCount: number;
  caseCount: number;
  repairCount: number;
  materialsByStage: Record<string, number>;
  questionsByPhase: Record<string, number>;
}

export function InstructorDashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<ContentStats | null>(null);

  useEffect(() => {
    api.get<ContentStats>("/api/instructor/content-stats").then(setStats).catch(() => {});
  }, []);

  if (!stats) return <PageLoader />;

  const menus = [
    { title: "Materi",         desc: `${stats.matCount} materi aktif`,         path: "/instructor/materials",    icon: BookOpenText,  color: "bg-sky-400/10 text-sky-300 border-sky-400/25" },
    { title: "Soal Kuis",      desc: `${stats.qCount} soal aktif`,             path: "/instructor/questions",    icon: FileQuestion,  color: "bg-violet-400/10 text-violet-300 border-violet-400/25" },
    { title: "Simulasi Kasus", desc: `${stats.caseCount} kasus aktif`,         path: "/instructor/cases",        icon: MonitorCog,    color: "bg-emerald-400/10 text-emerald-300 border-emerald-400/25" },
    { title: "Simulasi PC",    desc: `${stats.repairCount} misi aktif`,        path: "/instructor/repair-jobs",  icon: Wrench,        color: "bg-amber-400/10 text-amber-300 border-amber-400/25" },
  ];

  return (
    <div className="animate-fade-in space-y-6">
      {/* hero */}
      <section className="relative overflow-hidden rounded-3xl bg-[#0b1628] text-white shadow-lift">
        <div className="lab-grid-dark pointer-events-none absolute inset-0 opacity-70" aria-hidden />
        <div className="pointer-events-none absolute -left-24 -top-32 h-80 w-80 rounded-full bg-sky-500/20 blur-3xl" aria-hidden />
        <div className="relative p-6 sm:p-8">
          <div className="inline-flex items-center gap-2 rounded-full border border-sky-400/25 bg-sky-400/10 px-3 py-1 font-mono text-[9.5px] font-bold uppercase tracking-[0.2em] text-sky-300">
            <Layers className="h-3 w-3" /> Panel Instruktur
          </div>
          <h1 className="mt-3 font-display text-2xl font-extrabold sm:text-3xl">
            Kelola Konten Pembelajaran
          </h1>
          <p className="mt-2 max-w-xl text-sm text-slate-300">
            Buat dan kelola materi, soal kuis, simulasi kasus, dan simulasi PC. Konten yang kamu buat langsung tersedia untuk semua siswa.
          </p>
        </div>
      </section>

      {/* stat strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: "Skill Aktif",    value: stats.skillCount,  color: "text-sky-300" },
          { label: "Materi",         value: stats.matCount,    color: "text-emerald-300" },
          { label: "Soal Kuis",      value: stats.qCount,      color: "text-violet-300" },
          { label: "Simulasi & PC",  value: stats.caseCount + stats.repairCount, color: "text-amber-300" },
        ].map((s) => (
          <div key={s.label} className="rounded-2xl border border-border/70 bg-card p-4 shadow-soft">
            <div className="text-[9.5px] font-bold uppercase tracking-widest text-muted-foreground">{s.label}</div>
            <div className={cn("mt-1 font-display text-2xl font-extrabold", s.color)}>{s.value}</div>
          </div>
        ))}
      </div>

      {/* materi per stage */}
      <div className="rounded-2xl border border-border/70 bg-card p-5 shadow-soft">
        <div className="mb-3 font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">Distribusi Materi per Stage</div>
        <div className="flex flex-wrap gap-3">
          {Object.entries(stats.materialsByStage).map(([stage, count]) => (
            <div key={stage} className="flex items-center gap-2 rounded-xl border border-border/60 bg-muted/20 px-3 py-2">
              <span className={cn("rounded-full px-2 py-0.5 font-mono text-[9px] font-bold",
                stage === "DASAR"    ? "bg-sky-50 text-sky-700"
                : stage === "MENENGAH" ? "bg-emerald-50 text-emerald-700"
                : "bg-amber-50 text-amber-700"
              )}>{stage}</span>
              <span className="font-display text-lg font-extrabold">{count}</span>
            </div>
          ))}
        </div>
      </div>

      {/* quick access grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {menus.map((m) => (
          <button
            key={m.path}
            type="button"
            onClick={() => navigate(m.path)}
            className="group flex flex-col gap-3 rounded-2xl border border-border/70 bg-card p-5 text-left shadow-soft transition-all hover:border-primary/40 hover:shadow-md"
          >
            <div className={cn("flex h-11 w-11 items-center justify-center rounded-xl border", m.color)}>
              <m.icon className="h-5 w-5" />
            </div>
            <div>
              <div className="font-display text-sm font-extrabold">{m.title}</div>
              <div className="mt-0.5 text-[11px] text-muted-foreground">{m.desc}</div>
            </div>
            <ArrowRight className="mt-auto h-4 w-4 text-muted-foreground/40 transition-colors group-hover:text-primary" />
          </button>
        ))}
      </div>
    </div>
  );
}
