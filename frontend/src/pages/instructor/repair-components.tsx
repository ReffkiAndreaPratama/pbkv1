/**
 * InstructorRepairComponentsPage
 * Kelola komponen per repair job — CRUD lengkap dengan editor readings JSON.
 * Route: /instructor/repair-jobs/:jobId/components
 */
import { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Cpu,
  Eye,
  Pencil,
  Plus,
  Trash2,
  Wrench,
} from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { PageLoader, EmptyState } from "@/components/ui/feedback";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface RepairComponent {
  id: string;
  key: string;
  name: string;
  category: string;
  slot: string;
  isFaulty: boolean;
  fixType: "REPLACE" | "RESEAT" | "CLEAN" | "RECONNECT";
  faultLabel: string | null;
  inspectClue: string;
  readings: Record<string, string>;
  replacementName: string | null;
}

interface RepairJob {
  id: string;
  title: string;
  deviceType: string;
  skill: { code: string; name: string };
}

const FIX_TYPES = ["REPLACE", "RESEAT", "CLEAN", "RECONNECT"] as const;
const CATEGORIES = ["CORE", "POWER", "STORAGE", "DISPLAY", "PERIPHERAL", "COOLING", "NETWORK", "OTHER"];
const READING_TOOLS = ["VISUAL", "MULTIMETER", "POST_CARD", "SOFTWARE"] as const;

const FIX_COLORS: Record<string, string> = {
  REPLACE:   "bg-red-50 text-red-700 border-red-200",
  RESEAT:    "bg-amber-50 text-amber-700 border-amber-200",
  CLEAN:     "bg-sky-50 text-sky-700 border-sky-200",
  RECONNECT: "bg-violet-50 text-violet-700 border-violet-200",
};

const emptyForm = {
  key: "", name: "", category: "CORE", slot: "", isFaulty: false,
  fixType: "REPLACE" as "REPLACE" | "RESEAT" | "CLEAN" | "RECONNECT",
  faultLabel: "", inspectClue: "",
  readings: { VISUAL: "", MULTIMETER: "", POST_CARD: "", SOFTWARE: "" } as Record<string, string>,
  replacementName: "",
};

