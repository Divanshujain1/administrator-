import React, { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './components/Toast';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { ChangePasswordModal } from './components/ChangePasswordModal';

import { SplashPage } from './pages/SplashPage';
import { LoginPage } from './pages/LoginPage';
import { SignupPage } from './pages/SignupPage';
import { HelpPage } from './pages/HelpPage';
import { AdminDashboard } from './pages/AdminDashboard';
import { UserDashboard } from './pages/UserDashboard';
import { OwnerDashboard } from './pages/OwnerDashboard';
import { FirebaseSyncModal } from './components/FirebaseSyncModal';

const MainRouter = () => {
  const { user, isAuthenticated, loading } = useAuth();
  const [currentPage, setCurrentPage] = useState(null);
  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);
  const [isFirebaseModalOpen, setIsFirebaseModalOpen] = useState(false);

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
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const getActivePage = () => {
    if (isAuthenticated && user) {
      if (currentPage === 'help') return 'help';
      return 'dashboard';
    }
    if (currentPage === 'login') return 'login';
    if (currentPage === 'signup') return 'signup';
    if (currentPage === 'help') return 'help';
    return 'splash';
  };

  const renderContent = () => {
    if (currentPage === 'help') {
      return <HelpPage onNavigate={navigateTo} />;
    }

    if (isAuthenticated && user) {
      if (user.role === 'ADMIN') {
        return <AdminDashboard onOpenFirebaseModal={() => setIsFirebaseModalOpen(true)} />;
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
        onOpenFirebaseModal={() => setIsFirebaseModalOpen(true)}
        onNavigate={navigateTo}
        currentPage={getActivePage()}
      />

      <main className="main-content">
        {renderContent()}
      </main>

      <Footer onNavigate={navigateTo} />

      <ChangePasswordModal
        isOpen={isPasswordModalOpen}
        onClose={() => setIsPasswordModalOpen(false)}
      />

      <FirebaseSyncModal
        isOpen={isFirebaseModalOpen}
        onClose={() => setIsFirebaseModalOpen(false)}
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
