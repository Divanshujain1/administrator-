import React from 'react';
import { StarRating } from './StarRating';
import { X, ShieldCheck, Store, User, Mail, MapPin, Star } from 'lucide-react';

export const UserDetailsModal = ({ user, isOpen, onClose }) => {
  if (!isOpen || !user) return null;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-dialog" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3 style={{ fontSize: '1.2rem' }}>User Profile Details</h3>
          <button className="close-btn" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <div
              style={{
                width: 52,
                height: 52,
                borderRadius: 'var(--radius-md)',
                background: 'linear-gradient(135deg, var(--primary), var(--accent-violet))',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#fff',
                fontSize: '1.3rem',
                fontWeight: 700
              }}
            >
              {user.name ? user.name.charAt(0).toUpperCase() : 'U'}
            </div>
            <div>
              <h4 style={{ fontSize: '1.15rem' }}>{user.name}</h4>
              <div style={{ marginTop: '0.25rem' }}>
                {user.role === 'ADMIN' && (
                  <span className="role-badge admin">
                    <ShieldCheck size={13} /> Administrator
                  </span>
                )}
                {user.role === 'STORE_OWNER' && (
                  <span className="role-badge owner">
                    <Store size={13} /> Store Owner
                  </span>
                )}
                {user.role === 'USER' && (
                  <span className="role-badge user">
                    <User size={13} /> Normal User
                  </span>
                )}
              </div>
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '0.85rem',
              padding: '1.25rem',
              background: 'rgba(255, 255, 255, 0.02)',
              borderRadius: 'var(--radius-md)',
              border: '1px solid var(--border-glass)'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
              <Mail size={16} color="var(--accent-cyan)" />
              <div style={{ fontSize: '0.9rem' }}>
                <span style={{ color: 'var(--text-muted)' }}>Email: </span>
                <span style={{ fontWeight: 600 }}>{user.email}</span>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.65rem' }}>
              <MapPin size={16} color="var(--primary)" style={{ marginTop: '0.2rem' }} />
              <div style={{ fontSize: '0.9rem' }}>
                <span style={{ color: 'var(--text-muted)' }}>Address: </span>
                <span>{user.address}</span>
              </div>
            </div>
          </div>

          {user.role === 'STORE_OWNER' && (
            <div
              style={{
                padding: '1.25rem',
                borderRadius: 'var(--radius-md)',
                background: 'rgba(245, 158, 11, 0.06)',
                border: '1px solid rgba(245, 158, 11, 0.2)'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem' }}>
                <Store size={18} color="#f59e0b" />
                <h5 style={{ fontSize: '0.95rem', color: '#fcd34d' }}>Owned Store & Performance</h5>
              </div>

              {user.store ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  <div style={{ fontSize: '0.95rem', fontWeight: 700 }}>{user.store.name}</div>
                  <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                    {user.store.address}
                  </div>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.75rem',
                      marginTop: '0.5rem',
                      paddingTop: '0.5rem',
                      borderTop: '1px solid rgba(255, 255, 255, 0.08)'
                    }}
                  >
                    <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                      Overall Store Rating:
                    </span>
                    <StarRating rating={user.store.avgRating || 0} size={16} showLabel={true} />
                    <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                      ({user.store.totalRatings || 0} reviews)
                    </span>
                  </div>
                </div>
              ) : (
                <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                  No store assigned to this owner yet.
                </div>
              )}
            </div>
          )}
        </div>

        <div className="modal-footer">
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