export function InstructorRepairComponentsPage() {
  const { jobId } = useParams<{ jobId: string }>();
  const navigate = useNavigate();

  const [job, setJob] = useState<RepairJob | null>(null);
  const [components, setComponents] = useState<RepairComponent[] | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<RepairComponent | null>(null);
  const [form, setForm] = useState({ ...emptyForm });
  const [saving, setSaving] = useState(false);
  const [expanded, setExpanded] = useState<string | null>(null);

  const load = () => {
    if (!jobId) return;
    Promise.all([
      api.get<RepairJob>(`/api/instructor/repair-jobs/${jobId}`),
      api.get<RepairComponent[]>(`/api/instructor/repair-jobs/${jobId}/components`),
    ])
      .then(([j, c]) => { setJob(j); setComponents(c); })
      .catch(() => { setJob(null); setComponents([]); });
  };
  useEffect(load, [jobId]);

  const openAdd = () => {
    setEditing(null);
    setForm({ ...emptyForm });
    setShowForm(true);
  };

  const openEdit = (c: RepairComponent) => {
    setEditing(c);
    setForm({
      key: c.key, name: c.name, category: c.category, slot: c.slot,
      isFaulty: c.isFaulty, fixType: c.fixType,
      faultLabel: c.faultLabel ?? "", inspectClue: c.inspectClue,
      readings: { VISUAL: "", MULTIMETER: "", POST_CARD: "", SOFTWARE: "", ...c.readings },
      replacementName: c.replacementName ?? "",
    });
    setShowForm(true);
  };

  const save = async () => {
    if (!form.key.trim() || !form.name.trim() || !form.inspectClue.trim()) {
      toast.error("Key, nama, dan petunjuk inspeksi wajib diisi."); return;
    }
    setSaving(true);
    // Bersihkan readings kosong
    const cleanReadings: Record<string, string> = {};
    for (const tool of READING_TOOLS) {
      if (form.readings[tool]?.trim()) cleanReadings[tool] = form.readings[tool].trim();
    }
    const payload = {
      ...form,
      key: form.key.trim().toLowerCase().replace(/\s+/g, "_"),
      readings: cleanReadings,
      faultLabel: form.faultLabel?.trim() || null,
      replacementName: form.replacementName?.trim() || null,
    };
    try {
      if (editing) {
        await api.put(`/api/instructor/repair-jobs/${jobId}/components/${editing.id}`, payload);
        toast.success("Komponen diperbarui.");
      } else {
        await api.post(`/api/instructor/repair-jobs/${jobId}/components`, payload);
        toast.success("Komponen ditambahkan.");
      }
      setShowForm(false);
      load();
    } catch (e: any) {
      toast.error(e.message ?? "Gagal menyimpan komponen.");
    } finally {
      setSaving(false);
    }
  };

  const del = async (c: RepairComponent) => {
    if (!confirm(`Hapus komponen "${c.name}"?`)) return;
    try {
      await api.del(`/api/instructor/repair-jobs/${jobId}/components/${c.id}`);
      toast.success("Komponen dihapus.");
      load();
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  if (!components) return <PageLoader />;

  const faulty = components.filter((c) => c.isFaulty);
  const normal = components.filter((c) => !c.isFaulty);

  return (
    <div className="animate-fade-in space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-sm text-slate-500 mb-1">
            <Link to="/instructor/repair-jobs" className="hover:text-blue-600 flex items-center gap-1">
              <ArrowLeft size={14} /> Simulasi Bengkel
            </Link>
            {job && (
              <>
                <span>/</span>
                <span className="text-slate-700 font-medium">{job.title}</span>
              </>
            )}
          </div>
          <h1 className="text-xl font-bold text-slate-900">Kelola Komponen</h1>
          {job && (
            <p className="text-sm text-slate-500 mt-0.5">
              {job.skill.name} · {job.deviceType}
              <span className="ml-2 text-slate-400">
                {faulty.length} faulty · {normal.length} normal · {components.length} total
              </span>
            </p>
          )}
        </div>
        <Button onClick={openAdd} className="flex items-center gap-1.5">
          <Plus size={15} /> Tambah Komponen
        </Button>
      </div>

      {/* Stats strip */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: "Total Komponen", value: components.length, color: "text-slate-700" },
          { label: "Komponen Rusak", value: faulty.length, color: "text-red-600" },
          { label: "Komponen Normal", value: normal.length, color: "text-emerald-600" },
        ].map((s) => (
          <div key={s.label} className="rounded-xl border border-slate-200 bg-white p-4 text-center shadow-sm">
            <div className={cn("text-2xl font-bold", s.color)}>{s.value}</div>
            <div className="text-xs text-slate-500 mt-0.5">{s.label}</div>
          </div>
        ))}
      </div>

      {/* Component list */}
      {components.length === 0 ? (
        <EmptyState
          icon={<Cpu size={28} />}
          title="Belum ada komponen"
          description="Tambahkan komponen untuk repair job ini."
          action={<Button onClick={openAdd}><Plus size={14} /> Tambah Komponen</Button>}
        />
      ) : (
        <div className="space-y-6">
          {/* Komponen Rusak */}
          {faulty.length > 0 && (
            <section>
              <h2 className="text-xs font-semibold uppercase tracking-widest text-red-500 mb-2 flex items-center gap-1.5">
                <AlertTriangle size={12} /> Komponen Rusak ({faulty.length})
              </h2>
              <div className="space-y-2">
                {faulty.map((c) => (
                  <ComponentCard
                    key={c.id} comp={c} isFaultySection
                    expanded={expanded === c.id}
                    onToggle={() => setExpanded(expanded === c.id ? null : c.id)}
                    onEdit={() => openEdit(c)}
                    onDelete={() => del(c)}
                  />
                ))}
              </div>
            </section>
          )}

          {/* Komponen Normal */}
          {normal.length > 0 && (
            <section>
              <h2 className="text-xs font-semibold uppercase tracking-widest text-emerald-600 mb-2 flex items-center gap-1.5">
                <CheckCircle2 size={12} /> Komponen Normal ({normal.length})
              </h2>
              <div className="space-y-2">
                {normal.map((c) => (
                  <ComponentCard
                    key={c.id} comp={c} isFaultySection={false}
                    expanded={expanded === c.id}
                    onToggle={() => setExpanded(expanded === c.id ? null : c.id)}
                    onEdit={() => openEdit(c)}
                    onDelete={() => del(c)}
                  />
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      {/* Form Modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={(e) => { if (e.target === e.currentTarget) setShowForm(false); }}>
          <div className="w-full max-w-2xl rounded-2xl bg-white shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-white px-6 py-4">
              <h2 className="font-semibold text-slate-900 text-base">
                {editing ? "Edit Komponen" : "Tambah Komponen Baru"}
              </h2>
              <button onClick={() => setShowForm(false)} className="text-slate-400 hover:text-slate-700 text-xl leading-none">×</button>
            </div>
            <div className="p-6 space-y-5">

              {/* Key & Name */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-600">Key <span className="text-red-500">*</span></label>
                  <input
                    className="input-field w-full"
                    placeholder="contoh: ram_slot_1"
                    value={form.key}
                    disabled={!!editing}
                    onChange={(e) => setForm((f) => ({ ...f, key: e.target.value }))}
                  />
                  <p className="text-[11px] text-slate-400">Unik per job, huruf kecil dan underscore</p>
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-600">Nama Komponen <span className="text-red-500">*</span></label>
                  <input
                    className="input-field w-full"
                    placeholder="contoh: RAM Slot 1"
                    value={form.name}
                    onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  />
                </div>
              </div>

              {/* Category & Slot */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-600">Kategori</label>
                  <select className="input-field w-full" value={form.category} onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}>
                    {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-600">Slot / Posisi</label>
                  <input
                    className="input-field w-full"
                    placeholder="contoh: Motherboard A2"
                    value={form.slot}
                    onChange={(e) => setForm((f) => ({ ...f, slot: e.target.value }))}
                  />
                </div>
              </div>

              {/* isFaulty toggle */}
              <div className="flex items-center gap-3 p-3 rounded-lg border border-slate-200 bg-slate-50">
                <input
                  id="isFaulty"
                  type="checkbox"
                  className="h-4 w-4 rounded accent-red-500"
                  checked={form.isFaulty}
                  onChange={(e) => setForm((f) => ({ ...f, isFaulty: e.target.checked }))}
                />
                <label htmlFor="isFaulty" className="text-sm font-medium text-slate-700 cursor-pointer select-none">
                  Komponen ini <span className="text-red-600 font-semibold">rusak/bermasalah</span> (target perbaikan siswa)
                </label>
              </div>

              {/* fixType & faultLabel — hanya tampil jika faulty */}
              {form.isFaulty && (
                <div className="space-y-4 p-4 rounded-xl bg-red-50 border border-red-100">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-red-700">Jenis Perbaikan</label>
                      <select
                        className="input-field w-full"
                        value={form.fixType}
                        onChange={(e) => setForm((f) => ({ ...f, fixType: e.target.value as typeof form.fixType }))}
                      >
                        {FIX_TYPES.map((t) => <option key={t}>{t}</option>)}
                      </select>
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-red-700">Label Kerusakan</label>
                      <input
                        className="input-field w-full"
                        placeholder="contoh: Korsleting, Longgar"
                        value={form.faultLabel ?? ""}
                        onChange={(e) => setForm((f) => ({ ...f, faultLabel: e.target.value }))}
                      />
                    </div>
                  </div>
                  {form.fixType === "REPLACE" && (
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-red-700">Nama Pengganti</label>
                      <input
                        className="input-field w-full"
                        placeholder="contoh: RAM DDR4 8GB (pengganti)"
                        value={form.replacementName ?? ""}
                        onChange={(e) => setForm((f) => ({ ...f, replacementName: e.target.value }))}
                      />
                    </div>
                  )}
                </div>
              )}

              {/* Inspect Clue */}
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-600">Petunjuk Inspeksi <span className="text-red-500">*</span></label>
                <textarea
                  className="input-field w-full h-20 resize-none"
                  placeholder="Deskripsi yang dilihat siswa saat mengklik komponen ini..."
                  value={form.inspectClue}
                  onChange={(e) => setForm((f) => ({ ...f, inspectClue: e.target.value }))}
                />
              </div>

              {/* Readings */}
              <div className="space-y-3">
                <label className="text-xs font-medium text-slate-600">Pembacaan Alat Diagnostik</label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {READING_TOOLS.map((tool) => (
                    <div key={tool} className="space-y-1">
                      <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">{tool}</span>
                      <input
                        className="input-field w-full text-sm"
                        placeholder={
                          tool === "VISUAL" ? "contoh: Kapasitor bengkak terlihat" :
                          tool === "MULTIMETER" ? "contoh: 11.8V (normal 12V)" :
                          tool === "POST_CARD" ? "contoh: Kode D4 — CPU Init Error" :
                          "contoh: Blue screen kode 0x0000007E"
                        }
                        value={form.readings[tool] ?? ""}
                        onChange={(e) => setForm((f) => ({ ...f, readings: { ...f.readings, [tool]: e.target.value } }))}
                      />
                    </div>
                  ))}
                </div>
                <p className="text-[11px] text-slate-400">Kosongkan kolom alat yang tidak relevan untuk komponen ini.</p>
              </div>

              {/* Actions */}
              <div className="flex gap-3 pt-2 border-t border-slate-100">
                <Button onClick={save} disabled={saving} className="flex-1">
                  {saving ? "Menyimpan…" : editing ? "Simpan Perubahan" : "Tambah Komponen"}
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

// ---- Sub-komponen card ----
function ComponentCard({
  comp, isFaultySection, expanded, onToggle, onEdit, onDelete,
}: {
  comp: RepairComponent;
  isFaultySection: boolean;
  expanded: boolean;
  onToggle: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const readingEntries = Object.entries(comp.readings ?? {}).filter(([, v]) => v);

  return (
    <div className={cn(
      "rounded-xl border bg-white shadow-sm overflow-hidden transition-all",
      isFaultySection ? "border-red-200" : "border-slate-200",
    )}>
      {/* Row header */}
      <div className="flex items-center gap-3 px-4 py-3">
        <div className={cn(
          "flex h-8 w-8 items-center justify-center rounded-lg text-sm font-mono font-bold shrink-0",
          isFaultySection ? "bg-red-100 text-red-600" : "bg-slate-100 text-slate-500",
        )}>
          {comp.key.slice(0, 2).toUpperCase()}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-medium text-slate-800 text-sm">{comp.name}</span>
            {isFaultySection && (
              <span className={cn("text-[11px] border rounded-full px-2 py-0.5 font-medium", FIX_COLORS[comp.fixType] ?? "bg-slate-50 text-slate-600")}>
                {comp.fixType}
              </span>
            )}
            {comp.faultLabel && (
              <span className="text-[11px] bg-orange-50 text-orange-700 border border-orange-200 rounded-full px-2 py-0.5">
                {comp.faultLabel}
              </span>
            )}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">
            {comp.category} · slot: {comp.slot}
            {comp.replacementName && <span className="ml-2 text-slate-500">→ {comp.replacementName}</span>}
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button onClick={onEdit} className="p-1.5 rounded hover:bg-slate-100 text-slate-500 hover:text-blue-600">
            <Pencil size={14} />
          </button>
          <button onClick={onDelete} className="p-1.5 rounded hover:bg-red-50 text-slate-500 hover:text-red-600">
            <Trash2 size={14} />
          </button>
          <button onClick={onToggle} className="p-1.5 rounded hover:bg-slate-100 text-slate-400">
            {expanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </button>
        </div>
      </div>

      {/* Expanded detail */}
      {expanded && (
        <div className="border-t border-slate-100 px-4 py-3 space-y-3 bg-slate-50/50">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Petunjuk Inspeksi</span>
            <p className="text-sm text-slate-700 mt-1">{comp.inspectClue}</p>
          </div>
          {readingEntries.length > 0 && (
            <div>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2 block">Pembacaan Alat</span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {readingEntries.map(([tool, val]) => (
                  <div key={tool} className="rounded-lg border border-slate-200 bg-white px-3 py-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{tool}</span>
                    <p className="text-xs text-slate-700 mt-0.5">{val}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
