import { FiBell, FiPackage, FiTruck, FiCheckCircle } from 'react-icons/fi';
import { Link } from 'react-router-dom';
import { useFetch } from '../../../hooks/index.js';
import { orderApi } from '../../../api/index.js';
import { Alert, Spinner } from '../../../components/ui/index.jsx';
import { formatDate } from '../../../utils/index.js';

const toneByStatus = (status) => {
  if (status === 'Delivered') return 'bg-green-100 text-green-700';
  if (status === 'Shipped') return 'bg-indigo-100 text-indigo-700';
  if (status === 'Processing') return 'bg-blue-100 text-blue-700';
  if (status === 'Pending') return 'bg-amber-100 text-amber-700';
  return 'bg-slate-100 text-slate-700';
};

const iconByStatus = (status) => {
  if (status === 'Delivered') return FiCheckCircle;
  if (status === 'Shipped') return FiTruck;
  return FiPackage;
};

export default function CustomerNotifications() {
  const { data, loading, error } = useFetch(() => orderApi.getMine({ page: 1, limit: 20 }));

  const orders = data?.orders || [];

  if (loading) {
    return <div className="flex justify-center py-16"><Spinner /></div>;
  }

  return (
    <div>
      <div className="flex items-center gap-2 mb-5">
        <FiBell className="text-action-primary" />
        <h2 className="text-2xl font-bold text-text-primary">Notifications</h2>
      </div>

      {error ? <Alert type="error" className="mb-4">{error?.message || error}</Alert> : null}

      <div className="space-y-3">
        {orders.length === 0 ? (
          <div className="rounded-xl border border-neutral-border bg-white p-10 text-center text-text-secondary">
            No notifications available yet.
          </div>
        ) : orders.map((order) => {
          const Icon = iconByStatus(order.status);
          return (
            <div key={order._id} className="rounded-xl border border-neutral-border bg-white p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-lg bg-action-primary/10 text-action-primary flex items-center justify-center">
                    <Icon size={16} />
                  </div>
                  <div>
                    <p className="font-semibold text-text-primary">Order #{String(order._id).slice(-8).toUpperCase()} update</p>
                    <p className="text-sm text-text-secondary mt-1">
                      Status is now <span className="font-medium text-text-primary">{order.status}</span> for your {order.orderItems?.length || 0} item(s).
                    </p>
                    <p className="text-xs text-text-secondary mt-1">{formatDate(order.updatedAt || order.createdAt)}</p>
                  </div>
                </div>
                <span className={`badge ${toneByStatus(order.status)}`}>{order.status}</span>
              </div>
              <div className="mt-3">
                <Link to={`/orders/${order._id}`} className="btn btn-ghost btn-sm">View Order</Link>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

