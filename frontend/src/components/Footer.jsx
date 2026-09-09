import React from 'react';
import { 
  Shield, 
  Database, 
  BookOpen, 
  Store, 
  Users, 
  CheckCircle2, 
  ArrowUpRight,
  Flame,
  Terminal,
  Layers,
  HelpCircle,
  FileText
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
                <span className="footer-brand-title">Roxiler</span>
                <span className="footer-brand-tag">SYSTEMS</span>
              </div>
            </div>
            <p className="footer-brand-desc">
              Enterprise Store Reputation & Rating Governance Platform. Engineered with strict relational constraints, multi-attribute filtering, and real-time cloud data pipelines.
            </p>
            <div className="footer-compliance-pills">
              <span className="compliance-pill">
                <Shield size={12} /> RBAC Protected
              </span>
              <span className="compliance-pill">
                <Database size={12} /> SQLite + Postgres
              </span>
              <span className="compliance-pill">
                <Flame size={12} color="#f59e0b" /> Firebase Cloud
              </span>
            </div>
          </div>

          <div className="footer-col">
            <h4 className="footer-col-title">Platform Portals</h4>
            <ul className="footer-links">
              <li>
                <button onClick={() => onNavigate('splash')} className="footer-link-btn">
                  Overview & Landing
                </button>
              </li>
              <li>
                <button onClick={() => onNavigate('login')} className="footer-link-btn">
                  Evaluator Demo Sandbox
                </button>
              </li>
              <li>
                <button onClick={() => onNavigate('signup')} className="footer-link-btn">
                  Consumer Registration
                </button>
              </li>
              <li>
                <button onClick={() => onNavigate('help')} className="footer-link-btn">
                  Documentation & Knowledge Base
                </button>
              </li>
            </ul>
          </div>

          <div className="footer-col">
            <h4 className="footer-col-title">User Roles & Access</h4>
            <ul className="footer-links">
              <li>
                <span className="footer-role-item">
                  <strong>System Administrator:</strong> Full store & user governance
                </span>
              </li>
              <li>
                <span className="footer-role-item">
                  <strong>Store Owner:</strong> Analytics, reviews & customer audit
                </span>
              </li>
              <li>
                <span className="footer-role-item">
                  <strong>Normal User:</strong> Store discovery & 1–5 star ratings
                </span>
              </li>
              <li>
                <span className="footer-role-item">
                  <strong>Single Sign-On:</strong> Unified JWT authentication flow
                </span>
              </li>
            </ul>
          </div>

          <div className="footer-col">
            <h4 className="footer-col-title">Technical Specifications</h4>
            <ul className="footer-links">
              <li>
                <span className="footer-spec-item">
                  <CheckCircle2 size={13} color="#10b981" /> Composite Unique Key: <code>(userId, storeId)</code>
                </span>
              </li>
              <li>
                <span className="footer-spec-item">
                  <CheckCircle2 size={13} color="#10b981" /> Name Validation: 20 to 60 characters
                </span>
              </li>
              <li>
                <span className="footer-spec-item">
                  <CheckCircle2 size={13} color="#10b981" /> Password: 8–16 chars, 1 upper, 1 special
                </span>
              </li>
              <li>
                <span className="footer-spec-item">
                  <CheckCircle2 size={13} color="#10b981" /> Address Limit: Maximum 400 characters
                </span>
              </li>
              <li>
                <span className="footer-spec-item">
                  <CheckCircle2 size={13} color="#10b981" /> Rating Scale: Strict 1 to 5 integer check
                </span>
              </li>
            </ul>
          </div>
        </div>

        <div className="footer-bottom">
          <div className="footer-bottom-left">
            <span>© 2025–2026 Roxiler Systems Pvt Ltd. All rights reserved.</span>
            <span className="footer-dot">•</span>
            <span>Coding Challenge Assessment Edition</span>
          </div>

          <div className="footer-bottom-right">
            <div className="footer-status-pill">
              <span className="footer-status-dot"></span>
              <span>All Systems Operational (SQLite + Cloud Active)</span>
            </div>
            <span className="footer-version-tag">v2.5.0-enterprise</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
