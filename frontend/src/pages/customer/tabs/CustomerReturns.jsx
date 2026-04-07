import { useState } from 'react';
import { Link } from 'react-router-dom';
import { FiRefreshCw, FiSend } from 'react-icons/fi';
import { toast } from 'react-toastify';
import { useFetch } from '../../../hooks/index.js';
import { orderApi } from '../../../api/index.js';
import { Alert, Spinner } from '../../../components/ui/index.jsx';
import { formatDate } from '../../../utils/index.js';

const statusTone = (status) => {
  if (status === 'approved') return 'bg-blue-100 text-blue-700';
  if (status === 'refunded') return 'bg-green-100 text-green-700';
  if (status === 'rejected') return 'bg-red-100 text-red-700';
  return 'bg-amber-100 text-amber-700';
};

export default function CustomerReturns() {
  const [orderId, setOrderId] = useState('');
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const { data, loading, error, refetch } = useFetch(() => orderApi.getMyReturns({ page: 1, limit: 30 }));
  const { data: ordersData } = useFetch(() => orderApi.getMine({ page: 1, limit: 50 }));

  const returns = data?.orders || [];
  const orderSuggestions = (ordersData?.orders || []).filter((o) => o.status === 'Delivered');

  const submitRequest = async (e) => {
    e.preventDefault();
    if (!orderId.trim() || !reason.trim()) {
      toast.error('Order ID and reason are required');
      return;
    }

    try {
      setSubmitting(true);
      await orderApi.requestReturn(orderId.trim(), { reason: reason.trim() });
      toast.success('Return request submitted');
      setOrderId('');
      setReason('');
      refetch({ page: 1, limit: 30 });
    } catch (err) {
      toast.error(err?.response?.data?.message || err?.message || 'Failed to submit request');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <div className="flex justify-center py-16"><Spinner /></div>;
  }

  return (
    <div>
      <div className="flex items-center gap-2 mb-5">
        <FiRefreshCw className="text-action-primary" />
        <h2 className="text-2xl font-bold text-text-primary">Returns & Refunds</h2>
      </div>

      {error ? <Alert type="error" className="mb-4">{error?.message || error}</Alert> : null}

      <form onSubmit={submitRequest} className="rounded-xl border border-neutral-border bg-white p-4 mb-6">
        <h3 className="font-semibold text-text-primary mb-3">Request a Return</h3>
        <div className="grid md:grid-cols-2 gap-3">
          <input
            value={orderId}
            onChange={(e) => setOrderId(e.target.value)}
            placeholder="Enter full Order ID"
            className="input"
            list="delivered-orders"
          />
          <datalist id="delivered-orders">
            {orderSuggestions.map((o) => (
              <option key={o._id} value={o._id}>{`#${String(o._id).slice(-8).toUpperCase()} - Delivered`}</option>
            ))}
          </datalist>
          <input
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Reason (damaged, wrong item, etc.)"
            className="input"
          />
        </div>
        <p className="text-xs text-text-secondary mt-2">
          Tip: start typing to auto-suggest your delivered orders.
        </p>
        <div className="mt-3 flex justify-end">
          <button type="submit" disabled={submitting} className="btn btn-primary btn-sm">
            <FiSend /> {submitting ? 'Submitting...' : 'Submit Return Request'}
          </button>
        </div>
      </form>

      <div className="space-y-3">
        {returns.length === 0 ? (
          <div className="rounded-xl border border-neutral-border bg-white p-10 text-center text-text-secondary">
            No return requests yet. You can submit one above or from an order detail page.
          </div>
        ) : returns.map((order) => (
          <div key={order._id} className="rounded-xl border border-neutral-border bg-white p-4">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div>
                <p className="font-semibold text-text-primary">Order #{String(order._id).slice(-8).toUpperCase()}</p>
                <p className="text-xs text-text-secondary mt-1">Requested on {formatDate(order.returnRequest?.requestedAt || order.updatedAt)}</p>
                <p className="text-sm text-text-secondary mt-2">Reason: {order.returnRequest?.reason || '-'}</p>
                {order.returnRequest?.adminNote ? (
                  <p className="text-sm text-text-primary mt-2">
                    Admin Note: <span className="text-text-secondary">{order.returnRequest.adminNote}</span>
                  </p>
                ) : null}
                {order.returnRequest?.resolvedAt ? (
                  <p className="text-xs text-text-secondary mt-1">
                    Resolved on {formatDate(order.returnRequest.resolvedAt)}
                  </p>
                ) : null}
              </div>
              <div className="text-right">
                <span className={`badge ${statusTone(order.returnRequest?.status)}`}>{order.returnRequest?.status || 'requested'}</span>
                <div className="mt-2">
                  <Link to={`/orders/${order._id}`} className="btn btn-ghost btn-sm">View Order</Link>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

