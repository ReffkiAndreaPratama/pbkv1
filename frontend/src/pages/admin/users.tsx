import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  BadgeCheck,
  GraduationCap,
  Pencil,
  Plus,
  Search,
  Trash2,
  UserRound,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { PageHeader } from "@/components/layout/page-header";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PageLoader, EmptyState } from "@/components/ui/feedback";
import { cn } from "@/lib/utils";

interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: "USER" | "INSTRUCTOR" | "ADMIN";
  createdAt: string;
  simCount: number;
  profile: { totalXp: number; level: number; pretestDone: boolean; posttestDone: boolean; posttestScore: number | null; streakDays: number };
}

interface UserForm {
  name: string;
  email: string;
  password: string;
  role: "USER" | "INSTRUCTOR" | "ADMIN";
}

const ROLE_BADGE: Record<string, { label: string; cls: string }> = {
  ADMIN:      { label: "Admin",      cls: "bg-blue-50 text-blue-700 border-blue-200" },
  INSTRUCTOR: { label: "Instruktur", cls: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  USER:       { label: "Siswa",      cls: "bg-slate-50 text-slate-600 border-slate-200" },
};

export function AdminUsersPage() {
  const [users, setUsers]       = useState<AdminUser[] | null>(null);
  const [search, setSearch]     = useState("");
  const [roleFilter, setRoleFilter] = useState("ALL");
  const [busy, setBusy]         = useState<string | null>(null);
  // form modal
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing]   = useState<AdminUser | null>(null);
  const [form, setForm]         = useState<UserForm>({ name: "", email: "", password: "", role: "USER" });
  const [saving, setSaving]     = useState(false);

  const load = () => { api.get<AdminUser[]>("/api/admin/users").then(setUsers).catch(() => setUsers([])); };
  useEffect(load, []);

  // ---- CRUD ----
  const openAdd = () => {
    setEditing(null);
    setForm({ name: "", email: "", password: "", role: "USER" });
    setShowForm(true);
  };
  const openEdit = (u: AdminUser) => {
    setEditing(u);
    setForm({ name: u.name, email: u.email, password: "", role: u.role });
    setShowForm(true);
  };

  const save = async () => {
    if (!form.name.trim() || !form.email.trim()) { toast.error("Nama dan email wajib diisi."); return; }
    if (!editing && form.password.length < 6) { toast.error("Password minimal 6 karakter."); return; }
    setSaving(true);
    try {
      if (editing) {
        // Edit: password opsional (kosong = tidak diubah)
        const payload: any = { name: form.name, email: form.email, role: form.role };
        if (form.password.length >= 6) payload.password = form.password;
        await api.put(`/api/admin/users/${editing.id}`, payload);
        toast.success("User diperbarui.");
      } else {
        await api.post("/api/admin/users", form);
        toast.success("User ditambahkan.");
      }
      setShowForm(false);
      load();
    } catch (e: any) { toast.error(e.message); }
    finally { setSaving(false); }
  };

  const del = async (u: AdminUser) => {
    if (!confirm(`Hapus user "${u.name}" (${u.email})?\nSemua data belajarnya akan hilang permanen.`)) return;
    setBusy(u.id);
    try {
      await api.del(`/api/admin/users/${u.id}`);
      toast.success("User dihapus.");
      load();
    } catch (e: any) { toast.error(e.message); }
    finally { setBusy(null); }
  };

  const changeRole = async (u: AdminUser, role: string) => {
    if (!confirm(`Ubah role "${u.name}" menjadi ${role}?`)) return;
    setBusy(u.id);
    try {
      await api.put(`/api/admin/users/${u.id}/role`, { role });
      toast.success(`Role "${u.name}" → ${role}`);
      load();
    } catch (e: any) { toast.error(e.message); }
    finally { setBusy(null); }
  };

  if (!users) return <PageLoader />;

  const visible = users.filter((u) =>
    (roleFilter === "ALL" || u.role === roleFilter) &&
    (search === "" || u.name.toLowerCase().includes(search.toLowerCase()) || u.email.toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <div className="animate-fade-in">
      <PageHeader title="Manajemen Pengguna" subtitle={`${users.length} pengguna terdaftar — tambah, edit, hapus, dan kelola role.`} />

      {/* toolbar */}
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Cari nama / email…" className="h-9 w-56 rounded-xl border border-border/70 bg-muted/30 pl-9 pr-3 text-sm outline-none focus:border-primary/50" />
        </div>
        <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)} className="h-9 rounded-xl border border-border/70 bg-card px-3 text-sm outline-none">
          <option value="ALL">Semua Role</option>
          <option value="USER">Siswa</option>
          <option value="INSTRUCTOR">Instruktur</option>
          <option value="ADMIN">Admin</option>
        </select>
        <Button onClick={openAdd} className="ml-auto"><Plus className="h-4 w-4" /> Tambah User</Button>
      </div>

      {visible.length === 0 ? (
        <EmptyState icon={<Users className="h-6 w-6" />} title="Tidak ada pengguna" description="Tambah pengguna baru atau ubah filter." action={<Button onClick={openAdd}>+ Tambah User</Button>} />
      ) : (
        <Card className="overflow-hidden">
          <div className="divide-y divide-border/60">
            {visible.map((u) => (
              <div key={u.id} className={cn("flex flex-wrap items-center gap-3 px-4 py-3 transition-colors hover:bg-accent/40", busy === u.id && "opacity-50")}>
                {/* Info — klik untuk lihat detail */}
                <Link to={`/admin/users/${u.id}`} className="flex min-w-0 flex-1 items-center gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-primary to-circuit text-sm font-bold text-white">
                    {u.name.charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-sm font-semibold">{u.name}</span>
                      <span className={cn("rounded-full border px-1.5 py-0.5 text-[9px] font-bold", ROLE_BADGE[u.role]?.cls)}>
                        {u.role === "ADMIN" && <BadgeCheck className="mr-0.5 inline h-2.5 w-2.5" />}
                        {u.role === "INSTRUCTOR" && <GraduationCap className="mr-0.5 inline h-2.5 w-2.5" />}
                        {ROLE_BADGE[u.role]?.label ?? u.role}
                      </span>
                    </div>
                    <div className="truncate text-xs text-muted-foreground">{u.email}</div>
                  </div>
                  <div className="hidden text-right sm:block">
                    <div className="text-sm font-bold">{u.profile.totalXp} XP</div>
                    <div className="text-[11px] text-muted-foreground">Level {u.profile.level} · {u.simCount} simulasi</div>
                  </div>
                </Link>

                {/* Actions */}
                <div className="flex shrink-0 items-center gap-1">
                  <button onClick={() => openEdit(u)} title="Edit user" className="rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"><Pencil className="h-3.5 w-3.5" /></button>
                  {u.role === "USER" && (
                    <button onClick={() => void changeRole(u, "INSTRUCTOR")} title="Jadikan Instruktur" className="rounded-lg p-1.5 text-emerald-600 transition-colors hover:bg-emerald-50"><GraduationCap className="h-3.5 w-3.5" /></button>
                  )}
                  {u.role === "INSTRUCTOR" && (
                    <button onClick={() => void changeRole(u, "USER")} title="Kembalikan jadi Siswa" className="rounded-lg p-1.5 text-amber-600 transition-colors hover:bg-amber-50"><UserRound className="h-3.5 w-3.5" /></button>
                  )}
                  <button onClick={() => void del(u)} title="Hapus user" disabled={busy === u.id} className="rounded-lg p-1.5 text-rose-500 transition-colors hover:bg-rose-50 disabled:opacity-40"><Trash2 className="h-3.5 w-3.5" /></button>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* ---- Form Modal (Create / Edit) ---- */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md overflow-hidden rounded-2xl border border-border bg-card shadow-lift">
            <div className="flex items-center justify-between border-b border-border px-5 py-4">
              <h2 className="font-display text-lg font-extrabold">{editing ? "Edit User" : "Tambah User Baru"}</h2>
              <button type="button" onClick={() => setShowForm(false)} className="rounded-lg p-1 text-muted-foreground hover:text-foreground"><X className="h-4 w-4" /></button>
            </div>
            <div className="space-y-4 p-5">
              <div>
                <label className="mb-1 block text-xs font-bold text-muted-foreground">Nama *</label>
                <input value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} className="h-9 w-full rounded-xl border border-border/70 bg-muted/30 px-3 text-sm outline-none focus:border-primary/50" placeholder="Nama lengkap" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-muted-foreground">Email *</label>
                <input value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} type="email" className="h-9 w-full rounded-xl border border-border/70 bg-muted/30 px-3 text-sm outline-none focus:border-primary/50" placeholder="nama@email.com" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-muted-foreground">
                  Password {editing && <span className="font-normal text-muted-foreground/60">(kosongkan jika tidak diubah)</span>} *
                </label>
                <input value={form.password} onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))} type="password" className="h-9 w-full rounded-xl border border-border/70 bg-muted/30 px-3 text-sm outline-none focus:border-primary/50" placeholder={editing ? "•••••• (biarkan kosong)" : "Minimal 6 karakter"} />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-bold text-muted-foreground">Role</label>
                <div className="grid grid-cols-3 gap-2">
                  {(["USER", "INSTRUCTOR", "ADMIN"] as const).map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setForm((f) => ({ ...f, role: r }))}
                      className={cn(
                        "rounded-xl border px-2 py-2 text-[11px] font-bold transition-colors",
                        form.role === r ? "border-primary/50 bg-primary/10 text-primary" : "border-border/70 text-muted-foreground hover:bg-muted/50"
                      )}
                    >
                      {ROLE_BADGE[r].label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-2 border-t border-border bg-muted/20 px-5 py-3">
              <Button variant="ghost" onClick={() => setShowForm(false)}>Batal</Button>
              <Button onClick={() => void save()} disabled={saving}>{saving ? "Menyimpan…" : editing ? "Simpan Perubahan" : "Tambah User"}</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
