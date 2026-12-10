import { useEffect, useState } from "react";
import { Eye, EyeOff, FileQuestion, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { PageLoader, EmptyState } from "@/components/ui/feedback";
import { Button } from "@/components/ui/button";
import { cn, difficultyLabel, difficultyColor } from "@/lib/utils";
import type { Difficulty } from "@/lib/types";

interface Skill { id: string; code: string; name: string; }
interface Question {
  id: string; prompt: string; difficulty: Difficulty; phases: string[];
  isActive: boolean; skillId: string; skill: { code: string; name: string };
  options: { key: string; text: string }[]; correctKeys: string[]; explanation: string;
}

const PHASE_COLORS: Record<string, string> = {
  PRETEST:  "bg-sky-50 text-sky-700",
  POSTTEST: "bg-violet-50 text-violet-700",
  ADAPTIVE: "bg-emerald-50 text-emerald-700",
};

export function InstructorQuestionsPage() {
  const [questions, setQuestions] = useState<Question[] | null>(null);
  const [skills, setSkills]       = useState<Skill[]>([]);
  const [search, setSearch]       = useState("");
  const [phaseFilter, setPhaseFilter]   = useState("ALL");
  const [skillFilter, setSkillFilter]   = useState("ALL");
  const [diffFilter, setDiffFilter]     = useState("ALL");
  const [showForm, setShowForm]   = useState(false);
  const [editing, setEditing]     = useState<Question | null>(null);
  const [form, setForm] = useState({
    skillId: "", prompt: "", explanation: "", difficulty: "MEDIUM" as Difficulty,
    phases: ["ADAPTIVE"] as string[],
    options: [{ key: "a", text: "" }, { key: "b", text: "" }, { key: "c", text: "" }, { key: "d", text: "" }],
    correctKeys: [] as string[],
  });
  const [saving, setSaving] = useState(false);

  const load = () => {
    Promise.all([
      api.get<Question[]>("/api/instructor/questions"),
      api.get<Skill[]>("/api/instructor/skills"),
    ]).then(([q, s]) => { setQuestions(q); setSkills(s); }).catch(() => setQuestions([]));
  };
  useEffect(load, []);

  const openAdd = () => {
    setEditing(null);
    setForm({ skillId: skills[0]?.id ?? "", prompt: "", explanation: "", difficulty: "MEDIUM", phases: ["ADAPTIVE"], options: [{ key: "a", text: "" }, { key: "b", text: "" }, { key: "c", text: "" }, { key: "d", text: "" }], correctKeys: [] });
    setShowForm(true);
  };
  const openEdit = (q: Question) => {
    setEditing(q);
    setForm({ skillId: q.skillId, prompt: q.prompt, explanation: q.explanation, difficulty: q.difficulty, phases: q.phases, options: q.options.map((o) => ({ key: o.key, text: o.text })), correctKeys: q.correctKeys });
    setShowForm(true);
  };

  const togglePhase = (p: string) => setForm((f) => ({ ...f, phases: f.phases.includes(p) ? f.phases.filter((x) => x !== p) : [...f.phases, p] }));
  const toggleCorrect = (k: string) => setForm((f) => ({ ...f, correctKeys: f.correctKeys.includes(k) ? f.correctKeys.filter((x) => x !== k) : [...f.correctKeys, k] }));

  const save = async () => {
    if (!form.prompt.trim() || !form.skillId || form.correctKeys.length === 0) { toast.error("Prompt, skill, dan minimal 1 kunci jawaban wajib."); return; }
    if (form.phases.length === 0) { toast.error("Pilih minimal 1 fase."); return; }
    setSaving(true);
    try {
      if (editing) {
        await api.put(`/api/instructor/questions/${editing.id}`, form);
        toast.success("Soal diperbarui.");
      } else {
        await api.post("/api/instructor/questions", form);
        toast.success("Soal ditambahkan.");
      }
      setShowForm(false); load();
    } catch (e: any) { toast.error(e.message); }
    finally { setSaving(false); }
  };

  const toggleActive = async (q: Question) => { await api.put(`/api/instructor/questions/${q.id}`, { isActive: !q.isActive }); load(); };
  const del = async (q: Question) => {
    if (!confirm(`Hapus soal ini?`)) return;
    await api.del(`/api/instructor/questions/${q.id}`);
    toast.success("Soal dihapus."); load();
  };

  if (!questions) return <PageLoader />;

  const visible = questions.filter((q) => {
    const qs = search.toLowerCase();
    return (phaseFilter === "ALL" || q.phases.includes(phaseFilter))
      && (skillFilter === "ALL" || q.skillId === skillFilter)
      && (diffFilter === "ALL" || q.difficulty === diffFilter)
      && (qs === "" || q.prompt.toLowerCase().includes(qs));
  });

  return (
    <div className="animate-fade-in space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">Instruktur</div>
          <h1 className="mt-0.5 font-display text-2xl font-extrabold">Kelola Soal Kuis</h1>
        </div>
        <Button onClick={openAdd}><Plus className="h-4 w-4" /> Tambah Soal</Button>
      </div>

      {/* filters */}
      <div className="flex flex-wrap gap-2">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Cari soal…" className="h-9 rounded-xl border border-border/70 bg-muted/30 pl-9 pr-3 text-sm outline-none" />
        </div>
        {[
          { val: phaseFilter, set: setPhaseFilter, options: [["ALL","Semua Fase"],["PRETEST","Pretest"],["POSTTEST","Posttest"],["ADAPTIVE","Adaptif"]] },
          { val: skillFilter, set: setSkillFilter, options: [["ALL","Semua Skill"], ...skills.map((s) => [s.id, s.name])] },
          { val: diffFilter,  set: setDiffFilter,  options: [["ALL","Semua Difficulty"],["EASY","Mudah"],["MEDIUM","Sedang"],["HARD","Sulit"]] },
        ].map((f, i) => (
          <select key={i} value={f.val} onChange={(e) => f.set(e.target.value)} className="h-9 rounded-xl border border-border/70 bg-card px-3 text-sm outline-none">
            {f.options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        ))}
      </div>

      {visible.length === 0 ? (
        <EmptyState icon={<FileQuestion className="h-6 w-6" />} title="Belum ada soal" description="Tambah soal pertama." action={<Button onClick={openAdd}>+ Tambah</Button>} />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-border/70 bg-card shadow-soft">
          {visible.map((q, i) => (
            <div key={q.id} className={cn("flex items-start gap-3 px-4 py-3 hover:bg-muted/30", i > 0 && "border-t border-border/60")}>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5 mb-1">
                  <span className={cn("rounded-full px-2 py-0.5 text-[9px] font-bold", difficultyColor(q.difficulty))}>{difficultyLabel(q.difficulty)}</span>
                  <span className="rounded-full bg-muted px-1.5 py-0.5 text-[9px] font-bold text-muted-foreground">{q.skill.code}</span>
                  {q.phases.map((p) => <span key={p} className={cn("rounded-full px-1.5 py-0.5 text-[9px] font-bold", PHASE_COLORS[p] ?? "bg-muted text-muted-foreground")}>{p}</span>)}
                  {!q.isActive && <span className="rounded-full bg-rose-50 px-1.5 py-0.5 text-[9px] font-bold text-rose-600">nonaktif</span>}
                </div>
                <p className="text-sm font-medium line-clamp-2">{q.prompt}</p>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <button onClick={() => openEdit(q)} className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted"><Pencil className="h-3.5 w-3.5" /></button>
                <button onClick={() => void toggleActive(q)} className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted">{q.isActive ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}</button>
                <button onClick={() => void del(q)} className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50"><Trash2 className="h-3.5 w-3.5" /></button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* form modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-2xl overflow-hidden rounded-2xl border border-border bg-card shadow-lift">
            <div className="border-b border-border px-5 py-4">
              <h2 className="font-display text-lg font-extrabold">{editing ? "Edit Soal" : "Tambah Soal"}</h2>
            </div>
            <div className="max-h-[72vh] overflow-y-auto p-5 space-y-3">
              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-bold mb-1 text-muted-foreground">Skill *</label>
                  <select value={form.skillId} onChange={(e) => setForm((f) => ({ ...f, skillId: e.target.value }))} className="w-full h-9 rounded-xl border border-border/70 bg-muted/30 px-3 text-sm outline-none">
                    {skills.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1 text-muted-foreground">Difficulty *</label>
                  <select value={form.difficulty} onChange={(e) => setForm((f) => ({ ...f, difficulty: e.target.value as Difficulty }))} className="w-full h-9 rounded-xl border border-border/70 bg-muted/30 px-3 text-sm outline-none">
                    <option value="EASY">Mudah</option>
                    <option value="MEDIUM">Sedang</option>
                    <option value="HARD">Sulit</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1 text-muted-foreground">Fase *</label>
                  <div className="flex gap-2">
                    {["PRETEST","POSTTEST","ADAPTIVE"].map((p) => (
                      <button key={p} type="button" onClick={() => togglePhase(p)}
                        className={cn("flex-1 rounded-lg border px-2 py-1.5 text-[10px] font-bold transition-colors", form.phases.includes(p) ? "border-primary/40 bg-primary/10 text-primary" : "border-border/70 text-muted-foreground")}>
                        {p === "ADAPTIVE" ? "Quiz" : p.slice(0,4)}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold mb-1 text-muted-foreground">Pertanyaan *</label>
                <textarea value={form.prompt} onChange={(e) => setForm((f) => ({ ...f, prompt: e.target.value }))} rows={3} className="w-full rounded-xl border border-border/70 bg-muted/30 px-3 py-2 text-sm outline-none" placeholder="Tulis pertanyaan..." />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1 text-muted-foreground">Pilihan Jawaban * (centang yang benar)</label>
                <div className="space-y-2">
                  {form.options.map((opt, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <input type="checkbox" checked={form.correctKeys.includes(opt.key)} onChange={() => toggleCorrect(opt.key)} className="h-4 w-4 accent-emerald-500" />
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-muted font-mono text-[11px] font-bold">{opt.key.toUpperCase()}</span>
                      <input value={opt.text} onChange={(e) => setForm((f) => ({ ...f, options: f.options.map((o, i) => i === idx ? { ...o, text: e.target.value } : o) }))} className="flex-1 h-9 rounded-xl border border-border/70 bg-muted/30 px-3 text-sm outline-none" placeholder={`Pilihan ${opt.key.toUpperCase()}`} />
                    </div>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold mb-1 text-muted-foreground">Penjelasan *</label>
                <textarea value={form.explanation} onChange={(e) => setForm((f) => ({ ...f, explanation: e.target.value }))} rows={3} className="w-full rounded-xl border border-border/70 bg-muted/30 px-3 py-2 text-sm outline-none" placeholder="Jelaskan jawaban yang benar..." />
              </div>
            </div>
            <div className="flex justify-end gap-2 border-t border-border bg-muted/20 px-5 py-3">
              <Button variant="ghost" onClick={() => setShowForm(false)}>Batal</Button>
              <Button onClick={() => void save()} disabled={saving}>{saving ? "Menyimpan…" : editing ? "Simpan" : "Tambah"}</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
