import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './hooks/useAuth';
import { ProtectedRoute } from './components/ProtectedRoute';
import { LandingPage } from './pages/LandingPage';
import { AuthPage } from './pages/AuthPage';
import { DashboardPage } from './pages/DashboardPage';
import { ScamDetectorPage } from './pages/ScamDetectorPage';
import { UrlScannerPage } from './pages/UrlScannerPage';
import { PhishingDetectorPage } from './pages/PhishingDetectorPage';
import { PasswordCheckerPage } from './pages/PasswordCheckerPage';
import { AssistantPage } from './pages/AssistantPage';
import { ScanHistoryPage } from './pages/ScanHistoryPage';
import { AwarenessPage } from './pages/AwarenessPage';
import { QuizPage } from './pages/QuizPage';
import { ProfilePage } from './pages/ProfilePage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { NotFoundPage } from './pages/NotFoundPage';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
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
      </BrowserRouter>
    </AuthProvider>
  );
}
