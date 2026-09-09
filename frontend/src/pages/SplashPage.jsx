import React from 'react';
import { ArrowRight, ShieldCheck, Store, Star, CheckCircle, BarChart3, Users } from 'lucide-react';

export const SplashPage = ({ onNavigate }) => {
  return (
    <div style={{ paddingBottom: '4rem' }}>
      <section className="hero-section">
        <div className="hero-badge">
          <span>Roxiler Systems &bull; Enterprise Coding Assessment</span>
        </div>

        <h1 className="hero-title">
          Scalable Store Rating & <br />
          <span className="hero-title-accent">Discovery Platform</span>
        </h1>

        <p className="hero-description">
          A full-stack, role-governed rating ecosystem designed to best practices. Submit authentic 1–5 star reviews, analyze store sentiment at scale, and enforce robust role-based security.
        </p>

        <div className="hero-buttons">
          <button
            onClick={() => onNavigate('signup')}
            className="btn btn-primary"
            style={{ padding: '0.8rem 1.6rem', fontSize: '0.95rem' }}
          >
            Create Normal User Account
            <ArrowRight size={17} />
          </button>

          <button
            onClick={() => onNavigate('login')}
            className="btn btn-secondary"
            style={{ padding: '0.8rem 1.6rem', fontSize: '0.95rem' }}
          >
            Sign In to Unified Portal
          </button>
        </div>

        <div className="hero-mockup-container">
          <div className="hero-mockup-bar">
            <div className="mockup-dot" style={{ background: '#f87171' }}></div>
            <div className="mockup-dot" style={{ background: '#fbbf24' }}></div>
            <div className="mockup-dot" style={{ background: '#34d399' }}></div>
            <div
              style={{
                marginLeft: '1rem',
                background: '#ffffff',
                borderRadius: '4px',
                padding: '0.2rem 1rem',
                fontSize: '0.78rem',
                color: '#64748b',
                width: '320px',
                textAlign: 'left',
                border: '1px solid #e2e8f0'
              }}
            >
              https://ratings.roxiler.com/dashboard
            </div>
          </div>
          <img
            src="/splash_hero.jpg"
            alt="Roxiler Store Rating Platform"
            className="hero-mockup-img"
          />
        </div>
      </section>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
          gap: '1.5rem',
          maxWidth: '1200px',
          margin: '0 auto',
          padding: '0 1rem'
        }}
      >
        <div className="card card-hover" style={{ padding: '2rem' }}>
          <div
            style={{
              width: 48,
              height: 48,
              borderRadius: 'var(--radius-sm)',
              background: 'var(--bg-tint-blue)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--primary)',
              marginBottom: '1.25rem'
            }}
          >
            <Star size={24} />
          </div>
          <h3 style={{ fontSize: '1.2rem', marginBottom: '0.5rem' }}>1 to 5 Star Rating Engine</h3>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', lineHeight: 1.6 }}>
            Users can submit ratings and modify their existing feedback at any time with real-time aggregate recalculations.
          </p>
        </div>

        <div className="card card-hover" style={{ padding: '2rem' }}>
          <div
            style={{
              width: 48,
              height: 48,
              borderRadius: 'var(--radius-sm)',
              background: '#fef3c7',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#d97706',
              marginBottom: '1.25rem'
            }}
          >
            <BarChart3 size={24} />
          </div>
          <h3 style={{ fontSize: '1.2rem', marginBottom: '0.5rem' }}>Store Owner Intelligence</h3>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', lineHeight: 1.6 }}>
            Dedicated dashboard for store owners to monitor customer feedback lists, examine rating distribution bars, and view store averages.
          </p>
        </div>

        <div className="card card-hover" style={{ padding: '2rem' }}>
          <div
            style={{
              width: 48,
              height: 48,
              borderRadius: 'var(--radius-sm)',
              background: '#e0f2fe',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#0284c7',
              marginBottom: '1.25rem'
            }}
          >
            <ShieldCheck size={24} />
          </div>
          <h3 style={{ fontSize: '1.2rem', marginBottom: '0.5rem' }}>System Administration</h3>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', lineHeight: 1.6 }}>
            Full metrics tracking, user and store creation, multi-column search and sorting, and detailed profile inspection.
          </p>
        </div>
      </div>
    </div>
  );
};
