import { useState } from 'react';
import { toast } from 'react-toastify';
import { vendorAdminApi, extractError } from '../../../api/index.js';
import { useFetch, useAsync } from '../../../hooks/index.js';
import { Alert, Pagination, Spinner } from '../../../components/ui/index.jsx';
import { formatDate, formatNPR } from '../../../utils/index.js';

const STATUS_OPTIONS = ['', 'scheduled', 'on_hold', 'released'];

export default function AdminPayouts() {
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState('');

  const { data, loading, error, refetch } = useFetch(
    () => vendorAdminApi.getPayouts({ page, limit: 20, status: statusFilter }),
    [page, statusFilter]
  );

  const { execute: updateStatus, loading: updating } = useAsync((id, status) => vendorAdminApi.updatePayoutStatus(id, status));

  const payouts = data?.payouts || [];
  const summary = data?.summary || { byStatus: {}, gross: 0, fees: 0, net: 0 };

  const onChangeStatus = async (id, status) => {
    try {
      await updateStatus(id, status);
      toast.success('Payout updated');
      refetch();
    } catch (err) {
      toast.error(extractError(err));
    }
  };

  return (
    <div>
      <div className="grid sm:grid-cols-4 gap-4 mb-5">
        <div className="card p-4">
          <p className="text-xs text-gray-400">Gross</p>
          <p className="text-xl font-bold text-text-primary mt-1">{formatNPR(summary.gross || 0)}</p>
        </div>
        <div className="card p-4">
          <p className="text-xs text-gray-400">Fees</p>
          <p className="text-xl font-bold text-text-primary mt-1">{formatNPR(summary.fees || 0)}</p>
        </div>
        <div className="card p-4">
          <p className="text-xs text-gray-400">Net</p>
          <p className="text-xl font-bold text-text-primary mt-1">{formatNPR(summary.net || 0)}</p>
        </div>
        <div className="card p-4">
          <p className="text-xs text-gray-400">Scheduled</p>
          <p className="text-xl font-bold text-amber-700 mt-1">{summary.byStatus?.scheduled || 0}</p>
        </div>
      </div>

      <div className="flex items-center gap-3 mb-5">
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          className="input py-2 w-48 text-sm"
        >
          <option value="">All statuses</option>
          <option value="scheduled">Scheduled</option>
          <option value="on_hold">On Hold</option>
          <option value="released">Released</option>
        </select>
      </div>

      {error ? <Alert type="error" className="mb-4">{error}</Alert> : null}

      {loading ? (
        <div className="flex justify-center py-16"><Spinner size="lg" /></div>
      ) : (
        <>
          <div className="card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm min-w-[860px]">
                <thead className="bg-gray-50 border-b border-gray-100">
                  <tr>
                    {['Payout', 'Store', 'Order', 'Date', 'Gross', 'Fee', 'Net', 'Status', 'Action'].map((h) => (
                      <th key={h} className="th">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {payouts.length === 0 ? (
                    <tr><td colSpan={9} className="td text-center py-10 text-gray-400">No payouts found</td></tr>
                  ) : payouts.map((payout) => (
                    <tr key={payout._id} className="table-row">
                      <td className="td font-mono text-xs">#{String(payout._id).slice(-8).toUpperCase()}</td>
                      <td className="td">
                        <p className="font-semibold text-text-primary">{payout.vendor?.name || 'Unknown store'}</p>
                        <p className="text-xs text-text-secondary">{payout.vendor?.contact?.email || ''}</p>
                      </td>
                      <td className="td text-xs">#{String(payout.order?._id || '').slice(-8).toUpperCase()}</td>
                      <td className="td text-xs text-text-secondary">{formatDate(payout.createdAt)}</td>
                      <td className="td">{formatNPR(payout.grossAmount)}</td>
                      <td className="td">{formatNPR(payout.feeAmount)}</td>
                      <td className="td font-semibold">{formatNPR(payout.netAmount)}</td>
                      <td className="td">
                        <span className={`badge ${payout.status === 'released' ? 'bg-green-100 text-green-700' : payout.status === 'on_hold' ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-700'}`}>
                          {payout.status}
                        </span>
                      </td>
                      <td className="td">
                        <select
                          disabled={updating}
                          value={payout.status}
                          onChange={(e) => onChangeStatus(payout._id, e.target.value)}
                          className="input py-1 px-2 text-xs w-32"
                        >
                          {STATUS_OPTIONS.filter(Boolean).map((status) => (
                            <option key={status} value={status}>{status}</option>
                          ))}
                        </select>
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

