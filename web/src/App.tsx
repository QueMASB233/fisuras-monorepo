import type { ReactNode } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { LaunchScreen } from './components/ui/Logo';
import { useSession } from './hooks/useSession';
import { AccountPage } from './pages/AccountPage';
import { AuthorityDashboard } from './pages/AuthorityDashboard';
import { AuthorityLogin } from './pages/AuthorityLogin';
import { LandingPage } from './pages/LandingPage';
import { MapPage } from './pages/MapPage';
import { MyReportsPage } from './pages/MyReportsPage';
import { ReportPage } from './pages/ReportPage';
import { WelcomePage } from './pages/WelcomePage';

const OPEN = new Set(['/inicio', '/bienvenida', '/cuenta', '/autoridad/login']);

function Gate({ children }: { children: ReactNode }) {
  const { session, loading } = useSession();
  const location = useLocation();
  if (loading) return <LaunchScreen />;
  if (!session && !OPEN.has(location.pathname)) return <Navigate to="/inicio" replace />;
  return children;
}

export default function App() {
  return (
    <Gate>
      <Routes>
        <Route path="/inicio" element={<LandingPage />} />
        <Route path="/bienvenida" element={<WelcomePage />} />
        <Route path="/cuenta" element={<AccountPage />} />
        <Route path="/autoridad/login" element={<AuthorityLogin />} />
        <Route path="/" element={<MapPage />} />
        <Route path="/reportar" element={<ReportPage />} />
        <Route path="/mis-reportes" element={<MyReportsPage />} />
        <Route path="/autoridad" element={<AuthorityDashboard />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Gate>
  );
}
