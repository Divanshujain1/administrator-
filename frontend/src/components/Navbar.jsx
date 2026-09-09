import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  LogOut,
  KeyRound,
  ShieldCheck,
  Store,
  User,
  ArrowRight,
  Layers,
  Sparkles,
  ChevronDown
} from 'lucide-react';

export const Navbar = ({ onOpenPasswordModal, onNavigate }) => {
  const { user, isAuthenticated, logout } = useAuth();
  const [userMenuOpen, setUserMenuOpen] = useState(false);

  const getRoleBadge = (role) => {
    switch (role) {
      case 'ADMIN':
        return (
          <span className="role-badge admin">
            <ShieldCheck size={13} /> Administrator
          </span>
        );
      case 'STORE_OWNER':
        return (
          <span className="role-badge owner">
            <Store size={13} /> Store Owner
          </span>
        );
      default:
        return (
          <span className="role-badge user">
            <User size={13} /> Normal User
          </span>
        );
    }
  };

  const getPortalLabel = (role) => {
    switch (role) {
      case 'ADMIN':
        return 'Administration Console';
      case 'STORE_OWNER':
        return 'Merchant Intelligence Hub';
      default:
        return 'Store Directory & Reviews';
    }
  };

  return (
    <header className="navbar">
      <div className="navbar-container">
        <div
          className="navbar-brand"
          onClick={() => onNavigate && onNavigate(isAuthenticated ? 'dashboard' : 'splash')}
        >
          <div className="brand-badge">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
              <path
                d="M12 2L2 7L12 12L22 7L12 2Z"
                fill="#ffffff"
                opacity="0.9"
              />
              <path
                d="M2 17L12 22L22 17"
                stroke="#ffffff"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M2 12L12 17L22 12"
                stroke="#ffffff"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>

          <div className="brand-text-col">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <span className="brand-title">Roxiler</span>
              <span className="brand-corp-tag">SYSTEMS</span>
            </div>
            <span className="brand-tagline">Enterprise Store Platform</span>
          </div>
        </div>

        {isAuthenticated && user && (
          <div className="nav-center-pill">
            <span className="status-indicator-dot"></span>
            <span className="nav-center-title">{getPortalLabel(user.role)}</span>
          </div>
        )}

        {!isAuthenticated && (
          <nav className="nav-center-links">
            <button
              onClick={() => onNavigate('splash')}
              className="nav-link-btn"
            >
              Overview
            </button>
            <button
              onClick={() => onNavigate('login')}
              className="nav-link-btn"
            >
              Evaluator Demo
            </button>
            <button
              onClick={() => onNavigate('signup')}
              className="nav-link-btn"
            >
              User Portal
            </button>
          </nav>
        )}

        <div className="nav-actions">
          {isAuthenticated && user ? (
            <div className="user-profile-section">
              <div className="user-profile-chip">
                <div className="user-avatar-circle">
                  {user.name ? user.name.charAt(0).toUpperCase() : 'U'}
                </div>
                <div className="user-info-text">
                  <span className="user-display-name">{user.name}</span>
                  <div className="user-sub-badge">
                    {getRoleBadge(user.role)}
                  </div>
                </div>
              </div>

              <div className="user-action-buttons">
                <button
                  onClick={onOpenPasswordModal}
                  className="btn btn-secondary btn-sm"
                  title="Update Account Password"
                >
                  <KeyRound size={14} />
                  <span className="hide-mobile">Password</span>
                </button>

                <button
                  onClick={logout}
                  className="btn btn-danger btn-sm"
                  title="Sign Out"
                >
                  <LogOut size={14} />
                  <span className="hide-mobile">Logout</span>
                </button>
              </div>
            </div>
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <button
                onClick={() => onNavigate('login')}
                className="btn btn-outline btn-sm"
              >
                Sign In
              </button>
              <button
                onClick={() => onNavigate('signup')}
                className="btn btn-primary btn-sm"
              >
                Get Started
                <ArrowRight size={14} />
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
