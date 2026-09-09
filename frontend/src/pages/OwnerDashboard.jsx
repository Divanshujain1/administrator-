import React, { useState, useEffect, useMemo } from 'react';
import { api } from '../services/api';
import { StarRating } from '../components/StarRating';
import { useToast } from '../components/Toast';
import { Store, Star, Users, MapPin, ArrowUpDown, Download, Calendar, Mail } from 'lucide-react';

export const OwnerDashboard = () => {
  const { addToast } = useToast();

  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);

  const [sortField, setSortField] = useState('date');
  const [sortOrder, setSortOrder] = useState('desc');

  const fetchDashboard = async () => {
    setLoading(true);
    try {
      const data = await api.getOwnerDashboard();
      setDashboardData(data);
    } catch {
      addToast('Failed to load store dashboard', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, []);

  const handleSort = (field) => {
    if (sortField === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortOrder('asc');
    }
  };

  const ratingsList = dashboardData?.ratings || [];

  const sortedRatings = useMemo(() => {
    const list = [...ratingsList];
    list.sort((a, b) => {
      let valA = '';
      let valB = '';

      if (sortField === 'name') {
        valA = (a.user?.name || '').toLowerCase();
        valB = (b.user?.name || '').toLowerCase();
      } else if (sortField === 'email') {
        valA = (a.user?.email || '').toLowerCase();
        valB = (b.user?.email || '').toLowerCase();
      } else if (sortField === 'rating') {
        valA = Number(a.rating) || 0;
        valB = Number(b.rating) || 0;
      } else if (sortField === 'date') {
        valA = new Date(a.createdAt || 0).getTime();
        valB = new Date(b.createdAt || 0).getTime();
      }

      if (valA < valB) return sortOrder === 'asc' ? -1 : 1;
      if (valA > valB) return sortOrder === 'asc' ? 1 : -1;
      return 0;
    });

    return list;
  }, [ratingsList, sortField, sortOrder]);

  const ratingDistribution = useMemo(() => {
    const counts = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    ratingsList.forEach((r) => {
      if (counts[r.rating] !== undefined) counts[r.rating] += 1;
    });
    const total = ratingsList.length || 1;
    return [5, 4, 3, 2, 1].map((star) => ({
      star,
      count: counts[star],
      percent: Math.round((counts[star] / total) * 100)
    }));
  }, [ratingsList]);

  const exportCSV = () => {
    const headers = ['User Name', 'User Email', 'Rating', 'Date Submitted'];
    const rows = sortedRatings.map((r) => [
      `"${(r.user?.name || '').replace(/"/g, '""')}"`,
      r.user?.email || '',
      r.rating,
      new Date(r.createdAt).toLocaleDateString()
    ]);
    const csvContent = [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `${dashboardData?.store?.name || 'store'}_ratings.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const store = dashboardData?.store;

  return (
    <div>
      <div className="dashboard-header">
        <div>
          <h1 className="page-title">Store Owner Dashboard</h1>
          <p className="page-subtitle">
            Customer sentiment analysis and feedback submitted for your store
          </p>
        </div>

        <button onClick={exportCSV} className="btn btn-outline btn-sm">
          <Download size={15} /> Export Ratings CSV
        </button>
      </div>

      {store ? (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
            gap: '1.5rem',
            marginBottom: '2rem'
          }}
        >
          <div className="glass-panel" style={{ padding: '2rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem' }}>
              <div
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 'var(--radius-md)',
                  background: 'rgba(245, 158, 11, 0.15)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#fbbf24'
                }}
              >
                <Store size={22} />
              </div>
              <div>
                <h3 style={{ fontSize: '1.35rem' }}>{store.name}</h3>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                  <MapPin size={13} color="var(--primary)" />
                  <span>{store.address}</span>
                </div>
              </div>
            </div>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '1.5rem',
                marginTop: '1.5rem',
                paddingTop: '1.5rem',
                borderTop: '1px solid var(--border-glass)'
              }}
            >
              <div>
                <div style={{ fontSize: '3rem', fontWeight: 800, lineHeight: 1, color: '#f59e0b', fontFamily: 'Outfit' }}>
                  {Number(dashboardData.avgRating || 0).toFixed(1)}
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
                  out of 5.0
                </div>
              </div>

              <div>
                <StarRating rating={dashboardData.avgRating || 0} size={22} />
                <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '0.4rem', fontWeight: 500 }}>
                  Based on {dashboardData.totalRatings || 0} customer ratings
                </div>
              </div>
            </div>
          </div>

          <div className="glass-panel" style={{ padding: '1.75rem' }}>
            <h4 style={{ fontSize: '1.05rem', marginBottom: '1rem', fontWeight: 700 }}>
              Rating Distribution
            </h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
              {ratingDistribution.map((item) => (
                <div key={item.star} style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', fontSize: '0.85rem' }}>
                  <span style={{ width: '40px', display: 'flex', alignItems: 'center', gap: '0.2rem', color: '#fbbf24', fontWeight: 600 }}>
                    {item.star} <Star size={13} fill="#fbbf24" />
                  </span>

                  <div className="progress-bar-bg" style={{ flex: 1 }}>
                    <div
                      className="progress-bar-fill"
                      style={{
                        width: `${item.percent}%`,
                        background: 'linear-gradient(90deg, #f59e0b, #fbbf24)'
                      }}
                    />
                  </div>

                  <span style={{ width: '60px', textAlign: 'right', color: 'var(--text-muted)', fontSize: '0.8rem' }}>
                    {item.count} ({item.percent}%)
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="glass-panel" style={{ padding: '3rem', textAlign: 'center', marginBottom: '2rem' }}>
          <p style={{ color: 'var(--text-secondary)' }}>No store currently registered to this account.</p>
        </div>
      )}

      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <h3 style={{ fontSize: '1.25rem', fontWeight: 700 }}>
            Customer Feedback & Ratings ({sortedRatings.length})
          </h3>
        </div>

        <div className="table-container">
          <table className="custom-table">
            <thead>
              <tr>
                <th className="sortable" onClick={() => handleSort('name')}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                    User Name <ArrowUpDown size={13} />
                  </div>
                </th>
                <th className="sortable" onClick={() => handleSort('email')}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                    User Email <ArrowUpDown size={13} />
                  </div>
                </th>
                <th className="sortable" onClick={() => handleSort('rating')}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                    Submitted Rating <ArrowUpDown size={13} />
                  </div>
                </th>
                <th className="sortable" onClick={() => handleSort('date')}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                    Date <ArrowUpDown size={13} />
                  </div>
                </th>
              </tr>
            </thead>
            <tbody>
              {sortedRatings.length === 0 ? (
                <tr>
                  <td colSpan="4" style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
                    No customer ratings submitted for this store yet
                  </td>
                </tr>
              ) : (
                sortedRatings.map((rating) => (
                  <tr key={rating.id}>
                    <td style={{ fontWeight: 600, color: '#f3f4f6' }}>
                      {rating.user?.name || 'Anonymous User'}
                    </td>
                    <td style={{ color: 'var(--text-secondary)' }}>
                      {rating.user?.email || 'N/A'}
                    </td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <StarRating rating={rating.rating} size={15} />
                        <span className="rating-badge">
                          {rating.rating} / 5
                        </span>
                      </div>
                    </td>
                    <td style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                      {new Date(rating.createdAt).toLocaleDateString('en-US', {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric'
                      })}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
