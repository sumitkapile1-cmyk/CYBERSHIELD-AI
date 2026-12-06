import { Suspense, lazy } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { Shield } from 'lucide-react';
import { AuthProvider } from './hooks/useAuth';
import { ProtectedRoute } from './components/ProtectedRoute';
import { CyberTransitionProvider } from './components/CyberTransition';
import { CyberScrollHUD } from './components/CyberScrollHUD';
import { LandingPage } from './pages/LandingPage';

const AuthPage = lazy(() => import('./pages/AuthPage').then((m) => ({ default: m.AuthPage })));
const DashboardPage = lazy(() => import('./pages/DashboardPage').then((m) => ({ default: m.DashboardPage })));
const ScamDetectorPage = lazy(() => import('./pages/ScamDetectorPage').then((m) => ({ default: m.ScamDetectorPage })));
const UrlScannerPage = lazy(() => import('./pages/UrlScannerPage').then((m) => ({ default: m.UrlScannerPage })));
const PhishingDetectorPage = lazy(() => import('./pages/PhishingDetectorPage').then((m) => ({ default: m.PhishingDetectorPage })));
const PasswordCheckerPage = lazy(() => import('./pages/PasswordCheckerPage').then((m) => ({ default: m.PasswordCheckerPage })));
const AssistantPage = lazy(() => import('./pages/AssistantPage').then((m) => ({ default: m.AssistantPage })));
const ScanHistoryPage = lazy(() => import('./pages/ScanHistoryPage').then((m) => ({ default: m.ScanHistoryPage })));
const AwarenessPage = lazy(() => import('./pages/AwarenessPage').then((m) => ({ default: m.AwarenessPage })));
const QuizPage = lazy(() => import('./pages/QuizPage').then((m) => ({ default: m.QuizPage })));
const ProfilePage = lazy(() => import('./pages/ProfilePage').then((m) => ({ default: m.ProfilePage })));
const AdminDashboardPage = lazy(() => import('./pages/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage })));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage').then((m) => ({ default: m.NotFoundPage })));

function RouteFallback() {
  return (
    <div className="min-h-screen bg-[#02050d] flex items-center justify-center">
      <div className="flex flex-col items-center gap-3 text-cyan-400">
        <Shield className="w-10 h-10 animate-pulse" />
        <span className="font-mono-cyber text-xs tracking-widest uppercase text-cyan-300/80">
          Loading CYBERSHIELD module...
        </span>
      </div>
    </div>
  );
}

function AppRoutes() {
  const location = useLocation();
  return (
    <Suspense fallback={<RouteFallback />}>
      <Routes location={location}>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<AuthPage initialMode="login" />} />
        <Route path="/register" element={<AuthPage initialMode="register" />} />

        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <DashboardPage />
            </ProtectedRoute>
          }
        />
        <Route path="/scam-detector" element={<ScamDetectorPage />} />
        <Route path="/url-scanner" element={<UrlScannerPage />} />
        <Route path="/phishing-detector" element={<PhishingDetectorPage />} />
        <Route path="/password-checker" element={<PasswordCheckerPage />} />
        <Route path="/assistant" element={<AssistantPage />} />
        <Route
          path="/history"
          element={
            <ProtectedRoute>
              <ScanHistoryPage />
            </ProtectedRoute>
          }
        />
        <Route path="/awareness" element={<AwarenessPage />} />
        <Route path="/quiz" element={<QuizPage />} />
        <Route
          path="/profile"
          element={
            <ProtectedRoute>
              <ProfilePage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin"
          element={
            <ProtectedRoute requireAdmin>
              <AdminDashboardPage />
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <CyberScrollHUD />
        <CyberTransitionProvider>
          <AppRoutes />
        </CyberTransitionProvider>
      </BrowserRouter>
    </AuthProvider>
  );
}
