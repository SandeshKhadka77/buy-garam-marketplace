import { useMemo, useState } from 'react';
import { toast } from 'react-toastify';
import { FiChevronDown, FiDownload, FiEye, FiSearch } from 'react-icons/fi';
import { orderApi, vendorApi } from '../../../api/index.js';
import { useFetch } from '../../../hooks/index.js';
import { Alert, Modal, Pagination, Spinner } from '../../../components/ui/index.jsx';
import { formatDate, formatNPR } from '../../../utils/index.js';
import { downloadVendorOrderInvoicePdf } from '../../../utils/invoice.js';

const statusBadge = (status) => {
  const map = {
    Pending: 'bg-amber-100 text-amber-700',
    Processing: 'bg-blue-100 text-blue-700',
    Shipped: 'bg-indigo-100 text-indigo-700',
    Delivered: 'bg-green-100 text-green-700',
    Cancelled: 'bg-red-100 text-red-700',
  };
  return map[status] || 'bg-gray-100 text-gray-700';
};

export default function VendorOrders() {
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [selectedOrder, setSelectedOrder] = useState(null);
  const { data: vendorProfileData } = useFetch(() => vendorApi.getMine());
  const { data, loading, error, setData } = useFetch(() =>
    orderApi.getVendorMine({ limit: 15, page, status: statusFilter || undefined })
  , [statusFilter, page]);

  const orders = data?.orders || [];

  const filteredOrders = useMemo(() => {
    if (!search.trim()) return orders;
    const key = search.trim().toLowerCase();
    return orders.filter((order) => {
      const orderToken = String(order._id || '').toLowerCase();
      const customerName = String(order.user?.name || '').toLowerCase();
      const customerEmail = String(order.user?.email || '').toLowerCase();
      return orderToken.includes(key) || customerName.includes(key) || customerEmail.includes(key);
    });
  }, [orders, search]);

  const vendorProfile = vendorProfileData?.profile || {};

  const stats = useMemo(() => {
    const totalValue = filteredOrders.reduce((sum, order) => sum + Number(order.vendorItemsPrice || 0), 0);
    const pending = filteredOrders.filter((order) => order.status === 'Pending').length;
    const delivered = filteredOrders.filter((order) => order.status === 'Delivered').length;
    return {
      count: filteredOrders.length,
      totalValue,
      pending,
      delivered,
    };
  }, [filteredOrders]);

  const exportCsv = () => {
    if (!filteredOrders.length) {
      toast.info('No orders available to export');
      return;
    }

    const headers = [
      'Order ID',
      'Date',
      'Customer Name',
      'Customer Email',
      'Phone',
      'Province',
      'District',
      'Municipality/City',
      'Area',
      'Order Status',
      'Vendor Items',
      'Vendor Value',
      'Payment Status',
    ];

    const rows = filteredOrders.map((order) => [
      order._id,
      formatDate(order.createdAt),
      order.user?.name || '',
      order.user?.email || '',
      order.shippingAddress?.phone || '',
      order.shippingAddress?.province || '',
      order.shippingAddress?.district || '',
      order.shippingAddress?.municipality || order.shippingAddress?.city || '',
      order.shippingAddress?.area || '',
      order.status || '',
      order.vendorItems?.length || 0,
      Number(order.vendorItemsPrice || 0),
      order.isPaid ? 'Paid' : 'Pending',
    ]);

    const csv = [
      headers.join(','),
      ...rows.map((row) => row.map((value) => `"${String(value ?? '').replaceAll('"', '""')}"`).join(',')),
    ].join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `vendor-orders-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Vendor orders exported');
  };

  const updateStatus = async (orderId, nextStatus) => {
    try {
      await orderApi.updateVendorStatus(orderId, nextStatus);
      setData((prev) => ({
        ...prev,
        orders: prev.orders.map((order) => (
          order._id === orderId ? { ...order, status: nextStatus } : order
        )),
      }));
      toast.success('Order status updated');
    } catch (err) {
      toast.error(err?.response?.data?.message || err?.message || 'Failed to update status');
    }
  };

  return (
    <div>
      <div className="grid sm:grid-cols-4 gap-3 mb-6">
        <div className="card p-4">
          <p className="text-xs text-text-secondary">Orders on this page</p>
          <p className="text-2xl font-bold text-text-primary mt-1">{stats.count}</p>
        </div>
        <div className="card p-4">
          <p className="text-xs text-text-secondary">Pending</p>
          <p className="text-2xl font-bold text-amber-700 mt-1">{stats.pending}</p>
        </div>
        <div className="card p-4">
          <p className="text-xs text-text-secondary">Delivered</p>
          <p className="text-2xl font-bold text-green-700 mt-1">{stats.delivered}</p>
        </div>
        <div className="card p-4">
          <p className="text-xs text-text-secondary">Vendor GMV (page)</p>
          <p className="text-2xl font-bold text-action-primary mt-1">{formatNPR(stats.totalValue)}</p>
        </div>
      </div>

      <div className="flex justify-between items-center gap-3 flex-wrap mb-6">
        <div>
          <h2 className="text-2xl font-bold text-text-primary">Vendor Orders</h2>
          <p className="text-sm text-text-secondary mt-1">Monitor and fulfill orders containing your products.</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <div className="relative">
            <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary" size={14} />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search order/customer"
              className="input pl-9 min-w-[220px]"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="input min-w-[180px]"
          >
            <option value="">All statuses</option>
            <option value="Pending">Pending</option>
            <option value="Processing">Processing</option>
            <option value="Shipped">Shipped</option>
            <option value="Delivered">Delivered</option>
            <option value="Cancelled">Cancelled</option>
          </select>
          <button type="button" onClick={exportCsv} className="btn btn-secondary">
            <FiDownload /> Export CSV
          </button>
        </div>
      </div>

      {loading ? <div className="flex justify-center py-12"><Spinner /></div> : null}
      {error ? <Alert type="error">{error?.message || error}</Alert> : null}

      {!loading && !error ? (
        <>
        <div className="overflow-x-auto rounded-xl border border-neutral-border">
          <table className="w-full text-sm">
            <thead className="bg-neutral-bg">
              <tr>
                <th className="th">Order</th>
                <th className="th">Customer</th>
                <th className="th">Items</th>
                <th className="th">Vendor Value</th>
                <th className="th">Date</th>
                <th className="th">Status</th>
                <th className="th">Update</th>
                <th className="th">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredOrders.length === 0 ? (
                <tr>
                  <td colSpan={8} className="td text-center py-10 text-text-secondary">No orders found for current filter.</td>
                </tr>
              ) : (
                filteredOrders.map((order) => (
                  <tr key={order._id} className="table-row border-t border-neutral-border">
                    <td className="td font-semibold text-text-primary">#{String(order._id).slice(-8).toUpperCase()}</td>
                    <td className="td">
                      <p className="font-medium text-text-primary">{order.user?.name || 'Customer'}</p>
                      <p className="text-xs text-text-secondary">{order.user?.email || '-'}</p>
                    </td>
                    <td className="td">{order.vendorItems?.length || 0}</td>
                    <td className="td font-semibold">{formatNPR(order.vendorItemsPrice || 0)}</td>
                    <td className="td">{formatDate(order.createdAt)}</td>
                    <td className="td"><span className={`badge ${statusBadge(order.status)}`}>{order.status}</span></td>
                    <td className="td">
                      <select
                        className="input py-1 px-2 text-xs min-w-[130px]"
                        value={order.status}
                        disabled={order.status === 'Cancelled'}
                        onChange={(e) => updateStatus(order._id, e.target.value)}
                      >
                        {['Pending', 'Processing', 'Shipped', 'Delivered', 'Cancelled'].map((status) => (
                          <option key={status} value={status}>{status}</option>
                        ))}
                      </select>
                    </td>
                    <td className="td">
                      <div className="flex items-center gap-2">
                        <button type="button" onClick={() => setSelectedOrder(order)} className="btn btn-ghost btn-sm">
                          <FiEye /> Details
                        </button>
                        <details className="relative">
                          <summary className="list-none btn btn-ghost btn-sm cursor-pointer inline-flex items-center gap-1">
                            <FiDownload /> Export Bill <FiChevronDown size={14} />
                          </summary>
                          <div className="absolute right-0 mt-1 min-w-[170px] rounded-lg border border-neutral-border bg-white shadow-lg z-20">
                            <button
                              type="button"
                              onClick={() => downloadVendorOrderInvoicePdf(order, vendorProfile, { copyType: 'seller' })}
                              className="w-full text-left px-3 py-2 text-sm hover:bg-neutral-bg"
                            >
                              Seller Copy PDF
                            </button>
                            <button
                              type="button"
                              onClick={() => downloadVendorOrderInvoicePdf(order, vendorProfile, { copyType: 'buyer' })}
                              className="w-full text-left px-3 py-2 text-sm hover:bg-neutral-bg border-t border-neutral-border"
                            >
                              Buyer Copy PDF
                            </button>
                          </div>
                        </details>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <Pagination page={page} pages={data?.pages || 1} onPage={setPage} />
        </>
      ) : null}

      <Modal
        open={Boolean(selectedOrder)}
        onClose={() => setSelectedOrder(null)}
        title={`Order Detail #${selectedOrder ? String(selectedOrder._id).slice(-8).toUpperCase() : ''}`}
        width="max-w-3xl"
      >
        {selectedOrder ? (
          <div className="space-y-5 text-sm">
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="rounded-lg border border-neutral-border p-3">
                <p className="text-xs text-text-secondary">Customer</p>
                <p className="font-semibold text-text-primary mt-1">{selectedOrder.user?.name || 'Customer'}</p>
                <p className="text-text-secondary">{selectedOrder.user?.email || '-'}</p>
                <p className="text-text-secondary">{selectedOrder.shippingAddress?.phone || '-'}</p>
              </div>
              <div className="rounded-lg border border-neutral-border p-3">
                <p className="text-xs text-text-secondary">Delivery Address</p>
                <p className="font-medium text-text-primary mt-1">
                  {[selectedOrder.shippingAddress?.area, selectedOrder.shippingAddress?.municipality || selectedOrder.shippingAddress?.city, selectedOrder.shippingAddress?.district, selectedOrder.shippingAddress?.province]
                    .filter(Boolean)
                    .join(', ') || '-'}
                </p>
                {selectedOrder.shippingAddress?.landmark ? (
                  <p className="text-text-secondary">Landmark: {selectedOrder.shippingAddress.landmark}</p>
                ) : null}
              </div>
            </div>

            <div className="grid sm:grid-cols-4 gap-3">
              <div className="rounded-lg border border-neutral-border p-3">
                <p className="text-xs text-text-secondary">Order Date</p>
                <p className="font-semibold text-text-primary mt-1">{formatDate(selectedOrder.createdAt)}</p>
              </div>
              <div className="rounded-lg border border-neutral-border p-3">
                <p className="text-xs text-text-secondary">Status</p>
                <p className="font-semibold text-text-primary mt-1">{selectedOrder.status}</p>
              </div>
              <div className="rounded-lg border border-neutral-border p-3">
                <p className="text-xs text-text-secondary">Payment</p>
                <p className="font-semibold text-text-primary mt-1">{selectedOrder.isPaid ? 'Paid' : 'Pending'}</p>
              </div>
              <div className="rounded-lg border border-neutral-border p-3">
                <p className="text-xs text-text-secondary">Vendor Value</p>
                <p className="font-semibold text-action-primary mt-1">{formatNPR(selectedOrder.vendorItemsPrice || 0)}</p>
              </div>
            </div>

            <div className="rounded-lg border border-neutral-border overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-neutral-bg">
                  <tr>
                    <th className="th">Item</th>
                    <th className="th">Qty</th>
                    <th className="th">Price</th>
                    <th className="th">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {(selectedOrder.vendorItems || []).map((item) => (
                    <tr key={item._id || `${item.product}-${item.name}`} className="table-row border-t border-neutral-border">
                      <td className="td">{item.name}</td>
                      <td className="td">{item.qty}</td>
                      <td className="td">{formatNPR(item.price)}</td>
                      <td className="td font-semibold text-text-primary">{formatNPR(item.qty * item.price)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex justify-end">
              <div className="flex items-center gap-2">
                <button type="button" onClick={() => downloadVendorOrderInvoicePdf(selectedOrder, vendorProfile, { copyType: 'seller' })} className="btn btn-primary">
                  <FiDownload /> Export Seller Copy
                </button>
                <button type="button" onClick={() => downloadVendorOrderInvoicePdf(selectedOrder, vendorProfile, { copyType: 'buyer' })} className="btn btn-secondary">
                  <FiDownload /> Export Buyer Copy
                </button>
              </div>
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}

