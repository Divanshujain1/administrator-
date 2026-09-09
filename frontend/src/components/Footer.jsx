import React from 'react';
import { 
  Shield, 
  Database, 
  BookOpen, 
  Store, 
  Users, 
  CheckCircle2, 
  ArrowUpRight,
  Phone,
  Mail,
  Github,
  Code2,
  ExternalLink,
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
                <span className="footer-brand-tag">ENTERPRISE</span>
              </div>
            </div>
            <p className="footer-brand-desc">
              Full-Stack Store Rating & Discovery Platform engineered with strict relational schemas, role-based authorization (RBAC), multi-attribute query filtering, merchant review responses, and CSV report export.
            </p>
            <div className="footer-compliance-pills">
              <span className="compliance-pill">
                <Shield size={12} /> RBAC Protected
              </span>
              <span className="compliance-pill">
                <Database size={12} /> SQLite + Sequelize
              </span>
              <span className="compliance-pill">
                <Code2 size={12} color="#60a5fa" /> React + Vite + Node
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
                  Documentation & API Matrix
                </button>
              </li>
            </ul>
          </div>

          <div className="footer-col">
            <h4 className="footer-col-title">Core Capabilities</h4>
            <ul className="footer-links">
              <li>
                <span className="footer-role-item">
                  <strong>Admin Governance:</strong> Stores, users, and audit trail
                </span>
              </li>
              <li>
                <span className="footer-role-item">
                  <strong>Merchant Portal:</strong> Score velocity & review replies
                </span>
              </li>
              <li>
                <span className="footer-role-item">
                  <strong>Consumer Discovery:</strong> Search & authentic ratings
                </span>
              </li>
              <li>
                <span className="footer-role-item">
                  <strong>Reporting Suite:</strong> One-click CSV export engine
                </span>
              </li>
            </ul>
          </div>

          <div className="footer-col">
            <h4 className="footer-col-title">Developer & Contact</h4>
            <ul className="footer-links">
              <li>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#e2e8f0', fontWeight: 700, fontSize: '0.9rem', marginBottom: '0.2rem' }}>
                  <span>Divanshu Jain</span>
                  <span style={{ fontSize: '0.7rem', padding: '1px 6px', borderRadius: '4px', background: 'rgba(59, 130, 246, 0.2)', color: '#60a5fa' }}>
                    Author
                  </span>
                </div>
              </li>
              <li>
                <a 
                  href="tel:8905502534" 
                  className="footer-link-btn"
                  style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#94a3b8', textDecoration: 'none' }}
                >
                  <Phone size={14} color="#38bdf8" />
                  <span>+91 8905502534</span>
                </a>
              </li>
              <li>
                <a 
                  href="mailto:gokharudivanshu@gmail.com" 
                  className="footer-link-btn"
                  style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#94a3b8', textDecoration: 'none' }}
                >
                  <Mail size={14} color="#f59e0b" />
                  <span>gokharudivanshu@gmail.com</span>
                </a>
              </li>
              <li>
                <a 
                  href="https://github.com/Divanshujain1" 
                  target="_blank" 
                  rel="noopener noreferrer" 
                  className="footer-link-btn"
                  style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#94a3b8', textDecoration: 'none' }}
                >
                  <Github size={14} color="#a78bfa" />
                  <span>github.com/Divanshujain1</span>
                  <ExternalLink size={11} style={{ opacity: 0.6 }} />
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="footer-bottom">
          <div className="footer-bottom-left">
            <span>© 2025–2026 Divanshu Jain. All rights reserved.</span>
            <span className="footer-dot">•</span>
            <span>Assignment Assessment Edition</span>
          </div>

          <div className="footer-bottom-right">
            <div className="footer-status-pill">
              <span className="footer-status-dot"></span>
              <span>Backend & Database Active (Port 5000)</span>
            </div>
            <span className="footer-version-tag">v2.5.0</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
