import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { ImageIcon, ListChecks, Pencil, Plus, Trash2, Youtube } from "lucide-react";
import { api } from "@/lib/api";
import { PageHeader } from "@/components/layout/page-header";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PageLoader, EmptyState } from "@/components/ui/feedback";
import { cn } from "@/lib/utils";

interface QuestionOption {
  key: string;
  text: string;
}

interface AdminQuestion {
  id: string;
  skillId: string;
  prompt: string;
  options: QuestionOption[];
  correctKeys: string[];
  explanation: string;
  difficulty: "EASY" | "MEDIUM" | "HARD";
  phases: string[];
  isActive: boolean;
  imageUrl?: string | null;
  videoUrl?: string | null;
  skill: { code: string; name: string };
}

interface AdminSkill {
  id: string;
  code: string;
  name: string;
}

type EditorState =
  | { mode: "new" }
  | { mode: "edit"; item: AdminQuestion }
  | { mode: "closed" };

const PHASES = ["PRETEST", "POSTTEST", "ADAPTIVE"] as const;

const selectClass = "mt-1 flex h-9 w-full rounded-xl border border-input bg-card px-3 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

const emptyForm = {
  skillId: "",
  prompt: "",
  difficulty: "MEDIUM" as "EASY" | "MEDIUM" | "HARD",
  phases: [] as string[],
  options: [
    { key: "A", text: "" },
    { key: "B", text: "" },
  ] as QuestionOption[],
  correctKeys: [] as string[],
  explanation: "",
  imageUrl: "",
  videoUrl: "",
};

