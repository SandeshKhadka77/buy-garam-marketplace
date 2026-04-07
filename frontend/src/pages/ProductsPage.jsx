import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { FiX, FiChevronDown, FiSearch, FiSliders } from 'react-icons/fi';
import { Dialog, Transition } from '@headlessui/react';
import { Fragment } from 'react';

import { productApi } from '../api/index.js';
import { useAsync, useDebounce } from '../hooks/index.js';
import ProductCard from '../components/ProductCard.jsx';
import { ProductSkeleton, Alert, Pagination, Checkbox, Radio } from '../components/ui/index.jsx';
import { SORT_OPTIONS } from '../utils/index.js';

const FilterSection = ({ title, children }) => (
  <div className="py-4 border-b border-neutral-border">
    <h3 className="text-sm font-semibold text-text-secondary uppercase tracking-wider mb-3">{title}</h3>
    <div className="space-y-2">{children}</div>
  </div>
);

const PRICE_PRESETS = [
  { label: 'Under NPR 1,000', min: '', max: '1000' },
  { label: 'NPR 1,000 - 5,000', min: '1000', max: '5000' },
  { label: 'NPR 5,000 - 10,000', min: '5000', max: '10000' },
  { label: 'Above NPR 10,000', min: '10000', max: '' },
];

const RATING_OPTIONS = [
  { label: 'All Ratings', value: '' },
  { label: '4 stars & above', value: '4' },
  { label: '3 stars & above', value: '3' },
  { label: '2 stars & above', value: '2' },
];

const SORT_LABELS = Object.fromEntries(SORT_OPTIONS.map((item) => [item.value, item.label]));

