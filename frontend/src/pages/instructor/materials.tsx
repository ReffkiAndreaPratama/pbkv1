import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { BookOpenText, Eye, EyeOff, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { PageLoader, EmptyState } from "@/components/ui/feedback";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface Skill { id: string; code: string; name: string; }
interface Material {
  id: string; title: string; summary: string; order: number; stage: string;
  isActive: boolean; skillId: string; skill: Skill;
  imageUrl?: string | null; videoUrl?: string | null; readCount: number;
}

const STAGE_COLORS: Record<string, string> = {
  DASAR:    "bg-sky-50 text-sky-700",
  MENENGAH: "bg-emerald-50 text-emerald-700",
  MAHIR:    "bg-amber-50 text-amber-700",
};

export function InstructorMaterialsPage() {
  const navigate = useNavigate();
  const [materials, setMaterials] = useState<Material[] | null>(null);
  const [skills, setSkills]       = useState<Skill[]>([]);
  const [search, setSearch]       = useState("");
  const [stageFilter, setStageFilter] = useState("ALL");
  const [skillFilter, setSkillFilter] = useState("ALL");
  const [showForm, setShowForm]   = useState(false);
  const [editing, setEditing]     = useState<Material | null>(null);
  const [form, setForm]           = useState({ title: "", summary: "", content: "", skillId: "", stage: "DASAR", order: 0, imageUrl: "", videoUrl: "" });
  const [saving, setSaving]       = useState(false);

  const load = () => {
    Promise.all([
      api.get<Material[]>("/api/admin/content/materials"),
      api.get<Skill[]>("/api/admin/content/skills"),
    ]).then(([m, s]) => { setMaterials(m); setSkills(s); }).catch(() => setMaterials([]));
  };
  useEffect(load, []);

  const openAdd = () => {
    setEditing(null);
    setForm({ title: "", summary: "", content: "", skillId: skills[0]?.id ?? "", stage: "DASAR", order: 0, imageUrl: "", videoUrl: "" });
    setShowForm(true);
  };
  const openEdit = (m: Material) => {
    setEditing(m);
    setForm({ title: m.title, summary: m.summary, content: "", skillId: m.skillId, stage: m.stage, order: m.order, imageUrl: m.imageUrl ?? "", videoUrl: m.videoUrl ?? "" });
    // Load full content
    api.get<Material & { content: string }>(`/api/admin/content/materials/${m.id}`).then((full) => setForm((f) => ({ ...f, content: full.content })));
    setShowForm(true);
  };

  const save = async () => {
    if (!form.title.trim() || !form.skillId || !form.content.trim()) { toast.error("Title, skill, dan konten wajib diisi."); return; }
    setSaving(true);
    try {
      if (editing) {
        await api.put(`/api/admin/content/materials/${editing.id}`, { ...form, imageUrl: form.imageUrl || null, videoUrl: form.videoUrl || null });
        toast.success("Materi diperbarui.");
      } else {
        await api.post("/api/admin/content/materials", { ...form, imageUrl: form.imageUrl || null, videoUrl: form.videoUrl || null });
        toast.success("Materi ditambahkan.");
      }
      setShowForm(false);
      load();
    } catch (e: any) { toast.error(e.message); }
    finally { setSaving(false); }
  };

  const toggleActive = async (m: Material) => {
    await api.put(`/api/admin/content/materials/${m.id}`, { isActive: !m.isActive });
    load();
  };

  const del = async (m: Material) => {
    if (!confirm(`Hapus materi "${m.title}"?`)) return;
    await api.del(`/api/instructor/materials/${m.id}`);
    toast.success("Materi dihapus.");
    load();
  };

  if (!materials) return <PageLoader />;

  const visible = materials.filter((m) => {
    const q = search.toLowerCase();
    return (stageFilter === "ALL" || m.stage === stageFilter)
      && (skillFilter === "ALL" || m.skillId === skillFilter)
      && (q === "" || m.title.toLowerCase().includes(q) || m.skill.name.toLowerCase().includes(q));
  });

  return (
    <div className="animate-fade-in space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">Instruktur</div>
          <h1 className="mt-0.5 font-display text-2xl font-extrabold">Kelola Materi</h1>
        </div>
        <Button onClick={openAdd}><Plus className="h-4 w-4" /> Tambah Materi</Button>
      </div>

      {/* filters */}
      <div className="flex flex-wrap gap-2">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Cari materi…" className="h-9 rounded-xl border border-border/70 bg-muted/30 pl-9 pr-3 text-sm outline-none focus:border-primary/50" />
        </div>
        <select value={stageFilter} onChange={(e) => setStageFilter(e.target.value)} className="h-9 rounded-xl border border-border/70 bg-card px-3 text-sm outline-none">
          <option value="ALL">Semua Stage</option>
          <option value="DASAR">Dasar</option>
          <option value="MENENGAH">Menengah</option>
          <option value="MAHIR">Mahir</option>
        </select>
        <select value={skillFilter} onChange={(e) => setSkillFilter(e.target.value)} className="h-9 rounded-xl border border-border/70 bg-card px-3 text-sm outline-none">
          <option value="ALL">Semua Skill</option>
          {skills.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
      </div>

      {/* table */}
      {visible.length === 0 ? (
        <EmptyState icon={<BookOpenText className="h-6 w-6" />} title="Tidak ada materi" description="Tambah materi pertama." action={<Button onClick={openAdd}>+ Tambah</Button>} />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-border/70 bg-card shadow-soft">
          {visible.map((m, i) => (
            <div key={m.id} className={cn("flex items-center gap-3 px-4 py-3 transition-colors hover:bg-muted/30", i > 0 && "border-t border-border/60")}>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-bold">{m.title}</span>
                  <span className={cn("rounded-full px-1.5 py-0.5 text-[9px] font-bold", STAGE_COLORS[m.stage] ?? "bg-muted text-muted-foreground")}>{m.stage}</span>
                  <span className="rounded-full bg-muted px-1.5 py-0.5 text-[9px] font-bold text-muted-foreground">{m.skill.code}</span>
                  {!m.isActive && <span className="rounded-full bg-rose-50 px-1.5 py-0.5 text-[9px] font-bold text-rose-600">nonaktif</span>}
                </div>
                <div className="mt-0.5 text-[11px] text-muted-foreground line-clamp-1">{m.summary}</div>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <span className="text-[10px] text-muted-foreground">{m.readCount}×</span>
                <button onClick={() => openEdit(m)} className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"><Pencil className="h-3.5 w-3.5" /></button>
                <button onClick={() => void toggleActive(m)} className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground">{m.isActive ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}</button>
                <button onClick={() => void del(m)} className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50"><Trash2 className="h-3.5 w-3.5" /></button>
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
              <h2 className="font-display text-lg font-extrabold">{editing ? "Edit Materi" : "Tambah Materi"}</h2>
            </div>
            <div className="max-h-[70vh] overflow-y-auto p-5 space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-bold text-muted-foreground mb-1">Skill *</label>
                  <select value={form.skillId} onChange={(e) => setForm((f) => ({ ...f, skillId: e.target.value }))} className="w-full h-9 rounded-xl border border-border/70 bg-muted/30 px-3 text-sm outline-none">
                    {skills.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-muted-foreground mb-1">Stage *</label>
                  <select value={form.stage} onChange={(e) => setForm((f) => ({ ...f, stage: e.target.value }))} className="w-full h-9 rounded-xl border border-border/70 bg-muted/30 px-3 text-sm outline-none">
                    <option value="DASAR">Dasar</option>
                    <option value="MENENGAH">Menengah</option>
                    <option value="MAHIR">Mahir</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-muted-foreground mb-1">Judul *</label>
                <input value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} className="w-full h-9 rounded-xl border border-border/70 bg-muted/30 px-3 text-sm outline-none focus:border-primary/50" placeholder="Judul materi" />
              </div>
              <div>
                <label className="block text-xs font-bold text-muted-foreground mb-1">Ringkasan</label>
                <input value={form.summary} onChange={(e) => setForm((f) => ({ ...f, summary: e.target.value }))} className="w-full h-9 rounded-xl border border-border/70 bg-muted/30 px-3 text-sm outline-none focus:border-primary/50" placeholder="Ringkasan singkat" />
              </div>
              <div>
                <label className="block text-xs font-bold text-muted-foreground mb-1">Konten (Markdown) *</label>
                <textarea value={form.content} onChange={(e) => setForm((f) => ({ ...f, content: e.target.value }))} rows={8} className="w-full rounded-xl border border-border/70 bg-muted/30 px-3 py-2 text-sm outline-none focus:border-primary/50 font-mono" placeholder="Tulis konten materi di sini..." />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-bold text-muted-foreground mb-1">URL Gambar</label>
                  <input value={form.imageUrl} onChange={(e) => setForm((f) => ({ ...f, imageUrl: e.target.value }))} className="w-full h-9 rounded-xl border border-border/70 bg-muted/30 px-3 text-sm outline-none" placeholder="https://..." />
                </div>
                <div>
                  <label className="block text-xs font-bold text-muted-foreground mb-1">URL Video (YouTube)</label>
                  <input value={form.videoUrl} onChange={(e) => setForm((f) => ({ ...f, videoUrl: e.target.value }))} className="w-full h-9 rounded-xl border border-border/70 bg-muted/30 px-3 text-sm outline-none" placeholder="https://youtube.com/..." />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-muted-foreground mb-1">Urutan</label>
                <input type="number" value={form.order} onChange={(e) => setForm((f) => ({ ...f, order: Number(e.target.value) }))} className="w-24 h-9 rounded-xl border border-border/70 bg-muted/30 px-3 text-sm outline-none" />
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
