import React, { useState, useEffect } from 'react';
import { StarRating } from './StarRating';
import { X, Check, Star, Sparkles } from 'lucide-react';

export const RatingModal = ({ store, currentRating, isOpen, onClose, onSubmit }) => {
  const [rating, setRating] = useState(currentRating || 5);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (store) {
      setRating(store.userRating || currentRating || 5);
    }
  }, [store, currentRating, isOpen]);

  if (!isOpen || !store) return null;

  const getRatingFeedback = (val) => {
    switch (val) {
      case 1:
        return { text: 'Disappointing Experience', color: '#ef4444', emoji: '😞' };
      case 2:
        return { text: 'Needs Improvement', color: '#f97316', emoji: '😐' };
      case 3:
        return { text: 'Satisfactory Service', color: '#eab308', emoji: '🙂' };
      case 4:
        return { text: 'Very Good / Recommended', color: '#3b82f6', emoji: '😃' };
      case 5:
        return { text: 'Exceptional Experience!', color: '#10b981', emoji: '🌟' };
      default:
        return { text: 'Select a rating', color: 'var(--text-muted)', emoji: '⭐' };
    }
  };

  const feedback = getRatingFeedback(rating);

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

  const isExistingReview = Boolean(store.userRating && store.userRating > 0);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div 
        className="modal-dialog" 
        style={{ maxWidth: '520px', width: '100%', borderRadius: '16px', overflow: 'hidden', padding: 0 }}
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
          <div>
            <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 700, color: '#ffffff' }}>
              {isExistingReview ? 'Modify Your Store Review' : 'Submit Customer Review'}
            </h3>
            <span style={{ fontSize: '0.8rem', color: 'rgba(255,255,255,0.75)' }}>
              Ratings range from 1 to 5 stars
            </span>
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

        <form onSubmit={handleSubmit}>
          <div style={{ padding: '1.5rem' }}>
            <div style={{
              background: '#f8fafc',
              border: '1px solid #e2e8f0',
              borderRadius: '12px',
              padding: '1rem 1.25rem',
              marginBottom: '1.25rem'
            }}>
              <h4 style={{ margin: '0 0 0.25rem 0', fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-dark)' }}>
                {store.name}
              </h4>
              <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--text-muted)', lineHeight: 1.4 }}>
                {store.address}
              </p>
            </div>

            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '1rem',
                padding: '1.75rem',
                background: '#ffffff',
                borderRadius: '12px',
                border: '2px dashed #cbd5e1'
              }}
            >
              <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Tap stars to select rating
              </div>

              <StarRating
                rating={rating}
                interactive={true}
                size={38}
                onRate={(val) => setRating(val)}
                showLabel={false}
              />

              <div style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.5rem',
                padding: '6px 14px',
                borderRadius: '20px',
                background: '#f1f5f9',
                border: '1px solid #e2e8f0'
              }}>
                <span style={{ fontSize: '1.1rem' }}>{feedback.emoji}</span>
                <span style={{ fontSize: '0.9rem', fontWeight: 700, color: feedback.color }}>
                  {rating} Stars: {feedback.text}
                </span>
              </div>
            </div>
          </div>

          <div style={{
            padding: '1rem 1.5rem',
            background: '#f8fafc',
            borderTop: '1px solid #e2e8f0',
            display: 'flex',
            justifyContent: 'flex-end',
            gap: '0.75rem'
          }}>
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
              style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
            >
              <Check size={16} />
              {submitting ? 'Saving Review...' : isExistingReview ? 'Update My Rating' : 'Submit My Rating'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