const parseListParam = (value) =>
  (value || '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);

const FiltersPanel = ({ facets, params, setParam, setParams, toggleListParam, clearAll }) => {
  const {
    department,
    subCategories,
    brands,
    tags,
    sellers,
    specs,
    minPrice,
    maxPrice,
    minRating,
    minReviews,
    hasDiscount,
    inStock,
    featured,
    fastDispatch,
    trustedSeller,
  } = params;
  const hasFilters = department || subCategories.length > 0 || brands.length > 0 || tags.length > 0 || sellers.length > 0 || specs.length > 0 || minPrice || maxPrice || minRating || minReviews || hasDiscount || inStock || featured || fastDispatch || trustedSeller;
  const pricePresets = facets.priceRanges?.length ? facets.priceRanges : PRICE_PRESETS;

  return (
    <div className="space-y-1">
      <FilterSection title="Department">
        <Radio name="dept" value="" label="All Departments" checked={!department} onChange={() => setParam('department', '')} />
        {facets.departments.map((d) => (
          <Radio
            key={d.slug}
            name="dept"
            value={d.slug}
            label={`${d.name} (${d.count})`}
            checked={department === d.slug}
            onChange={() => setParams({ department: d.slug, subCategory: '' })}
          />
        ))}
      </FilterSection>

      <FilterSection title="Subcategory">
        {facets.subCategories.length === 0 && (
          <p className="text-xs text-text-secondary">Select a department to see category-specific options.</p>
        )}
        {facets.subCategories.map((sub) => (
          <Checkbox
            key={sub.slug}
            name="subCategory"
            value={sub.slug}
            label={`${sub.name} (${sub.count})`}
            checked={subCategories.includes(sub.slug)}
            onChange={() => toggleListParam('subCategory', sub.slug)}
          />
        ))}
      </FilterSection>

      <FilterSection title="Brand">
        {facets.brands.map((brand) => (
          <Checkbox
            key={brand.name}
            name="brand"
            value={brand.name}
            label={`${brand.name} (${brand.count})`}
            checked={brands.includes(brand.name)}
            onChange={() => toggleListParam('brand', brand.name)}
          />
        ))}
      </FilterSection>

      <FilterSection title="Seller">
        {facets.sellers.map((seller) => (
          <Checkbox
            key={seller.id}
            name="seller"
            value={seller.name}
            label={`${seller.name} (${seller.count})`}
            checked={sellers.includes(seller.name)}
            onChange={() => toggleListParam('seller', seller.name)}
          />
        ))}
      </FilterSection>

      <FilterSection title="Price Range">
        <div className="grid grid-cols-2 gap-2">
          <input
            type="number"
            min="0"
            value={minPrice}
            onChange={(e) => setParam('minPrice', e.target.value)}
            placeholder="Min"
            className="input"
          />
          <input
            type="number"
            min="0"
            value={maxPrice}
            onChange={(e) => setParam('maxPrice', e.target.value)}
            placeholder="Max"
            className="input"
          />
        </div>
        <div className="pt-2 space-y-1">
          {pricePresets.map((preset) => (
            <button
              key={preset.key || preset.label}
              type="button"
              onClick={() => setParams({ minPrice: preset.min, maxPrice: preset.max })}
              className="w-full text-left text-sm px-2 py-1.5 rounded-md text-text-secondary hover:bg-action-primary/10 hover:text-action-primary transition-colors"
            >
              {preset.label} {preset.count >= 0 ? `(${preset.count})` : ''}
            </button>
          ))}
        </div>
      </FilterSection>

      <FilterSection title="Popular Tags">
        {facets.tags.slice(0, 12).map((tag) => (
          <Checkbox
            key={tag.name}
            name="tags"
            value={tag.name}
            label={`${tag.name} (${tag.count})`}
            checked={tags.includes(tag.name)}
            onChange={() => toggleListParam('tags', tag.name)}
          />
        ))}
      </FilterSection>

      {facets.specifications.length > 0 && (
        <FilterSection title="Specifications">
          <div className="space-y-3">
            {facets.specifications.map((specGroup) => (
              <div key={specGroup.key}>
                <p className="text-xs font-semibold text-text-secondary mb-1">{specGroup.label}</p>
                <div className="space-y-1">
                  {specGroup.values.map((item) => (
                    <Checkbox
                      key={item.token}
                      name="specs"
                      value={item.token}
                      label={`${item.value} (${item.count})`}
                      checked={specs.includes(item.token)}
                      onChange={() => toggleListParam('specs', item.token)}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </FilterSection>
      )}

      <FilterSection title="Customer Rating">
        {RATING_OPTIONS.map((option) => (
          <Radio
            key={option.value || 'all'}
            name="rating"
            value={option.value}
            label={option.label}
            checked={minRating === option.value}
            onChange={() => setParam('minRating', option.value)}
          />
        ))}
      </FilterSection>

      <FilterSection title="Availability">
        <Checkbox
          name="hasDiscount"
          value="true"
          label="Discounted Items"
          checked={hasDiscount}
          onChange={(e) => setParam('hasDiscount', e.target.checked ? 'true' : '')}
        />
        <Checkbox
          name="inStock"
          value="true"
          label="In Stock Only"
          checked={inStock}
          onChange={(e) => setParam('inStock', e.target.checked ? 'true' : '')}
        />
        <Checkbox
          name="featured"
          value="true"
          label="Featured Deals"
          checked={featured}
          onChange={(e) => setParam('featured', e.target.checked ? 'true' : '')}
        />
        <Checkbox
          name="fastDispatch"
          value="true"
          label="Fast Dispatch (24h sellers)"
          checked={fastDispatch}
          onChange={(e) => setParam('fastDispatch', e.target.checked ? 'true' : '')}
        />
        <Checkbox
          name="trustedSeller"
          value="true"
          label="Trusted Sellers (4+ stars, 10+ reviews)"
          checked={trustedSeller}
          onChange={(e) => setParam('trustedSeller', e.target.checked ? 'true' : '')}
        />
      </FilterSection>

      <FilterSection title="Social Proof">
        <Radio name="reviews" value="" label="Any Review Count" checked={!minReviews} onChange={() => setParam('minReviews', '')} />
        <Radio name="reviews" value="10" label="10+ reviews" checked={minReviews === '10'} onChange={() => setParam('minReviews', '10')} />
        <Radio name="reviews" value="30" label="30+ reviews" checked={minReviews === '30'} onChange={() => setParam('minReviews', '30')} />
      </FilterSection>

      {hasFilters && (
        <div className="pt-4">
          <button onClick={clearAll} className="w-full btn btn-secondary">
            <FiX /> Clear All Filters
          </button>
        </div>
      )}
    </div>
  );
};

export default function ProductsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [localSearch, setLocalSearch] = useState(searchParams.get('search') || '');
  const [isFiltersOpen, setIsFiltersOpen] = useState(false);

  const page = Number(searchParams.get('page')) || 1;
  const department = searchParams.get('department') || searchParams.get('category') || '';
  const brandParam = searchParams.get('brand') || '';
  const subCategoryParam = searchParams.get('subCategory') || '';
  const tagsParam = searchParams.get('tags') || '';
  const sellerParam = searchParams.get('seller') || '';
  const specsParam = searchParams.get('specs') || '';
  const brands = parseListParam(brandParam);
  const subCategories = parseListParam(subCategoryParam);
  const tags = parseListParam(tagsParam);
  const sellers = parseListParam(sellerParam);
  const specs = parseListParam(specsParam);
  const minPrice = searchParams.get('minPrice') || '';
  const maxPrice = searchParams.get('maxPrice') || '';
  const minRating = searchParams.get('minRating') || '';
  const minReviews = searchParams.get('minReviews') || '';
  const hasDiscount = searchParams.get('hasDiscount') === 'true';
  const inStock = searchParams.get('inStock') === 'true';
  const featured = searchParams.get('featured') === 'true';
  const fastDispatch = searchParams.get('fastDispatch') === 'true';
  const trustedSeller = searchParams.get('trustedSeller') === 'true';
  const sort = searchParams.get('sort') || 'newest';
  const searchQuery = searchParams.get('search') || '';
  const debouncedSearch = useDebounce(localSearch, 400);

  const { data, loading, error, execute } = useAsync(productApi.getAll);

  useEffect(() => {
    setLocalSearch(searchQuery);
  }, [searchQuery]);

  useEffect(() => {
    // Keep URL query in sync with debounced input so list state is shareable/bookmarkable.
    const current = searchParams.get('search') || '';
    if (debouncedSearch === current) return;

    const next = new URLSearchParams(searchParams);
    if (debouncedSearch) {
      next.set('search', debouncedSearch);
    } else {
      next.delete('search');
    }
    next.set('page', '1');
    setSearchParams(next, { replace: true });
  }, [debouncedSearch, searchParams, setSearchParams]);

  useEffect(() => {
    execute({
      department,
      brand: brandParam,
      subCategory: subCategoryParam,
      tags: tagsParam,
      seller: sellerParam,
      specs: specsParam,
      minPrice,
      maxPrice,
      minRating,
      minReviews,
      hasDiscount: hasDiscount ? 'true' : '',
      inStock,
      featured,
      fastDispatch,
      trustedSeller,
      sort,
      search: debouncedSearch,
      page,
      limit: 12,
    });
  }, [department, brandParam, subCategoryParam, tagsParam, sellerParam, specsParam, minPrice, maxPrice, minRating, minReviews, hasDiscount, inStock, featured, fastDispatch, trustedSeller, sort, debouncedSearch, page, execute]);

  const setParams = (updates) => {
    // Single source of truth for filter changes to avoid duplicated URL mutation logic.
    const next = new URLSearchParams(searchParams);
    Object.entries(updates).forEach(([key, value]) => {
      if (value === '' || value === null || value === undefined) {
        next.delete(key);
      } else {
        next.set(key, String(value));
      }
    });
    if (!Object.prototype.hasOwnProperty.call(updates, 'page')) {
      next.set('page', '1');
    }
    setSearchParams(next);
  };

  const setParam = (key, value) => {
    if (key === 'department') {
      setParams({ department: value, category: '', subCategory: '' });
      return;
    }
    setParams({ [key]: value });
  };

  const toggleListParam = (key, value) => {
    const currentValues = parseListParam(searchParams.get(key));
    const nextValues = currentValues.includes(value)
      ? currentValues.filter((item) => item !== value)
      : [...currentValues, value];
    setParam(key, nextValues.join(','));
  };

  const removeListValue = (key, value) => {
    const currentValues = parseListParam(searchParams.get(key));
    setParam(key, currentValues.filter((item) => item !== value).join(','));
  };

  const clearAll = () => {
    setSearchParams({});
    setLocalSearch('');
  };

  const products = data?.products || [];
  const facets = data?.facets || { departments: [], subCategories: [], brands: [], tags: [], sellers: [], specifications: [], priceRanges: [] };
  const categoryName = department ? facets.departments.find((dept) => dept.slug === department)?.name : 'All Products';
  const subCategoryLookup = Object.fromEntries(facets.subCategories.map((item) => [item.slug, item.name]));

  const activeFilters = [
    // Render active state chips so users can remove specific filters quickly.
    department ? { key: 'department', label: `Department: ${categoryName || department}` } : null,
    ...subCategories.map((sub) => ({ key: `subCategory:${sub}`, listKey: 'subCategory', value: sub, label: `Subcategory: ${subCategoryLookup[sub] || sub}` })),
    ...brands.map((brand) => ({ key: `brand:${brand}`, listKey: 'brand', value: brand, label: `Brand: ${brand}` })),
    ...tags.map((tag) => ({ key: `tags:${tag}`, listKey: 'tags', value: tag, label: `Tag: ${tag}` })),
    ...sellers.map((seller) => ({ key: `seller:${seller}`, listKey: 'seller', value: seller, label: `Seller: ${seller}` })),
    ...specs.map((spec) => {
      const [key, ...rest] = spec.split(':');
      const prettyKey = key ? key.replace(/[_-]/g, ' ').replace(/\b\w/g, (ch) => ch.toUpperCase()) : 'Spec';
      return { key: `specs:${spec}`, listKey: 'specs', value: spec, label: `${prettyKey}: ${rest.join(':')}` };
    }),
    minPrice ? { key: 'minPrice', label: `Min NPR ${Number(minPrice).toLocaleString()}` } : null,
    maxPrice ? { key: 'maxPrice', label: `Max NPR ${Number(maxPrice).toLocaleString()}` } : null,
    minRating ? { key: 'minRating', label: `${minRating} stars & above` } : null,
    minReviews ? { key: 'minReviews', label: `${minReviews}+ reviews` } : null,
    hasDiscount ? { key: 'hasDiscount', label: 'Discounted items' } : null,
    inStock ? { key: 'inStock', label: 'In stock only' } : null,
    featured ? { key: 'featured', label: 'Featured deals' } : null,
    fastDispatch ? { key: 'fastDispatch', label: 'Fast dispatch sellers' } : null,
    trustedSeller ? { key: 'trustedSeller', label: 'Trusted sellers' } : null,
    searchQuery ? { key: 'search', label: `Search: ${searchQuery}` } : null,
  ].filter(Boolean);

  return (
    <div className="page">
      <div className="section py-5 sm:py-7">
        <div className="mb-6 rounded-2xl border border-neutral-border bg-gradient-to-r from-blue-50 via-white to-red-50 p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-display font-bold text-text-primary tracking-tight">
                {categoryName}
              </h1>
              <p className="text-sm text-text-secondary mt-1.5">
                {data ? `Showing ${products.length} of ${data.total} products` : 'Finding high quality products for you...'}
              </p>
            </div>
            <div className="hidden md:flex items-center gap-2 text-xs text-text-secondary">
              <span className="px-3 py-1.5 rounded-full bg-white border border-neutral-border">Sort: {SORT_LABELS[sort] || 'Newest'}</span>
              <span className="px-3 py-1.5 rounded-full bg-white border border-neutral-border">Page {page}</span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          <aside className="hidden lg:block">
            <div className="sticky top-24 bg-neutral-surface p-5 rounded-2xl border border-neutral-border shadow-sm">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-lg font-semibold text-text-primary">Filters</h2>
                <span className="text-xs text-text-secondary bg-neutral-bg px-2.5 py-1 rounded-full">{activeFilters.length} active</span>
              </div>
              <FiltersPanel
                facets={facets}
                params={{ department, subCategories, brands, tags, sellers, specs, minPrice, maxPrice, minRating, minReviews, hasDiscount, inStock, featured, fastDispatch, trustedSeller }}
                setParam={setParam}
                setParams={setParams}
                toggleListParam={toggleListParam}
                clearAll={clearAll}
              />
            </div>
          </aside>

          <main className="lg:col-span-3">
            <div className="mb-6 space-y-4 rounded-2xl border border-neutral-border bg-neutral-surface p-4 sm:p-5 shadow-sm">
              <div className="flex flex-wrap items-center gap-3">
                <button onClick={() => setIsFiltersOpen(true)} className="btn btn-secondary lg:hidden">
                  <FiSliders /> Filters
                </button>

                <div className="relative flex-1 min-w-[220px]">
                  <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary" />
                  <input
                    value={localSearch}
                    onChange={(e) => setLocalSearch(e.target.value)}
                    placeholder="Search products, brands and keywords"
                    className="input w-full pl-10 pr-9"
                  />
                  {localSearch && (
                    <button
                      type="button"
                      onClick={() => setLocalSearch('')}
                      aria-label="Clear search"
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-text-secondary hover:text-text-primary"
                    >
                      <FiX size={15} />
                    </button>
                  )}
                </div>

                <div className="relative w-full sm:w-auto sm:min-w-[190px]">
                  <select
                    value={sort}
                    onChange={(e) => setParam('sort', e.target.value)}
                    className="input appearance-none cursor-pointer pr-8"
                  >
                    {SORT_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                  </select>
                  <FiChevronDown size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-text-secondary pointer-events-none" />
                </div>
              </div>

              {activeFilters.length > 0 && (
                <div className="flex flex-wrap items-center gap-2">
                  {activeFilters.map((filter) => (
                    <button
                      key={filter.key}
                      type="button"
                      onClick={() => (filter.listKey ? removeListValue(filter.listKey, filter.value) : setParam(filter.key, ''))}
                      className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-100 transition-colors"
                    >
                      {filter.label} <FiX size={12} />
                    </button>
                  ))}
                  <button onClick={clearAll} className="text-xs font-semibold text-red-600 hover:text-red-700">
                    Clear all
                  </button>
                </div>
              )}
            </div>

            {error && <Alert type="error" className="mb-5">{error?.message || error}</Alert>}

            <div className="grid grid-cols-1 min-[420px]:grid-cols-2 md:grid-cols-3 gap-4 sm:gap-5">
              {loading
                ? Array.from({ length: 12 }).map((_, i) => <ProductSkeleton key={i} />)
                : products.map((p) => <ProductCard key={p._id} product={p} />)
              }
            </div>

            {!loading && products.length === 0 && (
              <div className="text-center py-16 sm:py-20 bg-neutral-surface border border-neutral-border rounded-2xl">
                <h3 className="text-xl font-semibold text-text-primary">No Products Found</h3>
                <p className="text-text-secondary mt-2">Try adjusting your search or filters.</p>

                <button onClick={clearAll} className="btn btn-primary mt-6">
                  <FiX /> Clear Filters
                </button>
              </div>
            )}

            {data && data.pages > 1 && (
              <div className="mt-8">
                <Pagination
                  page={page}
                  pages={data.pages}
                  onPage={(p) => setParam('page', p)}
                />
              </div>
            )}
          </main>
        </div>

        <Transition.Root show={isFiltersOpen} as={Fragment}>
          <Dialog as="div" className="relative z-40 lg:hidden" onClose={setIsFiltersOpen}>
            <Transition.Child
              as={Fragment}
              enter="transition-opacity ease-linear duration-300"
              enterFrom="opacity-0"
              enterTo="opacity-100"
              leave="transition-opacity ease-linear duration-300"
              leaveFrom="opacity-100"
              leaveTo="opacity-0"
            >
              <div className="fixed inset-0 bg-black/40" />
            </Transition.Child>

            <div className="fixed inset-0 z-40 flex">
              <Transition.Child
                as={Fragment}
                enter="transition ease-in-out duration-300 transform"
                enterFrom="-translate-x-full"
                enterTo="translate-x-0"
                leave="transition ease-in-out duration-300 transform"
                leaveFrom="translate-x-0"
                leaveTo="-translate-x-full"
              >
                <Dialog.Panel className="relative flex w-full max-w-xs flex-col overflow-y-auto bg-neutral-surface pb-12 shadow-xl">
                  <div className="flex items-center justify-between px-4 pt-5 pb-2">
                    <h2 className="text-lg font-semibold text-text-primary">Filters</h2>
                    <button
                      type="button"
                      className="-mr-2 flex h-10 w-10 items-center justify-center rounded-md bg-white p-2 text-text-secondary"
                      onClick={() => setIsFiltersOpen(false)}
                    >
                      <FiX className="h-6 w-6" aria-hidden="true" />
                    </button>
                  </div>

                  <div className="px-4">
                    <FiltersPanel
                      facets={facets}
                      params={{ department, subCategories, brands, tags, sellers, specs, minPrice, maxPrice, minRating, minReviews, hasDiscount, inStock, featured }}
                      setParam={setParam}
                      setParams={setParams}
                      toggleListParam={toggleListParam}
                      clearAll={clearAll}
                    />
                  </div>
                </Dialog.Panel>
              </Transition.Child>
            </div>
          </Dialog>
        </Transition.Root>
      </div>
    </div>
  );
}

