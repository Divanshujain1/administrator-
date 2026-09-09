import React, { useState } from 'react';
import { Star } from 'lucide-react';

export const StarRating = ({
  rating = 0,
  max = 5,
  size = 18,
  interactive = false,
  onRate,
  showLabel = false
}) => {
  const [hoverRating, setHoverRating] = useState(0);

  const labels = {
    1: '1 - Poor',
    2: '2 - Fair',
    3: '3 - Good',
    4: '4 - Very Good',
    5: '5 - Excellent'
  };

  const effectiveRating = interactive && hoverRating > 0 ? hoverRating : rating;

  return (
    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}>
      <div className="star-row">
        {[...Array(max)].map((_, index) => {
          const starValue = index + 1;
          const isFilled = effectiveRating >= starValue;
          const isHalf = !isFilled && effectiveRating >= starValue - 0.5;

          return (
            <span
              key={index}
              className={interactive ? 'star-interactive' : ''}
              onMouseEnter={() => interactive && setHoverRating(starValue)}
              onMouseLeave={() => interactive && setHoverRating(0)}
              onClick={() => interactive && onRate && onRate(starValue)}
              style={{ display: 'inline-flex' }}
            >
              <Star
                size={size}
                fill={isFilled ? '#f59e0b' : isHalf ? 'url(#half-grad)' : 'transparent'}
                color={isFilled || isHalf ? '#f59e0b' : '#4b5563'}
                strokeWidth={1.75}
              />
            </span>
          );
        })}
      </div>

      {showLabel && interactive && (
        <span style={{ fontSize: '0.85rem', color: '#fbbf24', fontWeight: 600, minWidth: '90px' }}>
          {labels[effectiveRating] || 'Select rating'}
        </span>
      )}

      {showLabel && !interactive && rating > 0 && (
        <span style={{ fontSize: '0.85rem', fontWeight: 700, color: '#f59e0b' }}>
          {Number(rating).toFixed(1)}
        </span>
      )}
    </div>
  );
};
