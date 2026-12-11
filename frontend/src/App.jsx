import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import LandingAuthPage from './pages/LandingAuthPage';
import PublicScanPage from './pages/PublicScanPage';
import GuardianDashboard from './pages/GuardianDashboard';

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#effaf3] text-sm text-[#15803d] font-medium">
        Loading HYTAG...
      </div>
    );
  }
  if (!user) return <Navigate to="/" replace />;
  return children;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingAuthPage />} />
          <Route path="/scan/:token" element={<PublicScanPage />} />
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <GuardianDashboard />
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
