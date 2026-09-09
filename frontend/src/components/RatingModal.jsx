import React, { useState } from 'react';
import { StarRating } from './StarRating';
import { X, Check } from 'lucide-react';

export const RatingModal = ({ store, currentRating, isOpen, onClose, onSubmit }) => {
  const [rating, setRating] = useState(currentRating || 5);
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen || !store) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await onSubmit(store.id, rating);
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-dialog" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3 style={{ fontSize: '1.2rem' }}>
            {currentRating ? 'Modify Store Rating' : 'Rate this Store'}
          </h3>
          <button className="close-btn" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div style={{ marginBottom: '1.25rem' }}>
              <h4 style={{ fontSize: '1.1rem', marginBottom: '0.25rem' }}>{store.name}</h4>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{store.address}</p>
            </div>

            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '1rem',
                padding: '1.75rem',
                background: 'rgba(255, 255, 255, 0.02)',
                borderRadius: 'var(--radius-lg)',
                border: '1px solid var(--border-glass)'
              }}
            >
              <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', fontWeight: 500 }}>
                Select rating between 1 and 5 stars
              </div>

              <StarRating
                rating={rating}
                interactive={true}
                size={34}
                onRate={(val) => setRating(val)}
                showLabel={true}
              />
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
              disabled={submitting}
            >
              <Check size={16} />
              {submitting ? 'Submitting...' : currentRating ? 'Update Rating' : 'Submit Rating'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
