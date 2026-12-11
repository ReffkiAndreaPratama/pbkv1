/**
 * AdminSkillsManagePage — CRUD skill (admin only)
 * Route: /admin/skills
 */
import { useEffect, useState } from "react";
import { BookOpen, FileQuestion, Layers, Pencil, Plus, Trash2, Wrench } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { PageLoader, EmptyState } from "@/components/ui/feedback";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/layout/page-header";
import { cn } from "@/lib/utils";

interface SkillRow {
  id: string;
  code: string;
  name: string;
  description: string;
  materialCount: number;
  questionCount: number;
  repairJobCount: number;
  caseCount: number;
}

const SKILL_COLORS: Record<string, string> = {
  POWER:      "bg-yellow-100 text-yellow-700",
  BOOT:       "bg-orange-100 text-orange-700",
  NETWORK:    "bg-blue-100 text-blue-700",
  STORAGE:    "bg-purple-100 text-purple-700",
  DISPLAY:    "bg-pink-100 text-pink-700",
  PERIPHERAL: "bg-teal-100 text-teal-700",
};

export function AdminSkillsManagePage() {
  const [skills, setSkills]   = useState<SkillRow[] | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<SkillRow | null>(null);
  const [form, setForm]       = useState({ code: "", name: "", description: "" });
  const [saving, setSaving]   = useState(false);

  const load = () => {
    api.get<SkillRow[]>("/api/admin/skills-manage")
      .then(setSkills)
      .catch(() => setSkills([]));
  };
  useEffect(load, []);

  const openAdd = () => {
    setEditing(null);
    setForm({ code: "", name: "", description: "" });
    setShowForm(true);
  };

  const openEdit = (s: SkillRow) => {
    setEditing(s);
    setForm({ code: s.code, name: s.name, description: s.description });
    setShowForm(true);
  };

  const save = async () => {
    if (!form.name.trim() || (!editing && !form.code.trim())) {
      toast.error("Kode dan nama skill wajib diisi."); return;
    }
    setSaving(true);
    try {
      if (editing) {
        await api.put(`/api/admin/skills-manage/${editing.id}`, {
          name: form.name, description: form.description,
        });
        toast.success("Skill diperbarui.");
      } else {
        await api.post("/api/admin/skills-manage", form);
        toast.success("Skill ditambahkan.");
      }
      setShowForm(false);
      load();
    } catch (e: any) {
      toast.error(e.message ?? "Gagal menyimpan.");
    } finally {
      setSaving(false);
    }
  };

  const del = async (s: SkillRow) => {
    const total = s.materialCount + s.questionCount + s.repairJobCount;
    if (total > 0) {
      toast.error(`Skill masih memiliki ${total} konten. Hapus semua konten terlebih dahulu.`);
      return;
    }
    if (!confirm(`Hapus skill "${s.name}" (${s.code})?`)) return;
    try {
      await api.del(`/api/admin/skills-manage/${s.id}`);
      toast.success("Skill dihapus.");
      load();
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  if (!skills) return <PageLoader />;

  return (
    <div className="animate-fade-in space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <PageHeader
          title="Kelola Skill"
          subtitle="Skill adalah kategori utama pembelajaran troubleshooting."
        />
        <Button onClick={openAdd} className="flex items-center gap-1.5">
          <Plus size={15} /> Tambah Skill
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: "Total Skill", value: skills.length, icon: <Layers size={16} /> },
          { label: "Total Materi", value: skills.reduce((a, s) => a + s.materialCount, 0), icon: <BookOpen size={16} /> },
          { label: "Total Soal", value: skills.reduce((a, s) => a + s.questionCount, 0), icon: <FileQuestion size={16} /> },
          { label: "Total Simulasi", value: skills.reduce((a, s) => a + s.repairJobCount, 0), icon: <Wrench size={16} /> },
        ].map((stat) => (
          <div key={stat.label} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm flex items-center gap-3">
            <div className="rounded-lg bg-slate-100 p-2 text-slate-500">{stat.icon}</div>
            <div>
              <div className="text-xl font-bold text-slate-800">{stat.value}</div>
              <div className="text-xs text-slate-500">{stat.label}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Skill list */}
      {skills.length === 0 ? (
        <EmptyState
          icon={<Layers size={28} />}
          title="Belum ada skill"
          description="Tambahkan skill sebagai kategori konten pembelajaran."
          action={<Button onClick={openAdd}><Plus size={14} /> Tambah Skill</Button>}
        />
      ) : (
        <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wide">Skill</th>
                <th className="px-4 py-3 text-center text-xs font-semibold text-slate-500 uppercase tracking-wide">Materi</th>
                <th className="px-4 py-3 text-center text-xs font-semibold text-slate-500 uppercase tracking-wide">Soal</th>
                <th className="px-4 py-3 text-center text-xs font-semibold text-slate-500 uppercase tracking-wide">Simulasi</th>
                <th className="px-4 py-3 text-right text-xs font-semibold text-slate-500 uppercase tracking-wide">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {skills.map((s) => (
                <tr key={s.id} className="hover:bg-slate-50/50 transition-colors">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <span className={cn(
                        "inline-flex items-center justify-center rounded-lg px-2 py-1 text-xs font-bold min-w-[52px] text-center",
                        SKILL_COLORS[s.code] ?? "bg-slate-100 text-slate-600"
                      )}>
                        {s.code}
                      </span>
                      <div>
                        <div className="font-medium text-slate-800">{s.name}</div>
                        {s.description && (
                          <div className="text-xs text-slate-400 line-clamp-1">{s.description}</div>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-center">
                    <span className={cn("inline-flex items-center justify-center min-w-[28px] rounded-full text-xs font-semibold px-2 py-0.5",
                      s.materialCount > 0 ? "bg-sky-50 text-sky-700" : "text-slate-300"
                    )}>{s.materialCount}</span>
                  </td>
                  <td className="px-4 py-3 text-center">
                    <span className={cn("inline-flex items-center justify-center min-w-[28px] rounded-full text-xs font-semibold px-2 py-0.5",
                      s.questionCount > 0 ? "bg-violet-50 text-violet-700" : "text-slate-300"
                    )}>{s.questionCount}</span>
                  </td>
                  <td className="px-4 py-3 text-center">
                    <span className={cn("inline-flex items-center justify-center min-w-[28px] rounded-full text-xs font-semibold px-2 py-0.5",
                      s.repairJobCount > 0 ? "bg-amber-50 text-amber-700" : "text-slate-300"
                    )}>{s.repairJobCount}</span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        onClick={() => openEdit(s)}
                        className="p-1.5 rounded hover:bg-slate-100 text-slate-400 hover:text-blue-600"
                        title="Edit"
                      >
                        <Pencil size={14} />
                      </button>
                      <button
                        onClick={() => del(s)}
                        className={cn(
                          "p-1.5 rounded text-slate-400 hover:text-red-600",
                          (s.materialCount + s.questionCount + s.repairJobCount) > 0
                            ? "opacity-30 cursor-not-allowed hover:text-slate-400"
                            : "hover:bg-red-50"
                        )}
                        title={
                          (s.materialCount + s.questionCount + s.repairJobCount) > 0
                            ? "Hapus konten terlebih dahulu"
                            : "Hapus skill"
                        }
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Modal Form */}
      {showForm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={(e) => { if (e.target === e.currentTarget) setShowForm(false); }}
        >
          <div className="w-full max-w-md rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
              <h2 className="font-semibold text-slate-900">{editing ? "Edit Skill" : "Tambah Skill Baru"}</h2>
              <button onClick={() => setShowForm(false)} className="text-slate-400 hover:text-slate-700 text-xl">×</button>
            </div>
            <div className="p-6 space-y-4">
              {/* Kode — readonly saat edit */}
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-600">
                  Kode Skill {!editing && <span className="text-red-500">*</span>}
                </label>
                <input
                  className="input-field w-full"
                  placeholder="contoh: POWER, BOOT, NETWORK"
                  value={form.code}
                  disabled={!!editing}
                  onChange={(e) => setForm((f) => ({ ...f, code: e.target.value.toUpperCase() }))}
                />
                {editing && <p className="text-[11px] text-slate-400">Kode skill tidak dapat diubah setelah dibuat.</p>}
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-600">Nama Skill <span className="text-red-500">*</span></label>
                <input
                  className="input-field w-full"
                  placeholder="contoh: Power Supply & Kelistrikan"
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-600">Deskripsi</label>
                <textarea
                  className="input-field w-full h-20 resize-none"
                  placeholder="Deskripsi singkat ruang lingkup skill ini..."
                  value={form.description}
                  onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                />
              </div>

              <div className="flex gap-3 pt-2 border-t border-slate-100">
                <Button onClick={save} disabled={saving} className="flex-1">
                  {saving ? "Menyimpan…" : editing ? "Simpan Perubahan" : "Tambah Skill"}
                </Button>
                <Button variant="outline" onClick={() => setShowForm(false)}>Batal</Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
