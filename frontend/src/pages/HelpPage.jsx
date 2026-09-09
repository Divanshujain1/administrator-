import React, { useState } from 'react';
import { 
  BookOpen, 
  HelpCircle, 
  ShieldCheck, 
  Store, 
  User, 
  Star, 
  Search, 
  CheckCircle2, 
  ChevronDown, 
  ChevronRight,
  Database,
  Lock,
  FileText,
  ArrowRight,
  Sparkles,
  Layers,
  ArrowUpRight,
  SlidersHorizontal,
  Flame
} from 'lucide-react';

export const HelpPage = ({ onNavigate }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState('user');
  const [openFaq, setOpenFaq] = useState(null);

  const toggleFaq = (index) => {
    setOpenFaq(openFaq === index ? null : index);
  };

  const faqs = [
    {
      q: 'Can a normal user rate the same store multiple times?',
      a: 'No. The database enforces a composite unique constraint on (userId, storeId). This prevents duplicate review fraud while enabling users to seamlessly modify and update their existing rating at any time via in-place UPSERT semantics.'
    },
    {
      q: 'How is a store overall average rating computed?',
      a: 'The overall rating is dynamically aggregated as the arithmetic mean of all verified customer reviews: SUM(ratings) / COUNT(ratings). It is displayed as both an interactive star graphic and a numeric score rounded to 1 decimal place (e.g. 4.8 ★).'
    },
    {
      q: 'What are the strict credential and profile validation rules?',
      a: 'In accordance with challenge specifications: (1) Name must be between 20 and 60 characters; (2) Address must not exceed 400 characters; (3) Password must be 8 to 16 characters containing at least 1 uppercase letter and 1 special character; (4) Email must follow standard RFC format.'
    },
    {
      q: 'How does the Single Login System operate?',
      a: 'All platform participants use the unified /api/auth/login endpoint. Upon authentication, the backend validates JWT credentials and returns the user role (ADMIN, STORE_OWNER, USER), routing them directly to their dedicated management console.'
    },
    {
      q: 'Can an Administrator view store ratings for Store Owners?',
      a: 'Yes. In the Administration Console, clicking "Profile" on any user with the STORE_OWNER role opens a detailed modal displaying their owned store name, store address, contact email, overall average rating, and total customer reviews.'
    },
    {
      q: 'How does the Firebase Cloud integration work alongside SQL?',
      a: 'The primary relational database is managed locally with Sequelize (SQLite/PostgreSQL). Firebase Cloud Firestore operates as a synchronized real-time data pipeline, allowing one-click synchronization of all stores, users, and ratings to Google Cloud.'
    }
  ];

  const filteredFaqs = faqs.filter(
    (item) =>
      item.q.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.a.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div style={{ maxWidth: '1100px', margin: '0 auto' }}>
      <div style={{
        background: 'linear-gradient(135deg, #0A0D31 0%, #010ED0 100%)',
        borderRadius: '16px',
        padding: '3rem 2.5rem',
        color: '#ffffff',
        marginBottom: '2.5rem',
        boxShadow: 'var(--shadow-lg)'
      }}>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', background: 'rgba(255,255,255,0.15)', padding: '4px 12px', borderRadius: '20px', fontSize: '0.78rem', fontWeight: 700, marginBottom: '1rem' }}>
          <BookOpen size={13} />
          <span>ROXILER SYSTEMS KNOWLEDGE BASE</span>
        </div>

        <h1 style={{ fontSize: '2.2rem', fontWeight: 800, color: '#ffffff', marginBottom: '0.75rem', lineHeight: 1.2 }}>
          Platform Documentation & Role Guides
        </h1>

        <p style={{ fontSize: '1.05rem', color: 'rgba(255,255,255,0.85)', maxWidth: '720px', lineHeight: 1.6, marginBottom: '2rem' }}>
          Comprehensive operating instructions, data integrity specifications, and role-based access reference for evaluators and participants.
        </p>

        <div style={{ position: 'relative', maxWidth: '640px' }}>
          <Search size={18} style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
          <input
            type="text"
            className="input-field"
            style={{
              paddingLeft: '44px',
              paddingRight: '16px',
              height: '52px',
              borderRadius: '12px',
              fontSize: '0.98rem',
              background: '#ffffff',
              boxShadow: '0 4px 20px rgba(0,0,0,0.15)'
            }}
            placeholder="Search documentation, role permissions, rules..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1.25rem', marginBottom: '2.5rem' }}>
        <div
          onClick={() => setActiveTab('user')}
          style={{
            background: activeTab === 'user' ? '#eff6ff' : '#ffffff',
            border: `1.5px solid ${activeTab === 'user' ? '#010ED0' : 'var(--border-light)'}`,
            borderRadius: '12px',
            padding: '1.25rem',
            cursor: 'pointer',
            transition: 'all 0.2s ease',
            boxShadow: 'var(--shadow-xs)'
          }}
        >
          <div style={{ width: '38px', height: '38px', borderRadius: '10px', background: '#dbeafe', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#1e40af', marginBottom: '0.75rem' }}>
            <User size={20} />
          </div>
          <h3 style={{ fontSize: '1.05rem', fontWeight: 700, marginBottom: '0.25rem' }}>Normal User Guide</h3>
          <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', margin: 0 }}>
            Sign up, browse stores, submit 1–5 ratings, and edit reviews.
          </p>
        </div>

        <div
          onClick={() => setActiveTab('owner')}
          style={{
            background: activeTab === 'owner' ? '#fffbeb' : '#ffffff',
            border: `1.5px solid ${activeTab === 'owner' ? '#d97706' : 'var(--border-light)'}`,
            borderRadius: '12px',
            padding: '1.25rem',
            cursor: 'pointer',
            transition: 'all 0.2s ease',
            boxShadow: 'var(--shadow-xs)'
          }}
        >
          <div style={{ width: '38px', height: '38px', borderRadius: '10px', background: '#fef3c7', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#b45309', marginBottom: '0.75rem' }}>
            <Store size={20} />
          </div>
          <h3 style={{ fontSize: '1.05rem', fontWeight: 700, marginBottom: '0.25rem' }}>Store Owner Hub</h3>
          <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', margin: 0 }}>
            Review analytics, customer addresses, rating distributions & CSV.
          </p>
        </div>

        <div
          onClick={() => setActiveTab('admin')}
          style={{
            background: activeTab === 'admin' ? '#f0fdf4' : '#ffffff',
            border: `1.5px solid ${activeTab === 'admin' ? '#16a34a' : 'var(--border-light)'}`,
            borderRadius: '12px',
            padding: '1.25rem',
            cursor: 'pointer',
            transition: 'all 0.2s ease',
            boxShadow: 'var(--shadow-xs)'
          }}
        >
          <div style={{ width: '38px', height: '38px', borderRadius: '10px', background: '#dcfce7', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#15803d', marginBottom: '0.75rem' }}>
            <ShieldCheck size={20} />
          </div>
          <h3 style={{ fontSize: '1.05rem', fontWeight: 700, marginBottom: '0.25rem' }}>Admin Console</h3>
          <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', margin: 0 }}>
            Provision stores & users, multi-attribute filter matrix, export.
          </p>
        </div>

        <div
          onClick={() => setActiveTab('arch')}
          style={{
            background: activeTab === 'arch' ? '#f5f3ff' : '#ffffff',
            border: `1.5px solid ${activeTab === 'arch' ? '#7c3aed' : 'var(--border-light)'}`,
            borderRadius: '12px',
            padding: '1.25rem',
            cursor: 'pointer',
            transition: 'all 0.2s ease',
            boxShadow: 'var(--shadow-xs)'
          }}
        >
          <div style={{ width: '38px', height: '38px', borderRadius: '10px', background: '#ede9fe', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#6d28d9', marginBottom: '0.75rem' }}>
            <Database size={20} />
          </div>
          <h3 style={{ fontSize: '1.05rem', fontWeight: 700, marginBottom: '0.25rem' }}>Architecture & DB</h3>
          <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', margin: 0 }}>
            Relational schemas, composite keys, SQLite & Firebase sync.
          </p>
        </div>
      </div>

      <div style={{
        background: '#ffffff',
        border: '1px solid var(--border-light)',
        borderRadius: '14px',
        padding: '2rem',
        marginBottom: '2.5rem',
        boxShadow: 'var(--shadow-xs)'
      }}>
        {activeTab === 'user' && (
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', marginBottom: '1rem' }}>
              <User size={22} color="#010ED0" />
              <h2 style={{ fontSize: '1.4rem', margin: 0 }}>Normal User Operational Walkthrough</h2>
            </div>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.92rem', marginBottom: '1.5rem', lineHeight: 1.6 }}>
              Normal users represent community consumers exploring local commerce, reading peer reviews, and contributing verified 1 to 5 star ratings.
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div style={{ padding: '1.25rem', background: '#f8fafc', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 700, fontSize: '0.95rem', color: 'var(--text-dark)', marginBottom: '0.35rem' }}>
                  <CheckCircle2 size={16} color="#10b981" /> 1. Registration & Authentication
                </div>
                <div style={{ fontSize: '0.86rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>
                  Click "Get Started" to open the Sign Up form. Enter Full Name (20–60 chars), valid email, address (≤400 chars), and compliant password (8–16 chars with uppercase and special character). Upon submission, you are automatically signed in with your personal JWT token.
                </div>
              </div>

              <div style={{ padding: '1.25rem', background: '#f8fafc', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 700, fontSize: '0.95rem', color: 'var(--text-dark)', marginBottom: '0.35rem' }}>
                  <CheckCircle2 size={16} color="#10b981" /> 2. Searching & Browsing Outlets
                </div>
                <div style={{ fontSize: '0.86rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>
                  In the "Store Directory & Reviews" dashboard, search for any store by Name or Address using the real-time search box. Filter by rating threshold (e.g. 4.5★ & Above) or switch tabs between "All Stores", "Rated by Me", and "Awaiting My Review".
                </div>
              </div>

              <div style={{ padding: '1.25rem', background: '#f8fafc', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 700, fontSize: '0.95rem', color: 'var(--text-dark)', marginBottom: '0.35rem' }}>
                  <CheckCircle2 size={16} color="#10b981" /> 3. Submitting & Modifying Ratings
                </div>
                <div style={{ fontSize: '0.86rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>
                  Click "Rate This Store" on any unrated store. An interactive modal allows selecting 1 to 5 stars with live descriptive feedback. Once submitted, the store card updates to display your score and changes to "Modify Your Rating", allowing you to change your score whenever you wish.
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'owner' && (
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', marginBottom: '1rem' }}>
              <Store size={22} color="#d97706" />
              <h2 style={{ fontSize: '1.4rem', margin: 0 }}>Store Owner Intelligence Hub Walkthrough</h2>
            </div>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.92rem', marginBottom: '1.5rem', lineHeight: 1.6 }}>
              Store Owners have dedicated access to the Merchant Intelligence Hub to evaluate their store reputation, audit customer ratings, and analyze feedback distributions.
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div style={{ padding: '1.25rem', background: '#fffbeb', borderRadius: '10px', border: '1px solid #fef3c7' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 700, fontSize: '0.95rem', color: '#92400e', marginBottom: '0.35rem' }}>
                  <CheckCircle2 size={16} color="#d97706" /> 1. Merchant Reputation Metrics
                </div>
                <div style={{ fontSize: '0.86rem', color: '#78350f', lineHeight: 1.5 }}>
                  The merchant dashboard displays your store overall rating (e.g. 4.7 ★), total customer review count, and Positive Sentiment Index (percentage of 4★ and 5★ reviews).
                </div>
              </div>

              <div style={{ padding: '1.25rem', background: '#fffbeb', borderRadius: '10px', border: '1px solid #fef3c7' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 700, fontSize: '0.95rem', color: '#92400e', marginBottom: '0.35rem' }}>
                  <CheckCircle2 size={16} color="#d97706" /> 2. Interactive Rating Distribution Histogram
                </div>
                <div style={{ fontSize: '0.86rem', color: '#78350f', lineHeight: 1.5 }}>
                  Clicking any star bar (5★, 4★, 3★, 2★, 1★) filters the review table immediately to display only customer reviews matching that rating score.
                </div>
              </div>

              <div style={{ padding: '1.25rem', background: '#fffbeb', borderRadius: '10px', border: '1px solid #fef3c7' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 700, fontSize: '0.95rem', color: '#92400e', marginBottom: '0.35rem' }}>
                  <CheckCircle2 size={16} color="#d97706" /> 3. Customer Review Auditing & Address Transparency
                </div>
                <div style={{ fontSize: '0.86rem', color: '#78350f', lineHeight: 1.5 }}>
                  View the full directory of customers who rated your store, including their full name, geographical residential address, email, score, and submission timestamp. Export all data to CSV with 1 click.
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'admin' && (
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', marginBottom: '1rem' }}>
              <ShieldCheck size={22} color="#15803d" />
              <h2 style={{ fontSize: '1.4rem', margin: 0 }}>System Administrator Console Walkthrough</h2>
            </div>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.92rem', marginBottom: '1.5rem', lineHeight: 1.6 }}>
              Administrators maintain complete system oversight, provisioning new commercial outlets, creating users across all roles, and conducting multi-attribute directory searches.
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div style={{ padding: '1.25rem', background: '#f0fdf4', borderRadius: '10px', border: '1px solid #dcfce7' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 700, fontSize: '0.95rem', color: '#166534', marginBottom: '0.35rem' }}>
                  <CheckCircle2 size={16} color="#16a34a" /> 1. Multi-Attribute Filter Matrix
                </div>
                <div style={{ fontSize: '0.86rem', color: '#14532d', lineHeight: 1.5 }}>
                  Apply independent real-time filters simultaneously for Name, Email, Address, and Role/Rating across both Stores and Users directories. Click removable filter chips to dismiss specific criteria.
                </div>
              </div>

              <div style={{ padding: '1.25rem', background: '#f0fdf4', borderRadius: '10px', border: '1px solid #dcfce7' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 700, fontSize: '0.95rem', color: '#166534', marginBottom: '0.35rem' }}>
                  <CheckCircle2 size={16} color="#16a34a" /> 2. Provisioning Stores & Users
                </div>
                <div style={{ fontSize: '0.86rem', color: '#14532d', lineHeight: 1.5 }}>
                  Use "+ Register Store" to add commercial stores with optional merchant owner assignment. Use "+ Add User" to provision Normal Users, Store Owners, or fellow System Administrators.
                </div>
              </div>

              <div style={{ padding: '1.25rem', background: '#f0fdf4', borderRadius: '10px', border: '1px solid #dcfce7' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 700, fontSize: '0.95rem', color: '#166534', marginBottom: '0.35rem' }}>
                  <CheckCircle2 size={16} color="#16a34a" /> 3. Store Owner Rating Inspection
                </div>
                <div style={{ fontSize: '0.86rem', color: '#14532d', lineHeight: 1.5 }}>
                  In the Users Management table, store owners display their owned store and star score. Clicking "Profile" opens a comprehensive dossier showing full store rating breakdown and customer reviews.
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'arch' && (
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', marginBottom: '1rem' }}>
              <Database size={22} color="#7c3aed" />
              <h2 style={{ fontSize: '1.4rem', margin: 0 }}>Database & Technical Architecture Reference</h2>
            </div>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.92rem', marginBottom: '1.5rem', lineHeight: 1.6 }}>
              The platform is architected around strict relational integrity principles using Sequelize ORM v6 with dual-database flexibility.
            </p>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1rem' }}>
              <div style={{ padding: '1.25rem', background: '#f5f3ff', borderRadius: '10px', border: '1px solid #ede9fe' }}>
                <h4 style={{ margin: '0 0 0.5rem 0', fontSize: '0.95rem', color: '#6d28d9', fontWeight: 700 }}>
                  Composite Unique Key (userId, storeId)
                </h4>
                <p style={{ fontSize: '0.84rem', color: '#4c1d95', margin: 0, lineHeight: 1.5 }}>
                  Guarantees that a user can submit only one rating per store, but allows in-place modifications via atomic database UPSERT logic.
                </p>
              </div>

              <div style={{ padding: '1.25rem', background: '#f5f3ff', borderRadius: '10px', border: '1px solid #ede9fe' }}>
                <h4 style={{ margin: '0 0 0.5rem 0', fontSize: '0.95rem', color: '#6d28d9', fontWeight: 700 }}>
                  Zero-Setup SQLite Engine
                </h4>
                <p style={{ fontSize: '0.84rem', color: '#4c1d95', margin: 0, lineHeight: 1.5 }}>
                  Pre-configured embedded SQLite database (backend/data/roxillar.sqlite) allowing immediate grading evaluation with zero database server installation.
                </p>
              </div>

              <div style={{ padding: '1.25rem', background: '#f5f3ff', borderRadius: '10px', border: '1px solid #ede9fe' }}>
                <h4 style={{ margin: '0 0 0.5rem 0', fontSize: '0.95rem', color: '#6d28d9', fontWeight: 700 }}>
                  PostgreSQL / MySQL Ready
                </h4>
                <p style={{ fontSize: '0.84rem', color: '#4c1d95', margin: 0, lineHeight: 1.5 }}>
                  Seamlessly toggle to PostgreSQL or MySQL by setting DB_DIALECT=postgres in backend/.env with zero code changes.
                </p>
              </div>

              <div style={{ padding: '1.25rem', background: '#f5f3ff', borderRadius: '10px', border: '1px solid #ede9fe' }}>
                <h4 style={{ margin: '0 0 0.5rem 0', fontSize: '0.95rem', color: '#6d28d9', fontWeight: 700 }}>
                  Firebase Cloud Sync
                </h4>
                <p style={{ fontSize: '0.84rem', color: '#4c1d95', margin: 0, lineHeight: 1.5 }}>
                  Integrated Cloud Firestore pipeline (intrusion-detection-51980) syncing stores, users, and ratings in real time.
                </p>
              </div>
            </div>
          </div>
        )}
      </div>

      <div style={{
        background: '#ffffff',
        border: '1px solid var(--border-light)',
        borderRadius: '14px',
        padding: '2rem',
        marginBottom: '3rem',
        boxShadow: 'var(--shadow-xs)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.25rem' }}>
          <HelpCircle size={20} color="#010ED0" />
          <h3 style={{ fontSize: '1.2rem', margin: 0 }}>Frequently Asked Questions</h3>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          {filteredFaqs.map((faq, index) => {
            const isOpen = openFaq === index;
            return (
              <div
                key={index}
                style={{
                  border: '1px solid #e2e8f0',
                  borderRadius: '10px',
                  overflow: 'hidden',
                  transition: 'all 0.2s ease'
                }}
              >
                <button
                  onClick={() => toggleFaq(index)}
                  style={{
                    width: '100%',
                    padding: '1rem 1.25rem',
                    background: isOpen ? '#f8fafc' : '#ffffff',
                    border: 'none',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    textAlign: 'left',
                    cursor: 'pointer',
                    fontSize: '0.95rem',
                    fontWeight: 700,
                    color: 'var(--text-dark)'
                  }}
                >
                  <span>{faq.q}</span>
                  {isOpen ? <ChevronDown size={18} color="#010ED0" /> : <ChevronRight size={18} color="var(--text-muted)" />}
                </button>
                {isOpen && (
                  <div style={{ padding: '1rem 1.25rem', background: '#ffffff', borderTop: '1px solid #e2e8f0', fontSize: '0.88rem', color: 'var(--text-muted)', lineHeight: 1.6 }}>
                    {faq.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1.25rem', marginBottom: '2rem' }}>

        <div style={{
          background: '#eff6ff',
          border: '1px solid #bfdbfe',
          borderRadius: '12px',
          padding: '1.75rem',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.65rem' }}>
            <Sparkles size={20} color="#010ED0" />
            <h4 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 700, color: '#1e40af' }}>
              Test All Portals
            </h4>
          </div>
          <p style={{ margin: '0 0 1.25rem 0', fontSize: '0.88rem', color: '#3b82f6', lineHeight: 1.55 }}>
            Launch the Evaluator Demo Sandbox with 1-click pre-filled test credentials for Admin, Store Owner, and Normal User.
          </p>
          <button
            onClick={() => onNavigate('login')}
            className="btn btn-primary"
            style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', width: '100%', justifyContent: 'center' }}
          >
            Open Evaluator Demo
            <ArrowRight size={15} />
          </button>
        </div>

        <div style={{
          background: '#ffffff',
          border: '1px solid var(--border-light)',
          borderRadius: '12px',
          padding: '1.75rem',
          boxShadow: 'var(--shadow-xs)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.65rem' }}>
            <Flame size={20} color="#010ED0" />
            <h4 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-headline)' }}>
              Contact & Support
            </h4>
          </div>
          <p style={{ margin: '0 0 1rem 0', fontSize: '0.88rem', color: 'var(--text-muted)', lineHeight: 1.55 }}>
            For evaluation queries, technical questions, or feedback about this platform, reach out directly.
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
            <a
              href="mailto:divanshujain1@gmail.com"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.55rem',
                padding: '0.65rem 1rem',
                borderRadius: '8px',
                background: 'var(--bg-tint-blue)',
                border: '1px solid #c7d2fe',
                color: 'var(--primary)',
                fontWeight: 600,
                fontSize: '0.88rem',
                textDecoration: 'none',
                transition: 'box-shadow 0.15s ease'
              }}
            >
              <SlidersHorizontal size={15} />
              divanshujain1@gmail.com
            </a>
            <a
              href="https://github.com/Divanshujain1/administrator-"
              target="_blank"
              rel="noreferrer"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.55rem',
                padding: '0.65rem 1rem',
                borderRadius: '8px',
                background: 'var(--bg-subtle)',
                border: '1px solid var(--border-light)',
                color: 'var(--text-headline)',
                fontWeight: 600,
                fontSize: '0.88rem',
                textDecoration: 'none'
              }}
            >
              <ArrowUpRight size={15} />
              GitHub Repository
            </a>
          </div>
        </div>

      </div>
    </div>
  );
};
