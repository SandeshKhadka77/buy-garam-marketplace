import { useMemo, useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { FiTrash2, FiSearch, FiX, FiCheck, FiAlertCircle, FiDownload, FiStar, FiEye, FiEyeOff, FiChevronDown, FiChevronUp } from 'react-icons/fi';
import { productApi, extractError } from '../../../api/index.js';
import { categoryApi } from '../../../api/index.js';
import { useFetch, useAsync, useDebounce } from '../../../hooks/index.js';
import { formatNPR, resolveImageUrl } from '../../../utils/index.js';
import { Spinner, Alert, Pagination } from '../../../components/ui/index.jsx';
import { toast } from 'react-toastify';

const FILTER_PRESETS = [
  { value: 'custom', label: 'Custom filters' },
  { value: 'pendingQueue', label: 'Approval queue' },
  { value: 'rejectedQueue', label: 'Rejected queue' },
  { value: 'specAudit', label: 'Spec audit' },
  { value: 'lowStockSpecAudit', label: 'Low stock + missing specs' },
];

const STATUS_BADGE_CLASS = {
  'Pending Review': 'bg-amber-100 text-amber-800',
  Approved: 'bg-green-100 text-green-700',
  Rejected: 'bg-red-100 text-red-700',
};

export default function AdminProducts() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState(searchParams.get('q') || '');
  const [categoryFilter, setCategoryFilter] = useState(searchParams.get('category') || '');
  const [subCategoryFilter, setSubCategoryFilter] = useState(searchParams.get('subCategory') || '');
  const [listingStatusFilter, setListingStatusFilter] = useState(searchParams.get('listingStatus') || '');
  const [maxStockFilter, setMaxStockFilter] = useState(searchParams.get('maxStock') || '');
  const [missingSpecsOnly, setMissingSpecsOnly] = useState(
    searchParams.get('missingSpecs') === 'true' || searchParams.get('missingSpecs') === '1'
  );
  const [preset, setPreset] = useState('custom');
  const [exportingMissingSpecs, setExportingMissingSpecs] = useState(false);
  const [compactCards, setCompactCards] = useState(false);
  const [openMobileActionsFor, setOpenMobileActionsFor] = useState('');

  const dSearch = useDebounce(search, 400);
  const { data, loading, error, refetch } = useFetch(
    () => productApi.getAdminAll({
      page,
      search: dSearch,
      category: categoryFilter,
      subCategory: subCategoryFilter,
      listingStatus: listingStatusFilter,
      maxStock: maxStockFilter,
      limit: 12,
      missingSpecs: missingSpecsOnly ? 'true' : '',
    }),
    [page, dSearch, categoryFilter, subCategoryFilter, listingStatusFilter, maxStockFilter, missingSpecsOnly]
  );

  const { data: categoryData } = useFetch(() => categoryApi.getAll());
  const { execute: del } = useAsync((id) => productApi.delete(id));

  useEffect(() => {
    const next = new URLSearchParams();
    if (dSearch) next.set('q', dSearch);
    if (categoryFilter) next.set('category', categoryFilter);
    if (subCategoryFilter) next.set('subCategory', subCategoryFilter);
    if (listingStatusFilter) next.set('listingStatus', listingStatusFilter);
    if (maxStockFilter) next.set('maxStock', maxStockFilter);
    if (missingSpecsOnly) next.set('missingSpecs', 'true');
    setSearchParams(next, { replace: true });
  }, [dSearch, categoryFilter, subCategoryFilter, listingStatusFilter, maxStockFilter, missingSpecsOnly, setSearchParams]);

  useEffect(() => {
    setOpenMobileActionsFor('');
  }, [page, dSearch, categoryFilter, subCategoryFilter, listingStatusFilter, maxStockFilter, missingSpecsOnly]);

  const products = data?.products || [];
  const allCategories = categoryData?.categories || [];
  const rootCategories = categoryData?.roots || allCategories.filter((category) => !category.parent);
  const filterSubCategories = allCategories.filter((category) => String(category.parent) === String(categoryFilter));
  const selectedFilterCategory = rootCategories.find((category) => String(category._id) === String(categoryFilter));
  const selectedFilterSubCategory = filterSubCategories.find((category) => String(category._id) === String(subCategoryFilter));

  const pageKpis = useMemo(() => {
    const pending = products.filter((p) => p.listingStatus === 'Pending Review').length;
    const approved = products.filter((p) => p.listingStatus === 'Approved').length;
    const rejected = products.filter((p) => p.listingStatus === 'Rejected').length;
    const hidden = products.filter((p) => !p.isActive).length;
    return { pending, approved, rejected, hidden };
  }, [products]);

  const activeFilterCount = [
    Boolean(search.trim()),
    Boolean(categoryFilter),
    Boolean(subCategoryFilter),
    Boolean(listingStatusFilter),
    Boolean(maxStockFilter),
    Boolean(missingSpecsOnly),
  ].filter(Boolean).length;

  const clearFilters = () => {
    setSearch('');
    setCategoryFilter('');
    setSubCategoryFilter('');
    setListingStatusFilter('');
    setMaxStockFilter('');
    setMissingSpecsOnly(false);
    setPreset('custom');
    setPage(1);
  };

  const applyPreset = (value) => {
    setPreset(value);
    if (value === 'custom') return;

    setSearch('');
    setCategoryFilter('');
    setSubCategoryFilter('');
    setListingStatusFilter('');
    setMaxStockFilter('');
    setMissingSpecsOnly(false);

    if (value === 'pendingQueue') setListingStatusFilter('Pending Review');
    if (value === 'rejectedQueue') setListingStatusFilter('Rejected');
    if (value === 'specAudit') setMissingSpecsOnly(true);
    if (value === 'lowStockSpecAudit') {
      setMissingSpecsOnly(true);
      setMaxStockFilter('5');
    }

    setPage(1);
  };

  const moderateListing = async (product, nextStatus, reasonOverride = '') => {
    try {
      const rejectionReason = nextStatus === 'Rejected'
        ? (reasonOverride || window.prompt('Enter rejection reason for seller:', product.moderation?.rejectionReason || ''))
        : '';

      if (nextStatus === 'Rejected' && !String(rejectionReason || '').trim()) {
        toast.error('Rejection reason is required');
        return;
      }

      await productApi.moderateListing(product._id, {
        listingStatus: nextStatus,
        note: `Updated from governance dashboard on ${new Date().toLocaleString()}`,
        rejectionReason,
      });

      toast.success(`Listing marked as ${nextStatus}`);
      refetch();
    } catch (err) {
      toast.error(extractError(err));
    }
  };

  const toggleGovernanceFlag = async (product, patch, successMessage) => {
    try {
      await productApi.adminUpdate(product._id, patch);
      toast.success(successMessage);
      refetch();
    } catch (err) {
      toast.error(extractError(err));
    }
  };

  const handleDelete = async (id, name) => {
    if (!window.confirm(`Delete "${name}"?`)) return;
    try {
      await del(id);
      toast.success('Product deleted');
      refetch();
    } catch (err) {
      toast.error(extractError(err));
    }
  };

  const exportMissingSpecsCsv = async () => {
    try {
      setExportingMissingSpecs(true);
      const res = await productApi.exportMissingSpecs({
        search: dSearch,
        category: categoryFilter,
        subCategory: subCategoryFilter,
        maxStock: maxStockFilter,
      });

      const disposition = res.headers?.['content-disposition'] || '';
      const match = disposition.match(/filename=([^;]+)/i);
      const filename = match?.[1]?.replace(/"/g, '') || `missing-specs-products-${new Date().toISOString().slice(0, 10)}.csv`;

      const url = URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(url);
      toast.success('Missing-spec products exported');
    } catch (err) {
      toast.error(extractError(err));
    } finally {
      setExportingMissingSpecs(false);
    }
  };

  const filterChips = [
    search.trim()
      ? { key: 'search', label: `Search: ${search.trim()}`, onRemove: () => { setSearch(''); setPage(1); } }
      : null,
    categoryFilter
      ? {
          key: 'category',
          label: `Department: ${selectedFilterCategory?.name || 'Selected'}`,
          onRemove: () => {
            setCategoryFilter('');
            setSubCategoryFilter('');
            setPage(1);
          },
        }
      : null,
    subCategoryFilter
      ? {
          key: 'subCategory',
          label: `Subcategory: ${selectedFilterSubCategory?.name || 'Selected'}`,
          onRemove: () => {
            setSubCategoryFilter('');
            setPage(1);
          },
        }
      : null,
    listingStatusFilter
      ? {
          key: 'listingStatus',
          label: `Listing: ${listingStatusFilter}`,
          onRemove: () => {
            setListingStatusFilter('');
            setPage(1);
          },
        }
      : null,
    maxStockFilter
      ? {
          key: 'maxStock',
          label: `Stock <= ${maxStockFilter}`,
          onRemove: () => {
            setMaxStockFilter('');
            setPage(1);
          },
        }
      : null,
    missingSpecsOnly
      ? { key: 'missingSpecs', label: 'Missing specs only', onRemove: () => { setMissingSpecsOnly(false); setPage(1); } }
      : null,
  ].filter(Boolean);

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2 mb-4 rounded-2xl border border-slate-200 bg-slate-50 p-2">
        <button type="button" onClick={() => { setListingStatusFilter('Pending Review'); setPage(1); }} className="btn btn-sm btn-secondary">Pending ({pageKpis.pending})</button>
        <button type="button" onClick={() => { setListingStatusFilter('Approved'); setPage(1); }} className="btn btn-sm btn-ghost">Approved ({pageKpis.approved})</button>
        <button type="button" onClick={() => { setListingStatusFilter('Rejected'); setPage(1); }} className="btn btn-sm btn-ghost">Rejected ({pageKpis.rejected})</button>
        <span className="inline-flex items-center rounded-lg px-3 py-1.5 text-xs font-medium text-slate-600 border border-slate-200 bg-white">Hidden on page: {pageKpis.hidden}</span>
        <button type="button" onClick={() => setCompactCards((prev) => !prev)} className="btn btn-sm btn-ghost ml-auto sm:hidden">
          {compactCards ? 'Comfortable' : 'Compact'}
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-7 gap-2 w-full">
          <select value={preset} onChange={(e) => applyPreset(e.target.value)} className="input py-2 text-sm bg-white w-full">
            {FILTER_PRESETS.map((opt) => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
          </select>

          <div className="relative sm:col-span-2 xl:col-span-2">
            <FiSearch size={14} className="absolute left-3 top-2.5 text-gray-400" />
            <input
              value={search}
              onChange={(e) => { setPreset('custom'); setSearch(e.target.value); setPage(1); }}
              placeholder="Search products..."
              className="input pl-9 py-2 w-full text-sm"
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => {
              setPreset('custom');
              setCategoryFilter(e.target.value);
              setSubCategoryFilter('');
              setPage(1);
            }}
            className="input py-2 text-sm bg-white w-full"
          >
            <option value="">All Departments</option>
            {rootCategories.map((category) => <option key={category._id} value={category._id}>{category.name}</option>)}
          </select>

          <select
            value={subCategoryFilter}
            onChange={(e) => {
              setPreset('custom');
              setSubCategoryFilter(e.target.value);
              setPage(1);
            }}
            className="input py-2 text-sm bg-white w-full"
            disabled={!categoryFilter}
          >
            <option value="">All Subcategories</option>
            {filterSubCategories.map((category) => <option key={category._id} value={category._id}>{category.name}</option>)}
          </select>

          <select
            value={listingStatusFilter}
            onChange={(e) => {
              setPreset('custom');
              setListingStatusFilter(e.target.value);
              setPage(1);
            }}
            className="input py-2 text-sm bg-white w-full"
          >
            <option value="">All Listing Statuses</option>
            <option value="Draft">Draft</option>
            <option value="Pending Review">Pending Review</option>
            <option value="Approved">Approved</option>
            <option value="Rejected">Rejected</option>
          </select>

          <input
            type="number"
            min={1}
            value={maxStockFilter}
            onChange={(e) => {
              setPreset('custom');
              setMaxStockFilter(e.target.value);
              setPage(1);
            }}
            className="input py-2 text-sm w-full"
            placeholder="Max stock"
          />

          <button
            type="button"
            onClick={() => {
              setPreset('custom');
              setMissingSpecsOnly((prev) => !prev);
              setPage(1);
            }}
            className={`btn btn-sm w-full ${missingSpecsOnly ? 'btn-danger' : 'btn-secondary'}`}
          >
            {missingSpecsOnly ? 'Showing: Missing Specs' : 'Find Missing Specs'}
          </button>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <button onClick={exportMissingSpecsCsv} disabled={exportingMissingSpecs} className="btn btn-secondary btn-sm w-full sm:w-auto">
            <FiDownload /> {exportingMissingSpecs ? 'Exporting...' : 'Export Missing Specs'}
          </button>
          <button
            type="button"
            onClick={clearFilters}
            disabled={activeFilterCount === 0}
            className="btn-ghost btn-sm disabled:opacity-50 disabled:cursor-not-allowed w-full sm:w-auto"
          >
            <FiX /> Clear Filters {activeFilterCount > 0 ? `(${activeFilterCount})` : ''}
          </button>
        </div>
      </div>

      <div className="mb-4 rounded-lg border border-blue-100 bg-blue-50 px-4 py-3 text-sm text-blue-900">
        Governance mode: super admin moderates seller listings (approve/reject), controls visibility and featured placement. Product content editing belongs to vendors.
      </div>

      {filterChips.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 mb-4">
          {filterChips.map((chip) => (
            <button
              key={chip.key}
              type="button"
              onClick={chip.onRemove}
              className="inline-flex items-center gap-1 rounded-full border border-gray-200 bg-white px-3 py-1 text-xs text-gray-700 hover:bg-gray-50"
              title={`Remove ${chip.label}`}
            >
              <span>{chip.label}</span>
              <FiX size={12} />
            </button>
          ))}
        </div>
      )}

      {data?.quality && (
        <p className="text-xs text-text-secondary mb-3">
          {data.quality.missingSpecsOnPage} item(s) on this page are missing required specs.
        </p>
      )}

      {error && <Alert type="error" className="mb-4">{error}</Alert>}

      {loading ? (
        <div className="flex justify-center py-16"><Spinner size="lg" /></div>
      ) : (
        <>
          <div className="sm:hidden space-y-3">
            {products.length === 0 && (
              <div className="rounded-xl border border-slate-200 bg-white p-6 text-center text-slate-500">No products found</div>
            )}

            {products.map((p) => (
              <div key={p._id} className={`rounded-xl border border-slate-200 bg-white ${compactCards ? 'p-2.5 space-y-2' : 'p-3 space-y-2'}`}>
                <div className="flex items-center gap-3">
                  <img
                    src={resolveImageUrl(p.images?.[0])}
                    alt={p.name}
                    className="w-12 h-12 rounded-lg object-cover bg-gray-100 flex-shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="font-medium text-gray-800 line-clamp-1">{p.name}</p>
                    <p className="text-xs text-gray-400">{p.brand} {p.sku ? ` - ${p.sku}` : ''}</p>
                    <p className="text-xs text-gray-500">{p.category?.name || '-'}{p.subCategory?.name ? ` / ${p.subCategory.name}` : ''}</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div>
                    <p className="text-[11px] text-gray-500">Price</p>
                    <p className="font-semibold text-action-primary">{formatNPR(p.price)}</p>
                  </div>
                  <div>
                    <p className="text-[11px] text-gray-500">Stock</p>
                    <span className={`badge ${p.countInStock > 0 ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-600'}`}>
                      {p.countInStock > 0 ? `${p.countInStock}` : 'Out'}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1">
                  <span className={`badge text-[10px] ${STATUS_BADGE_CLASS[p.listingStatus] || 'bg-amber-100 text-amber-800'}`}>
                    {p.listingStatus || 'Pending Review'}
                  </span>
                  {p.isFeatured && <span className="badge bg-amber-100 text-amber-700 text-[10px]">Featured</span>}
                  <span className={`badge text-[10px] ${p.isActive ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                    {p.isActive ? 'Visible' : 'Hidden'}
                  </span>
                  {p.hasMissingRequiredAttributes && (
                    <span className="badge bg-red-100 text-red-700 text-[10px]">Specs Missing</span>
                  )}
                </div>

                {p.listingStatus === 'Rejected' && p.moderation?.rejectionReason && (
                  <p className="text-[11px] text-red-600">Reason: {p.moderation.rejectionReason}</p>
                )}

                <div className="flex flex-wrap gap-1">
                  {p.listingStatus !== 'Approved' && (
                    <button
                      onClick={() => moderateListing(p, 'Approved')}
                      className="p-2 text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 rounded-lg transition-colors border border-emerald-100"
                      title="Approve listing"
                    >
                      <FiCheck size={14} />
                    </button>
                  )}

                  {p.listingStatus !== 'Rejected' && (
                    <button
                      onClick={() => moderateListing(p, 'Rejected')}
                      className="p-2 text-red-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors border border-red-100"
                      title="Reject listing"
                    >
                      <FiX size={14} />
                    </button>
                  )}

                  <button
                    onClick={() => toggleGovernanceFlag(p, { isFeatured: !p.isFeatured }, p.isFeatured ? 'Removed from featured' : 'Marked as featured')}
                    className={`p-2 rounded-lg transition-colors border ${p.isFeatured ? 'text-amber-600 border-amber-100 hover:bg-amber-50' : 'text-gray-400 border-slate-200 hover:text-amber-600 hover:bg-amber-50'}`}
                    title={p.isFeatured ? 'Remove featured flag' : 'Mark as featured'}
                  >
                    <FiStar size={14} />
                  </button>

                  <button
                    onClick={() => toggleGovernanceFlag(p, { isActive: !p.isActive }, p.isActive ? 'Listing hidden from customers' : 'Listing visible to customers')}
                    className="p-2 text-gray-500 hover:text-action-primary hover:bg-action-primary/10 rounded-lg transition-colors border border-slate-200"
                    title={p.isActive ? 'Hide from storefront' : 'Show on storefront'}
                  >
                    {p.isActive ? <FiEyeOff size={14} /> : <FiEye size={14} />}
                  </button>

                  <button
                    type="button"
                    onClick={() => setOpenMobileActionsFor((prev) => (prev === p._id ? '' : p._id))}
                    className="p-2 text-gray-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors border border-slate-200 ml-auto"
                    title="More actions"
                  >
                    {openMobileActionsFor === p._id ? <FiChevronUp size={14} /> : <FiChevronDown size={14} />}
                  </button>
                </div>

                {openMobileActionsFor === p._id && (
                  <div className="flex flex-wrap gap-1 pt-1 border-t border-slate-200">
                    {p.hasMissingRequiredAttributes && (
                      <button
                        onClick={() => moderateListing(
                          p,
                          'Rejected',
                          `Missing required specs: ${(p.missingRequiredAttributes || []).join(', ')}`
                        )}
                        className="p-2 text-red-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors border border-red-100"
                        title="Reject with missing-spec reason"
                      >
                        <FiAlertCircle size={14} />
                      </button>
                    )}

                    <button
                      onClick={() => handleDelete(p._id, p.name)}
                      className="p-2 text-gray-400 hover:text-danger hover:bg-red-50 rounded-lg transition-colors border border-slate-200"
                      title="Delete listing"
                    >
                      <FiTrash2 size={14} />
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>

          <div className="card overflow-hidden hidden sm:block">
            <div className="overflow-x-auto">
              <table className="w-full text-sm min-w-[900px]">
                <thead className="bg-gray-50 border-b border-gray-100">
                  <tr>
                    {['Product', 'Category', 'Price', 'Stock', 'Governance', 'Actions'].map((h) => (
                      <th key={h} className="th">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {products.length === 0 && (
                    <tr><td colSpan={6} className="td text-center text-gray-400 py-10">No products found</td></tr>
                  )}

                  {products.map((p) => (
                    <tr key={p._id} className="table-row">
                      <td className="td">
                        <div className="flex items-center gap-3">
                          <img
                            src={resolveImageUrl(p.images?.[0])}
                            alt={p.name}
                            className="w-10 h-10 rounded-lg object-cover bg-gray-100 flex-shrink-0"
                          />
                          <div>
                            <p className="font-medium text-gray-800 line-clamp-1">{p.name}</p>
                            <p className="text-xs text-gray-400">{p.brand} {p.sku ? ` - ${p.sku}` : ''}</p>
                          </div>
                        </div>
                      </td>

                      <td className="td text-gray-500">
                        <span className="block">{p.category?.name || '-'}</span>
                        {p.subCategory?.name && <span className="text-xs text-gray-400">{p.subCategory.name}</span>}
                      </td>

                      <td className="td">
                        <span className="font-semibold text-action-primary">{formatNPR(p.price)}</span>
                        {p.comparePrice > 0 && (
                          <span className="text-xs text-gray-400 line-through block">{formatNPR(p.comparePrice)}</span>
                        )}
                      </td>

                      <td className="td">
                        <span className={`badge ${p.countInStock > 0 ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-600'}`}>
                          {p.countInStock > 0 ? `${p.countInStock}` : 'Out'}
                        </span>
                      </td>

                      <td className="td">
                        <div className="flex flex-col gap-1">
                          <span className={`badge text-[10px] ${STATUS_BADGE_CLASS[p.listingStatus] || 'bg-amber-100 text-amber-800'}`}>
                            {p.listingStatus || 'Pending Review'}
                          </span>

                          {p.isFeatured && <span className="badge bg-amber-100 text-amber-700 text-[10px]">Featured</span>}

                          <span className={`badge text-[10px] ${p.isActive ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                            {p.isActive ? 'Visible' : 'Hidden'}
                          </span>

                          {p.hasMissingRequiredAttributes && (
                            <span className="badge bg-red-100 text-red-700 text-[10px]" title={`Missing: ${p.missingRequiredAttributes?.join(', ') || ''}`}>
                              Specs Missing
                            </span>
                          )}

                          {p.listingStatus === 'Rejected' && p.moderation?.rejectionReason && (
                            <span className="text-[11px] text-red-600 line-clamp-2" title={p.moderation.rejectionReason}>
                              Reason: {p.moderation.rejectionReason}
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="td">
                        <div className="flex gap-1">
                          {p.listingStatus !== 'Approved' && (
                            <button
                              onClick={() => moderateListing(p, 'Approved')}
                              className="p-2 text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 rounded-lg transition-colors"
                              title="Approve listing"
                            >
                              <FiCheck size={14} />
                            </button>
                          )}

                          {p.listingStatus !== 'Rejected' && (
                            <button
                              onClick={() => moderateListing(p, 'Rejected')}
                              className="p-2 text-red-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                              title="Reject listing"
                            >
                              <FiX size={14} />
                            </button>
                          )}

                          <button
                            onClick={() => toggleGovernanceFlag(p, { isFeatured: !p.isFeatured }, p.isFeatured ? 'Removed from featured' : 'Marked as featured')}
                            className={`p-2 rounded-lg transition-colors ${p.isFeatured ? 'text-amber-600 hover:bg-amber-50' : 'text-gray-400 hover:text-amber-600 hover:bg-amber-50'}`}
                            title={p.isFeatured ? 'Remove featured flag' : 'Mark as featured'}
                          >
                            <FiStar size={14} />
                          </button>

                          <button
                            onClick={() => toggleGovernanceFlag(p, { isActive: !p.isActive }, p.isActive ? 'Listing hidden from customers' : 'Listing visible to customers')}
                            className="p-2 text-gray-500 hover:text-action-primary hover:bg-action-primary/10 rounded-lg transition-colors"
                            title={p.isActive ? 'Hide from storefront' : 'Show on storefront'}
                          >
                            {p.isActive ? <FiEyeOff size={14} /> : <FiEye size={14} />}
                          </button>

                          {p.hasMissingRequiredAttributes && (
                            <button
                              onClick={() => moderateListing(
                                p,
                                'Rejected',
                                `Missing required specs: ${(p.missingRequiredAttributes || []).join(', ')}`
                              )}
                              className="p-2 text-red-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                              title="Reject with missing-spec reason"
                            >
                              <FiAlertCircle size={14} />
                            </button>
                          )}

                          <button
                            onClick={() => handleDelete(p._id, p.name)}
                            className="p-2 text-gray-400 hover:text-danger hover:bg-red-50 rounded-lg transition-colors"
                            title="Delete listing"
                          >
                            <FiTrash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <Pagination page={page} pages={data?.pages || 1} onPage={setPage} />
        </>
      )}
    </div>
  );
}

