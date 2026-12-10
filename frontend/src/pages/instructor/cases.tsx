import { useEffect, useState } from "react";
import { Eye, EyeOff, MonitorCog, Pencil, Search } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { PageLoader, EmptyState } from "@/components/ui/feedback";
import { Button } from "@/components/ui/button";
import { cn, difficultyLabel, difficultyColor } from "@/lib/utils";
import type { Difficulty } from "@/lib/types";

interface Case {
  id: string; title: string; scenario: string; difficulty: Difficulty; isActive: boolean;
  skill: { code: string; name: string }; targetSteps: number; expectedTimeSec: number;
  attemptCount: number; nodeCount: number; order: number;
}

export function InstructorCasesPage() {
  const [cases, setCases]       = useState<Case[] | null>(null);
  const [search, setSearch]     = useState("");
  const [diffFilter, setDiff]   = useState("ALL");
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing]   = useState<Case | null>(null);
  const [form, setForm]         = useState({ title: "", scenario: "", difficulty: "MEDIUM" as Difficulty, targetSteps: 5, expectedTimeSec: 300, isActive: true });
  const [saving, setSaving]     = useState(false);

  const load = () => { api.get<Case[]>("/api/instructor/cases").then(setCases).catch(() => setCases([])); };
  useEffect(load, []);

  const openEdit = (c: Case) => {
    setEditing(c);
    setForm({ title: c.title, scenario: c.scenario, difficulty: c.difficulty, targetSteps: c.targetSteps, expectedTimeSec: c.expectedTimeSec, isActive: c.isActive });
    setShowForm(true);
  };

  const save = async () => {
    if (!form.title.trim()) { toast.error("Judul wajib diisi."); return; }
    if (!editing) { toast.error("Tambah kasus hanya bisa dilakukan via seed/import saat ini."); return; }
    setSaving(true);
    try {
      await api.put(`/api/instructor/cases/${editing.id}`, form);
      toast.success("Kasus diperbarui.");
      setShowForm(false); load();
    } catch (e: any) { toast.error(e.message); }
    finally { setSaving(false); }
  };

  const toggleActive = async (c: Case) => { await api.put(`/api/instructor/cases/${c.id}`, { isActive: !c.isActive }); load(); };

  if (!cases) return <PageLoader />;
  const visible = cases.filter((c) => (diffFilter === "ALL" || c.difficulty === diffFilter) && (search === "" || c.title.toLowerCase().includes(search.toLowerCase())));

  return (
    <div className="animate-fade-in space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">Instruktur</div>
          <h1 className="mt-0.5 font-display text-2xl font-extrabold">Kelola Simulasi Kasus</h1>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <div className="relative"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Cari kasus…" className="h-9 rounded-xl border border-border/70 bg-muted/30 pl-9 pr-3 text-sm outline-none" /></div>
        <select value={diffFilter} onChange={(e) => setDiff(e.target.value)} className="h-9 rounded-xl border border-border/70 bg-card px-3 text-sm outline-none">
          <option value="ALL">Semua Difficulty</option><option value="EASY">Mudah</option><option value="MEDIUM">Sedang</option><option value="HARD">Sulit</option>
        </select>
      </div>

      {visible.length === 0 ? <EmptyState icon={<MonitorCog className="h-6 w-6" />} title="Tidak ada kasus" description="Kasus dibuat via seed." /> : (
        <div className="overflow-hidden rounded-2xl border border-border/70 bg-card shadow-soft">
          {visible.map((c, i) => (
            <div key={c.id} className={cn("flex items-center gap-3 px-4 py-3 hover:bg-muted/30", i > 0 && "border-t border-border/60")}>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5 mb-0.5">
                  <span className="text-sm font-bold">{c.title}</span>
                  <span className={cn("rounded-full px-2 py-0.5 text-[9px] font-bold", difficultyColor(c.difficulty))}>{difficultyLabel(c.difficulty)}</span>
                  <span className="rounded-full bg-muted px-1.5 py-0.5 text-[9px] font-bold text-muted-foreground">{c.skill.code}</span>
                  {!c.isActive && <span className="rounded-full bg-rose-50 px-1.5 py-0.5 text-[9px] font-bold text-rose-600">nonaktif</span>}
                </div>
                <div className="text-[11px] text-muted-foreground">{c.nodeCount} node · {c.attemptCount} percobaan</div>
              </div>
              <div className="flex shrink-0 gap-1">
                <button onClick={() => openEdit(c)} className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted"><Pencil className="h-3.5 w-3.5" /></button>
                <button onClick={() => void toggleActive(c)} className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted">{c.isActive ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {showForm && editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-border bg-card shadow-lift">
            <div className="border-b border-border px-5 py-4"><h2 className="font-display text-lg font-extrabold">Edit Kasus</h2></div>
            <div className="p-5 space-y-3">
              <div><label className="block text-xs font-bold mb-1 text-muted-foreground">Judul</label><input value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} className="w-full h-9 rounded-xl border border-border/70 bg-muted/30 px-3 text-sm outline-none" /></div>
              <div><label className="block text-xs font-bold mb-1 text-muted-foreground">Difficulty</label>
                <select value={form.difficulty} onChange={(e) => setForm((f) => ({ ...f, difficulty: e.target.value as Difficulty }))} className="w-full h-9 rounded-xl border border-border/70 bg-muted/30 px-3 text-sm outline-none">
                  <option value="EASY">Mudah</option><option value="MEDIUM">Sedang</option><option value="HARD">Sulit</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="block text-xs font-bold mb-1 text-muted-foreground">Target Langkah</label><input type="number" value={form.targetSteps} onChange={(e) => setForm((f) => ({ ...f, targetSteps: Number(e.target.value) }))} className="w-full h-9 rounded-xl border border-border/70 bg-muted/30 px-3 text-sm outline-none" /></div>
                <div><label className="block text-xs font-bold mb-1 text-muted-foreground">Waktu (detik)</label><input type="number" value={form.expectedTimeSec} onChange={(e) => setForm((f) => ({ ...f, expectedTimeSec: Number(e.target.value) }))} className="w-full h-9 rounded-xl border border-border/70 bg-muted/30 px-3 text-sm outline-none" /></div>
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
