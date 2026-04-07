import { useParams, Link, useSearchParams, useLocation } from 'react-router-dom';
import { useState } from 'react';
import { FiArrowLeft, FiMapPin, FiPackage, FiDownload, FiCheckCircle } from 'react-icons/fi';
import { orderApi } from '../api/index.js';
import { useFetch } from '../hooks/index.js';
import { formatNPR, formatDate, statusColor, resolveImageUrl } from '../utils/index.js';
import { downloadOrderInvoicePdf } from '../utils/invoice.js';
import { PageLoader, Alert } from '../components/ui/index.jsx';
import { ORDER_STATUSES } from '../utils/index.js';

export default function OrderDetailPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const isSuccess = searchParams.get('success') === '1' || Boolean(location.state?.justPlaced);
  const [returnReason, setReturnReason] = useState('');
  const [requestingReturn, setRequestingReturn] = useState(false);
  const { data: order, loading, error, refetch } = useFetch(() => orderApi.getById(id), [id]);

  if (loading) return <PageLoader />;
  if (error) return <div className="section py-8"><Alert type="error">{error}</Alert></div>;
  if (!order) return null;

  const currentStep = ORDER_STATUSES.indexOf(order.status);
  const canRequestReturn = order.status === 'Delivered' && (!order.returnRequest || order.returnRequest.status === 'none');

  const submitReturn = async () => {
    if (!returnReason.trim()) return;
    try {
      setRequestingReturn(true);
      await orderApi.requestReturn(order._id, { reason: returnReason.trim() });
      setReturnReason('');
      refetch(id);
    } catch {
      // error is shown by global interceptor/toast in app flow
    } finally {
      setRequestingReturn(false);
    }
  };

  return (
    <div className="page section py-8">
      <Link to="/orders" className="btn-ghost btn-sm text-gray-500 mb-5">
        <FiArrowLeft size={15} /> Back to Orders
      </Link>

      <div className="flex flex-wrap items-start justify-between gap-4 mb-6 rounded-2xl border border-neutral-border bg-gradient-to-r from-blue-50 via-white to-red-50 p-4 sm:p-5">
        <div>
          <h1 className="font-display text-2xl font-bold">Order #{order._id.slice(-8).toUpperCase()}</h1>
          <p className="text-sm text-gray-400 mt-1">Placed on {formatDate(order.createdAt)}</p>
        </div>
        <span className={`badge text-sm px-3 py-1 ${statusColor(order.status)}`}>{order.status}</span>
      </div>

      {isSuccess && (
        <div className="card p-5 mb-6 border border-green-200 bg-green-50/50">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="flex items-center gap-2 text-green-700 font-semibold">
                <FiCheckCircle /> Order placed successfully
              </p>
              <p className="text-sm text-gray-600 mt-1">
                Your order is confirmed. Summary and invoice are ready below.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button onClick={() => downloadOrderInvoicePdf(order)} className="btn-primary btn-sm">
                <FiDownload /> Download Bill
              </button>
              <Link to="/orders" className="btn-ghost btn-sm">My Orders</Link>
            </div>
          </div>

          <div className="grid sm:grid-cols-4 gap-3 mt-4 pt-4 border-t border-green-200/80">
            <div className="bg-white rounded-lg p-3 border border-green-100">
              <p className="text-[11px] uppercase tracking-wide text-gray-400">Order No.</p>
              <p className="text-sm font-semibold text-gray-800 mt-1">#{order._id.slice(-8).toUpperCase()}</p>
            </div>
            <div className="bg-white rounded-lg p-3 border border-green-100">
              <p className="text-[11px] uppercase tracking-wide text-gray-400">Items</p>
              <p className="text-sm font-semibold text-gray-800 mt-1">{order.orderItems.length}</p>
            </div>
            <div className="bg-white rounded-lg p-3 border border-green-100">
              <p className="text-[11px] uppercase tracking-wide text-gray-400">Payment</p>
              <p className="text-sm font-semibold text-gray-800 mt-1">{order.paymentMethod}</p>
            </div>
            <div className="bg-white rounded-lg p-3 border border-green-100">
              <p className="text-[11px] uppercase tracking-wide text-gray-400">Grand Total</p>
              <p className="text-sm font-semibold text-action-primary mt-1">{formatNPR(order.totalPrice)}</p>
            </div>
          </div>
        </div>
      )}

      {/* Progress tracker */}
      {order.status !== 'Cancelled' && (
        <div className="card p-5 mb-6 border-neutral-border">
          <div className="flex items-center justify-between">
            {['Pending', 'Processing', 'Shipped', 'Delivered'].map((s, i) => (
              <div key={s} className="flex-1 flex flex-col items-center">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-colors
                  ${i <= currentStep ? 'bg-action-primary text-white' : 'bg-gray-100 text-gray-400'}`}>
                  {i + 1}
                </div>
                <span className={`text-[11px] mt-1.5 font-medium ${i <= currentStep ? 'text-action-primary' : 'text-gray-400'}`}>
                  {s}
                </span>
                {i < 3 && (
                  <div className={`absolute h-0.5 w-full max-w-[25%] left-[50%] top-4 -translate-y-1/2 hidden md:block
                    ${i < currentStep ? 'bg-action-primary' : 'bg-gray-200'}`} />
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-5">
          {/* Items */}
          <div className="card p-5 border-neutral-border">
            <h3 className="font-semibold text-sm mb-4 flex items-center gap-2">
              <FiPackage className="text-action-primary" /> Order Items
            </h3>
            <div className="space-y-4">
              {order.orderItems.map((item) => (
                <div key={item._id} className="flex gap-4 items-center">
                  <img src={resolveImageUrl(item.image)} alt={item.name}
                    className="w-14 h-14 rounded-lg object-cover bg-gray-50 border flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <Link to={`/product/${item.product}`}
                      className="text-sm font-medium hover:text-action-primary line-clamp-1">{item.name}</Link>
                  </div>
                  <div className="text-right text-sm">
                      <p className="text-gray-500">{item.qty} x {formatNPR(item.price)}</p>
                    <p className="font-semibold text-action-primary">{formatNPR(item.qty * item.price)}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Address */}
          <div className="card p-5 border-neutral-border">
            <h3 className="font-semibold text-sm mb-3 flex items-center gap-2">
              <FiMapPin className="text-action-primary" /> Delivery Address
            </h3>
            <div className="text-sm text-gray-600 space-y-0.5">
              <p className="font-semibold text-gray-800">{order.shippingAddress.fullName}</p>
              <p>{order.shippingAddress.phone}</p>
              <p>{order.shippingAddress.area}{order.shippingAddress.landmark ? `, ${order.shippingAddress.landmark}` : ''}</p>
              <p>{order.shippingAddress.city}, {order.shippingAddress.province}</p>
            </div>
          </div>
        </div>

        {/* Summary */}
        <div className="card p-5 h-fit border-neutral-border">
          <div className="flex items-center justify-between mb-4 pb-3 border-b border-gray-100">
            <h3 className="font-semibold">Summary</h3>
            <button onClick={() => downloadOrderInvoicePdf(order)} className="text-xs text-action-primary hover:underline flex items-center gap-1">
              <FiDownload size={12} /> Bill
            </button>
          </div>
          <div className="space-y-2.5 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-500">Subtotal</span>
              <span>{formatNPR(order.itemsPrice)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Shipping</span>
              <span>{order.shippingPrice === 0 ? 'FREE' : formatNPR(order.shippingPrice)}</span>
            </div>
            <div className="flex justify-between font-bold border-t pt-3">
              <span>Total</span>
              <span className="text-action-primary text-base">{formatNPR(order.totalPrice)}</span>
            </div>
          </div>
          <div className="mt-4 pt-4 border-t border-gray-100 space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-500">Payment</span>
              <span className="font-medium">{order.paymentMethod}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Paid</span>
              <span className={`font-medium ${order.isPaid ? 'text-green-600' : 'text-amber-600'}`}>
                {order.isPaid ? 'Yes' : 'Pending'}
              </span>
            </div>

            {order.returnRequest && order.returnRequest.status !== 'none' && (
              <>
                <div className="flex justify-between">
                  <span className="text-gray-500">Return Status</span>
                  <span className="font-medium text-text-primary capitalize">{order.returnRequest.status}</span>
                </div>
                {order.returnRequest.adminNote ? (
                  <div className="pt-1">
                    <p className="text-gray-500">Admin Note</p>
                    <p className="font-medium text-text-primary">{order.returnRequest.adminNote}</p>
                  </div>
                ) : null}
                {order.returnRequest.resolvedAt ? (
                  <div className="pt-1">
                    <p className="text-gray-500">Resolved On</p>
                    <p className="font-medium text-text-primary">{formatDate(order.returnRequest.resolvedAt)}</p>
                  </div>
                ) : null}
              </>
            )}
          </div>

          {canRequestReturn && (
            <div className="mt-4 pt-4 border-t border-gray-100">
              <p className="text-sm font-semibold text-text-primary mb-2">Request Return</p>
              <textarea
                value={returnReason}
                onChange={(e) => setReturnReason(e.target.value)}
                className="input min-h-[86px]"
                placeholder="Tell us why you want to return this order"
              />
              <button type="button" onClick={submitReturn} disabled={requestingReturn || !returnReason.trim()} className="btn btn-secondary btn-sm mt-2">
                {requestingReturn ? 'Submitting...' : 'Submit Return Request'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

