import { useEffect } from 'react';
import { HashRouter, Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { maybeRemindWorkout, maybeSendWeeklyReport, useStore } from './store';
import { Logo, Toaster } from './components/ui';
import AppShell from './components/AppShell';
import PublicLayout from './pages/PublicLayout';
import Landing from './pages/Landing';
import Download from './pages/Download';
import Tools from './pages/Tools';
import { Sobre, Funcionalidades, PlanosPublico, Legal } from './pages/PublicPages';
import { Login, Register, Forgot } from './pages/Auth';
import Onboarding from './pages/Onboarding';
import Dashboard from './pages/Dashboard';
import Workouts from './pages/Workouts';
import WorkoutEditor from './pages/WorkoutEditor';
import WorkoutSession from './pages/WorkoutSession';
import CardioPage from './pages/Cardio';
import Library from './pages/Library';
import Discipline from './pages/Discipline';
import HistoryPage from './pages/History';
import Stats from './pages/Stats';
import Challenges from './pages/Challenges';
import Wellness from './pages/Wellness';
import Premium from './pages/Premium';
import Profile from './pages/Profile';
import Settings from './pages/Settings';
import Help from './pages/Help';

function Splash() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-bg">
      <Logo size={44} />
      <span className="text-xs tracking-[0.25em] text-muted">CARREGANDO</span>
    </div>
  );
}

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function RequireAuth() {
  const { ready, profile } = useStore();
  if (!ready) return <Splash />;
  if (!profile) return <Navigate to="/entrar" replace />;
  if (!profile.onboarded) return <Navigate to="/onboarding" replace />;
  return <Outlet />;
}

function OnboardingGuard() {
  const { ready, profile } = useStore();
  if (!ready) return <Splash />;
  if (!profile) return <Navigate to="/entrar" replace />;
  if (profile.onboarded) return <Navigate to="/app" replace />;
  return <Onboarding />;
}

function AuthGuard({ children }: { children: React.ReactNode }) {
  const { ready, profile } = useStore();
  if (!ready) return <Splash />;
  if (profile) return <Navigate to={profile.onboarded ? '/app' : '/onboarding'} replace />;
  return <>{children}</>;
}

export default function App() {
  useEffect(() => {
    const tick = () => {
      maybeRemindWorkout();
      maybeSendWeeklyReport();
    };
    tick();
    const t = window.setInterval(tick, 60_000);
    return () => window.clearInterval(t);
  }, []);

  return (
    <HashRouter>
      <ScrollToTop />
      <Toaster />
      <Routes>
        <Route element={<PublicLayout />}>
          <Route path="/" element={<Landing />} />
          <Route path="/funcionalidades" element={<Funcionalidades />} />
          <Route path="/baixar" element={<Download />} />
          <Route path="/planos" element={<PlanosPublico />} />
          <Route path="/sobre" element={<Sobre />} />
          <Route path="/termos" element={<Legal kind="termos" />} />
          <Route path="/privacidade" element={<Legal kind="privacidade" />} />
          <Route path="/cookies" element={<Legal kind="cookies" />} />
          <Route path="/ajuda" element={<Help publicMode />} />
        </Route>
        <Route
          path="/entrar"
          element={
            <AuthGuard>
              <Login />
            </AuthGuard>
          }
        />
        <Route
          path="/cadastro"
          element={
            <AuthGuard>
              <Register />
            </AuthGuard>
          }
        />
        <Route
          path="/recuperar"
          element={
            <AuthGuard>
              <Forgot />
            </AuthGuard>
          }
        />
        <Route path="/onboarding" element={<OnboardingGuard />} />
        <Route element={<RequireAuth />}>
          <Route path="/app" element={<AppShell />}>
            <Route index element={<Dashboard />} />
            <Route path="treinos" element={<Workouts />} />
            <Route path="treinos/novo" element={<WorkoutEditor />} />
            <Route path="treinos/:id/editar" element={<WorkoutEditor />} />
            <Route path="sessao/:workoutId" element={<WorkoutSession />} />
            <Route path="cardio" element={<CardioPage />} />
            <Route path="biblioteca" element={<Library />} />
            <Route path="disciplina" element={<Discipline />} />
            <Route path="historico" element={<HistoryPage />} />
            <Route path="estatisticas" element={<Stats />} />
            <Route path="desafios" element={<Challenges />} />
            <Route path="bem-estar" element={<Wellness />} />
            <Route path="ferramentas" element={<Tools />} />
            <Route path="premium" element={<Premium />} />
            <Route path="perfil" element={<Profile />} />
            <Route path="configuracoes" element={<Settings />} />
            <Route path="ajuda" element={<Help />} />
          </Route>
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </HashRouter>
  );
}
