import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './components/Toast';
import ProtectedRoute from './components/ProtectedRoute';
import Layout from './components/Layout';

import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import DashboardPage from './pages/DashboardPage';
import MembresPage from './pages/MembresPage';
import ComptesPage from './pages/ComptesPage';
import GuichetPage from './pages/GuichetPage';
import OperationsPage from './pages/OperationsPage';
import PretsPage from './pages/PretsPage';
import AdhesionsPage from './pages/AdhesionsPage';
import UtilisateursPage from './pages/UtilisateursPage';
import CooperativeSettingsPage from './pages/CooperativeSettingsPage';

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
          <Routes>
            {/* Public routes (Visiteur) */}
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />

            {/* Authenticated routes */}
            <Route
              element={
                <ProtectedRoute>
                  <Layout />
                </ProtectedRoute>
              }
            >
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/operations" element={<OperationsPage />} />
              <Route path="/prets" element={<PretsPage />} />

              {/* Member personal account */}
              <Route
                path="/mon-compte"
                element={
                  <ProtectedRoute roles={['membre']}>
                    <ComptesPage memberOwn />
                  </ProtectedRoute>
                }
              />

              {/* Admin & Tresorier routes */}
              <Route
                path="/membres"
                element={
                  <ProtectedRoute roles={['administrateur', 'tresorier']}>
                    <MembresPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/comptes"
                element={
                  <ProtectedRoute roles={['administrateur', 'tresorier']}>
                    <ComptesPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/guichet"
                element={
                  <ProtectedRoute roles={['administrateur', 'tresorier']}>
                    <GuichetPage />
                  </ProtectedRoute>
                }
              />

              {/* Admin-only routes */}
              <Route
                path="/adhesions"
                element={
                  <ProtectedRoute roles={['administrateur']}>
                    <AdhesionsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/utilisateurs"
                element={
                  <ProtectedRoute roles={['administrateur']}>
                    <UtilisateursPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/cooperative"
                element={
                  <ProtectedRoute roles={['administrateur']}>
                    <CooperativeSettingsPage />
                  </ProtectedRoute>
                }
              />
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
