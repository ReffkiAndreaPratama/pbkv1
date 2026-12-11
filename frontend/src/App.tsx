import { useEffect } from "react";
import { BrowserRouter, Routes, Route, Navigate, useNavigate, useLocation } from "react-router-dom";
import { Toaster } from "sonner";
import { AuthProvider, useAuth } from "@/lib/auth";
import { flowTarget, flowBlockedStep } from "@/lib/flow";
import { AppShell } from "@/components/layout/app-shell";
import { LoginPage } from "@/pages/auth/login";
import { RegisterPage } from "@/pages/auth/register";
import { OnboardingPage } from "@/pages/onboarding";
import { LandingPage } from "@/pages/landing";
import { PathSelectionPage } from "@/pages/path-selection";
import { DashboardPage } from "@/pages/dashboard";
import { PracticePage } from "@/pages/practice";
import { EvaluationPage } from "@/pages/evaluation";
import { ExamPage } from "@/pages/exam";
import { ProfilePage } from "@/pages/profile";
import { AdaptivePage } from "@/pages/adaptive";
import { AiTutorPage } from "@/pages/ai-tutor";
import { RepairIndexPage } from "@/pages/repair/index";
import { RepairPlayPage } from "@/pages/repair/play";
import { MaterialsPage } from "@/pages/materials/index";
import { MaterialDetailPage } from "@/pages/materials/detail";
import { PretestPage } from "@/pages/quiz/pretest";
import { PosttestPage } from "@/pages/quiz/posttest";
import { AdaptiveQuizPage } from "@/pages/quiz/adaptive";
import { ProgressPage } from "@/pages/progress";
import { AchievementsPage } from "@/pages/achievements";
import { LeaderboardPage } from "@/pages/leaderboard";
import { AdminDashboardPage } from "@/pages/admin/dashboard";
import { AdminUsersPage } from "@/pages/admin/users";
import { AdminUserDetailPage } from "@/pages/admin/user-detail";
import { AdminCasesPage } from "@/pages/admin/cases";
import { AdminQuestionsPage } from "@/pages/admin/questions";
import { AdminMaterialsPage } from "@/pages/admin/materials";
import { AdminSkillsPage } from "@/pages/admin/skills";
import { AdminProgressPage } from "@/pages/admin/progress";
import { InstructorDashboardPage } from "@/pages/instructor/dashboard";
import { InstructorMaterialsPage } from "@/pages/instructor/materials";
import { InstructorQuestionsPage } from "@/pages/instructor/questions";
import { InstructorRepairJobsPage } from "@/pages/instructor/repair-jobs";
import { InstructorRepairComponentsPage } from "@/pages/instructor/repair-components";
import { AdminSkillsManagePage } from "@/pages/admin/skills-manage";
import { NotFoundPage } from "@/pages/not-found";

function RequireAuth({ children }: { children: React.ReactNode }) {
  const { user, hydrated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const onUnauthorized = () => navigate("/login", { state: { from: location.pathname } });
    window.addEventListener("techdiagnose:unauthorized", onUnauthorized);
    return () => window.removeEventListener("techdiagnose:unauthorized", onUnauthorized);
  }, [navigate, location.pathname]);

  if (!hydrated) return null;
  if (!user) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

function RequireRole({ role, children }: { role: "ADMIN" | "INSTRUCTOR"; children: React.ReactNode }) {
  const { user } = useAuth();
  if (role === "ADMIN" && user?.role !== "ADMIN") return <Navigate to="/dashboard" replace />;
  if (role === "INSTRUCTOR" && user?.role !== "ADMIN" && user?.role !== "INSTRUCTOR") return <Navigate to="/dashboard" replace />;
  return <>{children}</>;
}

function RequireFlow({ children }: { children: React.ReactNode }) {
  const { user, hydrated } = useAuth();
  const location = useLocation();
  if (!hydrated) return null;
  if (!user) return <Navigate to="/login" replace />;
  const step = flowBlockedStep(user);
  if (step && location.pathname !== step) return <Navigate to={step} replace />;
  return <>{children}</>;
}

function LandingRoute() {
  const { user, hydrated } = useAuth();
  if (!hydrated) return null;
  if (!user) return <LandingPage />;
  return <Navigate to={flowTarget(user)} replace />;
}

