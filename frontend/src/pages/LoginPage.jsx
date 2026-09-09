import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';
import { LogIn, AlertCircle, Shield, Store, User, Flame } from 'lucide-react';

export const LoginPage = ({ onNavigate }) => {
  const { login } = useAuth();
  const { addToast } = useToast();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const fillDemo = (demoEmail, demoPassword, roleName) => {
    setEmail(demoEmail);
    setPassword(demoPassword);
    setError('');
    addToast(`Pre-filled ${roleName} credentials`, 'info');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const loggedUser = await login(email.trim(), password);
      addToast(`Welcome back, ${loggedUser.name}!`, 'success');
      onNavigate('dashboard');
    } catch (err) {
      setError(err.message || 'Invalid email or password');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-wrapper">
      <div className="auth-card">
        <div style={{ textAlign: 'center', marginBottom: '1.75rem' }}>
          <div
            className="brand-badge"
            style={{ margin: '0 auto 0.75rem', width: 44, height: 44, fontSize: '1.4rem' }}
          >
            R
          </div>
          <h2 style={{ fontSize: '1.6rem', marginBottom: '0.35rem' }}>Roxiler Portal Login</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
            Single sign-in for Administrators, Store Owners & Users
          </p>
        </div>

        <div style={{ marginBottom: '1.25rem' }}>
          <div
            style={{
              fontSize: '0.75rem',
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.05em',
              color: 'var(--text-muted)',
              marginBottom: '0.5rem',
              textAlign: 'center'
            }}
          >
            Evaluator 1-Click Role Fill
          </div>
          <div className="demo-pills">
            <button
              type="button"
              className="demo-pill"
              onClick={() => fillDemo('admin@roxiler.com', 'Admin@1234', 'Admin')}
            >
              <Shield size={12} style={{ marginRight: 4, verticalAlign: 'middle' }} />
              Admin
            </button>
            <button
              type="button"
              className="demo-pill"
              onClick={() => fillDemo('owner@techhaven.com', 'Owner@1234', 'Store Owner')}
            >
              <Store size={12} style={{ marginRight: 4, verticalAlign: 'middle' }} />
              Owner
            </button>
            <button
              type="button"
              className="demo-pill"
              onClick={() => fillDemo('user@community.com', 'User@1234', 'Normal User')}
            >
              <User size={12} style={{ marginRight: 4, verticalAlign: 'middle' }} />
              User
            </button>
          </div>
        </div>

        {error && (
          <div
            style={{
              padding: '0.75rem 1rem',
              borderRadius: 'var(--radius-xs)',
              background: '#fff1f2',
              border: '1px solid #fecdd3',
              color: '#9f1239',
              fontSize: '0.85rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              marginBottom: '1.25rem'
            }}
          >
            <AlertCircle size={16} />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Email Address</label>
            <input
              type="email"
              className="input-field"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@domain.com"
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Password</label>
            <input
              type="password"
              className="input-field"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              required
            />
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            style={{ width: '100%', marginTop: '0.85rem', padding: '0.8rem' }}
            disabled={submitting}
          >
            <LogIn size={16} />
            {submitting ? 'Authenticating...' : 'Sign In'}
          </button>
        </form>

        <div
          style={{
            marginTop: '1.75rem',
            textAlign: 'center',
            fontSize: '0.88rem',
            color: 'var(--text-muted)'
          }}
        >
          Don't have an account?{' '}
          <button
            onClick={() => onNavigate('signup')}
            style={{
              background: 'transparent',
              border: 'none',
              color: 'var(--primary)',
              fontWeight: 600,
              cursor: 'pointer',
              textDecoration: 'underline'
            }}
          >
            Register as Normal User
          </button>
        </div>

        <div
          style={{
            marginTop: '1.25rem',
            padding: '0.65rem 0.85rem',
            borderRadius: '8px',
            background: 'rgba(245, 158, 11, 0.08)',
            border: '1px solid rgba(245, 158, 11, 0.25)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '0.5rem',
            fontSize: '0.8rem',
            color: '#b45309'
          }}
        >
          <Flame size={14} color="#f59e0b" />
          <span>Firebase: <strong>intrusion-detection-51980</strong> (Cloud Sync Ready)</span>
        </div>
      </div>
    </div>
  );
};
