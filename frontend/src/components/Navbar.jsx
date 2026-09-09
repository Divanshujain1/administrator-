import React, { useState, useRef, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  LogOut,
  KeyRound,
  ShieldCheck,
  Store,
  User,
  Search,
  ChevronDown,
  Flame,
  HelpCircle,
  LayoutGrid,
  Home,
  BookOpen,
  X
} from 'lucide-react';

export const Navbar = ({ onOpenPasswordModal, onOpenFirebaseModal, onNavigate, currentPage }) => {
  const { user, isAuthenticated, logout } = useAuth();
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [appSwitcherOpen, setAppSwitcherOpen] = useState(false);
  const userMenuRef = useRef(null);
  const appSwitcherRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) {
        setUserMenuOpen(false);
      }
      if (appSwitcherRef.current && !appSwitcherRef.current.contains(e.target)) {
        setAppSwitcherOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        setSearchOpen(prev => !prev);
      }
      if (e.key === 'Escape') {
        setSearchOpen(false);
        setUserMenuOpen(false);
        setAppSwitcherOpen(false);
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []);

  const getRoleLabel = (role) => {
    switch (role) {
      case 'ADMIN': return 'System Administrator';
      case 'STORE_OWNER': return 'Store Owner';
      default: return 'Normal User';
    }
  };

  const getRoleColor = (role) => {
    switch (role) {
      case 'ADMIN': return { bg: '#ffe4e6', color: '#be123c', border: '#fecdd3' };
      case 'STORE_OWNER': return { bg: '#fef3c7', color: '#b45309', border: '#fde68a' };
      default: return { bg: '#dee0ff', color: '#010ED0', border: '#c7d2fe' };
    }
  };

  const navLinks = isAuthenticated
    ? [
        { key: 'dashboard', label: 'Dashboard', icon: Home },
        { key: 'help', label: 'Help Center', icon: HelpCircle }
      ]
    : [
        { key: 'splash', label: 'Overview', icon: Home },
        { key: 'help', label: 'Help Center', icon: HelpCircle }
      ];

  const appSwitcherItems = [
    { label: 'Store Directory', desc: 'Browse & rate stores', icon: Store, action: () => onNavigate(isAuthenticated ? 'dashboard' : 'splash') },
    { label: 'Help Center', desc: 'Documentation & guides', icon: BookOpen, action: () => onNavigate('help') },
    { label: 'Firebase Console', desc: 'Cloud sync status', icon: Flame, action: onOpenFirebaseModal }
  ];

  const roleStyle = user ? getRoleColor(user.role) : {};

  return (
    <header className="atlassian-navbar">
      <div className="atl-nav-inner">
        <div className="atl-nav-left">
          <div className="atl-app-switcher-wrap" ref={appSwitcherRef}>
            <button
              className="atl-icon-btn atl-app-switcher-btn"
              onClick={() => setAppSwitcherOpen(!appSwitcherOpen)}
              title="Switch application"
            >
              <LayoutGrid size={18} />
            </button>
            {appSwitcherOpen && (
              <div className="atl-dropdown atl-app-dropdown">
                <div className="atl-dropdown-header">Switch to</div>
                {appSwitcherItems.map((item) => (
                  <button
                    key={item.label}
                    className="atl-dropdown-item"
                    onClick={() => { item.action(); setAppSwitcherOpen(false); }}
                  >
                    <div className="atl-dropdown-item-icon">
                      <item.icon size={16} />
                    </div>
                    <div>
                      <div className="atl-dropdown-item-title">{item.label}</div>
                      <div className="atl-dropdown-item-desc">{item.desc}</div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div
            className="atl-brand"
            onClick={() => onNavigate && onNavigate(isAuthenticated ? 'dashboard' : 'splash')}
          >
            <div className="atl-brand-mark">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                <path d="M12 2L2 7L12 12L22 7L12 2Z" fill="#ffffff" opacity="0.9" />
                <path d="M2 17L12 22L22 17" stroke="#ffffff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M2 12L12 17L22 12" stroke="#ffffff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
            <span className="atl-brand-name">Roxiler</span>
          </div>

          <nav className="atl-nav-tabs">
            {navLinks.map((link) => (
              <button
                key={link.key}
                className={`atl-nav-tab ${currentPage === link.key ? 'active' : ''}`}
                onClick={() => onNavigate(link.key)}
              >
                {link.label}
              </button>
            ))}
            {!isAuthenticated && (
              <button
                className={`atl-nav-tab ${currentPage === 'login' ? 'active' : ''}`}
                onClick={() => onNavigate('login')}
              >
                Evaluator Demo
              </button>
            )}
          </nav>
        </div>

        <div className="atl-nav-right">
          <button
            className="atl-search-trigger"
            onClick={() => setSearchOpen(true)}
          >
            <Search size={14} />
            <span className="atl-search-placeholder">Search</span>
            <kbd className="atl-kbd">Ctrl+K</kbd>
          </button>

          <div className="atl-status-chip" onClick={onOpenFirebaseModal} title="Firebase Cloud Sync">
            <span className="atl-status-dot"></span>
            <Flame size={13} color="#f59e0b" />
          </div>

          {isAuthenticated && user ? (
            <div className="atl-user-area" ref={userMenuRef}>
              <button
                className="atl-avatar-btn"
                onClick={() => setUserMenuOpen(!userMenuOpen)}
              >
                <div className="atl-avatar">
                  {user.name ? user.name.charAt(0).toUpperCase() : 'U'}
                </div>
                <ChevronDown size={14} className={`atl-chevron ${userMenuOpen ? 'rotated' : ''}`} />
              </button>

              {userMenuOpen && (
                <div className="atl-dropdown atl-user-dropdown">
                  <div className="atl-user-info-section">
                    <div className="atl-user-info-avatar">
                      {user.name ? user.name.charAt(0).toUpperCase() : 'U'}
                    </div>
                    <div className="atl-user-info-details">
                      <div className="atl-user-info-name">{user.name}</div>
                      <div className="atl-user-info-email">{user.email}</div>
                      <span
                        className="atl-role-tag"
                        style={{ background: roleStyle.bg, color: roleStyle.color, border: `1px solid ${roleStyle.border}` }}
                      >
                        {getRoleLabel(user.role)}
                      </span>
                    </div>
                  </div>
                  <div className="atl-dropdown-divider"></div>
                  <button className="atl-dropdown-action" onClick={() => { onOpenPasswordModal(); setUserMenuOpen(false); }}>
                    <KeyRound size={15} />
                    <span>Change Password</span>
                  </button>
                  <button className="atl-dropdown-action" onClick={() => { onNavigate('help'); setUserMenuOpen(false); }}>
                    <HelpCircle size={15} />
                    <span>Help Center</span>
                  </button>
                  <div className="atl-dropdown-divider"></div>
                  <button className="atl-dropdown-action atl-logout-action" onClick={logout}>
                    <LogOut size={15} />
                    <span>Sign Out</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="atl-auth-btns">
              <button
                onClick={() => onNavigate('login')}
                className="atl-btn-text"
              >
                Sign In
              </button>
              <button
                onClick={() => onNavigate('signup')}
                className="atl-btn-filled"
              >
                Get Started
              </button>
            </div>
          )}
        </div>
      </div>

      {searchOpen && (
        <div className="atl-search-overlay" onClick={() => setSearchOpen(false)}>
          <div className="atl-search-modal" onClick={(e) => e.stopPropagation()}>
            <div className="atl-search-input-wrap">
              <Search size={18} className="atl-search-icon" />
              <input
                type="text"
                placeholder="Search documentation, features, roles..."
                className="atl-search-input"
                autoFocus
              />
              <button className="atl-search-close" onClick={() => setSearchOpen(false)}>
                <X size={16} />
              </button>
            </div>
            <div className="atl-search-hints">
              <div className="atl-search-hint-title">Quick Navigation</div>
              <button className="atl-search-hint-item" onClick={() => { onNavigate('help'); setSearchOpen(false); }}>
                <BookOpen size={14} />
                <span>Help Center & Documentation</span>
              </button>
              <button className="atl-search-hint-item" onClick={() => { onNavigate(isAuthenticated ? 'dashboard' : 'splash'); setSearchOpen(false); }}>
                <Home size={14} />
                <span>{isAuthenticated ? 'Dashboard' : 'Overview'}</span>
              </button>
              <button className="atl-search-hint-item" onClick={() => { onOpenFirebaseModal(); setSearchOpen(false); }}>
                <Flame size={14} />
                <span>Firebase Cloud Status</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </header>
  );
};
