import React, { useState } from 'react';
import { useToast } from './Toast';
import { X, Store, AlertCircle } from 'lucide-react';

export const AddStoreModal = ({ isOpen, onClose, onStoreCreated, owners = [] }) => {
  const { addToast } = useToast();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [ownerId, setOwnerId] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const isNameValid = name.trim().length >= 20 && name.trim().length <= 60;
  const isAddressValid = address.trim().length > 0 && address.trim().length <= 400;
  const isEmailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

  const isValid = isNameValid && isAddressValid && isEmailValid;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!isValid) return;

    setError('');
    setSubmitting(true);
    try {
      await onStoreCreated({
        name: name.trim(),
        email: email.trim(),
        address: address.trim(),
        ownerId: ownerId || null
      });
      addToast('Store created successfully', 'success');
      onClose();
      setName('');
      setEmail('');
      setAddress('');
      setOwnerId('');
    } catch (err) {
      setError(err.message || 'Failed to create store');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-dialog" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Store size={18} color="var(--primary)" />
            <h3 style={{ fontSize: '1.2rem' }}>Add New Store</h3>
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
                <span>Store Name</span>
                <span className={`char-counter ${name.length < 20 || name.length > 60 ? 'invalid' : ''}`}>
                  {name.length}/60 (Min 20)
                </span>
              </label>
              <input
                type="text"
                className="input-field"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Apex Global Electronics Retail Outlet"
                required
              />
              {name.length > 0 && !isNameValid && (
                <span className="validation-msg">
                  Name must be between 20 and 60 characters
                </span>
              )}
            </div>

            <div className="form-group">
              <label className="form-label">Store Email</label>
              <input
                type="email"
                className="input-field"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="store@domain.com"
                required
              />
              {email.length > 0 && !isEmailValid && (
                <span className="validation-msg">
                  Please enter a valid email address
                </span>
              )}
            </div>

            <div className="form-group">
              <label className="form-label">
                <span>Store Address</span>
                <span className={`char-counter ${address.length > 400 ? 'invalid' : ''}`}>
                  {address.length}/400
                </span>
              </label>
              <textarea
                className="input-field"
                rows={3}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Complete street address, city, state, zip"
                required
              />
              {address.length > 400 && (
                <span className="validation-msg">
                  Address cannot exceed 400 characters
                </span>
              )}
            </div>

            <div className="form-group">
              <label className="form-label">Assign Store Owner (Optional)</label>
              <select
                className="custom-select"
                value={ownerId}
                onChange={(e) => setOwnerId(e.target.value)}
              >
                <option value="">-- No Owner Assigned --</option>
                {owners.map((owner) => (
                  <option key={owner.id} value={owner.id}>
                    {owner.name} ({owner.email})
                  </option>
                ))}
              </select>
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
              {submitting ? 'Creating...' : 'Create Store'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
