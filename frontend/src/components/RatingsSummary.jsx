import React from 'react';
import { FiStar } from 'react-icons/fi';

const ProgressBar = ({ value, colorClass }) => (
  <div className="w-full bg-neutral-border rounded-full h-2">
    <div className={`${colorClass} h-2 rounded-full`} style={{ width: `${value}%` }}></div>
  </div>
);

const RatingsSummary = ({ reviews = [], averageRating = 0 }) => {
  const totalReviews = reviews.length;
  if (totalReviews === 0) {
    return (
      <div className="text-center py-8">
        <p className="text-text-secondary">No reviews yet for this product.</p>
      </div>
    );
  }

  const ratingCounts = [5, 4, 3, 2, 1].map(stars => {
    const count = reviews.filter(r => r.rating === stars).length;
    return {
      stars,
      count,
      percentage: totalReviews > 0 ? (count / totalReviews) * 100 : 0,
    };
  });

  const ratingColors = {
    5: 'bg-green-500',
    4: 'bg-lime-500',
    3: 'bg-yellow-500',
    2: 'bg-orange-500',
    1: 'bg-red-500',
  };

  return (
    <div className="grid md:grid-cols-2 gap-8 items-center">
      <div className="flex flex-col items-center justify-center text-center p-6 bg-neutral-bg rounded-xl">
        <p className="text-sm text-text-secondary mb-1">Average Rating</p>
        <p className="text-5xl font-bold font-display text-text-primary">{averageRating.toFixed(1)}</p>
        <div className="flex items-center my-2">
          {[...Array(5)].map((_, i) => (
            <FiStar key={i} size={20} className={`
              ${i < Math.round(averageRating) ? 'text-yellow-400 fill-current' : 'text-neutral-border'}
            `} />
          ))}
        </div>
        <p className="text-sm text-text-secondary">Based on {totalReviews} reviews</p>
      </div>
      <div className="space-y-3">
        {ratingCounts.map(({ stars, count, percentage }) => (
          <div key={stars} className="flex items-center gap-4">
            <div className="flex items-center gap-1 text-sm text-text-secondary w-12">
              {stars} <FiStar size={14} />
            </div>
            <div className="flex-grow">
              <ProgressBar value={percentage} colorClass={ratingColors[stars]} />
            </div>
            <p className="text-sm text-text-secondary font-medium w-8 text-right">{count}</p>
          </div>
        ))}
      </div>
    </div>
  );
};

export default RatingsSummary;

