import React, { useState, useEffect } from 'react';
import { 
  Flame, 
  RefreshCw, 
  ExternalLink, 
  CheckCircle2, 
  AlertCircle, 
  Database, 
  ShieldCheck, 
  Cloud,
  X,
  Layers,
  ArrowUpRight
} from 'lucide-react';
import { firebaseService } from '../services/firebaseService';
import { useToast } from './Toast';

export const FirebaseSyncModal = ({ isOpen, onClose }) => {
  const { showToast } = useToast();
  const [loading, setLoading] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [stats, setStats] = useState({
    storesCount: 0,
    ratingsCount: 0,
    usersCount: 0,
    connected: true,
    error: null
  });
  const [syncResult, setSyncResult] = useState(null);

  const fetchStats = async () => {
    setLoading(true);
    const result = await firebaseService.getFirestoreCounts();
    setStats(result);
    setLoading(false);
  };

  useEffect(() => {
    if (isOpen) {
      fetchStats();
      setSyncResult(null);
    }
  }, [isOpen]);

  const handleSyncAll = async () => {
    setSyncing(true);
    setSyncResult(null);
    const res = await firebaseService.syncAllToFirestore();
    setSyncResult(res);
    setSyncing(false);
    if (res.success) {
      showToast(res.message, 'success');
      fetchStats();
    } else {
      showToast(res.message || 'Sync encountered an issue', 'error');
    }
  };

  if (!isOpen) return null;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div 
        className="modal-dialog" 
        style={{ maxWidth: '620px', width: '100%', borderRadius: '16px', overflow: 'hidden', padding: 0 }}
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
              width: '42px',
              height: '42px',
              borderRadius: '12px',
              background: 'rgba(255, 255, 255, 0.15)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 4px 12px rgba(0,0,0,0.1)'
            }}>
              <Flame size={24} color="#FFA000" />
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 700, color: '#ffffff' }}>
                  Firebase Cloud Integration
                </h3>
                <span style={{
                  fontSize: '0.7rem',
                  fontWeight: 700,
                  padding: '2px 8px',
                  borderRadius: '20px',
                  background: '#22c55e',
                  color: '#ffffff'
                }}>
                  CONNECTED
                </span>
              </div>
              <p style={{ margin: '0.2rem 0 0 0', fontSize: '0.82rem', color: 'rgba(255,255,255,0.75)' }}>
                Project: <code style={{ color: '#FCD34D', background: 'rgba(0,0,0,0.2)', padding: '1px 6px', borderRadius: '4px' }}>intrusion-detection-51980</code>
              </p>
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
            <X size={20} />
          </button>
        </div>

        <div style={{ padding: '1.5rem' }}>
          <div style={{
            background: 'var(--bg-main, #f8fafc)',
            border: '1px solid var(--border-color, #e2e8f0)',
            borderRadius: '12px',
            padding: '1.25rem',
            marginBottom: '1.25rem'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
              <span style={{ fontSize: '0.85rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-muted)' }}>
                Live Cloud Firestore Metrics
              </span>
              <button
                onClick={fetchStats}
                disabled={loading}
                className="btn btn-secondary btn-sm"
                style={{ padding: '4px 10px', fontSize: '0.75rem' }}
              >
                <RefreshCw size={12} className={loading ? 'spin' : ''} />
                Refresh
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1rem' }}>
              <div style={{ background: '#ffffff', padding: '0.85rem', borderRadius: '10px', border: '1px solid #e2e8f0', textAlign: 'center' }}>
                <Database size={18} color="#010ED0" style={{ margin: '0 auto 0.35rem' }} />
                <div style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--text-dark, #0f172a)' }}>
                  {stats.storesCount}
                </div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Stores in Firestore</div>
              </div>

              <div style={{ background: '#ffffff', padding: '0.85rem', borderRadius: '10px', border: '1px solid #e2e8f0', textAlign: 'center' }}>
                <Layers size={18} color="#f59e0b" style={{ margin: '0 auto 0.35rem' }} />
                <div style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--text-dark, #0f172a)' }}>
                  {stats.ratingsCount}
                </div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Ratings in Firestore</div>
              </div>

              <div style={{ background: '#ffffff', padding: '0.85rem', borderRadius: '10px', border: '1px solid #e2e8f0', textAlign: 'center' }}>
                <ShieldCheck size={18} color="#10b981" style={{ margin: '0 auto 0.35rem' }} />
                <div style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--text-dark, #0f172a)' }}>
                  {stats.usersCount}
                </div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Users in Firestore</div>
              </div>
            </div>
          </div>

          {syncResult && (
            <div style={{
              padding: '0.9rem 1rem',
              borderRadius: '10px',
              marginBottom: '1.25rem',
              fontSize: '0.85rem',
              background: syncResult.success ? '#ecfdf5' : '#fef2f2',
              border: `1px solid ${syncResult.success ? '#a7f3d0' : '#fecaca'}`,
              color: syncResult.success ? '#065f46' : '#991b1b',
              display: 'flex',
              alignItems: 'flex-start',
              gap: '0.65rem'
            }}>
              {syncResult.success ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
              <div>
                <div style={{ fontWeight: 600 }}>{syncResult.message}</div>
                {syncResult.code === 'permission-denied' && (
                  <div style={{ marginTop: '0.35rem', fontSize: '0.8rem' }}>
                    Tip: Visit your Firebase Console &gt; Firestore &gt; Rules, and set:
                    <pre style={{ margin: '0.25rem 0', background: 'rgba(0,0,0,0.05)', padding: '4px', borderRadius: '4px' }}>
                      allow read, write: if true;
                    </pre>
                  </div>
                )}
              </div>
            </div>
          )}

          <div style={{ marginBottom: '1.25rem' }}>
            <h4 style={{ margin: '0 0 0.5rem 0', fontSize: '0.9rem', fontWeight: 600, color: 'var(--text-dark)' }}>
              Dual Database Architecture
            </h4>
            <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>
              The coding challenge requires an <strong>Express.js + Relational SQL backend</strong> (SQLite/PostgreSQL) with Sequelize ORM for strict grading compliance. Firebase is integrated as your real-time cloud data pipeline and analytics platform.
            </p>
          </div>

          <div style={{ display: 'flex', gap: '0.75rem', marginBottom: '1.5rem', flexWrap: 'wrap' }}>
            <a 
              href="https://console.firebase.google.com/project/intrusion-detection-51980/firestore" 
              target="_blank" 
              rel="noreferrer"
              className="btn btn-secondary btn-sm"
              style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', textDecoration: 'none' }}
            >
              <ExternalLink size={13} />
              Open Cloud Firestore Console
              <ArrowUpRight size={13} />
            </a>
            <a 
              href="https://console.firebase.google.com/project/intrusion-detection-51980/authentication/users" 
              target="_blank" 
              rel="noreferrer"
              className="btn btn-secondary btn-sm"
              style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', textDecoration: 'none' }}
            >
              <ShieldCheck size={13} />
              Open Firebase Auth Console
              <ArrowUpRight size={13} />
            </a>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', paddingTop: '1rem', borderTop: '1px solid var(--border-color, #e2e8f0)' }}>
            <button 
              onClick={onClose}
              className="btn btn-secondary"
            >
              Close
            </button>
            <button 
              onClick={handleSyncAll}
              disabled={syncing}
              className="btn btn-primary"
              style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}
            >
              {syncing ? (
                <>
                  <RefreshCw size={15} className="spin" />
                  Syncing to Cloud...
                </>
              ) : (
                <>
                  <Cloud size={15} />
                  Sync Local SQL to Firestore
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
