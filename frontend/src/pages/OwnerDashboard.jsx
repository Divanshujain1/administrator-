import React, { useState, useEffect, useMemo } from 'react';
import { api } from '../services/api';
import { StarRating } from '../components/StarRating';
import { useToast } from '../components/Toast';
import {
  Store,
  Star,
  Users,
  MapPin,
  ArrowUpDown,
  Download,
  Calendar,
  Mail,
  TrendingUp,
  Search,
  CheckCircle,
  BarChart2
} from 'lucide-react';

export const OwnerDashboard = () => {
  const { addToast } = useToast();

  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [reviewSearch, setReviewSearch] = useState('');
  const [selectedStarFilter, setSelectedStarFilter] = useState(null);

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
      setSortOrder(field === 'name' ? 'asc' : 'desc');
    }
  };

  const ratingsList = dashboardData?.ratings || [];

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

  const positivePercent = useMemo(() => {
    if (ratingsList.length === 0) return 100;
    const positive = ratingsList.filter((r) => r.rating >= 4).length;
    return Math.round((positive / ratingsList.length) * 100);
  }, [ratingsList]);

  const filteredAndSortedRatings = useMemo(() => {
    const q = reviewSearch.toLowerCase();
    const list = ratingsList.filter((r) => {
      const nameMatch = (r.user?.name || '').toLowerCase().includes(q);
      const emailMatch = (r.user?.email || '').toLowerCase().includes(q);
      const matchesSearch = nameMatch || emailMatch;
      const matchesStar = selectedStarFilter === null || r.rating === selectedStarFilter;
      return matchesSearch && matchesStar;
    });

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
  }, [ratingsList, reviewSearch, selectedStarFilter, sortField, sortOrder]);

  const exportCSV = () => {
    const headers = ['Customer Name', 'Email', 'Customer Address', 'Rating Score', 'Date Submitted'];
    const rows = filteredAndSortedRatings.map((r) => [
      `"${(r.user?.name || '').replace(/"/g, '""')}"`,
      r.user?.email || '',
      `"${(r.user?.address || '').replace(/"/g, '""')}"`,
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
    addToast('Customer ratings exported to CSV', 'success');
  };

  const store = dashboardData?.store;

  return (
    <div>
      <div className="dashboard-header">
        <div>
          <h1 className="page-title">Merchant Intelligence Hub</h1>
          <p className="page-subtitle">
            Real-time customer feedback analytics, rating distributions, and review auditing
          </p>
        </div>

        <button onClick={exportCSV} className="btn btn-outline btn-sm">
          <Download size={15} /> Export Ratings to CSV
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
          <div className="card" style={{ padding: '2rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem' }}>
              <div
                style={{
                  width: 48,
                  height: 48,
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--bg-tint-blue)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'var(--primary)'
                }}
              >
                <Store size={24} />
              </div>
              <div>
                <h3 style={{ fontSize: '1.25rem', fontWeight: 800 }}>{store.name}</h3>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                  <MapPin size={13} color="var(--primary)" />
                  <span>{store.address}</span>
                </div>
              </div>
            </div>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '2rem',
                marginTop: '1.5rem',
                paddingTop: '1.5rem',
                borderTop: '1px solid var(--border-light)'
              }}
            >
              <div>
                <div style={{ fontSize: '3.25rem', fontWeight: 800, lineHeight: 1, color: 'var(--text-headline)' }}>
                  {Number(dashboardData.avgRating || 0).toFixed(1)}
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.35rem' }}>
                  Overall Store Rating
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                <StarRating rating={dashboardData.avgRating || 0} size={22} />
                <div style={{ fontSize: '0.88rem', color: 'var(--text-muted)', fontWeight: 600 }}>
                  Based on {dashboardData.totalRatings || 0} customer reviews
                </div>
                <div
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.35rem',
                    fontSize: '0.8rem',
                    color: 'var(--accent-emerald)',
                    fontWeight: 700
                  }}
                >
                  <TrendingUp size={14} />
                  <span>{positivePercent}% Positive Customer Feedback</span>
                </div>
              </div>
            </div>
          </div>

          <div className="card" style={{ padding: '2rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h4 style={{ fontSize: '1.05rem', fontWeight: 800 }}>
                Rating Distribution
              </h4>
              {selectedStarFilter !== null && (
                <button
                  onClick={() => setSelectedStarFilter(null)}
                  className="btn btn-outline btn-sm"
                  style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem' }}
                >
                  Clear Filter ({selectedStarFilter}★)
                </button>
              )}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {ratingDistribution.map((item) => (
                <div
                  key={item.star}
                  onClick={() => setSelectedStarFilter(selectedStarFilter === item.star ? null : item.star)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.75rem',
                    fontSize: '0.85rem',
                    cursor: 'pointer',
                    padding: '0.3rem 0.5rem',
                    borderRadius: 'var(--radius-xs)',
                    background: selectedStarFilter === item.star ? 'var(--bg-tint-blue)' : 'transparent',
                    transition: 'background 0.15s ease'
                  }}
                  title={`Click to filter by ${item.star} stars`}
                >
                  <span style={{ width: '42px', display: 'flex', alignItems: 'center', gap: '0.2rem', color: 'var(--text-headline)', fontWeight: 700 }}>
                    {item.star} <Star size={13} fill="#f59e0b" color="#f59e0b" />
                  </span>

                  <div className="progress-bar-bg" style={{ flex: 1 }}>
                    <div
                      className="progress-bar-fill"
                      style={{
                        width: `${item.percent}%`,
                        background: 'linear-gradient(90deg, var(--primary), #0284c7)'
                      }}
                    />
                  </div>

                  <span style={{ width: '65px', textAlign: 'right', color: 'var(--text-muted)', fontSize: '0.8rem', fontWeight: 600 }}>
                    {item.count} ({item.percent}%)
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="card" style={{ padding: '3rem', textAlign: 'center', marginBottom: '2rem' }}>
          <p style={{ color: 'var(--text-muted)' }}>No store is currently assigned to this owner account.</p>
        </div>
      )}

      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <h3 style={{ fontSize: '1.25rem', fontWeight: 800 }}>
              Submitted Customer Reviews ({filteredAndSortedRatings.length})
            </h3>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
              Verified ratings submitted by platform members
            </p>
          </div>

          <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
            <div className="search-box" style={{ minWidth: '220px' }}>
              <Search className="search-icon" size={16} />
              <input
                type="text"
                className="input-field"
                placeholder="Search reviewer name or email..."
                value={reviewSearch}
                onChange={(e) => setReviewSearch(e.target.value)}
              />
            </div>
          </div>
        </div>

        <div className="table-container">
          <table className="custom-table">
            <thead>
              <tr>
                <th className="sortable" onClick={() => handleSort('name')}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                    Customer Name <ArrowUpDown size={13} />
                  </div>
                </th>
                <th className="sortable" onClick={() => handleSort('email')}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                    Email Address <ArrowUpDown size={13} />
                  </div>
                </th>
                <th className="sortable" onClick={() => handleSort('rating')}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                    Submitted Score <ArrowUpDown size={13} />
                  </div>
                </th>
                <th className="sortable" onClick={() => handleSort('date')}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                    Submission Date <ArrowUpDown size={13} />
                  </div>
                </th>
              </tr>
            </thead>
            <tbody>
              {filteredAndSortedRatings.length === 0 ? (
                <tr>
                  <td colSpan="4" style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
                    No reviews matching your filters
                  </td>
                </tr>
              ) : (
                filteredAndSortedRatings.map((rating) => (
                  <tr key={rating.id}>
                    <td>
                      <div style={{ fontWeight: 700, color: 'var(--text-headline)' }}>
                        {rating.user?.name || 'Community Reviewer'}
                      </div>
                      {rating.user?.address && (
                        <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 400, marginTop: '2px', maxWidth: '280px' }}>
                          {rating.user.address}
                        </div>
                      )}
                    </td>
                    <td style={{ color: 'var(--text-muted)' }}>{rating.user?.email || 'N/A'}</td>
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
