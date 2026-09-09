import React, { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { firebaseService } from '../services/firebaseService';
import { StarRating } from '../components/StarRating';
import { RatingModal } from '../components/RatingModal';
import { useToast } from '../components/Toast';
import {
  Search,
  MapPin,
  Star,
  Edit3,
  CheckCircle2,
  ArrowUpDown,
  Filter,
  Sparkles,
  Store,
  SlidersHorizontal
} from 'lucide-react';

export const UserDashboard = () => {
  const { user } = useAuth();
  const { addToast } = useToast();

  const [stores, setStores] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortField, setSortField] = useState('avgRating');
  const [sortOrder, setSortOrder] = useState('desc');
  const [reviewFilter, setReviewFilter] = useState('ALL');
  const [minRatingFilter, setMinRatingFilter] = useState(0);

  const [activeModalStore, setActiveModalStore] = useState(null);
  const [isRatingModalOpen, setIsRatingModalOpen] = useState(false);

  const fetchStores = async () => {
    setLoading(true);
    try {
      const data = await api.getStores();
      setStores(data?.stores || data || []);
    } catch {
      addToast('Failed to load stores from server', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStores();
  }, []);

  const handleSort = (field) => {
    if (sortField === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortOrder(field === 'name' ? 'asc' : 'desc');
    }
  };

  const myRatedCount = useMemo(() => {
    return stores.filter((s) => s.userRating !== null && s.userRating !== undefined && s.userRating > 0).length;
  }, [stores]);

  const platformAvg = useMemo(() => {
    const valid = stores.filter((s) => s.avgRating > 0);
    if (valid.length === 0) return '0.0';
    const total = valid.reduce((acc, curr) => acc + curr.avgRating, 0);
    return (total / valid.length).toFixed(1);
  }, [stores]);

  const filteredStores = useMemo(() => {
    const q = searchQuery.toLowerCase();
    const result = stores.filter((store) => {
      const nameMatch = store.name?.toLowerCase().includes(q);
      const addressMatch = store.address?.toLowerCase().includes(q);
      const matchesSearch = nameMatch || addressMatch;

      const hasUserRating = store.userRating !== null && store.userRating !== undefined && store.userRating > 0;
      let matchesReviewFilter = true;
      if (reviewFilter === 'RATED') {
        matchesReviewFilter = hasUserRating;
      } else if (reviewFilter === 'UNRATED') {
        matchesReviewFilter = !hasUserRating;
      }

      const matchesMinRating = store.avgRating >= minRatingFilter;

      return matchesSearch && matchesReviewFilter && matchesMinRating;
    });

    result.sort((a, b) => {
      let valA = a[sortField] ?? '';
      let valB = b[sortField] ?? '';

      if (sortField === 'avgRating' || sortField === 'totalRatings' || sortField === 'userRating') {
        valA = Number(valA) || 0;
        valB = Number(valB) || 0;
      } else {
        valA = String(valA).toLowerCase();
        valB = String(valB).toLowerCase();
      }

      if (valA < valB) return sortOrder === 'asc' ? -1 : 1;
      if (valA > valB) return sortOrder === 'asc' ? 1 : -1;
      return 0;
    });

    return result;
  }, [stores, searchQuery, reviewFilter, minRatingFilter, sortField, sortOrder]);

  const openRatingModal = (store) => {
    setActiveModalStore(store);
    setIsRatingModalOpen(true);
  };

  const handleSubmitRating = async (storeId, ratingValue) => {
    try {
      await api.submitRating(storeId, ratingValue);
      if (user && user.id) {
        try {
          await firebaseService.syncRatingToFirestore(storeId, ratingValue, user.id);
        } catch {}
      }
      addToast('Rating saved and aggregate score updated!', 'success');
      await fetchStores();
    } catch (err) {
      addToast(err.message || 'Failed to submit rating', 'error');
    }
  };

  return (
    <div>
      <div className="dashboard-header">
        <div>
          <h1 className="page-title">Store Directory & Reviews</h1>
          <p className="page-subtitle">
            Explore authentic community feedback, compare retail outlets, and submit your ratings
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.65rem',
              padding: '0.45rem 1rem',
              borderRadius: 'var(--radius-sm)',
              background: '#ffffff',
              border: '1px solid var(--border-light)',
              boxShadow: 'var(--shadow-xs)'
            }}
          >
            <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>Community Benchmark:</span>
            <span style={{ fontSize: '0.95rem', fontWeight: 800, color: 'var(--primary)' }}>{platformAvg} ★</span>
          </div>

          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.65rem',
              padding: '0.45rem 1rem',
              borderRadius: 'var(--radius-sm)',
              background: 'var(--bg-tint-blue)',
              border: '1px solid #c7d2fe'
            }}
          >
            <span style={{ fontSize: '0.82rem', color: 'var(--primary)' }}>My Submissions:</span>
            <span style={{ fontSize: '0.95rem', fontWeight: 800, color: 'var(--primary)' }}>
              {myRatedCount} of {stores.length}
            </span>
          </div>
        </div>
      </div>

      <div className="tabs-header">
        <button
          className={`tab-btn ${reviewFilter === 'ALL' ? 'active' : ''}`}
          onClick={() => setReviewFilter('ALL')}
        >
          All Stores ({stores.length})
        </button>
        <button
          className={`tab-btn ${reviewFilter === 'RATED' ? 'active' : ''}`}
          onClick={() => setReviewFilter('RATED')}
        >
          Rated by Me ({myRatedCount})
        </button>
        <button
          className={`tab-btn ${reviewFilter === 'UNRATED' ? 'active' : ''}`}
          onClick={() => setReviewFilter('UNRATED')}
        >
          Awaiting My Review ({stores.length - myRatedCount})
        </button>
      </div>

      <div className="toolbar">
        <div className="search-box">
          <Search className="search-icon" size={18} />
          <input
            type="text"
            className="input-field"
            placeholder="Search stores by Name or Address..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
            <Filter size={15} color="var(--text-muted)" />
            <select
              className="custom-select"
              style={{ width: 'auto', padding: '0.6rem 0.85rem' }}
              value={minRatingFilter}
              onChange={(e) => setMinRatingFilter(Number(e.target.value))}
            >
              <option value="0">All Ratings</option>
              <option value="4.5">4.5★ & Above</option>
              <option value="4.0">4.0★ & Above</option>
              <option value="3.5">3.5★ & Above</option>
            </select>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
            <SlidersHorizontal size={15} color="var(--text-muted)" />
            <select
              className="custom-select"
              style={{ width: 'auto', padding: '0.6rem 0.85rem' }}
              value={sortField}
              onChange={(e) => {
                const field = e.target.value;
                setSortField(field);
                setSortOrder(field === 'name' ? 'asc' : 'desc');
              }}
            >
              <option value="avgRating">Highest Rated</option>
              <option value="totalRatings">Most Reviewed</option>
              <option value="name">Alphabetical (Name)</option>
            </select>
          </div>

          <button
            onClick={() => handleSort(sortField)}
            className="btn btn-secondary btn-sm"
            title="Toggle sort direction"
          >
            <ArrowUpDown size={14} />
            <span>{sortOrder.toUpperCase()}</span>
          </button>
        </div>
      </div>

      <div style={{ marginBottom: '1.25rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
          Displaying {filteredStores.length} of {stores.length} registered outlets
        </span>
      </div>

      {filteredStores.length === 0 ? (
        <div
          className="card"
          style={{ padding: '4rem 2rem', textAlign: 'center', color: 'var(--text-muted)' }}
        >
          <Store size={42} style={{ margin: '0 auto 1rem', color: '#cbd5e1' }} />
          <p style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-headline)', marginBottom: '0.35rem' }}>
            No stores matched your criteria
          </p>
          <p style={{ fontSize: '0.85rem' }}>
            Try resetting your search query or adjusting the minimum rating threshold filter
          </p>
          <button
            onClick={() => {
              setSearchQuery('');
              setMinRatingFilter(0);
              setReviewFilter('ALL');
            }}
            className="btn btn-outline btn-sm"
            style={{ marginTop: '1rem' }}
          >
            Reset All Filters
          </button>
        </div>
      ) : (
        <div className="store-grid">
          {filteredStores.map((store) => {
            const hasRated = store.userRating !== undefined && store.userRating !== null && store.userRating > 0;

            return (
              <div key={store.id} className="card store-card card-hover">
                <div>
                  <div className="store-card-header">
                    <h3 className="store-name">{store.name}</h3>
                  </div>

                  <div className="store-address">
                    <MapPin size={15} style={{ flexShrink: 0, marginTop: '2px', color: 'var(--primary)' }} />
                    <span>{store.address}</span>
                  </div>
                </div>

                <div>
                  <div
                    style={{
                      padding: '0.9rem',
                      borderRadius: 'var(--radius-sm)',
                      background: 'var(--bg-subtle)',
                      border: '1px solid var(--border-light)',
                      marginBottom: '1rem',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.65rem'
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)', fontWeight: 500 }}>
                        Overall Rating:
                      </span>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                        <StarRating rating={store.avgRating || 0} size={15} showLabel={true} />
                        <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                          ({store.totalRatings || 0} reviews)
                        </span>
                      </div>
                    </div>

                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        paddingTop: '0.5rem',
                        borderTop: '1px solid #e2e8f0'
                      }}
                    >
                      <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)', fontWeight: 500 }}>
                        Your Submitted Rating:
                      </span>
                      {hasRated ? (
                        <span className="rating-badge">
                          <Star size={13} fill="#b45309" />
                          {store.userRating} / 5 Stars
                        </span>
                      ) : (
                        <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontStyle: 'italic' }}>
                          Not rated yet
                        </span>
                      )}
                    </div>
                  </div>

                  <button
                    onClick={() => openRatingModal(store)}
                    className={`btn ${hasRated ? 'btn-secondary' : 'btn-primary'}`}
                    style={{ width: '100%', fontSize: '0.88rem' }}
                  >
                    {hasRated ? (
                      <>
                        <Edit3 size={15} /> Modify Your Rating
                      </>
                    ) : (
                      <>
                        <Star size={15} /> Rate This Store
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <RatingModal
        store={activeModalStore}
        currentRating={activeModalStore?.userRating || 5}
        isOpen={isRatingModalOpen}
        onClose={() => setIsRatingModalOpen(false)}
        onSubmit={handleSubmitRating}
      />
    </div>
  );
};
