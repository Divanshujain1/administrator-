import React from 'react';
import {
  Shield,
  Database,
  BookOpen,
  Store,
  Users,
  CheckCircle2,
  Star,
  BarChart3,
  Lock,
  Mail,
  Globe,
  Flame
} from 'lucide-react';

export const Footer = ({ onNavigate }) => {
  return (
    <footer className="enterprise-footer">
      <div className="footer-container">
        <div className="footer-grid">

          <div className="footer-brand-col">
            <div className="footer-brand-header">
              <div className="footer-brand-badge">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                  <path d="M12 2L2 7L12 12L22 7L12 2Z" fill="#ffffff" opacity="0.9" />
                  <path d="M2 17L12 22L22 17" stroke="#ffffff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                  <path d="M2 12L12 17L22 12" stroke="#ffffff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
              <div>
                <span className="footer-brand-title">Roxiller</span>
                <span className="footer-brand-tag">PLATFORM</span>
              </div>
            </div>
            <p className="footer-brand-desc">
              A full-stack Store Rating & Discovery Platform built with Node.js, React, SQLite, and Firebase. Users can browse registered stores, submit 1–5 star ratings, and manage their reviews. Store owners monitor their reputation. Administrators govern the entire ecosystem.
            </p>
            <div className="footer-compliance-pills">
              <span className="compliance-pill">
                <Shield size={12} /> RBAC Protected
              </span>
              <span className="compliance-pill">
                <Database size={12} /> SQLite + Firestore
              </span>
              <span className="compliance-pill">
                <Globe size={12} /> Google Auth
              </span>
            </div>
          </div>

          <div className="footer-col">
            <h4 className="footer-col-title">Key Features</h4>
            <ul className="footer-links">
              <li>
                <span className="footer-feature-item">
                  <Star size={13} color="#f59e0b" />
                  1–5 Star Rating Engine with UPSERT
                </span>
              </li>
              <li>
                <span className="footer-feature-item">
                  <Users size={13} color="#818cf8" />
                  3 Role Portals: Admin, Owner, User
                </span>
              </li>
              <li>
                <span className="footer-feature-item">
                  <BarChart3 size={13} color="#34d399" />
                  Rating Distribution Histogram
                </span>
              </li>
              <li>
                <span className="footer-feature-item">
                  <Lock size={13} color="#f472b6" />
                  Strict Credential Validation
                </span>
              </li>
              <li>
                <span className="footer-feature-item">
                  <Flame size={13} color="#f59e0b" />
                  Firebase Google Sign-In
                </span>
              </li>
              <li>
                <span className="footer-feature-item">
                  <Database size={13} color="#a78bfa" />
                  Real-time Cloud Sync (Firestore)
                </span>
              </li>
            </ul>
          </div>

          <div className="footer-col">
            <h4 className="footer-col-title">Quick Navigation</h4>
            <ul className="footer-links">
              <li>
                <button onClick={() => onNavigate('splash')} className="footer-link-btn">
                  ↗ Overview & Landing
                </button>
              </li>
              <li>
                <button onClick={() => onNavigate('login')} className="footer-link-btn">
                  ↗ Sign In to Portal
                </button>
              </li>
              <li>
                <button onClick={() => onNavigate('signup')} className="footer-link-btn">
                  ↗ Create Normal User Account
                </button>
              </li>
              <li>
                <button onClick={() => onNavigate('help')} className="footer-link-btn">
                  ↗ Documentation & Help Center
                </button>
              </li>
            </ul>

            <h4 className="footer-col-title" style={{ marginTop: '1.5rem' }}>Validation Rules</h4>
            <ul className="footer-links">
              <li>
                <span className="footer-spec-item">
                  <CheckCircle2 size={13} color="#10b981" /> Name: 20–60 characters
                </span>
              </li>
              <li>
                <span className="footer-spec-item">
                  <CheckCircle2 size={13} color="#10b981" /> Password: 8–16 chars, 1 upper, 1 special
                </span>
              </li>
              <li>
                <span className="footer-spec-item">
                  <CheckCircle2 size={13} color="#10b981" /> Address: Max 400 characters
                </span>
              </li>
              <li>
                <span className="footer-spec-item">
                  <CheckCircle2 size={13} color="#10b981" /> Rating: Integer 1–5 only
                </span>
              </li>
            </ul>
          </div>

          <div className="footer-col">
            <h4 className="footer-col-title">Contact & Support</h4>
            <div className="footer-contact-block">
              <p className="footer-contact-desc">
                Built for the Roxiler Systems Coding Challenge. For queries or evaluation feedback, reach out directly.
              </p>
              <a
                href="mailto:divanshujain1@gmail.com"
                className="footer-contact-email"
              >
                <Mail size={14} />
                divanshujain1@gmail.com
              </a>
              <div className="footer-contact-tech">
                <div className="footer-tech-row">
                  <span className="footer-tech-label">Frontend</span>
                  <span className="footer-tech-value">React 18 + Vite</span>
                </div>
                <div className="footer-tech-row">
                  <span className="footer-tech-label">Backend</span>
                  <span className="footer-tech-value">Node.js + Express</span>
                </div>
                <div className="footer-tech-row">
                  <span className="footer-tech-label">Database</span>
                  <span className="footer-tech-value">SQLite / PostgreSQL</span>
                </div>
                <div className="footer-tech-row">
                  <span className="footer-tech-label">Cloud</span>
                  <span className="footer-tech-value">Firebase Firestore</span>
                </div>
                <div className="footer-tech-row">
                  <span className="footer-tech-label">Auth</span>
                  <span className="footer-tech-value">JWT + Google OAuth</span>
                </div>
              </div>
            </div>
          </div>

        </div>

        <div className="footer-bottom">
          <div className="footer-bottom-left">
            <span>© 2025–2026 Roxiller Platform. Coding Challenge Assessment Edition.</span>
            <span className="footer-dot">•</span>
            <span>Built by Divanshu Jain</span>
          </div>

          <div className="footer-bottom-right">
            <div className="footer-status-pill">
              <span className="footer-status-dot"></span>
              <span>All Systems Operational</span>
            </div>
            <span className="footer-version-tag">v2.6.0-enterprise</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
