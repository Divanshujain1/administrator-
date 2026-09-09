import React, { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './components/Toast';
import { Navbar } from './components/Navbar';
import { ChangePasswordModal } from './components/ChangePasswordModal';

import { SplashPage } from './pages/SplashPage';
import { LoginPage } from './pages/LoginPage';
import { SignupPage } from './pages/SignupPage';
import { AdminDashboard } from './pages/AdminDashboard';
import { UserDashboard } from './pages/UserDashboard';
import { OwnerDashboard } from './pages/OwnerDashboard';

const MainRouter = () => {
  const { user, isAuthenticated, loading } = useAuth();
  const [currentPage, setCurrentPage] = useState(null);
  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ color: 'var(--primary)', fontSize: '1.25rem', fontWeight: 600 }}>
          Loading Roxillar...
        </div>
      </div>
    );
  }

  const navigateTo = (page) => {
    setCurrentPage(page);
  };

  const renderContent = () => {
    if (isAuthenticated && user) {
      if (user.role === 'ADMIN') {
        return <AdminDashboard />;
      }
      if (user.role === 'STORE_OWNER') {
        return <OwnerDashboard />;
      }
      return <UserDashboard />;
    }

    if (currentPage === 'login') {
      return <LoginPage onNavigate={navigateTo} />;
    }
    if (currentPage === 'signup') {
      return <SignupPage onNavigate={navigateTo} />;
    }
    return <SplashPage onNavigate={navigateTo} />;
  };

  return (
    <div className="app-container">
      <Navbar
        onOpenPasswordModal={() => setIsPasswordModalOpen(true)}
        onNavigate={navigateTo}
      />

      <main className="main-content">
        {renderContent()}
      </main>

      <ChangePasswordModal
        isOpen={isPasswordModalOpen}
        onClose={() => setIsPasswordModalOpen(false)}
      />
    </div>
  );
};

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <MainRouter />
      </AuthProvider>
    </ToastProvider>
  );
}
