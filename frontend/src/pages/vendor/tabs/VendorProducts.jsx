import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { FiEdit, FiPlus, FiTrash2, FiCopy, FiSearch, FiAlertTriangle, FiShoppingBag, FiBarChart2, FiCheck, FiChevronDown, FiChevronUp } from 'react-icons/fi';
import { toast } from 'react-toastify';
import { useDebounce, useFetch } from '../../../hooks/index.js';
import { productApi } from '../../../api/index.js';
import ProductFormModal from './ProductFormModal';
import { Alert, Pagination, Spinner } from '../../../components/ui';
import { formatNPR, resolveImageUrl } from '../../../utils/index.js';

const VendorProducts = () => {
    const [page, setPage] = useState(1);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingProduct, setEditingProduct] = useState(null);
    const [mutationLoading, setMutationLoading] = useState(false);
    const [query, setQuery] = useState('');
    const [statusFilter, setStatusFilter] = useState('');
    const [stockFilter, setStockFilter] = useState('all');
    const [sortBy, setSortBy] = useState('newest');
    const [selectedIds, setSelectedIds] = useState([]);
    const [inlineDrafts, setInlineDrafts] = useState({});
    const [quickSavingId, setQuickSavingId] = useState('');
    const [compactCards, setCompactCards] = useState(false);
    const [openMobileActionsFor, setOpenMobileActionsFor] = useState('');
    const dQuery = useDebounce(query, 350);
    const { data: productsData, loading, error, setData: setProductsData } = useFetch(
        () => productApi.getMyProducts({
            page,
            limit: 20,
            search: dQuery,
            listingStatus: statusFilter,
            stockStatus: stockFilter === 'all' ? '' : stockFilter,
            sort: sortBy,
        }),
        [page, dQuery, statusFilter, stockFilter, sortBy]
    );

    const products = productsData?.products || [];
    const kpis = useMemo(() => {
        const total = Number(productsData?.totalProducts || products.length);
        const draft = products.filter((p) => p.listingStatus === 'Draft').length;
        const approved = products.filter((p) => p.listingStatus === 'Approved').length;
        const pending = products.filter((p) => p.listingStatus === 'Pending Review' || !p.listingStatus).length;
        const rejected = products.filter((p) => p.listingStatus === 'Rejected').length;
        const lowStock = products.filter((p) => Number(p.countInStock || 0) > 0 && Number(p.countInStock || 0) <= 5).length;
        return { total, draft, approved, pending, rejected, lowStock };
    }, [products, productsData?.totalProducts]);

    const filteredProducts = useMemo(() => products, [products]);
    const listingBadgeClass = (status) => {
        if (status === 'Approved') return 'bg-emerald-100 text-emerald-700';
        if (status === 'Rejected') return 'bg-red-100 text-red-700';
        if (status === 'Draft') return 'bg-slate-200 text-slate-700';
        return 'bg-amber-100 text-amber-800';
    };

    useEffect(() => {
        setPage(1);
        setSelectedIds([]);
        setOpenMobileActionsFor('');
    }, [dQuery, statusFilter, stockFilter, sortBy]);

    const openModal = (product = null) => {
        setEditingProduct(product);
        setIsModalOpen(true);
    };

    const closeModal = () => {
        setEditingProduct(null);
        setIsModalOpen(false);
    };

    const setInlineValue = (productId, key, value) => {
        setInlineDrafts((prev) => ({
            ...prev,
            [productId]: {
                ...(prev[productId] || {}),
                [key]: value,
            },
        }));
    };

    const persistQuickUpdate = async (product) => {
        const draft = inlineDrafts[product._id] || {};
        const payload = {};

        if (draft.price !== undefined && Number(draft.price) !== Number(product.price)) {
            payload.price = Number(draft.price);
        }
        if (draft.countInStock !== undefined && Number(draft.countInStock) !== Number(product.countInStock)) {
            payload.countInStock = Number(draft.countInStock);
        }

        if (Object.keys(payload).length === 0) {
            toast.info('No quick changes to save');
            return;
        }

        try {
            setQuickSavingId(product._id);
            const res = await productApi.quickUpdateMyOps(product._id, payload);
            const updated = res.data?.product || res.product;
            setProductsData((prev) => ({
                ...prev,
                products: prev.products.map((p) => (p._id === product._id ? updated : p)),
            }));
            setInlineDrafts((prev) => {
                const next = { ...prev };
                delete next[product._id];
                return next;
            });
            toast.success('Quick update saved');
        } catch (err) {
            toast.error(err.message || 'Quick update failed');
        } finally {
            setQuickSavingId('');
        }
    };

    const toggleSelect = (id) => {
        setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
    };

    const toggleSelectAllVisible = () => {
        const visibleIds = filteredProducts.map((p) => p._id);
        const allSelected = visibleIds.every((id) => selectedIds.includes(id));
        if (allSelected) {
            setSelectedIds((prev) => prev.filter((id) => !visibleIds.includes(id)));
        } else {
            setSelectedIds((prev) => Array.from(new Set([...prev, ...visibleIds])));
        }
    };

    const runBulkAction = async (action, value) => {
        if (!selectedIds.length) {
            toast.info('Select products first');
            return;
        }

        if (action === 'delete' && !window.confirm(`Delete ${selectedIds.length} selected product(s)?`)) {
            return;
        }

        try {
            await productApi.bulkUpdateMyProducts({ ids: selectedIds, action, value });

            if (action === 'delete') {
                setProductsData((prev) => ({
                    ...prev,
                    products: prev.products.filter((p) => !selectedIds.includes(p._id)),
                }));
            } else if (action === 'setActive') {
                setProductsData((prev) => ({
                    ...prev,
                    products: prev.products.map((p) => (
                        selectedIds.includes(p._id)
                            ? { ...p, isActive: Boolean(value) }
                            : p
                    )),
                }));
            }

            setSelectedIds([]);
            toast.success('Bulk action applied');
        } catch (err) {
            toast.error(err.message || 'Bulk action failed');
        }
    };

    const duplicateProduct = (product) => {
        setEditingProduct({
            ...product,
            _id: undefined,
            sku: '',
            name: `${product.name} Copy`,
            listingStatus: 'Pending Review',
            moderation: { rejectionReason: '' },
        });
        setIsModalOpen(true);
    };

    const handleSave = async (formData, productId) => {
        setMutationLoading(true);
        try {
            let savedProduct;
            if (productId) {
                // Update existing product
                const res = await productApi.update(productId, formData);
                savedProduct = res.product;
                setProductsData(prevData => ({
                    ...prevData,
                    products: prevData.products.map(p => p._id === productId ? savedProduct : p)
                }));
                toast.success('Product updated successfully!');
            } else {
                // Create new product
                const res = await productApi.create(formData);
                savedProduct = res.product;
                setProductsData(prevData => ({
                    ...prevData,
                    products: [savedProduct, ...prevData.products]
                }));
                toast.success('Product created successfully!');
            }
            closeModal();
        } catch (err) {
            toast.error(err.message || 'Failed to save product.');
        } finally {
            setMutationLoading(false);
        }
    };

    const handleDelete = async (productId) => {
        if (window.confirm('Are you sure you want to delete this product?')) {
            try {
                await productApi.delete(productId);
                setProductsData(prevData => ({
                    ...prevData,
                    products: prevData.products.filter(p => p._id !== productId)
                }));
                toast.success('Product deleted successfully.');
            } catch (err) {
                toast.error(err.message || 'Failed to delete product.');
            }
        }
    };

    return (
        <div className="space-y-5">
            <div className="flex justify-between items-center gap-3 flex-wrap">
                <div>
                    <h2 className="text-2xl sm:text-3xl font-bold text-text-primary">Catalog Management</h2>
                    <p className="text-sm text-text-secondary mt-1">Create listings, monitor review queue, and perform quick inventory updates.</p>
                </div>
                <button onClick={() => openModal()} className="btn btn-primary">
                    <FiPlus className="mr-2" /> Create Product
                </button>
            </div>

            <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-neutral-border bg-slate-50 p-2">
                <button type="button" onClick={() => setStatusFilter('')} className="btn btn-sm btn-secondary">All ({kpis.total})</button>
                <button type="button" onClick={() => setStatusFilter('Draft')} className="btn btn-sm btn-ghost">Draft ({kpis.draft})</button>
                <button type="button" onClick={() => setStatusFilter('Pending Review')} className="btn btn-sm btn-ghost">Pending ({kpis.pending})</button>
                <button type="button" onClick={() => setStatusFilter('Approved')} className="btn btn-sm btn-ghost">Approved ({kpis.approved})</button>
                <button type="button" onClick={() => setStatusFilter('Rejected')} className="btn btn-sm btn-ghost">Rejected ({kpis.rejected})</button>
                <button type="button" onClick={() => setStockFilter('low')} className="btn btn-sm btn-ghost">Low Stock ({kpis.lowStock})</button>
                <button type="button" onClick={() => setCompactCards((prev) => !prev)} className="btn btn-sm btn-ghost ml-auto sm:hidden">
                    {compactCards ? 'Comfortable' : 'Compact'}
                </button>
            </div>

            <div className="flex flex-wrap gap-2">
                <Link to="/vendor/orders" className="btn btn-secondary btn-sm"><FiShoppingBag /> Order Operations</Link>
                <Link to="/vendor/inventory" className="btn btn-secondary btn-sm"><FiAlertTriangle /> Inventory Alerts</Link>
                <Link to="/vendor/analytics" className="btn btn-secondary btn-sm"><FiBarChart2 /> Sales Analytics</Link>
            </div>

            {selectedIds.length > 0 && (
                <div className="rounded-xl border border-action-primary/20 bg-action-primary/5 px-3 py-2.5 flex flex-wrap items-center gap-2">
                    <p className="text-sm text-text-primary font-medium">{selectedIds.length} selected</p>
                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => runBulkAction('setActive', true)}>Activate</button>
                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => runBulkAction('setActive', false)}>Hide</button>
                    <button type="button" className="btn btn-danger btn-sm" onClick={() => runBulkAction('delete')}>Delete</button>
                </div>
            )}

            <div id="vendor-product-filters" className="rounded-2xl border border-neutral-border bg-slate-50/70 p-3 sm:p-4">
                <div className="flex items-center justify-between flex-wrap gap-2 mb-3">
                    <p className="text-xs font-semibold uppercase tracking-wider text-text-secondary">Find and Filter Listings</p>
                    <p className="text-xs text-text-secondary">Page {productsData?.currentPage || 1} of {productsData?.pages || 1}</p>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-2">
                <div className="relative xl:col-span-2">
                    <FiSearch size={14} className="absolute left-3 top-2.5 text-gray-400" />
                    <input
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder="Search by product name, brand, or slug"
                        className="input pl-9"
                    />
                </div>
                <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="input bg-white w-full">
                    <option value="">All Listing Statuses</option>
                    <option value="Draft">Draft</option>
                    <option value="Pending Review">Pending Review</option>
                    <option value="Approved">Approved</option>
                    <option value="Rejected">Rejected</option>
                </select>
                <select value={stockFilter} onChange={(e) => setStockFilter(e.target.value)} className="input bg-white w-full">
                    <option value="all">All Stock</option>
                    <option value="in">In Stock</option>
                    <option value="low">Low Stock</option>
                    <option value="out">Out of Stock</option>
                </select>
                <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} className="input bg-white w-full">
                    <option value="newest">Sort: Newest</option>
                    <option value="price_desc">Sort: Price High-Low</option>
                    <option value="price_asc">Sort: Price Low-High</option>
                    <option value="stock_asc">Sort: Stock Low-High</option>
                </select>
                <button
                    type="button"
                    className="btn btn-ghost btn-sm justify-center w-full"
                    onClick={() => {
                        setQuery('');
                        setStatusFilter('');
                        setStockFilter('all');
                        setSortBy('newest');
                        setPage(1);
                    }}
                >
                    Clear
                </button>
                </div>
            </div>

            {loading && <div className="flex justify-center"><Spinner /></div>}
            {error && <Alert type="error" message={error.message} />}

            {!loading && !error && (
                <>
                <div className="sm:hidden space-y-3">
                    {filteredProducts.length === 0 ? (
                        <div className="rounded-xl border border-neutral-border bg-white p-6 text-center text-text-secondary">
                            <p className="font-medium text-text-primary">No products matched this filter.</p>
                            <p className="text-xs mt-1">Try clearing filters or create a new listing.</p>
                        </div>
                    ) : filteredProducts.map((product) => (
                        <div key={product._id} className={`rounded-xl border border-neutral-border bg-white ${compactCards ? 'p-2.5 space-y-2' : 'p-3 space-y-3'}`}>
                            <div className="flex items-start gap-3">
                                <input
                                    type="checkbox"
                                    checked={selectedIds.includes(product._id)}
                                    onChange={() => toggleSelect(product._id)}
                                    className="mt-1"
                                />
                                <div className="w-12 h-12 rounded-lg overflow-hidden bg-neutral-bg border border-neutral-border shrink-0">
                                    <img src={resolveImageUrl(product.images?.[0])} alt={product.name} className="w-full h-full object-cover" />
                                </div>
                                <div className="min-w-0">
                                    <div className="font-semibold text-text-primary line-clamp-1">{product.name}</div>
                                    <div className="text-xs text-text-secondary">{product.brand || 'No brand set'}</div>
                                    <div className="mt-1 flex flex-wrap gap-1">
                                        {product.countInStock > 0
                                            ? <span className="badge bg-green-100 text-green-700">In Stock</span>
                                            : <span className="badge bg-red-100 text-red-700">Out of Stock</span>}
                                        <span className={`badge ${listingBadgeClass(product.listingStatus)}`}>
                                            {product.listingStatus || 'Pending Review'}
                                        </span>
                                    </div>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-2">
                                <div>
                                    <p className="text-xs text-text-secondary mb-1">Price</p>
                                    <input
                                        type="number"
                                        min={0}
                                        value={inlineDrafts[product._id]?.price ?? product.price}
                                        onChange={(e) => setInlineValue(product._id, 'price', e.target.value)}
                                        className="input h-9"
                                    />
                                    <p className="text-xs text-text-secondary mt-1">{formatNPR(Number(inlineDrafts[product._id]?.price ?? product.price))}</p>
                                </div>
                                <div>
                                    <p className="text-xs text-text-secondary mb-1">Stock</p>
                                    <input
                                        type="number"
                                        min={0}
                                        value={inlineDrafts[product._id]?.countInStock ?? product.countInStock}
                                        onChange={(e) => setInlineValue(product._id, 'countInStock', e.target.value)}
                                        className="input h-9"
                                    />
                                </div>
                            </div>

                            {product.listingStatus === 'Rejected' && product.moderation?.rejectionReason && (
                                <p className="text-[11px] text-red-600">Reason: {product.moderation.rejectionReason}</p>
                            )}

                            <div className="flex flex-wrap gap-1.5">
                                <button
                                    type="button"
                                    className="btn btn-secondary btn-sm"
                                    onClick={() => persistQuickUpdate(product)}
                                    disabled={quickSavingId === product._id}
                                >
                                    <FiCheck /> Save
                                </button>
                                <button onClick={() => openModal(product)} className="btn btn-ghost btn-sm" title="Edit listing">
                                    <FiEdit />
                                </button>
                                <button
                                    type="button"
                                    className="btn btn-ghost btn-sm ml-auto"
                                    onClick={() => setOpenMobileActionsFor((prev) => (prev === product._id ? '' : product._id))}
                                    title="More actions"
                                >
                                    {openMobileActionsFor === product._id ? <FiChevronUp /> : <FiChevronDown />}
                                </button>
                            </div>

                            {openMobileActionsFor === product._id && (
                                <div className="flex flex-wrap gap-1.5 pt-1 border-t border-neutral-border">
                                    <button onClick={() => duplicateProduct(product)} className="btn btn-ghost btn-sm" title="Duplicate as new listing">
                                        <FiCopy /> Duplicate
                                    </button>
                                    <button onClick={() => handleDelete(product._id)} className="btn btn-ghost btn-sm text-error" title="Delete listing">
                                        <FiTrash2 /> Delete
                                    </button>
                                </div>
                            )}
                        </div>
                    ))}
                </div>

                <div className="hidden sm:block overflow-x-auto rounded-xl border border-neutral-border">
                    <table className="w-full text-sm min-w-[960px]">
                        <thead className="bg-neutral-bg sticky top-0 z-10">
                            <tr>
                                <th className="th w-10">
                                    <input
                                        type="checkbox"
                                        checked={filteredProducts.length > 0 && filteredProducts.every((p) => selectedIds.includes(p._id))}
                                        onChange={toggleSelectAllVisible}
                                    />
                                </th>
                                <th className="th">Product</th>
                                <th className="th">Price</th>
                                <th className="th">Stock</th>
                                <th className="th">Status</th>
                                <th className="th">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredProducts.length === 0 ? (
                                <tr>
                                    <td colSpan={6} className="td py-12 text-center text-text-secondary">
                                        <p className="font-medium text-text-primary">No products matched this filter.</p>
                                        <p className="text-xs mt-1">Try clearing filters or create a new listing.</p>
                                    </td>
                                </tr>
                            ) : filteredProducts.map((product) => (
                                <tr key={product._id} className="table-row border-t border-neutral-border">
                                    <td className="td">
                                        <input
                                            type="checkbox"
                                            checked={selectedIds.includes(product._id)}
                                            onChange={() => toggleSelect(product._id)}
                                        />
                                    </td>
                                    <td className="td">
                                        <div className="flex items-center space-x-3">
                                            <div className="w-12 h-12 rounded-lg overflow-hidden bg-neutral-bg border border-neutral-border">
                                                <img src={resolveImageUrl(product.images?.[0])} alt={product.name} className="w-full h-full object-cover" />
                                            </div>
                                            <div>
                                                <div className="font-semibold text-text-primary">{product.name}</div>
                                                <div className="text-xs text-text-secondary">{product.brand || 'No brand set'}</div>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="td">
                                        <div className="flex items-center gap-2">
                                            <input
                                                type="number"
                                                min={0}
                                                value={inlineDrafts[product._id]?.price ?? product.price}
                                                onChange={(e) => setInlineValue(product._id, 'price', e.target.value)}
                                                className="input h-8 w-28"
                                            />
                                            <button
                                                type="button"
                                                className="btn btn-ghost btn-sm"
                                                onClick={() => persistQuickUpdate(product)}
                                                disabled={quickSavingId === product._id}
                                                title="Save quick price/stock updates"
                                            >
                                                <FiCheck />
                                            </button>
                                        </div>
                                        <p className="text-xs text-text-secondary mt-1">{formatNPR(Number(inlineDrafts[product._id]?.price ?? product.price))}</p>
                                    </td>
                                    <td className="td">
                                        <div className="flex items-center gap-2">
                                            <input
                                                type="number"
                                                min={0}
                                                value={inlineDrafts[product._id]?.countInStock ?? product.countInStock}
                                                onChange={(e) => setInlineValue(product._id, 'countInStock', e.target.value)}
                                                className="input h-8 w-24"
                                            />
                                            <span className="text-xs text-text-secondary">units</span>
                                        </div>
                                    </td>
                                    <td className="td">
                                        <div className="flex flex-col gap-1">
                                            {product.countInStock > 0
                                                ? <span className="badge bg-green-100 text-green-700">In Stock</span>
                                                : <span className="badge bg-red-100 text-red-700">Out of Stock</span>}
                                            <span
                                                className={`badge ${
                                                    product.listingStatus === 'Approved'
                                                        ? 'bg-emerald-100 text-emerald-700'
                                                        : product.listingStatus === 'Rejected'
                                                            ? 'bg-red-100 text-red-700'
                                                            : 'bg-amber-100 text-amber-800'
                                                }`}
                                            >
                                                {product.listingStatus || 'Pending Review'}
                                            </span>
                                            {product.listingStatus === 'Rejected' && product.moderation?.rejectionReason && (
                                                <span className="text-[11px] text-red-600 max-w-[220px] line-clamp-2" title={product.moderation.rejectionReason}>
                                                    Reason: {product.moderation.rejectionReason}
                                                </span>
                                            )}
                                        </div>
                                    </td>
                                    <td className="td">
                                        <div className="flex items-center gap-1">
                                            <button onClick={() => openModal(product)} className="btn btn-ghost btn-sm" title="Edit listing">
                                                <FiEdit />
                                            </button>
                                            <button onClick={() => duplicateProduct(product)} className="btn btn-ghost btn-sm" title="Duplicate as new listing">
                                                <FiCopy />
                                            </button>
                                            <button onClick={() => handleDelete(product._id)} className="btn btn-ghost btn-sm text-error" title="Delete listing">
                                                <FiTrash2 />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
                <Pagination page={page} pages={productsData?.pages || 1} onPage={setPage} />
                </>
            )}

            <div className="sm:hidden fixed bottom-4 left-0 right-0 px-4 z-40">
                <div className="mx-auto max-w-sm rounded-xl border border-neutral-border bg-white/95 backdrop-blur shadow-lg p-2 flex gap-2">
                    <button type="button" className="btn btn-secondary btn-sm flex-1" onClick={() => document.getElementById('vendor-product-filters')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}>
                        <FiSearch /> Filters
                    </button>
                    <button type="button" className="btn btn-primary btn-sm flex-1" onClick={() => openModal()}>
                        <FiPlus /> Create
                    </button>
                </div>
            </div>

            {isModalOpen && (
                <ProductFormModal
                    product={editingProduct}
                    onClose={closeModal}
                    onSave={handleSave}
                    loading={mutationLoading}
                />
            )}
        </div>
    );
};

export default VendorProducts;
