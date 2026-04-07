import { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { FiShoppingCart, FiArrowLeft, FiMinus, FiPlus, FiPackage, FiStar, FiTruck, FiShield, FiCheckCircle, FiClock } from 'react-icons/fi';

// Import Swiper React components
import { Swiper, SwiperSlide } from 'swiper/react';
import { FreeMode, Navigation, Thumbs } from 'swiper/modules';

// Import Swiper styles
import 'swiper/css';
import 'swiper/css/free-mode';
import 'swiper/css/navigation';
import 'swiper/css/thumbs';

import { useFetch, useAsync } from '../hooks/index.js';
import { productApi } from '../api/index.js';
import { addItem } from '../store/slices/cartSlice.js';
import { formatNPR, resolveImageUrl } from '../utils/index.js';
import { PageLoader, Alert, StarRating } from '../components/ui/index.jsx';
import RatingsSummary from '../components/RatingsSummary.jsx';
import { toast } from 'react-toastify';

const COLOR_TOKENS = {
  black: '#111827',
  white: '#f8fafc',
  blue: '#2563eb',
  red: '#dc2626',
  green: '#16a34a',
  yellow: '#ca8a04',
  orange: '#ea580c',
  purple: '#7c3aed',
  pink: '#db2777',
  gray: '#6b7280',
  silver: '#9ca3af',
  gold: '#d4af37',
};

const formatSpecLabel = (label) =>
  label
    .replace(/[_-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\b\w/g, (ch) => ch.toUpperCase());

const inferColor = (raw) => {
  const token = String(raw || '').toLowerCase();
  const match = Object.keys(COLOR_TOKENS).find((key) => token.includes(key));
  return match ? COLOR_TOKENS[match] : '#d1d5db';
};

// Product details page with add to cart and review submission features.
export default function ProductPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { user } = useSelector((s) => s.auth);
  const [qty, setQty] = useState(1);
  const [thumbsSwiper, setThumbsSwiper] = useState(null);
  const [reviewForm, setReviewForm] = useState({ rating: 5, comment: '' });
  const [showReviewForm, setShowReviewForm] = useState(false);

  const { data: product, loading, error, refetch } = useFetch(
    () => productApi.getById(id), [id]
  );

  const { execute: submitReview, loading: reviewLoading } = useAsync(
    (data) => productApi.createReview(product?._id || id, data)
  );

  const handleAddToCart = () => {
    dispatch(addItem({ ...product, qty }));
    toast.success(`${product.name} added to cart`);
  };

  const handleReview = async (e) => {
    e.preventDefault();
    try {
      await submitReview(reviewForm);
      toast.success('Review submitted');
      setShowReviewForm(false);
      setReviewForm({ rating: 5, comment: '' });
      refetch(id);
    } catch (err) {
      toast.error(err.message);
    }
  };

  if (loading) return <PageLoader />;
  if (error) return <div className="section py-8"><Alert type="error">{error}</Alert></div>;
  if (!product) return null;

  const images = product.images?.length ? product.images : [];
  const gallery = images.length
    ? images
    : ['data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="800" height="800"><rect width="100%" height="100%" fill="%23f8fafc"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" fill="%2394a3b8" font-family="Arial" font-size="28">Image not available</text></svg>'];
  const discount = product.comparePrice > product.price
    ? Math.round(((product.comparePrice - product.price) / product.comparePrice) * 100) : 0;
  const specs = Object.entries(product.attributes || {});
  const coreFeatures = Array.isArray(product.coreFeatures) ? product.coreFeatures : [];
  const colors = Array.isArray(product.availableColors) ? product.availableColors : [];
  const canLoopMainGallery = gallery.length > 1;
  const canLoopThumbs = gallery.length > 4;
  const specPriority = ['model', 'processor', 'storage', 'ram', 'battery', 'network', 'warranty'];
  const sortedSpecs = [...specs].sort((a, b) => {
    const aIdx = specPriority.indexOf(String(a[0]).toLowerCase());
    const bIdx = specPriority.indexOf(String(b[0]).toLowerCase());
    if (aIdx === -1 && bIdx === -1) return String(a[0]).localeCompare(String(b[0]));
    if (aIdx === -1) return 1;
    if (bIdx === -1) return -1;
    return aIdx - bIdx;
  });
  const warrantyText = product.attributes?.warranty || 'Warranty terms as per seller policy';

  return (
    <div className="page section py-8">
      <button onClick={() => navigate(-1)}
        className="btn-ghost btn-sm mb-6 text-text-secondary">
        <FiArrowLeft size={16} /> Back
      </button>

      <div className="grid md:grid-cols-2 gap-10 lg:gap-16 mb-12">
        {/* Images */}
        <div>
          <Swiper
            style={{
              '--swiper-navigation-color': '#fff',
              '--swiper-pagination-color': '#fff',
            }}
            loop={canLoopMainGallery}
            spaceBetween={10}
            navigation={true}
            thumbs={{ swiper: thumbsSwiper && !thumbsSwiper.destroyed ? thumbsSwiper : null }}
            modules={[FreeMode, Navigation, Thumbs]}
            className="aspect-square bg-neutral-bg rounded-2xl overflow-hidden border border-neutral-border mb-3"
          >
            {gallery.map((img, i) => (
              <SwiperSlide key={i}>
                <img src={resolveImageUrl(img)} alt={`${product.name} image ${i + 1}`} className="w-full h-full object-cover" />
              </SwiperSlide>
            ))}
          </Swiper>
          <Swiper
            onSwiper={setThumbsSwiper}
            loop={canLoopThumbs}
            spaceBetween={10}
            slidesPerView={4}
            freeMode={true}
            watchSlidesProgress={true}
            modules={[FreeMode, Navigation, Thumbs]}
            className="h-20"
          >
            {gallery.map((img, i) => (
              <SwiperSlide key={i} className="rounded-lg overflow-hidden border-2 border-transparent hover:border-action-primary cursor-pointer">
                 <img src={resolveImageUrl(img)} alt={`thumbnail ${i + 1}`} className="w-full h-full object-cover" />
              </SwiperSlide>
            ))}
          </Swiper>
        </div>

        {/* Details */}
        <div>
          <div className="flex flex-wrap gap-2 mb-3">
            <span className="badge bg-action-primary/10 text-action-primary">{product.category.name}</span>
          </div>

          <h1 className="font-display text-3xl lg:text-4xl font-bold text-text-primary mb-2">{product.name}</h1>
          <p className="text-sm text-text-secondary mb-3">Brand: <span className="text-text-primary font-medium">{product.brand}</span></p>

          {product.vendor?.name ? (
            <div className="mb-3 rounded-lg border border-neutral-border bg-neutral-bg px-3 py-2">
              <p className="text-xs text-text-secondary">
                Sold by <span className="font-semibold text-text-primary">{product.vendor.name}</span>
              </p>
              <p className="text-[11px] text-text-secondary mt-0.5">
                Seller rating: {Number(product.vendor.rating || 0).toFixed(1)} / 5 ({product.vendor.numReviews || 0} reviews)
                {' - '}Dispatch SLA: {product.vendor.business?.shippingSlaHours || 24} hrs
              </p>
            </div>
          ) : null}

          <StarRating value={product.rating} numReviews={product.numReviews} />

          <div className="my-5 pb-5 border-b border-neutral-border">
            <div className="flex items-baseline gap-3">
              <span className="font-display text-4xl font-bold text-action-primary">{formatNPR(product.price)}</span>
              {discount > 0 && (
                <>
                  <span className="text-text-secondary line-through text-lg">{formatNPR(product.comparePrice)}</span>
                  <span className="badge bg-error text-white">-{discount}%</span>
                </>
              )}
            </div>
          </div>

          <div className="mb-6 rounded-xl border border-neutral-border bg-neutral-bg/70 p-4">
            <h3 className="text-sm font-semibold text-text-primary uppercase tracking-wide mb-2">Product Overview</h3>
            <p className="text-text-secondary leading-relaxed">{product.description}</p>
          </div>

          {coreFeatures.length > 0 && (
            <div className="mb-6">
              <h3 className="text-sm font-semibold text-text-primary uppercase tracking-wide mb-2">Core Features</h3>
              <ul className="space-y-2">
                {coreFeatures.map((feature, idx) => (
                  <li key={`${feature}-${idx}`} className="rounded-lg border border-neutral-border bg-neutral-bg px-3 py-2 text-sm text-text-primary flex items-start gap-2">
                    <FiCheckCircle className="mt-0.5 text-action-primary" size={14} />
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {colors.length > 0 && (
            <div className="mb-6">
              <h3 className="text-sm font-semibold text-text-primary uppercase tracking-wide mb-2">Available Colors</h3>
              <div className="flex flex-wrap gap-2">
                {colors.map((color, idx) => (
                  <span key={`${color}-${idx}`} className="inline-flex items-center gap-2 rounded-full border border-neutral-border bg-white px-3 py-1 text-xs font-medium text-text-primary">
                    <span className="h-3 w-3 rounded-full border border-neutral-border/70" style={{ backgroundColor: inferColor(color) }} />
                    {color}
                  </span>
                ))}
              </div>
            </div>
          )}

          {sortedSpecs.length > 0 && (
            <div className="mb-6">
              <h3 className="text-sm font-semibold text-text-primary uppercase tracking-wide mb-2">Key Specifications</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {sortedSpecs.map(([key, value]) => (
                  <div key={key} className="rounded-lg border border-neutral-border bg-neutral-bg px-3 py-2">
                    <p className="text-[11px] text-text-secondary uppercase tracking-wide">{formatSpecLabel(key)}</p>
                    <p className="text-sm font-medium text-text-primary">{String(value)}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="flex items-center gap-2 mb-5">
            <FiPackage size={15} className={product.countInStock > 0 ? 'text-success' : 'text-error'} />
            <span className={`text-sm font-medium ${product.countInStock > 0 ? 'text-success' : 'text-error'}`}>
              {product.countInStock > 0 ? `In Stock (${product.countInStock} units)` : 'Out of Stock'}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 mb-5 text-xs">
            <div className="rounded-lg border border-neutral-border bg-neutral-bg px-3 py-2 text-text-secondary">
              <p className="font-semibold text-text-primary mb-0.5 flex items-center gap-1"><FiTruck size={12} /> Delivery</p>
              <p>Fast dispatch across Nepal</p>
            </div>
            <div className="rounded-lg border border-neutral-border bg-neutral-bg px-3 py-2 text-text-secondary">
              <p className="font-semibold text-text-primary mb-0.5 flex items-center gap-1"><FiShield size={12} /> Protection</p>
              <p>Secure payment and easy returns</p>
            </div>
            <div className="rounded-lg border border-neutral-border bg-neutral-bg px-3 py-2 text-text-secondary">
              <p className="font-semibold text-text-primary mb-0.5 flex items-center gap-1"><FiClock size={12} /> Warranty</p>
              <p>{warrantyText}</p>
            </div>
          </div>

          {product.countInStock > 0 && (
            <div className="flex items-center gap-4 mb-5">
              <span className="label mb-0 text-text-secondary">Quantity:</span>
              <div className="flex items-center border border-neutral-border rounded-lg overflow-hidden">
                <button onClick={() => setQty((q) => Math.max(1, q - 1))} className="px-3 py-2 hover:bg-neutral-bg transition-colors"><FiMinus size={13} /></button>
                <span className="w-10 text-center text-sm font-semibold">{qty}</span>
                <button onClick={() => setQty((q) => Math.min(product.countInStock, q + 1))} className="px-3 py-2 hover:bg-neutral-bg transition-colors"><FiPlus size={13} /></button>
              </div>
            </div>
          )}

          <button onClick={handleAddToCart} disabled={!product.countInStock}
            className="btn-primary w-full">
            <FiShoppingCart /> Add to Cart
          </button>
        </div>
      </div>

      {/* Reviews */}
      <div className="bg-neutral-surface rounded-xl shadow-md p-6 md:p-8">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-6">
          <h2 className="font-display text-2xl font-bold mb-2 md:mb-0">Ratings & Reviews</h2>
          {user && !showReviewForm && (
            <button onClick={() => setShowReviewForm(true)} className="btn-primary btn-sm self-start md:self-center">
              Write a Review
            </button>
          )}
        </div>

        <div className="mb-8">
          <RatingsSummary reviews={product.reviews} averageRating={product.rating} />
        </div>

        {showReviewForm && (
          <form onSubmit={handleReview} className="bg-neutral-bg p-5 mb-6 border border-neutral-border rounded-lg animate-fade-in">
            <div className="mb-3">
              <label className="label">Rating</label>
              <div className="flex gap-2">
                {[1,2,3,4,5].map((s) => (
                  <button type="button" key={s} onClick={() => setReviewForm((f) => ({ ...f, rating: s }))}>
                    <FiStar size={22} className={s <= reviewForm.rating ? 'text-yellow-400 fill-current' : 'text-neutral-border'} />
                  </button>
                ))}
              </div>
            </div>
            <div className="mb-4">
              <label className="label">Comment</label>
              <textarea rows={3} className="input resize-none w-full"
                value={reviewForm.comment}
                onChange={(e) => setReviewForm((f) => ({ ...f, comment: e.target.value }))}
                required />
            </div>
            <div className="flex gap-2">
              <button type="submit" className="btn-primary btn-sm" disabled={reviewLoading}>
                {reviewLoading ? 'Submitting...' : 'Submit Review'}
              </button>
              <button type="button" onClick={() => setShowReviewForm(false)} className="btn-ghost btn-sm">Cancel</button>
            </div>
          </form>
        )}

        {!user && (
          <Alert type="info" className="mb-6">
            <Link to="/login" className="font-semibold text-action-primary hover:underline">Sign in</Link> to write a review.
          </Alert>
        )}

        <div>
            <h3 className="text-lg font-semibold text-text-primary mb-4">
                Showing {product.reviews.length} reviews
            </h3>
            {product.reviews?.length === 0 ? (
            <p className="text-text-secondary text-sm">There are no reviews for this product yet.</p>
            ) : (
            <div className="space-y-6">
                {product.reviews.map((r) => (
                <div key={r._id} className="border-b border-neutral-border last:border-0 pb-6 last:pb-0">
                    <div className="flex items-center mb-2">
                        <div className="w-10 h-10 rounded-full bg-action-primary/10 text-action-primary font-bold text-lg flex items-center justify-center mr-3">
                            {r.name.charAt(0)}
                        </div>
                        <div>
                            <span className="font-semibold text-sm text-text-primary">{r.name}</span>
                            <p className="text-xs text-text-secondary">{new Date(r.createdAt).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</p>
                        </div>
                    </div>
                    <div className="ml-[52px]">
                      <StarRating value={r.rating} size={14} />
                      <p className="text-sm text-text-secondary mt-2 prose prose-sm max-w-none">{r.comment}</p>
                    </div>
                </div>
                ))}
            </div>
            )}
        </div>
      </div>
    </div>
  );
}

