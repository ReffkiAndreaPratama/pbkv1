import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { Pencil, Plus, Trash2, Wrench } from "lucide-react";
import { api } from "@/lib/api";
import { PageHeader } from "@/components/layout/page-header";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PageLoader, EmptyState } from "@/components/ui/feedback";
import { difficultyLabel, difficultyColor, cn } from "@/lib/utils";

interface AdminCase {
  id: string;
  skillId: string;
  title: string;
  scenario: string;
  difficulty: "EASY" | "MEDIUM" | "HARD";
  targetSteps: number;
  expectedTimeSec: number;
  isActive: boolean;
  order: number;
  attemptCount: number;
  skill: { id?: string; code: string; name: string };
}

interface AdminSkill {
  id: string;
  code: string;
  name: string;
}

type EditorState =
  | { mode: "new" }
  | { mode: "edit"; item: AdminCase }
  | { mode: "closed" };

const emptyForm = {
  skillId: "",
  title: "",
  scenario: "",
  difficulty: "MEDIUM" as "EASY" | "MEDIUM" | "HARD",
  targetSteps: "5",
  expectedTimeSec: "300",
  order: "999",
};

const selectClass = "mt-1 flex h-9 w-full rounded-xl border border-input bg-card px-3 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

function EditorForm({
  skills,
  initial,
  onCancel,
  onSaved,
}: {
  skills: AdminSkill[];
  initial: { mode: "new" } | { mode: "edit"; item: AdminCase };
  onCancel: () => void;
  onSaved: () => void;
}) {
  const [form, setForm] = useState(() =>
    initial.mode === "new"
      ? { ...emptyForm, skillId: skills[0]?.id ?? "" }
      : {
          skillId: initial.item.skillId,
          title: initial.item.title,
          scenario: initial.item.scenario,
          difficulty: initial.item.difficulty,
          targetSteps: String(initial.item.targetSteps),
          expectedTimeSec: String(initial.item.expectedTimeSec),
          order: String(initial.item.order),
        }
  );
  const [saving, setSaving] = useState(false);

  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  const save = async () => {
    if (!form.skillId || !form.title.trim()) {
      toast.error("Skill dan judul wajib diisi.");
      return;
    }
    setSaving(true);
    const payload = {
      skillId: form.skillId,
      title: form.title.trim(),
      scenario: form.scenario,
      difficulty: form.difficulty,
      targetSteps: Number(form.targetSteps) || 1,
      expectedTimeSec: Number(form.expectedTimeSec) || 600,
      order: Number(form.order) || 999,
    };
    try {
      if (initial.mode === "new") {
        await api.post("/api/admin/cases", payload);
        toast.success("Kasus berhasil dibuat.");
      } else {
        await api.put(`/api/admin/cases/${initial.item.id}`, payload);
        toast.success("Kasus berhasil diperbarui.");
      }
      onSaved();
    } catch {
      toast.error("Gagal menyimpan kasus.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card className="p-5">
      <h3 className="mb-4 font-display text-base font-bold">
        {initial.mode === "new" ? "Tambah Kasus Baru" : `Edit: ${initial.item.title}`}
      </h3>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <Label htmlFor="cs-skill">Skill</Label>
          <select id="cs-skill" value={form.skillId} onChange={set("skillId")} className={selectClass}>
            {skills.map((s) => (
              <option key={s.id} value={s.id}>{s.code} — {s.name}</option>
            ))}
          </select>
        </div>
        <div className="sm:col-span-2">
          <Label htmlFor="cs-title">Judul</Label>
          <Input id="cs-title" value={form.title} onChange={set("title")} placeholder="Kasus ..." />
        </div>
        <div className="sm:col-span-2">
          <Label htmlFor="cs-scenario">Skenario</Label>
          <Textarea id="cs-scenario" value={form.scenario} onChange={set("scenario")} rows={3} placeholder="Deskripsi skenario kasus" />
        </div>
        <div>
          <Label htmlFor="cs-difficulty">Difficulty</Label>
          <select id="cs-difficulty" value={form.difficulty} onChange={set("difficulty")} className={selectClass}>
            <option value="EASY">Mudah</option>
            <option value="MEDIUM">Sedang</option>
            <option value="HARD">Sulit</option>
          </select>
        </div>
        <div>
          <Label htmlFor="cs-order">Urutan</Label>
          <Input id="cs-order" type="number" value={form.order} onChange={set("order")} />
        </div>
        <div>
          <Label htmlFor="cs-steps">Target Langkah</Label>
          <Input id="cs-steps" type="number" value={form.targetSteps} onChange={set("targetSteps")} />
        </div>
        <div>
          <Label htmlFor="cs-time">Estimasi Waktu (detik)</Label>
          <Input id="cs-time" type="number" value={form.expectedTimeSec} onChange={set("expectedTimeSec")} />
        </div>
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-end gap-2">
        <Button variant="ghost" onClick={onCancel} disabled={saving}>Batal</Button>
        <Button onClick={() => void save()} disabled={saving}>{saving ? "Menyimpan..." : "Simpan Kasus"}</Button>
      </div>
    </Card>
  );
}

export function AdminCasesPage() {
  const [cases, setCases] = useState<AdminCase[] | null>(null);
  const [skills, setSkills] = useState<AdminSkill[]>([]);
  const [editor, setEditor] = useState<EditorState>({ mode: "closed" });

  const load = useCallback(async () => {
    try {
      const [cs, sk] = await Promise.all([
        api.get<AdminCase[]>("/api/admin/cases"),
        api.get<AdminSkill[]>("/api/admin/skills"),
      ]);
      setCases(cs);
      setSkills(sk);
    } catch {
      setCases([]);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const toggleActive = async (c: AdminCase) => {
    try {
      const updated = await api.put<AdminCase>(`/api/admin/cases/${c.id}`, { isActive: !c.isActive });
      setCases((prev) => (prev ?? []).map((x) => (x.id === updated.id ? updated : x)));
      toast.success(`Kasus "${updated.title}" ${updated.isActive ? "diaktifkan" : "dinonaktifkan"}.`);
    } catch {
      toast.error("Gagal memperbarui kasus.");
    }
  };

  const remove = async (c: AdminCase) => {
    if (!window.confirm(`Hapus kasus "${c.title}"?\nSemua riwayat simulasi kasus ini akan hilang.`)) return;
    try {
      await api.del(`/api/admin/cases/${c.id}`);
      setCases((prev) => (prev ?? []).filter((x) => x.id !== c.id));
      toast.success("Kasus dihapus.");
    } catch {
      toast.error("Gagal menghapus kasus.");
    }
  };

  if (!cases) return <PageLoader />;

  return (
    <div className="animate-fade-in">
      <PageHeader
        title="Manajemen Kasus"
        subtitle={`${cases.length} kasus tersedia. ${skills.length} skill terdaftar.`}
        actions={
          <Button size="sm" onClick={() => setEditor({ mode: "new" })}>
            <Plus className="h-4 w-4" /> Tambah Kasus
          </Button>
        }
      />

      {editor.mode !== "closed" && (
        <div className="mb-5">
          <EditorForm
            skills={skills}
            initial={editor}
            onCancel={() => setEditor({ mode: "closed" })}
            onSaved={() => {
              setEditor({ mode: "closed" });
              void load();
            }}
          />
        </div>
      )}

      {cases.length === 0 ? (
        <EmptyState icon={<Wrench className="h-6 w-6" />} title="Belum ada kasus" />
      ) : (
        <div className="space-y-2.5">
          {cases.map((c) => (
            <Card key={c.id} className={cn("flex flex-wrap items-center gap-3 p-4", !c.isActive && "opacity-60")}>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono-tech text-xs text-muted-foreground">{c.order}</span>
                  <h3 className="truncate text-sm font-semibold">{c.title}</h3>
                  <Badge className={difficultyColor(c.difficulty)}>{difficultyLabel(c.difficulty)}</Badge>
                  <Badge variant="secondary" className="font-mono-tech">{c.skill.code}</Badge>
                  {!c.isActive && <Badge variant="outline" className="text-[10px]">nonaktif</Badge>}
                </div>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {c.skill.name} · {c.attemptCount} simulasi · target {c.targetSteps} langkah · est. {c.expectedTimeSec}s
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <Button size="sm" variant="ghost" onClick={() => setEditor({ mode: "edit", item: c })} aria-label="Edit">
                  <Pencil className="h-4 w-4" />
                </Button>
                <Button size="sm" variant={c.isActive ? "outline" : "default"} onClick={() => void toggleActive(c)}>
                  {c.isActive ? "Nonaktifkan" : "Aktifkan"}
                </Button>
                <Button size="sm" variant="destructive" onClick={() => void remove(c)} aria-label="Hapus">
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
