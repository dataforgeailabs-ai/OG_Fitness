import React, { useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { authService } from './services/authService';
import { LoginPage } from './pages/Login/LoginPage';
import { RegisterPage } from './pages/Registration/RegisterPage';
import { MemberApp } from './pages/MemberDashboard/MemberApp';
import { AdminApp } from './pages/AdminDashboard/AdminApp';
import { PwaInstallBanner } from './components/common/PwaInstallBanner';

export const App: React.FC = () => {
  const [, setTick] = useState(0);
  const session = authService.getStoredSession();

  return (
    <BrowserRouter>
      <PwaInstallBanner />
      <Routes>
        <Route path="/login" element={<LoginPage onAuthenticated={() => setTick(t => t + 1)} />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route
          path="/member/*"
          element={session?.role === 'MEMBER' ? <MemberApp /> : <Navigate to="/login" replace />}
        />
        <Route
          path="/admin/*"
          element={session?.role === 'ADMIN' ? <AdminApp /> : <Navigate to="/login" replace />}
        />
        <Route
          path="*"
          element={
            <Navigate
              to={session?.role === 'ADMIN' ? '/admin' : session?.role === 'MEMBER' ? '/member' : '/login'}
              replace
            />
          }
        />
      </Routes>
    </BrowserRouter>
  );
};

export default App;
