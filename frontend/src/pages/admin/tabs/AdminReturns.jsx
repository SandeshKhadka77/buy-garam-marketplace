import { useState } from 'react';
import { Link } from 'react-router-dom';
import { FiSearch, FiChevronDown, FiRefreshCw } from 'react-icons/fi';
import { toast } from 'react-toastify';
import { orderApi, extractError } from '../../../api/index.js';
import { useFetch, useDebounce } from '../../../hooks/index.js';
import { formatDate } from '../../../utils/index.js';
import { Alert, Spinner, Pagination } from '../../../components/ui/index.jsx';

const RETURN_STATUSES = ['', 'requested', 'approved', 'rejected', 'refunded'];

export default function AdminReturns() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [updating, setUpdating] = useState('');
  const [adminNotes, setAdminNotes] = useState({});

  const dSearch = useDebounce(search, 350);

  const { data, loading, error, refetch } = useFetch(
    () => orderApi.getReturnRequests({ page, limit: 15, search: dSearch, returnStatus: statusFilter }),
    [page, dSearch, statusFilter]
  );

  const updateStatus = async (orderId, status) => {
    try {
      setUpdating(orderId);
      await orderApi.updateReturnStatus(orderId, {
        status,
        adminNote: adminNotes[orderId] || '',
      });
      toast.success('Return status updated');
      refetch();
    } catch (err) {
      toast.error(extractError(err));
    } finally {
      setUpdating('');
    }
  };

  const orders = data?.orders || [];

  return (
    <div>
      <div className="mb-5 grid sm:grid-cols-3 gap-3">
        <div className="card p-4">
          <p className="text-xs text-gray-400">Total return requests</p>
          <p className="text-2xl font-bold text-gray-800 mt-1">{data?.total || 0}</p>
        </div>
        <div className="card p-4">
          <p className="text-xs text-gray-400">Pending review</p>
          <p className="text-2xl font-bold text-amber-700 mt-1">{orders.filter((o) => o.returnRequest?.status === 'requested').length}</p>
        </div>
        <div className="card p-4">
          <p className="text-xs text-gray-400">Resolved on page</p>
          <p className="text-2xl font-bold text-green-700 mt-1">{orders.filter((o) => ['approved', 'rejected', 'refunded'].includes(o.returnRequest?.status)).length}</p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3 mb-5">
        <div className="relative">
          <FiSearch size={14} className="absolute left-3 top-2.5 text-gray-400" />
          <input
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            placeholder="Search by order ID, customer, email"
            className="input pl-9 py-2 w-72 text-sm"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
          className="input py-2 text-sm bg-white w-44"
        >
          {RETURN_STATUSES.map((status) => (
            <option key={status || 'all'} value={status}>{status || 'All statuses'}</option>
          ))}
        </select>

        <button onClick={() => refetch()} className="btn btn-ghost btn-sm">
          <FiRefreshCw /> Refresh
        </button>
      </div>

      {error ? <Alert type="error" className="mb-4">{error?.message || error}</Alert> : null}

      {loading ? (
        <div className="flex justify-center py-16"><Spinner size="lg" /></div>
      ) : (
        <>
          <div className="card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm min-w-[760px]">
                <thead className="bg-gray-50 border-b border-gray-100">
                  <tr>
                    {['Order', 'Customer', 'Requested', 'Reason', 'Status', 'Action', 'Details'].map((h) => (
                      <th key={h} className="th">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {orders.length === 0 ? (
                    <tr><td colSpan={7} className="td text-center text-gray-400 py-10">No return requests found</td></tr>
                  ) : orders.map((order) => (
                    <tr key={order._id} className="table-row">
                      <td className="td font-mono text-xs text-gray-500">#{order._id.slice(-8).toUpperCase()}</td>
                      <td className="td">
                        <p className="font-medium text-gray-800">{order.user?.name || '-'}</p>
                        <p className="text-xs text-gray-400">{order.user?.email || ''}</p>
                      </td>
                      <td className="td text-xs text-gray-500">{formatDate(order.returnRequest?.requestedAt || order.updatedAt)}</td>
                      <td className="td text-gray-600 max-w-[260px] truncate" title={order.returnRequest?.reason || ''}>{order.returnRequest?.reason || '-'}</td>
                      <td className="td">
                        <span className={`badge ${
                          order.returnRequest?.status === 'requested' ? 'bg-amber-100 text-amber-700'
                            : order.returnRequest?.status === 'approved' ? 'bg-blue-100 text-blue-700'
                              : order.returnRequest?.status === 'refunded' ? 'bg-green-100 text-green-700'
                                : 'bg-red-100 text-red-700'
                        }`}>{order.returnRequest?.status || 'none'}</span>
                      </td>
                      <td className="td">
                        <div className="space-y-2 min-w-[220px]">
                          <input
                            value={adminNotes[order._id] ?? order.returnRequest?.adminNote ?? ''}
                            onChange={(e) => setAdminNotes((prev) => ({ ...prev, [order._id]: e.target.value }))}
                            placeholder="Add admin note"
                            className="input py-1.5 text-xs"
                            disabled={updating === order._id}
                          />
                          <div className="relative inline-block w-full">
                            <select
                              disabled={updating === order._id || order.returnRequest?.status === 'refunded'}
                              value={order.returnRequest?.status || 'requested'}
                              onChange={(e) => updateStatus(order._id, e.target.value)}
                              className="w-full text-xs border border-gray-200 rounded-lg px-2 py-1.5 pr-6 appearance-none focus:outline-none focus:ring-1 focus:ring-action-primary cursor-pointer disabled:opacity-50 bg-white"
                            >
                              {['requested', 'approved', 'rejected', 'refunded'].map((s) => (
                                <option key={s} value={s}>{s}</option>
                              ))}
                            </select>
                            <FiChevronDown size={11} className="absolute right-1.5 top-2 text-gray-400 pointer-events-none" />
                          </div>
                        </div>
                      </td>
                      <td className="td">
                        <Link to={`/admin/orders/${order._id}`} className="text-action-primary hover:underline text-xs">View Order</Link>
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

