import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { FiPackage, FiEye, FiCheckCircle } from 'react-icons/fi';
import { orderApi } from '../api/index.js';
import { useFetch } from '../hooks/index.js';
import { formatNPR, formatDate, statusColor } from '../utils/index.js';
import { PageLoader, Alert, EmptyState, Pagination } from '../components/ui/index.jsx';

export default function MyOrdersPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const [page, setPage] = useState(1);
  const placedId = searchParams.get('placed') || location.state?.placedOrderId || '';

  useEffect(() => {
    if (!placedId) return;
    const timer = setTimeout(() => {
      navigate(`/orders/${placedId}?success=1`, { replace: true, state: { justPlaced: true } });
    }, 1200);
    return () => clearTimeout(timer);
  }, [placedId, navigate]);

  const { data, loading, error } = useFetch(() => orderApi.getMine({ page }), [page]);

  if (loading) return <PageLoader />;
  if (error) return <div className="section py-8"><Alert type="error">{error}</Alert></div>;

  const orders = data?.orders || [];
  const deliveredCount = orders.filter((order) => order.status === 'Delivered').length;
  const inProgressCount = orders.filter((order) => ['Pending', 'Processing', 'Shipped'].includes(order.status)).length;

  return (
    <div className="page section py-8">
      <div className="mb-7 rounded-2xl border border-neutral-border bg-gradient-to-r from-blue-50 via-white to-red-50 p-5 sm:p-6">
        <h1 className="section-title">My Orders</h1>
        <p className="text-sm text-text-secondary mt-1">Track your recent purchases, status updates, and invoices.</p>
        <div className="mt-4 flex flex-wrap gap-2 text-xs">
          <span className="inline-flex items-center rounded-full bg-white border border-neutral-border px-3 py-1 font-medium text-text-primary">Total: {orders.length}</span>
          <span className="inline-flex items-center rounded-full bg-white border border-neutral-border px-3 py-1 font-medium text-blue-700">In Progress: {inProgressCount}</span>
          <span className="inline-flex items-center rounded-full bg-white border border-neutral-border px-3 py-1 font-medium text-emerald-700">Delivered: {deliveredCount}</span>
        </div>
      </div>

      {placedId && (
        <div className="card p-4 mb-5 border border-green-200 bg-green-50/50">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm font-medium text-green-700 flex items-center gap-2">
              <FiCheckCircle /> Order placed successfully. Redirecting to your order details...
            </p>
            <Link to={`/orders/${placedId}?success=1`} className="btn-primary btn-sm">
              View Order Now
            </Link>
          </div>
        </div>
      )}

      {orders.length === 0 ? (
        <EmptyState icon={FiPackage} title="No orders yet"
          message="Your orders will appear here after you place them"
          action={<Link to="/products" className="btn-primary">Start Shopping</Link>} />
      ) : (
        <>
          <div className="sm:hidden space-y-3">
            {orders.map((order) => (
              <div key={order._id} className="rounded-xl border border-neutral-border bg-white p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-mono text-xs text-gray-500">#{order._id.slice(-8).toUpperCase()}</p>
                    <p className="text-xs text-text-secondary mt-1">{formatDate(order.createdAt)}</p>
                  </div>
                  <span className={`badge ${statusColor(order.status)}`}>{order.status}</span>
                </div>
                <div className="grid grid-cols-2 gap-2 mt-3 text-sm">
                  <div>
                    <p className="text-xs text-text-secondary">Items</p>
                    <p className="font-medium text-text-primary">{order.orderItems.length} item(s)</p>
                  </div>
                  <div>
                    <p className="text-xs text-text-secondary">Total</p>
                    <p className="font-semibold text-action-primary">{formatNPR(order.totalPrice)}</p>
                  </div>
                </div>
                <Link to={`/orders/${order._id}`} className="btn btn-secondary btn-sm mt-3 w-full">
                  <FiEye size={14} /> View Order
                </Link>
              </div>
            ))}
          </div>

          <div className="hidden sm:block card overflow-hidden border-neutral-border">
            <div className="overflow-x-auto">
              <table className="w-full text-sm min-w-[580px]">
                <thead className="bg-gray-50 border-b border-gray-100">
                  <tr>
                    {['Order ID', 'Date', 'Items', 'Total', 'Status', ''].map((h) => (
                      <th key={h} className="th">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {orders.map((order) => (
                    <tr key={order._id} className="table-row">
                      <td className="td font-mono text-xs text-gray-500">#{order._id.slice(-8).toUpperCase()}</td>
                      <td className="td text-gray-500">{formatDate(order.createdAt)}</td>
                      <td className="td">{order.orderItems.length} item(s)</td>
                      <td className="td font-semibold text-action-primary">{formatNPR(order.totalPrice)}</td>
                      <td className="td">
                        <span className={`badge ${statusColor(order.status)}`}>{order.status}</span>
                      </td>
                      <td className="td">
                        <Link to={`/orders/${order._id}`}
                          className="btn-ghost btn-sm text-action-primary hover:bg-action-primary/10">
                          <FiEye size={14} /> View
                        </Link>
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