function AnonymousOnly({ children }: { children: React.ReactNode }) {
  const { user, hydrated } = useAuth();
  if (!hydrated) return null;
  if (user) return <Navigate to={flowTarget(user)} replace />;
  return <>{children}</>;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Toaster position="top-center" richColors />
        <Routes>
          <Route path="/" element={<LandingRoute />} />
          <Route path="/login" element={<AnonymousOnly><LoginPage /></AnonymousOnly>} />
          <Route path="/register" element={<AnonymousOnly><RegisterPage /></AnonymousOnly>} />
          <Route path="/onboarding" element={<RequireAuth><OnboardingPage /></RequireAuth>} />
          <Route path="/path" element={<RequireAuth><PathSelectionPage /></RequireAuth>} />
          <Route
            element={
              <RequireAuth>
                <RequireFlow>
                  <AppShell />
                </RequireFlow>
              </RequireAuth>
            }
          >
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/practice" element={<PracticePage />} />
            <Route path="/exam" element={<ExamPage />} />
            <Route path="/evaluation" element={<EvaluationPage />} />
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="/adaptive" element={<AdaptivePage />} />
            <Route path="/ai" element={<AiTutorPage />} />
            <Route path="/repair" element={<RepairIndexPage />} />
            <Route path="/repair/:attemptId" element={<RepairPlayPage />} />
            {/* Legacy: redirect simulasi kasus lama ke bengkel */}
            <Route path="/cases" element={<Navigate to="/repair" replace />} />
            <Route path="/cases/:id" element={<Navigate to="/repair" replace />} />
            <Route path="/simulation/:attemptId" element={<Navigate to="/repair" replace />} />
            <Route path="/materials" element={<MaterialsPage />} />
            <Route path="/materials/:id" element={<MaterialDetailPage />} />
            <Route path="/quiz/pretest" element={<PretestPage />} />
            <Route path="/quiz/posttest" element={<PosttestPage />} />
            <Route path="/quiz/adaptive" element={<AdaptiveQuizPage />} />
            <Route path="/progress" element={<ProgressPage />} />
            <Route path="/achievements" element={<AchievementsPage />} />
            <Route path="/leaderboard" element={<LeaderboardPage />} />
            <Route path="/admin" element={<RequireRole role="ADMIN"><AdminDashboardPage /></RequireRole>} />
            <Route path="/admin/users" element={<RequireRole role="ADMIN"><AdminUsersPage /></RequireRole>} />
            <Route path="/admin/users/:id" element={<RequireRole role="ADMIN"><AdminUserDetailPage /></RequireRole>} />
            <Route path="/admin/cases" element={<RequireRole role="ADMIN"><AdminCasesPage /></RequireRole>} />
            <Route path="/admin/questions" element={<RequireRole role="ADMIN"><AdminQuestionsPage /></RequireRole>} />
            <Route path="/admin/materials" element={<RequireRole role="ADMIN"><AdminMaterialsPage /></RequireRole>} />
            <Route path="/admin/skills" element={<RequireRole role="ADMIN"><AdminSkillsPage /></RequireRole>} />
            <Route path="/admin/skills-manage" element={<RequireRole role="ADMIN"><AdminSkillsManagePage /></RequireRole>} />
            <Route path="/admin/progress" element={<RequireRole role="ADMIN"><AdminProgressPage /></RequireRole>} />
            {/* Instructor panel */}
            <Route path="/instructor" element={<RequireRole role="INSTRUCTOR"><InstructorDashboardPage /></RequireRole>} />
            <Route path="/instructor/materials" element={<RequireRole role="INSTRUCTOR"><InstructorMaterialsPage /></RequireRole>} />
            <Route path="/instructor/questions" element={<RequireRole role="INSTRUCTOR"><InstructorQuestionsPage /></RequireRole>} />
            <Route path="/instructor/repair-jobs" element={<RequireRole role="INSTRUCTOR"><InstructorRepairJobsPage /></RequireRole>} />
            <Route path="/instructor/repair-jobs/:jobId/components" element={<RequireRole role="INSTRUCTOR"><InstructorRepairComponentsPage /></RequireRole>} />
          </Route>
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
