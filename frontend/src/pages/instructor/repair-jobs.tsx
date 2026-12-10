import { useEffect, useState } from "react";
import { Eye, EyeOff, Pencil, Search, Wrench } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { PageLoader, EmptyState } from "@/components/ui/feedback";
import { Button } from "@/components/ui/button";
import { cn, difficultyLabel, difficultyColor } from "@/lib/utils";
import type { Difficulty } from "@/lib/types";

interface RepairJob {
  id: string; title: string; symptom: string; deviceType: string; difficulty: Difficulty;
  timeLimitSec: number; maxHearts: number; isActive: boolean; order: number;
  skill: { code: string; name: string }; attemptCount: number; componentCount: number;
}

export function InstructorRepairJobsPage() {
  const [jobs, setJobs]         = useState<RepairJob[] | null>(null);
  const [search, setSearch]     = useState("");
  const [deviceFilter, setDevice] = useState("ALL");
  const [diffFilter, setDiff]   = useState("ALL");
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing]   = useState<RepairJob | null>(null);
  const [form, setForm]         = useState({ title: "", symptom: "", difficulty: "MEDIUM" as Difficulty, timeLimitSec: 180, maxHearts: 3, isActive: true });
  const [saving, setSaving]     = useState(false);

  const load = () => { api.get<RepairJob[]>("/api/instructor/repair-jobs").then(setJobs).catch(() => setJobs([])); };
  useEffect(load, []);

  const openEdit = (j: RepairJob) => {
    setEditing(j);
    setForm({ title: j.title, symptom: j.symptom, difficulty: j.difficulty, timeLimitSec: j.timeLimitSec, maxHearts: j.maxHearts, isActive: j.isActive });
    setShowForm(true);
  };

  const save = async () => {
    if (!editing || !form.title.trim()) return;
    setSaving(true);
    try {
      await api.put(`/api/instructor/repair-jobs/${editing.id}`, form);
      toast.success("Misi diperbarui."); setShowForm(false); load();
    } catch (e: any) { toast.error(e.message); }
    finally { setSaving(false); }
  };

  const toggleActive = async (j: RepairJob) => { await api.put(`/api/instructor/repair-jobs/${j.id}`, { isActive: !j.isActive }); load(); };

  if (!jobs) return <PageLoader />;
  const visible = jobs.filter((j) =>
    (deviceFilter === "ALL" || j.deviceType === deviceFilter) &&
    (diffFilter === "ALL" || j.difficulty === diffFilter) &&
    (search === "" || j.title.toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <div className="animate-fade-in space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">Instruktur</div>
          <h1 className="mt-0.5 font-display text-2xl font-extrabold">Kelola Simulasi PC</h1>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <div className="relative"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Cari misi…" className="h-9 rounded-xl border border-border/70 bg-muted/30 pl-9 pr-3 text-sm outline-none" /></div>
        <select value={deviceFilter} onChange={(e) => setDevice(e.target.value)} className="h-9 rounded-xl border border-border/70 bg-card px-3 text-sm outline-none"><option value="ALL">PC & Laptop</option><option value="PC">PC</option><option value="LAPTOP">Laptop</option></select>
        <select value={diffFilter} onChange={(e) => setDiff(e.target.value)} className="h-9 rounded-xl border border-border/70 bg-card px-3 text-sm outline-none"><option value="ALL">Semua Difficulty</option><option value="EASY">Mudah</option><option value="MEDIUM">Sedang</option><option value="HARD">Sulit</option></select>
      </div>

      {visible.length === 0 ? <EmptyState icon={<Wrench className="h-6 w-6" />} title="Tidak ada misi" description="Misi dibuat via seed." /> : (
        <div className="overflow-hidden rounded-2xl border border-border/70 bg-card shadow-soft">
          {visible.map((j, i) => (
            <div key={j.id} className={cn("flex items-center gap-3 px-4 py-3 hover:bg-muted/30", i > 0 && "border-t border-border/60")}>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5 mb-0.5">
                  <span className="text-sm font-bold">{j.title}</span>
                  <span className={cn("rounded-full px-2 py-0.5 text-[9px] font-bold", difficultyColor(j.difficulty))}>{difficultyLabel(j.difficulty)}</span>
                  <span className="rounded-full bg-muted px-1.5 py-0.5 text-[9px] font-bold text-muted-foreground">{j.deviceType}</span>
                  <span className="rounded-full bg-muted px-1.5 py-0.5 text-[9px] font-bold text-muted-foreground">{j.skill.code}</span>
                  {!j.isActive && <span className="rounded-full bg-rose-50 px-1.5 py-0.5 text-[9px] font-bold text-rose-600">nonaktif</span>}
                </div>
                <div className="text-[11px] text-muted-foreground">{j.symptom}</div>
                <div className="text-[10px] text-muted-foreground">{j.componentCount} komponen · {j.attemptCount} percobaan · {j.timeLimitSec}s · ❤{j.maxHearts}</div>
              </div>
              <div className="flex shrink-0 gap-1">
                <button onClick={() => openEdit(j)} className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted"><Pencil className="h-3.5 w-3.5" /></button>
                <button onClick={() => void toggleActive(j)} className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted">{j.isActive ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {showForm && editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-border bg-card shadow-lift">
            <div className="border-b border-border px-5 py-4"><h2 className="font-display text-lg font-extrabold">Edit Misi</h2></div>
            <div className="p-5 space-y-3">
              <div><label className="block text-xs font-bold mb-1 text-muted-foreground">Judul</label><input value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} className="w-full h-9 rounded-xl border border-border/70 bg-muted/30 px-3 text-sm outline-none" /></div>
              <div><label className="block text-xs font-bold mb-1 text-muted-foreground">Gejala</label><textarea value={form.symptom} onChange={(e) => setForm((f) => ({ ...f, symptom: e.target.value }))} rows={2} className="w-full rounded-xl border border-border/70 bg-muted/30 px-3 py-2 text-sm outline-none" /></div>
              <div className="grid grid-cols-3 gap-3">
                <div><label className="block text-xs font-bold mb-1 text-muted-foreground">Difficulty</label>
                  <select value={form.difficulty} onChange={(e) => setForm((f) => ({ ...f, difficulty: e.target.value as Difficulty }))} className="w-full h-9 rounded-xl border border-border/70 bg-muted/30 px-3 text-sm outline-none"><option value="EASY">Mudah</option><option value="MEDIUM">Sedang</option><option value="HARD">Sulit</option></select>
                </div>
                <div><label className="block text-xs font-bold mb-1 text-muted-foreground">Waktu (detik)</label><input type="number" value={form.timeLimitSec} onChange={(e) => setForm((f) => ({ ...f, timeLimitSec: Number(e.target.value) }))} className="w-full h-9 rounded-xl border border-border/70 bg-muted/30 px-3 text-sm outline-none" /></div>
                <div><label className="block text-xs font-bold mb-1 text-muted-foreground">Nyawa</label><input type="number" min={1} max={5} value={form.maxHearts} onChange={(e) => setForm((f) => ({ ...f, maxHearts: Number(e.target.value) }))} className="w-full h-9 rounded-xl border border-border/70 bg-muted/30 px-3 text-sm outline-none" /></div>
              </div>
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.isActive} onChange={(e) => setForm((f) => ({ ...f, isActive: e.target.checked }))} className="accent-emerald-500" /> Aktif</label>
            </div>
            <div className="flex justify-end gap-2 border-t border-border bg-muted/20 px-5 py-3">
              <Button variant="ghost" onClick={() => setShowForm(false)}>Batal</Button>
              <Button onClick={() => void save()} disabled={saving}>{saving ? "Menyimpan…" : "Simpan"}</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
