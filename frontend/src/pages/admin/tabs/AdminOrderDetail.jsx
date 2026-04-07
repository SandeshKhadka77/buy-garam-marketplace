import { Link, useParams } from 'react-router-dom';
import { FiArrowLeft, FiPackage, FiMapPin, FiChevronDown, FiDownload } from 'react-icons/fi';
import { orderApi, extractError } from '../../../api/index.js';
import { useAsync, useFetch } from '../../../hooks/index.js';
import { formatDate, formatNPR, statusColor, ORDER_STATUSES, resolveImageUrl } from '../../../utils/index.js';
import { downloadOrderInvoicePdf } from '../../../utils/invoice.js';
import { Alert, Spinner } from '../../../components/ui/index.jsx';
import { toast } from 'react-toastify';

export default function AdminOrderDetail() {
  const { id } = useParams();
  const { data: order, loading, error, refetch } = useFetch(() => orderApi.getById(id), [id]);
  const { execute: updateStatus, loading: updating } = useAsync((nextStatus) => orderApi.updateStatus(id, nextStatus));

  const handleStatusUpdate = async (nextStatus) => {
    try {
      await updateStatus(nextStatus);
      toast.success('Order status updated');
      refetch();
    } catch (err) {
      toast.error(extractError(err));
    }
  };

  if (loading) {
    return <div className="py-20 flex justify-center"><Spinner size="lg" /></div>;
  }

  if (error) {
    return <Alert type="error">{error}</Alert>;
  }

  if (!order) return null;

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <Link to="/admin/orders" className="btn-ghost btn-sm">
          <FiArrowLeft size={14} /> Back to Orders
        </Link>
        <div className="flex items-center gap-2">
          <button onClick={() => downloadOrderInvoicePdf(order)} className="btn-ghost btn-sm">
            <FiDownload size={14} /> Bill
          </button>
          {order.status !== 'Cancelled' && order.status !== 'Delivered' && (
            <div className="relative">
              <select
                disabled={updating}
                value={order.status}
                onChange={(e) => handleStatusUpdate(e.target.value)}
                className="text-sm border border-gray-200 rounded-lg px-3 py-2 pr-7 appearance-none focus:outline-none focus:ring-1 focus:ring-action-primary cursor-pointer disabled:opacity-50 bg-white"
              >
                {ORDER_STATUSES.filter((s) => s !== 'Cancelled').map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
              <FiChevronDown size={12} className="absolute right-2 top-3 text-gray-400 pointer-events-none" />
            </div>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-start justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Order #{order._id.slice(-8).toUpperCase()}</h1>
          <p className="text-sm text-gray-400 mt-1">Placed on {formatDate(order.createdAt)}</p>
          <p className="text-sm text-gray-500 mt-1">Customer: {order.user?.name || 'N/A'} ({order.user?.email || 'N/A'})</p>
        </div>
        <span className={`badge text-sm px-3 py-1 ${statusColor(order.status)}`}>{order.status}</span>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-5">
          <div className="card p-5">
            <h3 className="font-semibold text-sm mb-4 flex items-center gap-2">
              <FiPackage className="text-action-primary" /> Order Items ({order.orderItems.length})
            </h3>
            <div className="space-y-4">
              {order.orderItems.map((item) => (
                <div key={item._id} className="flex gap-4 items-center">
                  <img
                    src={resolveImageUrl(item.image)}
                    alt={item.name}
                    className="w-14 h-14 rounded-lg object-cover bg-gray-50 border flex-shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium line-clamp-1">{item.name}</p>
                  </div>
                  <div className="text-right text-sm">
                    <p className="text-gray-500">{item.qty} x {formatNPR(item.price)}</p>
                    <p className="font-semibold text-action-primary">{formatNPR(item.qty * item.price)}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="card p-5">
            <h3 className="font-semibold text-sm mb-3 flex items-center gap-2">
              <FiMapPin className="text-action-primary" /> Delivery Address
            </h3>
            <div className="text-sm text-gray-600 space-y-0.5">
              <p className="font-semibold text-gray-800">{order.shippingAddress?.fullName || 'N/A'}</p>
              <p>{order.shippingAddress?.phone || 'N/A'}</p>
              <p>
                {order.shippingAddress?.area || 'N/A'}
                {order.shippingAddress?.landmark ? `, ${order.shippingAddress.landmark}` : ''}
              </p>
              <p>{order.shippingAddress?.city || 'N/A'}, {order.shippingAddress?.province || 'N/A'}</p>
            </div>
          </div>
        </div>

        <div className="card p-5 h-fit">
          <h3 className="font-semibold mb-4 pb-3 border-b border-gray-100">Order Summary</h3>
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
          </div>
        </div>
      </div>
    </div>
  );
}

