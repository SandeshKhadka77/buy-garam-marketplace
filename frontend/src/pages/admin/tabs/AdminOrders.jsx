import { useState } from 'react';
import { Link } from 'react-router-dom';
import { FiEye, FiChevronDown, FiDownload, FiSearch, FiX } from 'react-icons/fi';
import { orderApi, extractError } from '../../../api/index.js';
import { useFetch, useAsync, useDebounce } from '../../../hooks/index.js';
import { formatNPR, formatDate, statusColor, ORDER_STATUSES } from '../../../utils/index.js';
import { downloadOrderInvoicePdf } from '../../../utils/invoice.js';
import { Spinner, Alert, Pagination } from '../../../components/ui/index.jsx';
import { toast } from 'react-toastify';

export default function AdminOrders() {
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState('');
  const [paidFilter, setPaidFilter] = useState('');
  const [search, setSearch] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [updating, setUpdating] = useState(null);
  const [exportingAll, setExportingAll] = useState(false);

  const dSearch = useDebounce(search, 350);

  const { data, loading, error, refetch } = useFetch(
    () => orderApi.getAll({
      page,
      limit: 15,
      status: statusFilter,
      search: dSearch,
      paid: paidFilter,
      from: fromDate,
      to: toDate,
    }),
    [page, statusFilter, dSearch, paidFilter, fromDate, toDate]
  );

  const { execute: updateStatus } = useAsync((id, status) => orderApi.updateStatus(id, status));

  const handleStatus = async (id, status) => {
    try {
      setUpdating(id);
      await updateStatus(id, status);
      toast.success('Order updated');
      refetch();
    } catch (err) {
      toast.error(extractError(err));
    } finally {
      setUpdating(null);
    }
  };

  const exportOrderPdf = (order) => {
    try {
      downloadOrderInvoicePdf(order);
    } catch (err) {
      toast.error('Failed to export invoice PDF');
    }
  };

  const exportCurrentCsv = () => {
    const rows = (data?.orders || []).map((o) => ({
      orderId: o._id,
      customer: o.user?.name || '',
      email: o.user?.email || '',
      date: formatDate(o.createdAt),
      status: o.status,
      payment: o.isPaid ? 'Paid' : 'Pending',
      total: o.totalPrice || 0,
      items: (o.orderItems || []).length,
    }));

    if (!rows.length) {
      toast.info('No orders on this page to export');
      return;
    }

    const headers = ['Order ID', 'Customer', 'Email', 'Date', 'Status', 'Payment', 'Total', 'Items'];
    const csv = [
      headers.join(','),
      ...rows.map((r) => [
        r.orderId,
        r.customer,
        r.email,
        r.date,
        r.status,
        r.payment,
        r.total,
        r.items,
      ].map((v) => `"${String(v).replaceAll('"', '""')}"`).join(',')),
    ].join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `orders-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Orders CSV exported');
  };

  const exportAllFilteredCsv = async () => {
    try {
      setExportingAll(true);
      const res = await orderApi.exportAll({
        status: statusFilter,
        search: dSearch,
        paid: paidFilter,
        from: fromDate,
        to: toDate,
      });

      const disposition = res.headers?.['content-disposition'] || '';
      const match = disposition.match(/filename=([^;]+)/i);
      const filename = match?.[1]?.replace(/"/g, '') || `orders-${new Date().toISOString().slice(0, 10)}.csv`;

      const url = URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(url);
      toast.success('All filtered orders exported');
    } catch (err) {
      toast.error(extractError(err));
    } finally {
      setExportingAll(false);
    }
  };

  const clearFilters = () => {
    setStatusFilter('');
    setPaidFilter('');
    setSearch('');
    setFromDate('');
    setToDate('');
    setPage(1);
  };

  const orders = data?.orders || [];
  const pageRevenue = orders.reduce((sum, o) => sum + (o.totalPrice || 0), 0);
  const paidOnPage = orders.filter((o) => o.isPaid).length;

  return (
    <div>
      <div className="grid gap-3 sm:grid-cols-3 mb-5">
        <div className="card p-4">
          <p className="text-xs text-gray-400">Total orders (filtered)</p>
          <p className="text-2xl font-bold text-gray-800 mt-1">{data?.total || 0}</p>
        </div>
        <div className="card p-4">
          <p className="text-xs text-gray-400">Revenue on this page</p>
          <p className="text-2xl font-bold text-action-primary mt-1">{formatNPR(pageRevenue)}</p>
        </div>
        <div className="card p-4">
          <p className="text-xs text-gray-400">Paid orders on this page</p>
          <p className="text-2xl font-bold text-green-700 mt-1">{paidOnPage}</p>
        </div>
      </div>

      {/* Filter */}
      <div className="flex flex-wrap items-center gap-3 mb-5">
        <div className="relative">
          <FiSearch size={14} className="absolute left-3 top-2.5 text-gray-400" />
          <input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search by order ID, customer, email"
            className="input pl-9 py-2 w-72 text-sm"
          />
        </div>

        <span className="text-sm font-medium text-gray-600">Status:</span>
        <div className="flex flex-wrap gap-2">
          {['', ...ORDER_STATUSES].map((s) => (
            <button key={s || 'all'} onClick={() => { setStatusFilter(s); setPage(1); }}
              className={`badge cursor-pointer transition-colors ${statusFilter === s ? 'bg-action-primary text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>
              {s || 'All'}
            </button>
          ))}
        </div>

        <select
          value={paidFilter}
          onChange={(e) => {
            setPaidFilter(e.target.value);
            setPage(1);
          }}
          className="input py-2 text-sm bg-white w-40"
        >
          <option value="">All Payments</option>
          <option value="true">Paid</option>
          <option value="false">Pending</option>
        </select>

        <input
          type="date"
          value={fromDate}
          onChange={(e) => {
            setFromDate(e.target.value);
            setPage(1);
          }}
          className="input py-2 text-sm bg-white w-40"
          title="From date"
        />
        <input
          type="date"
          value={toDate}
          min={fromDate || undefined}
          onChange={(e) => {
            setToDate(e.target.value);
            setPage(1);
          }}
          className="input py-2 text-sm bg-white w-40"
          title="To date"
        />

        <button onClick={exportCurrentCsv} className="btn-ghost btn-sm">
          <FiDownload /> Export CSV
        </button>
        <button onClick={exportAllFilteredCsv} disabled={exportingAll} className="btn-primary btn-sm">
          <FiDownload /> {exportingAll ? 'Exporting...' : 'Export All'}
        </button>
        <button onClick={clearFilters} className="btn-ghost btn-sm">
          <FiX /> Clear
        </button>
      </div>

      {error && <Alert type="error" className="mb-4">{error}</Alert>}

      {loading ? (
        <div className="flex justify-center py-16"><Spinner size="lg" /></div>
      ) : (
        <>
          <div className="card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm min-w-[700px]">
                <thead className="bg-gray-50 border-b border-gray-100">
                  <tr>
                    {['Order', 'Customer', 'Date', 'Total', 'Payment', 'Status', 'Actions'].map((h) => (
                      <th key={h} className="th">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {orders.length === 0 && (
                    <tr><td colSpan={7} className="td text-center text-gray-400 py-10">No orders found</td></tr>
                  )}
                  {orders.map((o) => (
                    <tr key={o._id} className="table-row">
                      <td className="td font-mono text-xs text-gray-500">#{o._id.slice(-8).toUpperCase()}</td>
                      <td className="td">
                        <p className="font-medium text-gray-800">{o.user?.name || '-'}</p>
                        <p className="text-xs text-gray-400">{o.user?.email}</p>
                      </td>
                      <td className="td text-gray-500 text-xs">{formatDate(o.createdAt)}</td>
                      <td className="td font-semibold text-action-primary">{formatNPR(o.totalPrice)}</td>
                      <td className="td">
                        <span className={`badge ${o.isPaid ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'}`}>
                          {o.isPaid ? 'Paid' : 'Pending'}
                        </span>
                      </td>
                      <td className="td">
                        <span className={`badge ${statusColor(o.status)}`}>{o.status}</span>
                      </td>
                      <td className="td">
                        <div className="flex items-center gap-2">
                          <Link to={`/admin/orders/${o._id}`}
                            className="p-1.5 text-gray-400 hover:text-action-primary hover:bg-action-primary/10 rounded-lg transition-colors">
                            <FiEye size={14} />
                          </Link>
                          <button
                            onClick={() => exportOrderPdf(o)}
                            className="p-1.5 text-gray-400 hover:text-action-primary hover:bg-action-primary/10 rounded-lg transition-colors"
                            title="Export invoice PDF"
                          >
                            <FiDownload size={14} />
                          </button>
                          {o.status !== 'Cancelled' && o.status !== 'Delivered' && (
                            <div className="relative">
                              <select
                                disabled={updating === o._id}
                                value={o.status}
                                onChange={(e) => handleStatus(o._id, e.target.value)}
                                className="text-xs border border-gray-200 rounded-lg px-2 py-1.5 pr-6 appearance-none focus:outline-none focus:ring-1 focus:ring-action-primary cursor-pointer disabled:opacity-50 bg-white">
                                {ORDER_STATUSES.filter((s) => s !== 'Cancelled').map((s) => (
                                  <option key={s} value={s}>{s}</option>
                                ))}
                              </select>
                              <FiChevronDown size={11} className="absolute right-1.5 top-2 text-gray-400 pointer-events-none" />
                            </div>
                          )}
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