function EditorForm({
  skills,
  initial,
  onCancel,
  onSaved,
}: {
  skills: AdminSkill[];
  initial: { mode: "new" } | { mode: "edit"; item: AdminQuestion };
  onCancel: () => void;
  onSaved: () => void;
}) {
  const [form, setForm] = useState(() =>
    initial.mode === "new"
      ? { ...emptyForm, skillId: skills[0]?.id ?? "" }
      : {
          skillId: initial.item.skillId,
          prompt: initial.item.prompt,
          difficulty: initial.item.difficulty,
          phases: initial.item.phases ?? [],
          options: (initial.item.options ?? []).map((o) => ({ key: o.key, text: o.text })),
          correctKeys: initial.item.correctKeys ?? [],
          explanation: initial.item.explanation,
          imageUrl: initial.item.imageUrl ?? "",
          videoUrl: initial.item.videoUrl ?? "",
        }
  );
  const [saving, setSaving] = useState(false);

  const setOption = (idx: number, field: keyof QuestionOption, value: string) => {
    setForm((f) => {
      const options = f.options.map((o, i) => (i === idx ? { ...o, [field]: value } : o));
      let correctKeys = f.correctKeys;
      if (field === "key") {
        const oldKey = f.options[idx].key;
        correctKeys = correctKeys.map((k) => (k === oldKey ? value : k));
      }
      return { ...f, options, correctKeys };
    });
  };

  const addOption = () => {
    setForm((f) => {
      const nextKey = String.fromCharCode(65 + f.options.length);
      return { ...f, options: [...f.options, { key: nextKey, text: "" }] };
    });
  };

  const removeOption = (idx: number) => {
    setForm((f) => {
      const removed = f.options[idx];
      return {
        ...f,
        options: f.options.filter((_, i) => i !== idx),
        correctKeys: f.correctKeys.filter((k) => k !== removed.key),
      };
    });
  };

  const togglePhase = (phase: string) => {
    setForm((f) => ({
      ...f,
      phases: f.phases.includes(phase) ? f.phases.filter((p) => p !== phase) : [...f.phases, phase],
    }));
  };

  const toggleCorrect = (key: string) => {
    setForm((f) => ({
      ...f,
      correctKeys: f.correctKeys.includes(key) ? f.correctKeys.filter((k) => k !== key) : [...f.correctKeys, key],
    }));
  };

  const save = async () => {
    if (!form.skillId || !form.prompt.trim()) { toast.error("Skill dan pertanyaan wajib diisi."); return; }
    if (form.options.length < 2 || form.options.some((o) => !o.key.trim() || !o.text.trim())) {
      toast.error("Minimal 2 opsi dan semua opsi harus terisi."); return;
    }
    if (form.correctKeys.length === 0) { toast.error("Pilih minimal satu jawaban benar."); return; }
    if (form.phases.length === 0) { toast.error("Pilih minimal satu fase."); return; }
    if (!form.explanation.trim()) { toast.error("Pembahasan wajib diisi."); return; }

    setSaving(true);
    const payload = {
      prompt: form.prompt.trim(),
      options: form.options.map((o) => ({ key: o.key.trim(), text: o.text.trim() })),
      correctKeys: form.correctKeys,
      difficulty: form.difficulty,
      phases: form.phases,
      explanation: form.explanation,
      imageUrl: form.imageUrl.trim() || null,
      videoUrl: form.videoUrl.trim() || null,
    };
    try {
      if (initial.mode === "new") {
        await api.post("/api/admin/questions", { ...payload, skillId: form.skillId });
        toast.success("Soal berhasil dibuat.");
      } else {
        await api.put(`/api/admin/questions/${initial.item.id}`, payload);
        toast.success("Soal berhasil diperbarui.");
      }
      onSaved();
    } catch {
      toast.error("Gagal menyimpan soal.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card className="p-5">
      <h3 className="mb-4 font-display text-base font-bold">
        {initial.mode === "new" ? "Tambah Soal Baru" : "Edit Soal"}
      </h3>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <Label htmlFor="qs-skill">Skill</Label>
          <select
            id="qs-skill"
            value={form.skillId}
            onChange={(e) => setForm((f) => ({ ...f, skillId: e.target.value }))}
            disabled={initial.mode === "edit"}
            className={selectClass}
          >
            {skills.map((s) => (
              <option key={s.id} value={s.id}>{s.code} — {s.name}</option>
            ))}
          </select>
        </div>
        <div className="sm:col-span-2">
          <Label htmlFor="qs-prompt">Pertanyaan</Label>
          <Textarea id="qs-prompt" value={form.prompt} onChange={(e) => setForm((f) => ({ ...f, prompt: e.target.value }))} rows={3} placeholder="Tulis pertanyaan..." />
        </div>
        <div>
          <Label htmlFor="qs-difficulty">Difficulty</Label>
          <select id="qs-difficulty" value={form.difficulty} onChange={(e) => setForm((f) => ({ ...f, difficulty: e.target.value as typeof f.difficulty }))} className={selectClass}>
            <option value="EASY">Mudah</option>
            <option value="MEDIUM">Sedang</option>
            <option value="HARD">Sulit</option>
          </select>
        </div>
        <div>
          <Label>Fase</Label>
          <div className="mt-1 flex flex-wrap gap-2">
            {PHASES.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => togglePhase(p)}
                className={cn(
                  "rounded-lg border px-2.5 py-1.5 text-[11px] font-bold transition-colors",
                  form.phases.includes(p) ? "border-primary/50 bg-primary/10 text-primary" : "border-border/70 text-muted-foreground hover:bg-muted/50"
                )}
              >
                {p}
              </button>
            ))}
          </div>
        </div>

        <div className="sm:col-span-2">
          <div className="flex items-center justify-between">
            <Label>Opsi Jawaban</Label>
            <Button type="button" size="sm" variant="outline" onClick={addOption}><Plus className="h-3.5 w-3.5" /> Opsi</Button>
          </div>
          <div className="mt-2 space-y-2">
            {form.options.map((o, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={form.correctKeys.includes(o.key)}
                  onChange={() => toggleCorrect(o.key)}
                  title="Jadikan jawaban benar"
                  className="h-4 w-4 shrink-0 accent-emerald-500"
                />
                <Input value={o.key} onChange={(e) => setOption(idx, "key", e.target.value)} className="w-16 shrink-0 text-center font-mono-tech" placeholder="A" />
                <Input value={o.text} onChange={(e) => setOption(idx, "text", e.target.value)} placeholder={`Teks opsi ${o.key}`} />
                <Button type="button" size="sm" variant="ghost" onClick={() => removeOption(idx)} disabled={form.options.length <= 2} aria-label="Hapus opsi">
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            ))}
          </div>
          <p className="mt-1 text-[11px] text-muted-foreground">Centang kotak di kiri untuk menandai jawaban benar.</p>
        </div>

        <div className="sm:col-span-2">
          <Label htmlFor="qs-explanation">Pembahasan</Label>
          <Textarea id="qs-explanation" value={form.explanation} onChange={(e) => setForm((f) => ({ ...f, explanation: e.target.value }))} rows={3} placeholder="Penjelasan jawaban..." />
        </div>
        <div>
          <Label htmlFor="qs-image">URL Gambar</Label>
          <Input id="qs-image" value={form.imageUrl} onChange={(e) => setForm((f) => ({ ...f, imageUrl: e.target.value }))} placeholder="https://...jpg" />
        </div>
        <div>
          <Label htmlFor="qs-video">URL Video</Label>
          <Input id="qs-video" value={form.videoUrl} onChange={(e) => setForm((f) => ({ ...f, videoUrl: e.target.value }))} placeholder="https://youtube.com/watch?v=..." />
        </div>
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-end gap-2">
        <Button variant="ghost" onClick={onCancel} disabled={saving}>Batal</Button>
        <Button onClick={() => void save()} disabled={saving}>{saving ? "Menyimpan..." : "Simpan Soal"}</Button>
      </div>
    </Card>
  );
}

