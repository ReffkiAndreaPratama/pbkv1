import {
  LayoutDashboard,
  BookOpenText,
  ListChecks,
  Target,
  UserRound,
  Sparkles,
  ShieldCheck,
  Users,
  Wrench,
  Database,
  Layers,
  Activity,
  Trophy,
  Medal,
  GraduationCap,
  ClipboardCheck,
  Bot,
  Cpu,
  Settings2,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  title: string;
  path: string;
  icon: LucideIcon;
  end?: boolean;
}

export const navItems: NavItem[] = [
  { title: "Dashboard",    path: "/dashboard",      icon: LayoutDashboard, end: true },
  { title: "Materi",       path: "/materials",      icon: BookOpenText },
  { title: "Latihan",      path: "/practice",       icon: ListChecks },
  { title: "Simulasi",     path: "/repair",         icon: Wrench },
  { title: "AI Tutor",     path: "/ai",             icon: Bot },
  { title: "Posttest",     path: "/quiz/posttest",  icon: ClipboardCheck },
  { title: "Ujian",        path: "/exam",           icon: GraduationCap },
  { title: "Rapor",        path: "/evaluation",     icon: Target },
  { title: "Progres",      path: "/progress",       icon: Activity },
  { title: "Pencapaian",   path: "/achievements",   icon: Trophy },
  { title: "Peringkat",    path: "/leaderboard",    icon: Medal },
  { title: "Profil",       path: "/profile",        icon: UserRound },
];

export const bottomNav: NavItem[] = [
  { title: "Dashboard", path: "/dashboard", icon: LayoutDashboard, end: true },
  { title: "Materi",     path: "/materials", icon: BookOpenText },
  { title: "Simulasi",   path: "/repair",    icon: Wrench },
  { title: "AI Tutor",   path: "/ai",        icon: Bot },
  { title: "Profil",     path: "/profile",   icon: UserRound },
];

export const adminNavItems: NavItem[] = [
  { title: "Ringkasan",      path: "/admin",               icon: LayoutDashboard, end: true },
  { title: "Pengguna",       path: "/admin/users",          icon: Users },
  { title: "Kelola Skill",   path: "/admin/skills-manage",  icon: Settings2 },
  { title: "Statistik Skill",path: "/admin/skills",         icon: Layers },
  { title: "Kasus",          path: "/admin/cases",          icon: Wrench },
  { title: "Soal Kuis",      path: "/admin/questions",      icon: ListChecks },
  { title: "Materi",         path: "/admin/materials",      icon: Database },
  { title: "Monitor Progres",path: "/admin/progress",       icon: Activity },
];

export const instructorNavItems: NavItem[] = [
  { title: "Dashboard",  path: "/instructor",                icon: LayoutDashboard, end: true },
  { title: "Materi",     path: "/instructor/materials",      icon: BookOpenText },
  { title: "Soal Kuis",  path: "/instructor/questions",      icon: ListChecks },
  { title: "Simulasi",   path: "/instructor/repair-jobs",    icon: Wrench },
];

export const adminIcon = ShieldCheck;
export const aiIcon = Sparkles;