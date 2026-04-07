import { Link } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { FiShoppingCart } from 'react-icons/fi';
import { toast } from 'react-toastify';

import { addItem } from '../store/slices/cartSlice';
import { formatNPR, resolveImageUrl } from '../utils/index.js';
import { StarRating } from './ui/index.jsx';

export default function ProductCard({ product }) {
  const dispatch = useDispatch();
  const keySpecs = Object.entries(product.attributes || {}).slice(0, 2);

  const handleAdd = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (product.countInStock === 0) return;
    dispatch(addItem({ ...product, qty: 1 }));
    toast.success('Added to cart');
  };

  const discount = product.comparePrice > 0 && product.comparePrice > product.price
    ? Math.round(((product.comparePrice - product.price) / product.comparePrice) * 100)
    : 0;

  return (
    <Link
      to={`/product/${product.slug}`}
      className="bg-neutral-surface rounded-xl overflow-hidden group flex flex-col transition-all duration-300 border border-neutral-border hover:shadow-md hover:-translate-y-1"
    >
      {/* Image */}
      <div className="relative overflow-hidden bg-neutral-bg aspect-square">
        <img
          src={resolveImageUrl(product.images?.[0])}
          alt={product.name}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
          loading="lazy"
        />
        {discount > 0 && (
          <span className="absolute top-2.5 left-2.5 bg-accent-error text-white text-[10px] font-semibold px-2 py-0.5 rounded-full">
            -{discount}%
          </span>
        )}
        {product.countInStock === 0 && (
          <div className="absolute inset-0 bg-white/70 flex items-center justify-center">
            <span className="bg-error text-white text-xs font-semibold px-3 py-1 rounded-full">
              Out of Stock
            </span>
          </div>
        )}
      </div>

      {/* Info */}
      <div className="p-3.5 flex flex-col flex-1">
        <div className="min-h-[1rem] mb-1">
          {product.brand ? (
            <p className="text-[11px] uppercase tracking-wide text-text-secondary">
              {product.brand}
            </p>
          ) : null}
        </div>
        <h3 className="text-sm font-semibold text-text-primary line-clamp-2 group-hover:text-action-primary transition-colors mb-1.5 leading-snug min-h-[2.5rem]">
          {product.name}
        </h3>

        <div className="mb-1.5 min-h-[1.75rem]">
          {keySpecs.length > 0 ? (
            <div className="flex flex-wrap gap-1">
              {keySpecs.map(([key, value]) => (
                <span key={key} className="text-[10px] px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-100 max-w-full truncate">
                  {key.replace(/[_-]/g, ' ')}: {String(value)}
                </span>
              ))}
            </div>
          ) : null}
        </div>

        <div className="min-h-[1rem]">
          <StarRating value={product.rating} numReviews={product.numReviews} size={14} />
        </div>

        <div className="min-h-[1rem] mt-1">
          {product.vendor?.name ? (
            <p className="text-[11px] text-text-secondary line-clamp-1">
              Sold by <span className="font-semibold text-text-primary">{product.vendor.name}</span>
            </p>
          ) : null}
        </div>

        <div className="mt-auto pt-2 flex items-end justify-between gap-2">
          <div className="min-w-0">
            <p className="font-display text-base sm:text-lg font-bold text-text-primary leading-none">
              {formatNPR(product.price)}
            </p>
            {discount > 0 && (
              <p className="text-xs text-text-secondary line-through mt-0.5">
                {formatNPR(product.comparePrice)}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={handleAdd}
            disabled={product.countInStock === 0}
            aria-label="Add to cart"
            className="inline-flex items-center gap-1.5 rounded-lg bg-action-primary text-white text-[11px] sm:text-xs font-semibold px-2.5 sm:px-3 py-1.5 sm:py-2 whitespace-nowrap hover:bg-action-primary-hover transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <FiShoppingCart size={14} />
            Add
          </button>
        </div>
      </div>
    </Link>
  );
}

