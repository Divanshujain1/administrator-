import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';
import { UserPlus, AlertCircle, Check, ArrowLeft } from 'lucide-react';

export const SignupPage = ({ onNavigate }) => {
  const { signup, loginWithGoogle } = useAuth();
  const { addToast } = useToast();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [address, setAddress] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState('');

  const isNameValid = name.trim().length >= 20 && name.trim().length <= 60;
  const isAddressValid = address.trim().length > 0 && address.trim().length <= 400;
  const isEmailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

  const isLengthValid = password.length >= 8 && password.length <= 16;
  const hasUppercase = /[A-Z]/.test(password);
  const hasSpecial = /[!@#$%^&*(),.?":{}|<>_\-+=[\]\\]/.test(password);
  const isPasswordValid = isLengthValid && hasUppercase && hasSpecial;

  const isValid = isNameValid && isAddressValid && isEmailValid && isPasswordValid;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!isValid) return;

    setError('');
    setSubmitting(true);
    try {
      const newUser = await signup({
        name: name.trim(),
        email: email.trim(),
        password,
        address: address.trim()
      });
      addToast(`Account registered successfully! Welcome, ${newUser.name}!`, 'success');
      onNavigate('dashboard');
    } catch (err) {
      setError(err.message || 'Registration failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleSignUp = async () => {
    setError('');
    setGoogleLoading(true);
    try {
      const loggedUser = await loginWithGoogle();
      addToast(`Welcome, ${loggedUser.name}! Account created via Google.`, 'success');
      onNavigate('dashboard');
    } catch (err) {
      let msg = 'Google sign-up failed';
      if (err.code === 'auth/popup-closed-by-user') {
        msg = 'Google sign-up was cancelled';
      } else if (err.code === 'auth/unauthorized-domain') {
        msg = 'This domain is not whitelisted in Firebase yet. Please register with Email & Password below or add your Vercel domain in Firebase Console.';
      } else if (err.message) {
        msg = err.message;
      }
      setError(msg);
    } finally {
      setGoogleLoading(false);
    }
  };

  return (
    <div className="auth-wrapper">
      <div className="auth-card" style={{ maxWidth: 520 }}>
        <button
          type="button"
          onClick={() => onNavigate('login')}
          style={{
            background: 'transparent',
            border: 'none',
            color: 'var(--text-muted)',
            display: 'flex',
            alignItems: 'center',
            gap: '0.4rem',
            fontSize: '0.85rem',
            cursor: 'pointer',
            marginBottom: '1.25rem'
          }}
        >
          <ArrowLeft size={16} /> Back to Sign In
        </button>

        <div style={{ marginBottom: '1.75rem' }}>
          <h2 style={{ fontSize: '1.6rem', marginBottom: '0.35rem' }}>Normal User Registration</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
            Register on the Roxiler platform to browse and submit ratings
          </p>
        </div>

        <button
          type="button"
          className="google-signin-btn"
          onClick={handleGoogleSignUp}
          disabled={googleLoading || submitting}
        >
          <svg width="18" height="18" viewBox="0 0 48 48">
            <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
            <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
            <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
            <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
          </svg>
          <span>{googleLoading ? 'Signing up...' : 'Sign up with Google'}</span>
        </button>

        <div className="auth-divider">
          <span className="auth-divider-line"></span>
          <span className="auth-divider-text">or register with email</span>
          <span className="auth-divider-line"></span>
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
            <label className="form-label">
              <span>Full Name</span>
              <span className={`char-counter ${name.length < 20 || name.length > 60 ? 'invalid' : ''}`}>
                {name.length}/60 (Min 20)
              </span>
            </label>
            <input
              type="text"
              className="input-field"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Christopher Robin Montgomery"
              required
            />
            {name.length > 0 && !isNameValid && (
              <span className="validation-msg">
                Name must be between 20 and 60 characters
              </span>
            )}
          </div>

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
            {email.length > 0 && !isEmailValid && (
              <span className="validation-msg">
                Please enter a valid email format
              </span>
            )}
          </div>

          <div className="form-group">
            <label className="form-label">Password</label>
            <input
              type="password"
              className="input-field"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="8-16 characters"
              required
            />

            <div
              style={{
                marginTop: '0.5rem',
                padding: '0.75rem',
                borderRadius: 'var(--radius-xs)',
                background: 'var(--bg-subtle)',
                border: '1px solid var(--border-light)',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.3rem',
                fontSize: '0.78rem'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', color: isLengthValid ? 'var(--accent-emerald)' : 'var(--text-muted)' }}>
                <Check size={13} color={isLengthValid ? 'var(--accent-emerald)' : 'transparent'} />
                <span>8 to 16 characters ({password.length}/16)</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', color: hasUppercase ? 'var(--accent-emerald)' : 'var(--text-muted)' }}>
                <Check size={13} color={hasUppercase ? 'var(--accent-emerald)' : 'transparent'} />
                <span>At least one uppercase letter (A-Z)</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', color: hasSpecial ? 'var(--accent-emerald)' : 'var(--text-muted)' }}>
                <Check size={13} color={hasSpecial ? 'var(--accent-emerald)' : 'transparent'} />
                <span>At least one special character (!@#$%^&*...)</span>
              </div>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">
              <span>Address</span>
              <span className={`char-counter ${address.length > 400 ? 'invalid' : ''}`}>
                {address.length}/400
              </span>
            </label>
            <textarea
              className="input-field"
              rows={3}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Complete residential address, city, state, zip"
              required
            />
            {address.length > 400 && (
              <span className="validation-msg">
                Address cannot exceed 400 characters
              </span>
            )}
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            style={{ width: '100%', marginTop: '0.85rem', padding: '0.8rem' }}
            disabled={!isValid || submitting || googleLoading}
          >
            <UserPlus size={16} />
            {submitting ? 'Registering...' : 'Complete Registration'}
          </button>
        </form>

        <div
          style={{
            marginTop: '1.5rem',
            textAlign: 'center',
            fontSize: '0.88rem',
            color: 'var(--text-muted)'
          }}
        >
          Already have an account?{' '}
          <button
            onClick={() => onNavigate('login')}
            style={{
              background: 'transparent',
              border: 'none',
              color: 'var(--primary)',
              fontWeight: 600,
              cursor: 'pointer',
              textDecoration: 'underline'
            }}
          >
            Sign In
          </button>
        </div>
      </div>
    </div>
  );
};
