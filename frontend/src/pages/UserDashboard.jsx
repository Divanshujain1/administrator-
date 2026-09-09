import React, { useState, useEffect, useMemo } from 'react';
import { api } from '../services/api';
import { StarRating } from '../components/StarRating';
import { RatingModal } from '../components/RatingModal';
import { useToast } from '../components/Toast';
import { Search, MapPin, Star, Edit3, CheckCircle2, ArrowUpDown } from 'lucide-react';

export const UserDashboard = () => {
  const { addToast } = useToast();

  const [stores, setStores] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortField, setSortField] = useState('name');
  const [sortOrder, setSortOrder] = useState('asc');

  const [activeModalStore, setActiveModalStore] = useState(null);
  const [isRatingModalOpen, setIsRatingModalOpen] = useState(false);

  const fetchStores = async () => {
    setLoading(true);
    try {
      const data = await api.getStores();
      setStores(data?.stores || data || []);
    } catch {
      addToast('Failed to load stores', 'error');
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
      setSortOrder('asc');
    }
  };

  const filteredStores = useMemo(() => {
    const q = searchQuery.toLowerCase();
    const result = stores.filter((store) => {
      const nameMatch = store.name?.toLowerCase().includes(q);
      const addressMatch = store.address?.toLowerCase().includes(q);
      return nameMatch || addressMatch;
    });

    result.sort((a, b) => {
      let valA = a[sortField] ?? '';
      let valB = b[sortField] ?? '';

      if (sortField === 'avgRating' || sortField === 'userRating') {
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
  }, [stores, searchQuery, sortField, sortOrder]);

  const openRatingModal = (store) => {
    setActiveModalStore(store);
    setIsRatingModalOpen(true);
  };

  const handleSubmitRating = async (storeId, ratingValue) => {
    try {
      await api.submitRating(storeId, ratingValue);
      addToast('Rating submitted successfully', 'success');
      await fetchStores();
    } catch (err) {
      addToast(err.message || 'Failed to submit rating', 'error');
    }
  };

  return (
    <div>
      <div className="dashboard-header">
        <div>
          <h1 className="page-title">Store Directory</h1>
          <p className="page-subtitle">
            Explore registered local stores, inspect average feedback, and submit your ratings
          </p>
        </div>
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

        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
          <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Sort by:</span>
          <button
            onClick={() => handleSort('name')}
            className={`btn btn-sm ${sortField === 'name' ? 'btn-primary' : 'btn-secondary'}`}
          >
            Name <ArrowUpDown size={12} />
          </button>
          <button
            onClick={() => handleSort('avgRating')}
            className={`btn btn-sm ${sortField === 'avgRating' ? 'btn-primary' : 'btn-secondary'}`}
          >
            Overall Rating <ArrowUpDown size={12} />
          </button>
        </div>
      </div>

      {filteredStores.length === 0 ? (
        <div
          className="glass-panel"
          style={{ padding: '4rem 2rem', textAlign: 'center', color: 'var(--text-secondary)' }}
        >
          <p style={{ fontSize: '1.1rem', marginBottom: '0.5rem' }}>No stores found</p>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
            Try adjusting your search query for Name or Address
          </p>
        </div>
      ) : (
        <div className="store-grid">
          {filteredStores.map((store) => {
            const hasRated = store.userRating !== undefined && store.userRating !== null && store.userRating > 0;

            return (
              <div key={store.id} className="glass-panel store-card card-hover">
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
                      padding: '0.85rem',
                      borderRadius: 'var(--radius-md)',
                      background: 'rgba(255, 255, 255, 0.02)',
                      border: '1px solid var(--border-glass)',
                      marginBottom: '1rem',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.65rem'
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                        Overall Community Rating:
                      </span>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                        <StarRating rating={store.avgRating || 0} size={15} showLabel={true} />
                        <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                          ({store.totalRatings || 0})
                        </span>
                      </div>
                    </div>

                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        paddingTop: '0.5rem',
                        borderTop: '1px solid rgba(255, 255, 255, 0.05)'
                      }}
                    >
                      <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                        Your Submitted Rating:
                      </span>
                      {hasRated ? (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                          <span className="rating-badge">
                            <Star size={13} fill="#fbbf24" />
                            {store.userRating} / 5
                          </span>
                        </div>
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