export function AdminQuestionsPage() {
  const [questions, setQuestions] = useState<AdminQuestion[] | null>(null);
  const [skills, setSkills] = useState<AdminSkill[]>([]);
  const [editor, setEditor] = useState<EditorState>({ mode: "closed" });

  const load = useCallback(async () => {
    try {
      const [qs, sk] = await Promise.all([
        api.get<AdminQuestion[]>("/api/admin/questions"),
        api.get<AdminSkill[]>("/api/admin/skills"),
      ]);
      setQuestions(qs);
      setSkills(sk);
    } catch {
      setQuestions([]);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const toggleActive = async (q: AdminQuestion) => {
    try {
      const updated = await api.put<AdminQuestion>(`/api/admin/questions/${q.id}`, { isActive: !q.isActive });
      setQuestions((prev) => (prev ?? []).map((x) => (x.id === updated.id ? updated : x)));
      toast.success("Status soal diperbarui.");
    } catch {
      toast.error("Gagal memperbarui soal.");
    }
  };

  const remove = async (q: AdminQuestion) => {
    if (!window.confirm("Hapus soal ini?\nJawaban kuis yang memakai soal ini juga akan terhapus.")) return;
    try {
      await api.del(`/api/admin/questions/${q.id}`);
      setQuestions((prev) => (prev ?? []).filter((x) => x.id !== q.id));
      toast.success("Soal dihapus.");
    } catch {
      toast.error("Gagal menghapus soal.");
    }
  };

  if (!questions) return <PageLoader />;

  return (
    <div className="animate-fade-in">
      <PageHeader
        title="Manajemen Soal Kuis"
        subtitle={`${questions.length} soal terdaftar. ${skills.length} skill tersedia.`}
        actions={
          <Button size="sm" onClick={() => setEditor({ mode: "new" })}>
            <Plus className="h-4 w-4" /> Tambah Soal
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

      {questions.length === 0 ? (
        <EmptyState icon={<ListChecks className="h-6 w-6" />} title="Belum ada soal" />
      ) : (
        <div className="space-y-2.5">
          {questions.map((q) => (
            <Card key={q.id} className={cn("p-4", !q.isActive && "opacity-60")}>
              <div className="flex flex-wrap items-start gap-3">
                <div className="flex items-center gap-3">
                  {q.imageUrl ? (
                    <img src={q.imageUrl} alt="" className="h-12 w-16 rounded-lg object-cover" loading="lazy" />
                  ) : (
                    <div className="flex h-12 w-16 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                      <ImageIcon className="h-4 w-4" />
                    </div>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="secondary" className="font-mono-tech">{q.skill.code}</Badge>
                    <Badge className={cn(q.difficulty === "EASY" && "bg-emerald-100 text-emerald-700", q.difficulty === "MEDIUM" && "bg-amber-100 text-amber-700", q.difficulty === "HARD" && "bg-rose-100 text-rose-700")}>
                      {q.difficulty}
                    </Badge>
                    {(q.phases ?? []).map((p) => (
                      <Badge key={p} variant="info" className="text-[10px]">{p}</Badge>
                    ))}
                    {q.videoUrl && (
                      <Badge variant="outline" className="gap-1 text-[10px]">
                        <Youtube className="h-3 w-3" /> video
                      </Badge>
                    )}
                    {!q.isActive && <Badge variant="outline" className="text-[10px]">nonaktif</Badge>}
                  </div>
                  <h3 className="mt-1 line-clamp-2 text-sm font-semibold">{q.prompt}</h3>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">
                    {q.options?.length ?? 0} opsi · kunci: {(q.correctKeys ?? []).join(", ")}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <Button size="sm" variant="ghost" onClick={() => setEditor({ mode: "edit", item: q })}>
                      <Pencil className="h-3.5 w-3.5" /> Edit
                    </Button>
                    <Button size="sm" variant={q.isActive ? "outline" : "default"} onClick={() => void toggleActive(q)}>
                      {q.isActive ? "Nonaktifkan" : "Aktifkan"}
                    </Button>
                    <Button size="sm" variant="destructive" onClick={() => void remove(q)}>
                      <Trash2 className="h-3.5 w-3.5" /> Hapus
                    </Button>
                  </div>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
