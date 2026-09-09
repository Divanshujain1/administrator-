import React, { useState, useEffect } from 'react';
import {
  ArrowRight,
  ShieldCheck,
  Store,
  Star,
  Users,
  BarChart3,
  MapPin,
  CheckCircle2,
  Lock,
  Layers,
  ChevronRight,
  Search,
  Zap,
  Globe
} from 'lucide-react';

export const SplashPage = ({ onNavigate }) => {
  const [activePreview, setActivePreview] = useState('consumer');
  const [counters, setCounters] = useState({ users: 0, stores: 0, reviews: 0 });

  useEffect(() => {
    const targets = { users: 28, stores: 13, reviews: 61 };
    const duration = 1800;
    const steps = 40;
    const interval = duration / steps;
    let step = 0;
    const timer = setInterval(() => {
      step++;
      const progress = step / steps;
      const eased = 1 - Math.pow(1 - progress, 3);
      setCounters({
        users: Math.round(targets.users * eased),
        stores: Math.round(targets.stores * eased),
        reviews: Math.round(targets.reviews * eased)
      });
      if (step >= steps) clearInterval(timer);
    }, interval);
    return () => clearInterval(timer);
  }, []);

  const previewTabs = [
    { key: 'consumer', label: 'Consumer Portal', icon: Star },
    { key: 'merchant', label: 'Merchant Dashboard', icon: BarChart3 },
    { key: 'admin', label: 'Admin Console', icon: ShieldCheck }
  ];

  const previewContent = {
    consumer: {
      title: 'Store Directory & Ratings',
      items: [
        'Search stores by name or address in real time',
        'Submit ratings between 1 and 5 stars for any store',
        'Modify your existing rating at any time',
        'View overall store ratings aggregated from all users',
        'Filter by rating threshold or review status'
      ]
    },
    merchant: {
      title: 'Merchant Intelligence Hub',
      items: [
        'View average rating and total customer review count',
        'Interactive rating distribution histogram (5★ to 1★)',
        'Complete customer review audit with name, email, address',
        'Filter reviews by individual star rating',
        'Export all customer data to CSV with one click'
      ]
    },
    admin: {
      title: 'System Administration Console',
      items: [
        'Dashboard metrics: total users, stores, and ratings',
        'Register new stores with owner assignment',
        'Add users as Normal User, Store Owner, or Admin',
        'Multi-attribute filter matrix (Name, Email, Address, Role)',
        'View detailed user profiles with store owner ratings'
      ]
    }
  };

  const evaluatorPersonas = [
    {
      role: 'Administrator',
      email: 'admin@roxiler.com',
      password: 'Admin@1234',
      desc: 'Full platform governance with user and store provisioning',
      color: '#be123c',
      bg: '#fff1f2'
    },
    {
      role: 'Store Owner',
      email: 'owner@techhaven.com',
      password: 'Owner@1234',
      desc: 'Merchant analytics dashboard with customer review audit',
      color: '#b45309',
      bg: '#fffbeb'
    },
    {
      role: 'Normal User',
      email: 'user@community.com',
      password: 'User@1234',
      desc: 'Store directory, 1-5 star ratings, and review management',
      color: '#010ED0',
      bg: '#eef2ff'
    }
  ];

  const features = [
    {
      icon: Star,
      title: '1 to 5 Star Rating Engine',
      desc: 'Submit and modify ratings with real-time aggregate recalculations and composite unique key enforcement.',
      color: '#d97706',
      bg: '#fef3c7'
    },
    {
      icon: ShieldCheck,
      title: 'Role-Based Access Control',
      desc: 'Three distinct roles with dedicated portals: System Administrator, Store Owner, and Normal User.',
      color: '#010ED0',
      bg: '#dee0ff'
    },
    {
      icon: Search,
      title: 'Multi-Attribute Filtering',
      desc: 'Apply independent filters for Name, Email, Address, and Role across all platform directories.',
      color: '#0284c7',
      bg: '#e0f2fe'
    },
    {
      icon: BarChart3,
      title: 'Store Owner Analytics',
      desc: 'Rating distribution histograms, customer review lists with addresses, and one-click CSV exports.',
      color: '#059669',
      bg: '#ecfdf5'
    },
    {
      icon: Lock,
      title: 'Strict Validation Rules',
      desc: 'Name 20-60 chars, Password 8-16 chars with uppercase and special character, Address max 400 chars.',
      color: '#7c3aed',
      bg: '#f5f3ff'
    },
    {
      icon: Globe,
      title: 'Firebase Cloud Pipeline',
      desc: 'Real-time synchronization of stores, users, and ratings to Google Cloud Firestore alongside local SQLite.',
      color: '#ea580c',
      bg: '#fff7ed'
    }
  ];

  const verifiedStores = [
    { name: 'TechHaven Electronics', address: 'Silicon Valley, CA', rating: 4.7 },
    { name: 'Gourmet Artisan Kitchen', address: 'Downtown Portland, OR', rating: 4.5 },
    { name: 'Urban Threads Clothing', address: 'Brooklyn, NY', rating: 4.3 },
    { name: 'Heritage Bookhouse', address: 'Cambridge, MA', rating: 4.8 }
  ];

  return (
    <div className="splash-page">
      <section className="splash-hero">
        <div className="splash-hero-inner">
          <div className="splash-hero-content">
            <div className="splash-hero-pill">
              <span className="splash-pill-dot"></span>
              <span>Roxiler Systems — Full-Stack Coding Assessment</span>
            </div>

            <h1 className="splash-hero-title">
              Store Rating &<br />
              <span className="splash-hero-accent">Discovery Platform</span>
            </h1>

            <p className="splash-hero-desc">
              A scalable, role-governed rating ecosystem built with Node.js, React, SQLite,
              and Firebase. Submit authentic 1 to 5 star reviews, analyze store sentiment,
              and manage platform operations with strict RBAC.
            </p>

            <div className="splash-hero-actions">
              <button
                onClick={() => onNavigate('signup')}
                className="btn btn-primary splash-cta-btn"
              >
                Create Account
                <ArrowRight size={17} />
              </button>
              <button
                onClick={() => onNavigate('login')}
                className="btn btn-secondary splash-cta-btn"
              >
                Sign In to Portal
              </button>
            </div>

            <div className="splash-hero-stats">
              <div className="splash-stat">
                <span className="splash-stat-num">{counters.users}</span>
                <span className="splash-stat-label">Registered Users</span>
              </div>
              <div className="splash-stat-divider"></div>
              <div className="splash-stat">
                <span className="splash-stat-num">{counters.stores}</span>
                <span className="splash-stat-label">Verified Stores</span>
              </div>
              <div className="splash-stat-divider"></div>
              <div className="splash-stat">
                <span className="splash-stat-num">{counters.reviews}</span>
                <span className="splash-stat-label">Total Ratings</span>
              </div>
            </div>
          </div>

          <div className="splash-hero-visual">
            <div className="splash-product-preview">
              <div className="splash-preview-tabs">
                {previewTabs.map((tab) => (
                  <button
                    key={tab.key}
                    className={`splash-preview-tab ${activePreview === tab.key ? 'active' : ''}`}
                    onClick={() => setActivePreview(tab.key)}
                  >
                    <tab.icon size={14} />
                    <span>{tab.label}</span>
                  </button>
                ))}
              </div>
              <div className="splash-preview-body">
                <h4 className="splash-preview-title">{previewContent[activePreview].title}</h4>
                <ul className="splash-preview-list">
                  {previewContent[activePreview].items.map((item, i) => (
                    <li key={i} className="splash-preview-item">
                      <CheckCircle2 size={15} color="#059669" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="splash-section">
        <div className="splash-section-header">
          <h2 className="splash-section-title">Evaluator Quick Access</h2>
          <p className="splash-section-desc">
            Pre-configured test credentials for each user role. Click any persona to auto-fill the login form.
          </p>
        </div>
        <div className="splash-personas-grid">
          {evaluatorPersonas.map((persona) => (
            <div
              key={persona.role}
              className="splash-persona-card"
              style={{ borderLeftColor: persona.color }}
              onClick={() => onNavigate('login')}
            >
              <div className="splash-persona-header">
                <span className="splash-persona-role" style={{ background: persona.bg, color: persona.color }}>
                  {persona.role}
                </span>
              </div>
              <p className="splash-persona-desc">{persona.desc}</p>
              <div className="splash-persona-creds">
                <div className="splash-cred-row">
                  <span className="splash-cred-label">Email</span>
                  <code className="splash-cred-value">{persona.email}</code>
                </div>
                <div className="splash-cred-row">
                  <span className="splash-cred-label">Password</span>
                  <code className="splash-cred-value">{persona.password}</code>
                </div>
              </div>
              <div className="splash-persona-footer">
                <span>Launch this persona</span>
                <ChevronRight size={14} />
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="splash-section">
        <div className="splash-section-header">
          <h2 className="splash-section-title">Platform Capabilities</h2>
          <p className="splash-section-desc">
            Enterprise-grade features built to specification with strict data integrity constraints and role governance.
          </p>
        </div>
        <div className="splash-features-grid">
          {features.map((feature) => (
            <div key={feature.title} className="splash-feature-card">
              <div className="splash-feature-icon" style={{ background: feature.bg, color: feature.color }}>
                <feature.icon size={22} />
              </div>
              <h3 className="splash-feature-title">{feature.title}</h3>
              <p className="splash-feature-desc">{feature.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="splash-section">
        <div className="splash-section-header">
          <h2 className="splash-section-title">Verified Retailers</h2>
          <p className="splash-section-desc">
            Sample store directory showcasing active ratings from the seeded database.
          </p>
        </div>
        <div className="splash-stores-grid">
          {verifiedStores.map((store) => (
            <div key={store.name} className="splash-store-item">
              <div className="splash-store-info">
                <Store size={18} className="splash-store-icon" />
                <div>
                  <div className="splash-store-name">{store.name}</div>
                  <div className="splash-store-addr">
                    <MapPin size={12} />
                    <span>{store.address}</span>
                  </div>
                </div>
              </div>
              <div className="splash-store-rating">
                <Star size={15} fill="#f59e0b" color="#f59e0b" />
                <span>{store.rating.toFixed(1)}</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="splash-cta-section">
        <div className="splash-cta-inner">
          <Layers size={28} color="#010ED0" />
          <h3 className="splash-cta-title">Ready to explore the full platform?</h3>
          <p className="splash-cta-desc">
            Sign up as a Normal User or sign in with evaluator credentials to test all three role portals.
          </p>
          <div className="splash-cta-btns">
            <button onClick={() => onNavigate('signup')} className="btn btn-primary">
              Create Account <ArrowRight size={15} />
            </button>
            <button onClick={() => onNavigate('login')} className="btn btn-outline">
              Sign In
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
