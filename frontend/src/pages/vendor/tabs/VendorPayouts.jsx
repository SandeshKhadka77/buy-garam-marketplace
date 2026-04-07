import { useMemo } from 'react';
import { FiDollarSign } from 'react-icons/fi';
import { useFetch } from '../../../hooks/index.js';
import { vendorApi } from '../../../api/index.js';
import { Alert, Spinner } from '../../../components/ui/index.jsx';
import { formatDate, formatNPR } from '../../../utils/index.js';

export default function VendorPayouts() {
  const { data, loading, error } = useFetch(vendorApi.getPayouts);

  const rows = useMemo(() => {
    const payouts = data?.payouts || [];
    return payouts.map((item) => ({
      id: item._id,
      orderId: item.order?._id,
      gross: Number(item.grossAmount || 0),
      fee: Number(item.feeAmount || 0),
      net: Number(item.netAmount || 0),
      status: item.status === 'released' ? 'Settled' : 'Scheduled',
      createdAt: item.createdAt,
      eta: item.settlementDate,
    }));
  }, [data]);

  const totals = useMemo(() => {
    return {
      gross: Number(data?.summary?.gross || 0),
      fees: Number(data?.summary?.fees || 0),
      net: Number(data?.summary?.net || 0),
      pending: Number(data?.summary?.pending || 0),
    };
  }, [data]);

  if (loading) {
    return <div className="flex justify-center py-16"><Spinner /></div>;
  }

  return (
    <div>
      <div className="flex items-center gap-2 mb-5">
        <FiDollarSign className="text-emerald-600" />
        <h2 className="text-2xl font-bold text-text-primary">Payout Ledger</h2>
      </div>

      {error ? <Alert type="error" className="mb-4">{error?.message || error}</Alert> : null}

      <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
        <div className="rounded-xl border border-neutral-border bg-white p-4">
          <p className="text-sm text-text-secondary">Gross Sales</p>
          <p className="text-xl font-bold text-text-primary mt-1">{formatNPR(totals.gross)}</p>
        </div>
        <div className="rounded-xl border border-neutral-border bg-white p-4">
          <p className="text-sm text-text-secondary">Platform Fees (8%)</p>
          <p className="text-xl font-bold text-text-primary mt-1">{formatNPR(totals.fees)}</p>
        </div>
        <div className="rounded-xl border border-neutral-border bg-white p-4">
          <p className="text-sm text-text-secondary">Net Earnings</p>
          <p className="text-xl font-bold text-text-primary mt-1">{formatNPR(totals.net)}</p>
        </div>
        <div className="rounded-xl border border-neutral-border bg-white p-4">
          <p className="text-sm text-text-secondary">Pending Settlement</p>
          <p className="text-xl font-bold text-text-primary mt-1">{formatNPR(totals.pending)}</p>
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border border-neutral-border bg-white">
        <table className="w-full text-sm">
          <thead className="bg-neutral-bg">
            <tr>
              <th className="th">Payout Ref</th>
              <th className="th">Order Ref</th>
              <th className="th">Date</th>
              <th className="th">Gross</th>
              <th className="th">Fee</th>
              <th className="th">Net</th>
              <th className="th">Status</th>
              <th className="th">Settlement ETA</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={8} className="td py-10 text-center text-text-secondary">No payout records available yet.</td>
              </tr>
            ) : (
              rows.map((row) => (
                <tr key={row.id} className="table-row border-t border-neutral-border">
                  <td className="td font-semibold text-text-primary">#{String(row.id).slice(-8).toUpperCase()}</td>
                  <td className="td text-text-secondary">#{String(row.orderId || '').slice(-8).toUpperCase()}</td>
                  <td className="td">{formatDate(row.createdAt)}</td>
                  <td className="td">{formatNPR(row.gross)}</td>
                  <td className="td">{formatNPR(row.fee)}</td>
                  <td className="td font-semibold">{formatNPR(row.net)}</td>
                  <td className="td">
                    <span className={`badge ${row.status === 'Settled' ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'}`}>
                      {row.status}
                    </span>
                  </td>
                  <td className="td">{formatDate(row.eta)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

