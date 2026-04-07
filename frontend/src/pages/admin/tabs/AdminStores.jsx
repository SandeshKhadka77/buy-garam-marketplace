import { useState } from 'react';
import { FiSearch, FiCheckCircle, FiSlash, FiBarChart2, FiRefreshCw } from 'react-icons/fi';
import { toast } from 'react-toastify';
import { vendorAdminApi, extractError } from '../../../api/index.js';
import { useFetch, useAsync, useDebounce } from '../../../hooks/index.js';
import { Alert, Pagination, Spinner, Modal } from '../../../components/ui/index.jsx';
import { formatDate, formatNPR } from '../../../utils/index.js';

export default function AdminStores() {
  // State management for pagination, search, filters, and modals
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [activeFilter, setActiveFilter] = useState('');
  const [riskFilter, setRiskFilter] = useState('');
  const [sortBy, setSortBy] = useState('risk_desc');
  const [insightsOpen, setInsightsOpen] = useState(false);
  const [selectedStore, setSelectedStore] = useState(null);
  
  // Debounce the search input to avoid making too many API requests during typing (wait 350ms)
  const dSearch = useDebounce(search, 350);

  // useFetch automatically triggers the vendorAdminApi whenever dependencies (page, dSearch, filters, sort) change
  const { data, loading, error, refetch } = useFetch(
    () => vendorAdminApi.getStores({
      page,
      limit: 15,
      search: dSearch,
      active: activeFilter,
      riskLevel: riskFilter,
      sort: sortBy,
    }),
    [page, dSearch, activeFilter, riskFilter, sortBy]
  );

  // useAsync is used for event-triggered actions (like activating a store) so we can track updating state
  const { execute: updateStatus, loading: updating } = useAsync((id, isActive) => vendorAdminApi.updateStoreStatus(id, isActive));
  
  // Fetch detailed metrics for a specific store when the insights modal is opened
  const {
    execute: loadInsights,
    data: insightsData,
    loading: insightsLoading,
    error: insightsError,
  } = useAsync((id) => vendorAdminApi.getStoreInsights(id));

  // Extract necessary array/object structures, falling back to empty shapes if missing
  const stores = data?.stores || [];
  const summary = data?.summary || {};
  
  // Calculate the highest-risk stores manually from the fetched array for a quick highlights panel
  const openRiskCases = stores
    .filter((store) => store.risk?.level !== 'Low')
    .sort((a, b) => Number(b.risk?.score || 0) - Number(a.risk?.score || 0))
    .slice(0, 5);

  /**
   * Toggles a store's active status (Suspend / Activate).
   * Calls the backend API and refetches the table list on success.
   */
  const toggleStore = async (store) => {
    try {
      await updateStatus(store._id, !store.isActive);
      toast.success(`Store ${!store.isActive ? 'activated' : 'suspended'}`);
      refetch();
    } catch (err) {
      toast.error(extractError(err));
    }
  };

  const openInsights = async (store) => {
    setSelectedStore(store);
    setInsightsOpen(true);
    try {
      await loadInsights(store._id);
    } catch (err) {
      toast.error(extractError(err));
    }
  };

  const closeInsights = () => {
    setInsightsOpen(false);
    setSelectedStore(null);
  };

  const storeInfo = insightsData?.store;
  const metrics = insightsData?.metrics || {};
  const topProducts = insightsData?.topProducts || [];
  const recentOrders = insightsData?.recentOrders || [];

  const riskBadgeClass = (level) => {
    if (level === 'High') return 'bg-red-100 text-red-700';
    if (level === 'Medium') return 'bg-amber-100 text-amber-800';
    return 'bg-emerald-100 text-emerald-700';
  };

  return (
    <div>
      <div className="grid sm:grid-cols-4 gap-4 mb-5">
        <div className="card p-4">
          <p className="text-xs text-gray-400">Total Stores</p>
          <p className="text-2xl font-bold text-text-primary mt-1">{summary.totalStores || 0}</p>
        </div>
        <div className="card p-4">
          <p className="text-xs text-gray-400">Active Stores</p>
          <p className="text-2xl font-bold text-green-700 mt-1">{summary.activeStores || 0}</p>
        </div>
        <div className="card p-4">
          <p className="text-xs text-gray-400">Low-Readiness Stores</p>
          <p className="text-2xl font-bold text-amber-700 mt-1">{summary.pendingSetup || 0}</p>
        </div>
        <div className="card p-4">
          <p className="text-xs text-gray-400">High-Risk Stores</p>
          <p className="text-2xl font-bold text-red-700 mt-1">{summary.highRiskStores || 0}</p>
        </div>
      </div>

      <div className="flex items-center gap-3 flex-wrap mb-5">
        <div className="relative">
          <FiSearch size={14} className="absolute left-3 top-2.5 text-gray-400" />
          <input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search store name, phone, email"
            className="input pl-9 py-2 w-72 text-sm"
          />
        </div>

        <select
          value={activeFilter}
          onChange={(e) => {
            setActiveFilter(e.target.value);
            setPage(1);
          }}
          className="input py-2 w-44 text-sm"
        >
          <option value="">All statuses</option>
          <option value="true">Active only</option>
          <option value="false">Suspended only</option>
        </select>

        <select
          value={riskFilter}
          onChange={(e) => {
            setRiskFilter(e.target.value);
            setPage(1);
          }}
          className="input py-2 w-44 text-sm"
        >
          <option value="">All risk levels</option>
          <option value="High">High risk only</option>
          <option value="Medium">Medium risk only</option>
          <option value="Low">Low risk only</option>
        </select>

        <button
          type="button"
          onClick={() => {
            setRiskFilter((prev) => (prev === 'High' ? '' : 'High'));
            setPage(1);
          }}
          className={`btn btn-sm ${riskFilter === 'High' ? 'btn-danger' : 'btn-secondary'}`}
        >
          {riskFilter === 'High' ? 'Showing High Risk' : 'High Risk Only'}
        </button>

        <select
          value={sortBy}
          onChange={(e) => {
            setSortBy(e.target.value);
            setPage(1);
          }}
          className="input py-2 w-44 text-sm"
        >
          <option value="risk_desc">Sort: Risk High-Low</option>
          <option value="risk_asc">Sort: Risk Low-High</option>
          <option value="newest">Sort: Newest</option>
        </select>
      </div>

      {openRiskCases.length > 0 && (
        <div className="card p-4 mb-5">
          <h3 className="font-semibold text-text-primary mb-3">Open Risk Cases</h3>
          <div className="space-y-3">
            {openRiskCases.map((store) => (
              <div key={store._id} className="rounded-lg border border-neutral-border bg-neutral-bg px-3 py-3">
                <div className="flex items-center justify-between gap-3 flex-wrap">
                  <div>
                    <p className="font-semibold text-text-primary">{store.name}</p>
                    <p className="text-xs text-text-secondary">Owner: {store.user?.name || 'Unknown'} - Score {Math.round(store.risk?.score || 0)}</p>
                  </div>
                  <span className={`badge ${riskBadgeClass(store.risk?.level)}`}>{store.risk?.level || 'Low'} Risk</span>
                </div>
                <p className="text-xs text-text-secondary mt-2">
                  {(store.risk?.reasons || []).join(' | ')}
                </p>
                <p className="text-xs font-medium text-text-primary mt-1">
                  Recommended Action: {store.risk?.recommendedAction || 'Continue routine monitoring.'}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {error ? <Alert type="error" className="mb-4">{error}</Alert> : null}

      {loading ? (
        <div className="flex justify-center py-16"><Spinner size="lg" /></div>
      ) : (
        <>
          <div className="card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm min-w-[820px]">
                <thead className="bg-gray-50 border-b border-gray-100">
                  <tr>
                    {['Store', 'Owner', 'Contact', 'Readiness', 'Listings', 'Risk', 'Status', 'Joined', 'Actions'].map((h) => (
                      <th key={h} className="th">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {stores.length === 0 ? (
                    <tr><td colSpan={9} className="td text-center py-10 text-gray-400">No stores found</td></tr>
                  ) : stores.map((store) => (
                    <tr key={store._id} className="table-row">
                      <td className="td">
                        <p className="font-semibold text-text-primary">{store.name}</p>
                        <p className="text-xs text-text-secondary">{store.business?.businessType || 'Business type missing'}</p>
                      </td>
                      <td className="td">
                        <p className="text-text-primary">{store.user?.name || 'Unknown owner'}</p>
                        <p className="text-xs text-text-secondary">{store.user?.email || '-'}</p>
                      </td>
                      <td className="td text-xs text-text-secondary">
                        <p>{store.contact?.phone || '-'}</p>
                        <p>{store.contact?.email || '-'}</p>
                      </td>
                      <td className="td">
                        <span className={`badge ${store.profileCompletion >= 80 ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'}`}>
                          {store.profileCompletion}%
                        </span>
                      </td>
                      <td className="td font-semibold">{store.activeProducts || 0}</td>
                      <td className="td">
                        <div className="flex flex-col gap-1">
                          <span className={`badge ${riskBadgeClass(store.risk?.level)}`}>
                            {store.risk?.level || 'Low'} Risk
                          </span>
                          <span className="text-[11px] text-text-secondary">Score: {Math.round(store.risk?.score || 0)}</span>
                        </div>
                      </td>
                      <td className="td">
                        <span className={`badge ${store.isActive ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                          {store.isActive ? 'Active' : 'Suspended'}
                        </span>
                      </td>
                      <td className="td text-xs text-text-secondary">{formatDate(store.createdAt)}</td>
                      <td className="td">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openInsights(store)}
                            className="btn btn-secondary btn-sm"
                          >
                            <FiBarChart2 /> Insights
                          </button>
                          <button
                            type="button"
                            disabled={updating}
                            onClick={() => toggleStore(store)}
                            className={`btn btn-sm ${store.isActive ? 'btn-danger' : 'btn-primary'}`}
                          >
                            {store.isActive ? <FiSlash /> : <FiCheckCircle />} {store.isActive ? 'Suspend' : 'Activate'}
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

      <Modal open={insightsOpen} onClose={closeInsights} title={selectedStore ? `${selectedStore.name} Store Intelligence` : 'Store Intelligence'} width="max-w-5xl">
        {insightsLoading ? (
          <div className="py-10 flex justify-center"><Spinner size="lg" /></div>
        ) : insightsError ? (
          <Alert type="error">{insightsError}</Alert>
        ) : storeInfo ? (
          <div className="space-y-6">
            <div className="rounded-lg border border-neutral-border bg-neutral-bg p-4">
              <div className="flex items-start justify-between gap-3 flex-wrap">
                <div>
                  <p className="text-lg font-semibold text-text-primary">{storeInfo.name}</p>
                  <p className="text-sm text-text-secondary">{storeInfo.description || 'No store description available.'}</p>
                </div>
                <button
                  type="button"
                  onClick={() => loadInsights(storeInfo._id)}
                  className="btn btn-secondary btn-sm"
                >
                  <FiRefreshCw /> Refresh
                </button>
              </div>
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 mt-4 text-sm">
                <div>
                  <p className="text-xs text-text-secondary">Owner</p>
                  <p className="font-semibold text-text-primary">{storeInfo.user?.name || 'Unknown'}</p>
                  <p className="text-xs text-text-secondary">{storeInfo.user?.email || '-'}</p>
                </div>
                <div>
                  <p className="text-xs text-text-secondary">Business</p>
                  <p className="font-semibold text-text-primary">{storeInfo.business?.businessType || 'Not set'}</p>
                  <p className="text-xs text-text-secondary">Reg: {storeInfo.business?.registrationNumber || 'N/A'}</p>
                </div>
                <div>
                  <p className="text-xs text-text-secondary">Readiness</p>
                  <p className="font-semibold text-text-primary">{storeInfo.profileCompletion || 0}%</p>
                  <p className="text-xs text-text-secondary">SLA: {storeInfo.business?.shippingSlaHours || 24}h</p>
                </div>
                <div>
                  <p className="text-xs text-text-secondary">Trust</p>
                  <p className="font-semibold text-text-primary">{Number(storeInfo.rating || 0).toFixed(1)} / 5</p>
                  <p className="text-xs text-text-secondary">{storeInfo.numReviews || 0} store reviews</p>
                </div>
              </div>
              {selectedStore?.risk && (
                <div className="mt-4 rounded-lg border border-neutral-border bg-white p-3">
                  <p className="text-xs text-text-secondary mb-1">Operational Risk</p>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className={`badge ${riskBadgeClass(selectedStore.risk.level)}`}>{selectedStore.risk.level} Risk</span>
                    <span className="text-xs text-text-secondary">Score: {Math.round(selectedStore.risk.score || 0)}</span>
                    <span className="text-xs text-text-secondary">Cancel: {selectedStore.risk.signals?.cancelledRate || 0}%</span>
                    <span className="text-xs text-text-secondary">Returns: {selectedStore.risk.signals?.returnRate || 0}%</span>
                    <span className="text-xs text-text-secondary">Rejected Listings: {selectedStore.risk.signals?.rejectedListingRate || 0}%</span>
                  </div>
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <div className="card p-3">
                <p className="text-xs text-text-secondary">Gross Revenue</p>
                <p className="text-lg font-bold text-text-primary">{formatNPR(metrics.grossRevenue || 0)}</p>
              </div>
              <div className="card p-3">
                <p className="text-xs text-text-secondary">Delivered Revenue</p>
                <p className="text-lg font-bold text-green-700">{formatNPR(metrics.deliveredRevenue || 0)}</p>
              </div>
              <div className="card p-3">
                <p className="text-xs text-text-secondary">Estimated Net Income</p>
                <p className="text-lg font-bold text-action-primary">{formatNPR(metrics.estimatedNetIncome || 0)}</p>
              </div>
              <div className="card p-3">
                <p className="text-xs text-text-secondary">Average Order Value</p>
                <p className="text-lg font-bold text-text-primary">{formatNPR(metrics.avgOrderValue || 0)}</p>
              </div>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <div className="card p-3"><p className="text-xs text-text-secondary">Total Orders</p><p className="text-xl font-bold text-text-primary">{metrics.totalOrders || 0}</p></div>
              <div className="card p-3"><p className="text-xs text-text-secondary">Delivered</p><p className="text-xl font-bold text-green-700">{metrics.deliveredOrders || 0}</p></div>
              <div className="card p-3"><p className="text-xs text-text-secondary">Cancelled</p><p className="text-xl font-bold text-red-700">{metrics.cancelledOrders || 0}</p></div>
              <div className="card p-3"><p className="text-xs text-text-secondary">Return Requests</p><p className="text-xl font-bold text-amber-700">{metrics.returnRequests || 0}</p></div>
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              <div className="card p-4">
                <h4 className="font-semibold text-text-primary mb-3">Listing Pipeline</h4>
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div className="rounded-lg bg-emerald-50 px-3 py-2"><p className="text-xs text-emerald-700">Approved</p><p className="font-bold text-emerald-800">{metrics.approvedProducts || 0}</p></div>
                  <div className="rounded-lg bg-amber-50 px-3 py-2"><p className="text-xs text-amber-700">Pending Review</p><p className="font-bold text-amber-800">{metrics.pendingListings || 0}</p></div>
                  <div className="rounded-lg bg-red-50 px-3 py-2"><p className="text-xs text-red-700">Rejected</p><p className="font-bold text-red-800">{metrics.rejectedListings || 0}</p></div>
                  <div className="rounded-lg bg-sky-50 px-3 py-2"><p className="text-xs text-sky-700">Active Products</p><p className="font-bold text-sky-800">{metrics.activeProducts || 0}</p></div>
                </div>
              </div>

              <div className="card p-4">
                <h4 className="font-semibold text-text-primary mb-3">Top Products by Revenue</h4>
                {topProducts.length === 0 ? (
                  <p className="text-sm text-text-secondary">No product sales data available.</p>
                ) : (
                  <div className="space-y-2">
                    {topProducts.map((item) => (
                      <div key={item._id} className="rounded-lg border border-neutral-border px-3 py-2">
                        <p className="text-sm font-semibold text-text-primary line-clamp-1">{item.name}</p>
                        <p className="text-xs text-text-secondary">Sold: {item.qtySold || 0} units</p>
                        <p className="text-sm font-bold text-action-primary">{formatNPR(item.revenue || 0)}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="card p-4">
              <h4 className="font-semibold text-text-primary mb-3">Recent Store Orders</h4>
              {recentOrders.length === 0 ? (
                <p className="text-sm text-text-secondary">No recent orders for this store.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm min-w-[620px]">
                    <thead>
                      <tr className="border-b border-neutral-border text-text-secondary">
                        <th className="text-left py-2">Order</th>
                        <th className="text-left py-2">Date</th>
                        <th className="text-left py-2">Status</th>
                        <th className="text-left py-2">Items</th>
                        <th className="text-left py-2">Revenue</th>
                      </tr>
                    </thead>
                    <tbody>
                      {recentOrders.map((order) => (
                        <tr key={order.orderId} className="border-b border-neutral-border/60">
                          <td className="py-2 font-medium text-text-primary">#{order.orderId.slice(-8).toUpperCase()}</td>
                          <td className="py-2 text-text-secondary">{formatDate(order.createdAt)}</td>
                          <td className="py-2">
                            <span className="badge bg-neutral-bg text-text-primary">{order.status}</span>
                          </td>
                          <td className="py-2 text-text-secondary">{order.itemsCount || 0}</td>
                          <td className="py-2 font-semibold text-text-primary">{formatNPR(order.revenue || 0)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        ) : (
          <p className="text-sm text-text-secondary">Select a store to view intelligence details.</p>
        )}
      </Modal>
    </div>
  );
}

