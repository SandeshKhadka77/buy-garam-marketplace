import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { FiArrowRight, FiShield, FiTruck, FiRefreshCw, FiHeadphones, FiChevronLeft, FiChevronRight, FiPercent, FiClock, FiStar, FiPackage } from 'react-icons/fi';
import { useFetch } from '../hooks/index.js';
import { productApi, categoryApi, vendorApi } from '../api/index.js';
import ProductCard from '../components/ProductCard.jsx';
import { ProductSkeleton, Alert, EmptyState } from '../components/ui/index.jsx';
import { resolveImageUrl } from '../utils/index.js';

const FEATURES = [
  { Icon: FiTruck, label: 'Fast Delivery', desc: 'Across all major cities in Nepal' },
  { Icon: FiShield, label: 'Buyer Protection', desc: 'Genuine products & secure payments' },
  { Icon: FiRefreshCw, label: 'Easy Returns', desc: 'Hassle-free return policy' },
  { Icon: FiHeadphones, label: '24/7 Support', desc: 'Dedicated customer support' },
];

export default function HomePage() {
  const { data: productsData, loading: productsLoading, error: productsError } = useFetch(() => productApi.getAll({ limit: 8, sort: '-createdAt' }));
  const { data: categoriesData, loading: categoriesLoading, error: categoriesError } = useFetch(() => categoryApi.getAll({ limit: 8 }));
  const { data: vendorsData, loading: vendorsLoading } = useFetch(() => vendorApi.getTop({ limit: 6 }));
  const { data: bestSellersData, loading: bestSellersLoading } = useFetch(() => vendorApi.getTop({ limit: 4, mode: 'best' }));
  const { data: fastestDispatchData, loading: fastestDispatchLoading } = useFetch(() => vendorApi.getTop({ limit: 4, mode: 'fastest' }));

  const trendingProducts = productsData?.products || [];
  const trustedVendors = vendorsData?.vendors || [];
  const bestSellerStores = bestSellersData?.vendors || [];
  const fastestStores = fastestDispatchData?.vendors || [];
  const categories = categoriesData?.categories || [];
  const rootCategories = categories.filter((category) => !category.parent).slice(0, 8);
  const [activeSlide, setActiveSlide] = useState(0);

  const sliderItems = useMemo(() => {
    const discounted = trendingProducts
      .filter((p) => p.images?.length)
      .slice(0, 5)
      .map((product) => {
        const hasDiscount = product.comparePrice > 0 && product.comparePrice > product.price;
        const discount = hasDiscount
          ? Math.round(((product.comparePrice - product.price) / product.comparePrice) * 100)
          : 0;

        return {
          id: product._id,
          title: product.name,
          subtitle: hasDiscount ? `Save up to ${discount}% today` : 'Fresh arrivals now live',
          cta: hasDiscount ? 'Shop This Deal' : 'View Product',
          to: `/product/${product.slug}`,
          image: resolveImageUrl(product.images?.[0]),
        };
      });

    if (discounted.length > 0) return discounted;

    return [
      {
        id: 'fallback-1',
        title: 'Weekend Mega Offers',
        subtitle: 'Limited deals across top categories',
        cta: 'Explore Offers',
        to: '/products?hasDiscount=true',
        image: '',
      },
      {
        id: 'fallback-2',
        title: 'Top New Arrivals',
        subtitle: 'Curated products from trusted sellers',
        cta: 'Start Shopping',
        to: '/products',
        image: '',
      },
    ];
  }, [trendingProducts]);

  useEffect(() => {
    if (sliderItems.length <= 1) return undefined;

    const timer = window.setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % sliderItems.length);
    }, 4500);

    return () => window.clearInterval(timer);
  }, [sliderItems]);

  useEffect(() => {
    if (activeSlide >= sliderItems.length) {
      setActiveSlide(0);
    }
  }, [activeSlide, sliderItems.length]);

  const currentSlide = sliderItems[activeSlide] || sliderItems[0];
  const changeSlide = (direction) => {
    setActiveSlide((prev) => {
      const total = sliderItems.length;
      if (direction === 'next') return (prev + 1) % total;
      return (prev - 1 + total) % total;
    });
  };

  return (
    <div className="page bg-neutral-bg">
      {/* Offer Slider */}
      <section className="section py-8 md:py-10">
        <div className="relative overflow-hidden rounded-3xl border border-neutral-border bg-white shadow-sm">
          <div className="absolute inset-y-0 right-0 w-1/2 bg-gradient-to-l from-blue-100/60 to-transparent pointer-events-none" />

          <div className="relative grid md:grid-cols-[1fr_1.2fr] gap-4 md:gap-8 items-center p-5 sm:p-7 md:p-10">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full bg-blue-50 border border-blue-100 px-3 py-1 text-xs font-semibold text-action-primary mb-3">
                <FiPercent size={14} /> Limited Time Offers
              </span>
              <h1 className="font-display text-2xl sm:text-3xl md:text-4xl font-extrabold text-text-primary leading-tight mb-3">
                {currentSlide?.title}
              </h1>
              <p className="text-text-secondary text-sm sm:text-base mb-5">{currentSlide?.subtitle}</p>

              <div className="flex flex-wrap items-center gap-3">
                <Link to={currentSlide?.to || '/products'} className="btn btn-primary">
                  {currentSlide?.cta || 'Shop Now'} <FiArrowRight />
                </Link>
                <Link to="/products" className="btn btn-secondary">
                  Browse Products
                </Link>
              </div>

              <div className="flex items-center gap-2 mt-5">
                {sliderItems.map((item, index) => (
                  <button
                    key={item.id}
                    type="button"
                    aria-label={`Go to slide ${index + 1}`}
                    onClick={() => setActiveSlide(index)}
                    className={`h-2 rounded-full transition-all ${activeSlide === index ? 'w-6 bg-action-primary' : 'w-2 bg-neutral-border hover:bg-slate-300'}`}
                  />
                ))}
              </div>
            </div>

            <div className="relative rounded-2xl overflow-hidden border border-neutral-border bg-neutral-bg aspect-[16/10]">
              {currentSlide?.image ? (
                <img
                  src={currentSlide.image}
                  alt={currentSlide.title}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="h-full w-full bg-gradient-to-br from-blue-200 via-blue-100 to-slate-50" />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent" />

              <button
                type="button"
                aria-label="Previous slide"
                onClick={() => changeSlide('prev')}
                className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/85 text-text-primary flex items-center justify-center shadow-sm hover:bg-white"
              >
                <FiChevronLeft size={18} />
              </button>
              <button
                type="button"
                aria-label="Next slide"
                onClick={() => changeSlide('next')}
                className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/85 text-text-primary flex items-center justify-center shadow-sm hover:bg-white"
              >
                <FiChevronRight size={18} />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Feature Chips */}
      <section className="section pb-4 md:pb-6">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {FEATURES.map((feature) => (
            <div key={feature.label} className="rounded-xl bg-white border border-neutral-border p-3">
              <feature.Icon className="h-5 w-5 text-action-primary mb-2" />
              <p className="text-sm font-semibold text-text-primary">{feature.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Trending Products */}
      <section className="section py-8 md:py-10">
        <div className="flex justify-between items-center mb-6">
          <h2 className="section-title">Trending Products</h2>
          <Link to="/products" className="btn btn-ghost">View All</Link>
        </div>
        {productsLoading ? (
          <div className="grid grid-cols-1 min-[420px]:grid-cols-2 md:grid-cols-4 gap-4">
            {Array.from({ length: 8 }).map((_, i) => <ProductSkeleton key={i} />)}
          </div>
        ) : productsError ? (
          <Alert type="error">{productsError?.message || productsError}</Alert>
        ) : trendingProducts.length === 0 ? (
          <EmptyState
            icon={FiPackage}
            title="No products published yet"
            message="Listings will appear here as soon as sellers publish approved products."
            action={<Link to="/products" className="btn btn-primary btn-sm">Browse Catalog</Link>}
          />
        ) : (
          <div className="grid grid-cols-1 min-[420px]:grid-cols-2 md:grid-cols-4 gap-4">
            {trendingProducts.map((product) => (
              <ProductCard key={product._id} product={product} />
            ))}
          </div>
        )}
      </section>

      {/* Shop by Category */}
      <section className="section py-12 md:py-14">
        <div className="flex justify-between items-center mb-6">
          <h2 className="section-title">Shop by Category</h2>
          <Link to="/products" className="btn btn-ghost">View All</Link>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-5">
          {categoriesLoading && Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="bg-neutral-surface rounded-2xl h-28 animate-pulse"></div>
          ))}
          {categoriesError && <Alert type="error">{categoriesError?.message || categoriesError}</Alert>}
          {!categoriesLoading && !categoriesError && rootCategories.length === 0 && (
            <div className="col-span-2 md:col-span-4 rounded-xl border border-neutral-border bg-white p-5 text-center">
              <p className="font-medium text-text-primary">Categories are being prepared</p>
              <p className="text-sm text-text-secondary mt-1">Please check back in a moment.</p>
            </div>
          )}
          {rootCategories.map((cat, index) => (
            <Link
              key={cat._id}
              to={`/products?department=${cat.slug}`}
              className="group relative overflow-hidden rounded-2xl border border-neutral-border bg-white p-4 hover:shadow-md transition-all"
            >
              <div className="absolute -right-5 -top-5 h-16 w-16 rounded-full bg-blue-100/70 blur-xl" />
              <div className="relative">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-100 to-red-100 text-action-primary font-bold flex items-center justify-center mb-3">
                  {String(cat.name || '?').charAt(0).toUpperCase()}
                </div>
                <p className="font-semibold text-text-primary">{cat.name}</p>
                <span className="text-xs text-action-primary group-hover:underline">Explore now</span>
                <p className="text-[11px] text-text-secondary mt-1">Category #{index + 1}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Trusted Stores */}
      <section className="section py-8 md:py-10">
        <div className="flex justify-between items-center mb-6">
          <h2 className="section-title">Trusted Stores</h2>
          <Link to="/products" className="btn btn-ghost">Shop by Seller</Link>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {vendorsLoading && Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="rounded-xl border border-neutral-border bg-white h-36 animate-pulse" />
          ))}

          {trustedVendors.map((vendor) => (
            <Link
              key={vendor._id}
              to={`/products?seller=${encodeURIComponent(vendor.name)}`}
              className="rounded-xl border border-neutral-border bg-white p-4 hover:shadow-md transition-shadow"
            >
              <div className="flex items-start gap-3">
                <div className="w-12 h-12 rounded-lg bg-neutral-bg border border-neutral-border overflow-hidden flex items-center justify-center">
                  {vendor.logo ? (
                    <img src={resolveImageUrl(vendor.logo)} alt={vendor.name} className="w-full h-full object-cover" />
                  ) : (
                    <span className="font-semibold text-action-primary">{String(vendor.name || 'S').charAt(0)}</span>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-text-primary line-clamp-1">{vendor.name}</p>
                  <p className="text-xs text-text-secondary line-clamp-1">{vendor.city}</p>
                  <div className="flex flex-wrap items-center gap-2 mt-2 text-[11px] text-text-secondary">
                    <span className="inline-flex items-center gap-1"><FiStar size={11} className="text-amber-500" /> {Number(vendor.rating || 0).toFixed(1)}</span>
                    <span>{vendor.numReviews || 0} reviews</span>
                    <span>{vendor.activeProducts || 0} listings</span>
                  </div>
                  <p className="text-[11px] text-text-secondary mt-1 inline-flex items-center gap-1">
                    <FiClock size={11} /> Dispatch in ~{vendor.shippingSlaHours || 24}h
                  </p>
                </div>
              </div>
            </Link>
          ))}

          {!vendorsLoading && trustedVendors.length === 0 && (
            <div className="sm:col-span-2 lg:col-span-3 rounded-xl border border-neutral-border bg-white p-5 text-center">
              <p className="font-medium text-text-primary">Trusted stores will appear here soon</p>
              <p className="text-sm text-text-secondary mt-1">Seller onboarding is in progress.</p>
            </div>
          )}
        </div>
      </section>

      {/* Store Lanes */}
      <section className="section py-8 md:py-10">
        <div className="grid lg:grid-cols-2 gap-5">
          <div className="rounded-2xl border border-neutral-border bg-white p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-bold text-text-primary">Best Seller Stores</h3>
              <Link to="/products?trustedSeller=true" className="text-sm text-action-primary hover:underline">Explore</Link>
            </div>
            <div className="space-y-3">
              {bestSellersLoading && Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="h-12 rounded-lg bg-neutral-bg animate-pulse" />
              ))}
              {bestSellerStores.map((vendor) => (
                <Link key={vendor._id} to={`/products?seller=${encodeURIComponent(vendor.name)}`} className="flex items-center justify-between rounded-lg border border-neutral-border px-3 py-2 hover:bg-neutral-bg transition-colors">
                  <div>
                    <p className="font-semibold text-text-primary text-sm">{vendor.name}</p>
                    <p className="text-xs text-text-secondary">{vendor.numReviews || 0} reviews</p>
                  </div>
                  <div className="text-xs font-semibold text-amber-600 inline-flex items-center gap-1">
                    <FiStar size={12} /> {Number(vendor.rating || 0).toFixed(1)}
                  </div>
                </Link>
              ))}
              {!bestSellersLoading && bestSellerStores.length === 0 && (
                <p className="text-sm text-text-secondary">No best-seller stores ranked yet.</p>
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-neutral-border bg-white p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-bold text-text-primary">Fastest Dispatch Stores</h3>
              <Link to="/products?fastDispatch=true" className="text-sm text-action-primary hover:underline">Explore</Link>
            </div>
            <div className="space-y-3">
              {fastestDispatchLoading && Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="h-12 rounded-lg bg-neutral-bg animate-pulse" />
              ))}
              {fastestStores.map((vendor) => (
                <Link key={vendor._id} to={`/products?seller=${encodeURIComponent(vendor.name)}`} className="flex items-center justify-between rounded-lg border border-neutral-border px-3 py-2 hover:bg-neutral-bg transition-colors">
                  <div>
                    <p className="font-semibold text-text-primary text-sm">{vendor.name}</p>
                    <p className="text-xs text-text-secondary">{vendor.activeProducts || 0} listings</p>
                  </div>
                  <div className="text-xs font-semibold text-action-primary inline-flex items-center gap-1">
                    <FiClock size={12} /> ~{vendor.shippingSlaHours || 24}h
                  </div>
                </Link>
              ))}
              {!fastestDispatchLoading && fastestStores.length === 0 && (
                <p className="text-sm text-text-secondary">Fast dispatch store data is not available yet.</p>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Special Offer Banner */}
      <section className="section py-12 md:py-14">
        <div className="bg-accent-dark text-white rounded-2xl p-8 md:p-12 flex justify-between items-center flex-wrap gap-6 shadow-md">
          <div>
            <h3 className="font-display text-3xl font-bold mb-2">Special Offer</h3>
            <p className="text-white/80">Get up to 50% off on selected products from top-rated sellers. Limited time only.</p>
          </div>
          <Link to="/products?hasDiscount=true" className="btn bg-white text-accent-dark hover:bg-neutral-border">
            Explore Offers
          </Link>
        </div>
      </section>

      {/* About Us */}
      <section id="about-us" className="section pb-14 md:pb-16">
        <div className="rounded-2xl border border-neutral-border bg-white p-6 md:p-8">
          <h3 className="font-display text-2xl md:text-3xl font-bold text-text-primary mb-3">About Us</h3>
          <p className="text-text-secondary leading-relaxed max-w-4xl">
            Buy Garam is a Nepal-first online marketplace focused on reliable delivery, trusted sellers, and real daily value.
            We connect shoppers with electronics, fashion, groceries, home essentials, and beauty products through a secure,
            customer-friendly shopping experience.
          </p>
        </div>
      </section>
    </div>
  );
}

