import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Users, ChevronRight, BadgeCheck, GraduationCap } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { PageHeader } from "@/components/layout/page-header";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PageLoader, EmptyState } from "@/components/ui/feedback";
import { formatDate, cn } from "@/lib/utils";

interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: "USER" | "INSTRUCTOR" | "ADMIN";
  createdAt: string;
  simCount: number;
  profile: { totalXp: number; level: number; pretestDone: boolean; posttestDone: boolean; posttestScore: number | null; streakDays: number };
}

export function AdminUsersPage() {
  const [users, setUsers] = useState<AdminUser[] | null>(null);
  const [changingRole, setChangingRole] = useState<string | null>(null);

  const load = () => { api.get<AdminUser[]>("/api/admin/users").then(setUsers).catch(() => setUsers([])); };
  useEffect(load, []);

  const changeRole = async (userId: string, newRole: string) => {
    if (!confirm(`Ubah role user ini menjadi ${newRole}?`)) return;
    setChangingRole(userId);
    try {
      await api.put(`/api/admin/users/${userId}/role`, { role: newRole });
      toast.success(`Role diubah ke ${newRole}`);
      load();
    } catch (e: any) { toast.error(e.message); }
    finally { setChangingRole(null); }
  };

  if (!users) return <PageLoader />;

  return (
    <div className="animate-fade-in">
      <PageHeader title="Manajemen Pengguna" subtitle={`${users.length} pengguna terdaftar.`} />

      {users.length === 0 ? (
        <EmptyState icon={<Users className="h-6 w-6" />} title="Belum ada pengguna" />
      ) : (
        <Card className="overflow-hidden">
          <div className="divide-y divide-border/60">
            {users.map((u) => (
              <div key={u.id} className="flex items-center gap-3 px-4 py-3 hover:bg-accent/50">
                <Link to={`/admin/users/${u.id}`} className="flex flex-1 items-center gap-3 min-w-0">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-primary to-circuit text-sm font-bold text-white">
                    {u.name.charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-sm font-semibold">{u.name}</span>
                      {u.role === "ADMIN" && <Badge variant="info" className="gap-1 text-[10px]"><BadgeCheck className="h-3 w-3" /> Admin</Badge>}
                      {u.role === "INSTRUCTOR" && <Badge variant="success" className="gap-1 text-[10px]"><GraduationCap className="h-3 w-3" /> Instruktur</Badge>}
                    </div>
                    <div className="truncate text-xs text-muted-foreground">{u.email}</div>
                  </div>
                  <div className="hidden gap-2 sm:flex">
                    {u.profile.pretestDone && <Badge variant="success" className="text-[10px]">Pretest</Badge>}
                    {u.profile.posttestDone && <Badge variant="info" className="text-[10px]">Posttest {u.profile.posttestScore ?? 0}</Badge>}
                  </div>
                  <div className="hidden text-right md:block">
                    <div className="text-sm font-bold">{u.profile.totalXp} XP</div>
                    <div className="text-[11px] text-muted-foreground">Level {u.profile.level} · {u.simCount} simulasi</div>
                  </div>
                  <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                </Link>
                {/* Role management — hanya untuk user biasa */}
                {u.role !== "ADMIN" && (
                  <div className="shrink-0">
                    {u.role === "USER" ? (
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={changingRole === u.id}
                        onClick={() => void changeRole(u.id, "INSTRUCTOR")}
                        className="text-[10px] h-7 gap-1"
                      >
                        <GraduationCap className="h-3 w-3" /> Jadikan Instruktur
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={changingRole === u.id}
                        onClick={() => void changeRole(u.id, "USER")}
                        className="text-[10px] h-7 text-rose-600 border-rose-200 hover:bg-rose-50"
                      >
                        Cabut Instruktur
                      </Button>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}