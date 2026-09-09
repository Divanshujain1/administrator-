import React from 'react';
import { StarRating } from './StarRating';
import { 
  X, 
  ShieldCheck, 
  Store, 
  User, 
  Mail, 
  MapPin, 
  Star,
  Award,
  Calendar,
  Building2,
  CheckCircle2
} from 'lucide-react';

export const UserDetailsModal = ({ user, isOpen, onClose }) => {
  if (!isOpen || !user) return null;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div 
        className="modal-dialog" 
        style={{ maxWidth: '580px', width: '100%', borderRadius: '16px', overflow: 'hidden', padding: 0 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{
          background: 'linear-gradient(135deg, #0A0D31 0%, #010ED0 100%)',
          color: '#ffffff',
          padding: '1.5rem',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
            <div style={{
              width: '46px',
              height: '46px',
              borderRadius: '12px',
              background: 'rgba(255, 255, 255, 0.15)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#ffffff',
              fontSize: '1.25rem',
              fontWeight: 800,
              boxShadow: '0 4px 12px rgba(0,0,0,0.1)'
            }}>
              {user.name ? user.name.charAt(0).toUpperCase() : 'U'}
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 700, color: '#ffffff' }}>
                {user.name}
              </h3>
              <div style={{ marginTop: '0.35rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                {user.role === 'ADMIN' && (
                  <span style={{
                    fontSize: '0.72rem',
                    fontWeight: 700,
                    padding: '2px 8px',
                    borderRadius: '20px',
                    background: 'rgba(255,255,255,0.2)',
                    color: '#ffffff',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px'
                  }}>
                    <ShieldCheck size={12} /> System Administrator
                  </span>
                )}
                {user.role === 'STORE_OWNER' && (
                  <span style={{
                    fontSize: '0.72rem',
                    fontWeight: 700,
                    padding: '2px 8px',
                    borderRadius: '20px',
                    background: '#f59e0b',
                    color: '#ffffff',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px'
                  }}>
                    <Store size={12} /> Store Owner
                  </span>
                )}
                {user.role === 'USER' && (
                  <span style={{
                    fontSize: '0.72rem',
                    fontWeight: 700,
                    padding: '2px 8px',
                    borderRadius: '20px',
                    background: 'rgba(255,255,255,0.2)',
                    color: '#ffffff',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px'
                  }}>
                    <User size={12} /> Normal User
                  </span>
                )}
              </div>
            </div>
          </div>
          <button 
            onClick={onClose}
            style={{
              background: 'rgba(255,255,255,0.1)',
              border: 'none',
              borderRadius: '8px',
              color: '#ffffff',
              padding: '6px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <X size={18} />
          </button>
        </div>

        <div style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <div style={{
            background: '#f8fafc',
            border: '1px solid #e2e8f0',
            borderRadius: '12px',
            padding: '1.25rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.85rem'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
              <Mail size={16} color="#010ED0" />
              <div style={{ fontSize: '0.88rem' }}>
                <span style={{ color: 'var(--text-muted)' }}>Email Address: </span>
                <span style={{ fontWeight: 600, color: 'var(--text-dark)' }}>{user.email}</span>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.65rem' }}>
              <MapPin size={16} color="#010ED0" style={{ marginTop: '0.15rem' }} />
              <div style={{ fontSize: '0.88rem' }}>
                <span style={{ color: 'var(--text-muted)' }}>Address: </span>
                <span style={{ color: 'var(--text-dark)', lineHeight: 1.4 }}>{user.address}</span>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
              <Calendar size={16} color="#010ED0" />
              <div style={{ fontSize: '0.88rem' }}>
                <span style={{ color: 'var(--text-muted)' }}>User Role: </span>
                <span style={{ fontWeight: 600, color: 'var(--text-dark)' }}>
                  {user.role === 'ADMIN' ? 'System Administrator' : user.role === 'STORE_OWNER' ? 'Store Owner' : 'Standard Community Reviewer'}
                </span>
              </div>
            </div>
          </div>

          {user.role === 'STORE_OWNER' && (
            <div style={{
              background: '#fffbeb',
              border: '1px solid #fef3c7',
              borderRadius: '12px',
              padding: '1.25rem'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Store size={18} color="#d97706" />
                  <h4 style={{ margin: 0, fontSize: '0.95rem', fontWeight: 700, color: '#92400e' }}>
                    Owned Store & Rating Performance
                  </h4>
                </div>
                {user.store && (
                  <span style={{
                    background: '#fef3c7',
                    border: '1px solid #fde68a',
                    color: '#b45309',
                    fontSize: '0.82rem',
                    fontWeight: 800,
                    padding: '2px 8px',
                    borderRadius: '6px'
                  }}>
                    {user.store.avgRating ? `${user.store.avgRating.toFixed(1)} ★` : 'No Ratings'}
                  </span>
                )}
              </div>

              {user.store ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                  <div style={{ fontSize: '1rem', fontWeight: 700, color: '#1e293b' }}>
                    {user.store.name}
                  </div>
                  <div style={{ fontSize: '0.84rem', color: '#64748b' }}>
                    {user.store.address}
                  </div>
                  <div style={{ fontSize: '0.82rem', color: '#64748b' }}>
                    Store Contact: <strong style={{ color: '#334155' }}>{user.store.email}</strong>
                  </div>

                  <div style={{
                    marginTop: '0.5rem',
                    paddingTop: '0.75rem',
                    borderTop: '1px solid #fde68a',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: '0.5rem'
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <span style={{ fontSize: '0.85rem', color: '#78350f', fontWeight: 600 }}>
                        Average Rating:
                      </span>
                      <StarRating rating={user.store.avgRating || 0} size={16} showLabel={false} />
                      <span style={{ fontSize: '0.9rem', fontWeight: 800, color: '#b45309' }}>
                        {user.store.avgRating ? user.store.avgRating.toFixed(1) : '0.0'} / 5.0
                      </span>
                    </div>
                    <span style={{ fontSize: '0.82rem', color: '#92400e', fontWeight: 600 }}>
                      {user.store.totalRatings || 0} total customer reviews
                    </span>
                  </div>
                </div>
              ) : (
                <div style={{ fontSize: '0.85rem', color: '#92400e' }}>
                  No retail store currently linked to this owner account.
                </div>
              )}
            </div>
          )}

          {user.role === 'ADMIN' && (
            <div style={{
              background: '#eff6ff',
              border: '1px solid #dbeafe',
              borderRadius: '12px',
              padding: '1rem'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.35rem' }}>
                <ShieldCheck size={16} color="#1d4ed8" />
                <h5 style={{ margin: 0, fontSize: '0.85rem', fontWeight: 700, color: '#1e40af' }}>
                  Administrator Security Privileges
                </h5>
              </div>
              <p style={{ margin: 0, fontSize: '0.8rem', color: '#3b82f6', lineHeight: 1.4 }}>
                This user possesses complete platform governance: adding stores, provisioning administrators, monitoring review velocity, and executing database syncs.
              </p>
            </div>
          )}

          {user.role === 'USER' && (
            <div style={{
              background: '#f0fdf4',
              border: '1px solid #dcfce7',
              borderRadius: '12px',
              padding: '1rem'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.35rem' }}>
                <CheckCircle2 size={16} color="#15803d" />
                <h5 style={{ margin: 0, fontSize: '0.85rem', fontWeight: 700, color: '#166534' }}>
                  Verified Normal Reviewer
                </h5>
              </div>
              <p style={{ margin: 0, fontSize: '0.8rem', color: '#15803d', lineHeight: 1.4 }}>
                Standard user account with rights to browse retail stores, submit ratings (1–5), modify existing ratings, and update account password.
              </p>
            </div>
          )}
        </div>

        <div style={{
          padding: '1rem 1.5rem',
          background: '#f8fafc',
          borderTop: '1px solid #e2e8f0',
          display: 'flex',
          justifyContent: 'flex-end'
        }}>
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
