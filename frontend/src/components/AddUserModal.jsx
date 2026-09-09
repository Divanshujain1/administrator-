import React, { useState } from 'react';
import { useToast } from './Toast';
import { X, UserPlus, AlertCircle, Check } from 'lucide-react';

export const AddUserModal = ({ isOpen, onClose, onUserCreated }) => {
  const { addToast } = useToast();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [address, setAddress] = useState('');
  const [role, setRole] = useState('USER');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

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
      await onUserCreated({
        name: name.trim(),
        email: email.trim(),
        password,
        address: address.trim(),
        role
      });
      addToast('User created successfully', 'success');
      onClose();
      setName('');
      setEmail('');
      setPassword('');
      setAddress('');
      setRole('USER');
    } catch (err) {
      setError(err.message || 'Failed to create user');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-dialog" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <UserPlus size={18} color="var(--primary)" />
            <h3 style={{ fontSize: '1.2rem' }}>Add New User</h3>
          </div>
          <button className="close-btn" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            {error && (
              <div
                style={{
                  padding: '0.75rem 1rem',
                  borderRadius: 'var(--radius-md)',
                  background: 'rgba(244, 63, 94, 0.1)',
                  border: '1px solid rgba(244, 63, 94, 0.3)',
                  color: '#fda4af',
                  fontSize: '0.85rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  marginBottom: '1rem'
                }}
              >
                <AlertCircle size={16} />
                <span>{error}</span>
              </div>
            )}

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
                placeholder="e.g. Jonathan Alexander Sterling"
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
                placeholder="user@domain.com"
                required
              />
              {email.length > 0 && !isEmailValid && (
                <span className="validation-msg">
                  Please enter a valid email address
                </span>
              )}
            </div>

            <div className="form-group">
              <label className="form-label">Role</label>
              <select
                className="custom-select"
                value={role}
                onChange={(e) => setRole(e.target.value)}
              >
                <option value="USER">Normal User</option>
                <option value="STORE_OWNER">Store Owner</option>
                <option value="ADMIN">System Administrator</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Password</label>
              <input
                type="password"
                className="input-field"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="8-16 chars, 1 uppercase, 1 special char"
                required
              />
              {password.length > 0 && (
                <div style={{ display: 'flex', gap: '0.75rem', marginTop: '0.4rem', fontSize: '0.75rem' }}>
                  <span style={{ color: isLengthValid ? '#10b981' : '#f87171' }}>
                    {isLengthValid ? '✓' : '✗'} 8-16 chars
                  </span>
                  <span style={{ color: hasUppercase ? '#10b981' : '#f87171' }}>
                    {hasUppercase ? '✓' : '✗'} 1 Uppercase
                  </span>
                  <span style={{ color: hasSpecial ? '#10b981' : '#f87171' }}>
                    {hasSpecial ? '✓' : '✗'} 1 Special
                  </span>
                </div>
              )}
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
                placeholder="Residential or business address"
                required
              />
              {address.length > 400 && (
                <span className="validation-msg">
                  Address cannot exceed 400 characters
                </span>
              )}
            </div>
          </div>

          <div className="modal-footer">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={onClose}
              disabled={submitting}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={!isValid || submitting}
            >
              {submitting ? 'Creating...' : 'Create User'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
