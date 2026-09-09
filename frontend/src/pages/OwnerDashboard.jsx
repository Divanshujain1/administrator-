import React, { useState, useEffect, useMemo } from 'react';
import { api } from '../services/api';
import { StarRating } from '../components/StarRating';
import { useToast } from '../components/Toast';
import { exportReviewsToCSV } from '../utils/csvExporter';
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
  MessageSquare,
  CheckCircle2,
  Send,
  X
} from 'lucide-react';

export const OwnerDashboard = () => {
  const { addToast } = useToast();

  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [reviewSearch, setReviewSearch] = useState('');
  const [selectedStarFilter, setSelectedStarFilter] = useState(null);

  const [sortField, setSortField] = useState('date');
  const [sortOrder, setSortOrder] = useState('desc');

  const [replyingRatingId, setReplyingRatingId] = useState(null);
  const [replyText, setReplyText] = useState('');
  const [sendingReply, setSendingReply] = useState(false);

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

  const handleOpenReply = (rating) => {
    setReplyingRatingId(rating.id);
    setReplyText(rating.ownerReply || '');
  };

  const handleCancelReply = () => {
    setReplyingRatingId(null);
    setReplyText('');
  };

  const handleSubmitReply = async (ratingId) => {
    if (!replyText.trim()) {
      addToast('Please type a response message', 'error');
      return;
    }
    setSendingReply(true);
    try {
      await api.replyToRating(ratingId, replyText);
      addToast('Merchant response published to customer review!', 'success');
      setReplyingRatingId(null);
      setReplyText('');
      fetchDashboard();
    } catch (err) {
      addToast(err.message || 'Failed to submit response', 'error');
    } finally {
      setSendingReply(false);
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
    exportReviewsToCSV(filteredAndSortedRatings, dashboardData?.store?.name || 'store');
    addToast('Customer ratings & owner replies exported to CSV', 'success');
  };

  const store = dashboardData?.store;

  return (
    <div>
      <div className="dashboard-header">
        <div>
          <h1 className="page-title">Merchant Intelligence & Customer Portal</h1>
          <p className="page-subtitle">
            Real-time customer feedback analytics, rating distributions, and official review responses
          </p>
        </div>

        <button onClick={exportCSV} className="btn btn-outline btn-sm">
          <Download size={15} /> Export Reviews CSV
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
              Verified ratings & merchant response management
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
                <th>Merchant Response</th>
              </tr>
            </thead>
            <tbody>
              {filteredAndSortedRatings.length === 0 ? (
                <tr>
                  <td colSpan="5" style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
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
                        <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 400, marginTop: '2px', maxWidth: '240px' }}>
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
                    <td style={{ minWidth: '240px' }}>
                      {replyingRatingId === rating.id ? (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                          <textarea
                            className="input-field"
                            rows={2}
                            style={{ fontSize: '0.82rem', padding: '0.4rem 0.6rem' }}
                            placeholder="Type your official response to customer..."
                            value={replyText}
                            onChange={(e) => setReplyText(e.target.value)}
                          />
                          <div style={{ display: 'flex', gap: '0.4rem' }}>
                            <button
                              disabled={sendingReply}
                              onClick={() => handleSubmitReply(rating.id)}
                              className="btn btn-primary btn-sm"
                              style={{ padding: '0.25rem 0.6rem', fontSize: '0.75rem' }}
                            >
                              <Send size={12} /> Post Response
                            </button>
                            <button
                              onClick={handleCancelReply}
                              className="btn btn-secondary btn-sm"
                              style={{ padding: '0.25rem 0.6rem', fontSize: '0.75rem' }}
                            >
                              <X size={12} /> Cancel
                            </button>
                          </div>
                        </div>
                      ) : rating.ownerReply ? (
                        <div style={{
                          background: '#eff6ff',
                          border: '1px solid #bfdbfe',
                          borderRadius: '8px',
                          padding: '0.5rem 0.75rem'
                        }}>
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '2px' }}>
                            <span style={{ fontSize: '0.72rem', fontWeight: 800, color: '#1d4ed8', display: 'flex', alignItems: 'center', gap: '4px' }}>
                              <CheckCircle2 size={12} color="#1d4ed8" /> Merchant Response
                            </span>
                            <button
                              onClick={() => handleOpenReply(rating)}
                              style={{ background: 'none', border: 'none', color: '#1d4ed8', fontSize: '0.7rem', cursor: 'pointer', textDecoration: 'underline' }}
                            >
                              Edit
                            </button>
                          </div>
                          <div style={{ fontSize: '0.8rem', color: '#1e3a8a', fontStyle: 'italic' }}>
                            "{rating.ownerReply}"
                          </div>
                        </div>
                      ) : (
                        <button
                          onClick={() => handleOpenReply(rating)}
                          className="btn btn-secondary btn-sm"
                          style={{ fontSize: '0.78rem', padding: '0.35rem 0.65rem' }}
                        >
                          <MessageSquare size={13} /> Respond to Customer
                        </button>
                      )}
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
