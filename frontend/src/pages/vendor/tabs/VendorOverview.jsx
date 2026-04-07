import { Link } from 'react-router-dom';
import { FiBriefcase, FiPackage, FiShoppingBag, FiTrendingUp } from 'react-icons/fi';
import { useFetch } from '../../../hooks/index.js';
import { orderApi, productApi, vendorApi } from '../../../api/index.js';
import { Alert, Spinner } from '../../../components/ui/index.jsx';
import { formatNPR } from '../../../utils/index.js';

const statusTone = (status) => {
  if (status === 'Pending') return 'bg-amber-100 text-amber-700';
  if (status === 'Processing') return 'bg-blue-100 text-blue-700';
  if (status === 'Shipped') return 'bg-indigo-100 text-indigo-700';
  if (status === 'Delivered') return 'bg-green-100 text-green-700';
  return 'bg-slate-100 text-slate-700';
};

export default function VendorOverview() {
  const { data: profileData, loading: profileLoading, error: profileError } = useFetch(vendorApi.getMine);
  const { data: productsData, loading: productsLoading } = useFetch(() => productApi.getMyProducts({ limit: 100 }));
  const { data: ordersData, loading: ordersLoading } = useFetch(() => orderApi.getVendorMine({ limit: 10 }));

  const products = productsData?.products || [];
  const orders = ordersData?.orders || [];
  const completion = profileData?.profileCompletion || 0;

  const totalRevenue = orders.reduce((sum, order) => sum + Number(order.vendorItemsPrice || 0), 0);
  const pendingCount = orders.filter((o) => o.status === 'Pending' || o.status === 'Processing').length;
  const lowStockCount = products.filter((p) => Number(p.countInStock || 0) <= 5).length;

  if (profileLoading || productsLoading || ordersLoading) {
    return <div className="flex justify-center py-16"><Spinner /></div>;
  }

  return (
    <div>
      {profileError ? <Alert type="error" className="mb-4">{profileError?.message || profileError}</Alert> : null}

      <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
        {[
          { label: 'Profile Readiness', value: `${completion}%`, hint: 'Complete business details', Icon: FiBriefcase },
          { label: 'Active Products', value: products.length, hint: `${lowStockCount} low stock`, Icon: FiPackage },
          { label: 'Recent Orders', value: orders.length, hint: `${pendingCount} need action`, Icon: FiShoppingBag },
          { label: 'Order Revenue', value: formatNPR(totalRevenue), hint: 'From recent order pipeline', Icon: FiTrendingUp },
        ].map((card) => (
          <div key={card.label} className="rounded-xl border border-neutral-border bg-white p-4">
            <div className="flex items-center justify-between">
              <p className="text-sm text-text-secondary">{card.label}</p>
              <card.Icon size={17} className="text-action-primary" />
            </div>
            <p className="text-2xl font-bold text-text-primary mt-2">{card.value}</p>
            <p className="text-xs text-text-secondary mt-1">{card.hint}</p>
          </div>
        ))}
      </div>

      {completion < 80 ? (
        <Alert type="warning" className="mb-6">
          Your seller profile is not fully complete. Fill business details to improve trust and unlock smoother operations.
        </Alert>
      ) : null}

      <div className="grid xl:grid-cols-[1.2fr_0.8fr] gap-6">
        <section className="rounded-xl border border-neutral-border bg-white p-5">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-semibold text-text-primary">Latest Fulfillment Queue</h3>
            <Link to="/vendor/orders" className="btn btn-ghost btn-sm">Manage Orders</Link>
          </div>

          {orders.length === 0 ? (
            <p className="text-sm text-text-secondary py-8 text-center">No orders yet. Keep publishing products and improve discoverability.</p>
          ) : (
            <div className="space-y-3">
              {orders.slice(0, 6).map((order) => (
                <div key={order._id} className="rounded-lg border border-neutral-border p-3">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-text-primary">Order #{String(order._id).slice(-8).toUpperCase()}</p>
                      <p className="text-xs text-text-secondary">{order.user?.name || 'Customer'} - {order.vendorItems?.length || 0} items</p>
                    </div>
                    <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${statusTone(order.status)}`}>
                      {order.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-xl border border-neutral-border bg-white p-5">
          <h3 className="text-lg font-semibold text-text-primary mb-4">Action Center</h3>
          <div className="space-y-3 text-sm">
            <Link to="/vendor/business" className="block rounded-lg border border-neutral-border p-3 hover:border-action-primary hover:bg-blue-50/40 transition-colors">
              Complete compliance profile
            </Link>
            <Link to="/vendor/analytics" className="block rounded-lg border border-neutral-border p-3 hover:border-action-primary hover:bg-blue-50/40 transition-colors">
              Review revenue and order trends
            </Link>
            <Link to="/vendor/inventory" className="block rounded-lg border border-neutral-border p-3 hover:border-action-primary hover:bg-blue-50/40 transition-colors">
              Resolve low-stock inventory alerts
            </Link>
            <Link to="/vendor/payouts" className="block rounded-lg border border-neutral-border p-3 hover:border-action-primary hover:bg-blue-50/40 transition-colors">
              Track upcoming payout settlements
            </Link>
            <Link to="/vendor/products" className="block rounded-lg border border-neutral-border p-3 hover:border-action-primary hover:bg-blue-50/40 transition-colors">
              Add or optimize product catalog
            </Link>
            <Link to="/vendor/orders" className="block rounded-lg border border-neutral-border p-3 hover:border-action-primary hover:bg-blue-50/40 transition-colors">
              Process pending orders quickly
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}

