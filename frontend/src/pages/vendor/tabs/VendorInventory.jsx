import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { FiAlertTriangle } from 'react-icons/fi';
import { useFetch } from '../../../hooks/index.js';
import { vendorApi } from '../../../api/index.js';
import { Alert, Spinner } from '../../../components/ui/index.jsx';
import { formatNPR } from '../../../utils/index.js';

export default function VendorInventory() {
  const [threshold, setThreshold] = useState(5);
  const { data, loading, error } = useFetch(
    () => vendorApi.getInventoryAlerts({ threshold }),
    [threshold]
  );

  const alerts = data?.alerts || [];
  const summary = data?.summary || { totalAlerts: 0, critical: 0 };

  const lowStock = useMemo(
    () => alerts,
    [alerts]
  );

  if (loading) {
    return <div className="flex justify-center py-16"><Spinner /></div>;
  }

  return (
    <div>
      <div className="flex justify-between items-center gap-4 flex-wrap mb-5">
        <div className="flex items-center gap-2">
          <FiAlertTriangle className="text-amber-500" />
          <h2 className="text-2xl font-bold text-text-primary">Inventory Alerts</h2>
        </div>
        <div className="flex items-center gap-2">
          <label className="text-sm text-text-secondary">Alert threshold</label>
          <input
            type="number"
            min="0"
            value={threshold}
            onChange={(e) => setThreshold(e.target.value)}
            className="input w-24"
          />
        </div>
      </div>

      {error ? <Alert type="error" className="mb-4">{error?.message || error}</Alert> : null}

      <Alert type="warning" className="mb-4">
        {summary.totalAlerts} SKU(s) have inventory risk and {summary.critical} are critical or out of stock.
      </Alert>

      <div className="overflow-x-auto rounded-xl border border-neutral-border bg-white">
        <table className="w-full text-sm">
          <thead className="bg-neutral-bg">
            <tr>
              <th className="th">Product</th>
              <th className="th">Price</th>
              <th className="th">Current Stock</th>
              <th className="th">Risk</th>
            </tr>
          </thead>
          <tbody>
            {lowStock.length === 0 ? (
              <tr>
                <td colSpan={4} className="td py-10 text-center text-text-secondary">No low-stock products right now.</td>
              </tr>
            ) : (
              lowStock.map((product) => {
                const qty = Number(product.countInStock || 0);
                const riskClass = product.risk === 'out'
                  ? 'bg-red-100 text-red-700'
                  : product.risk === 'critical'
                    ? 'bg-amber-100 text-amber-700'
                    : 'bg-blue-100 text-blue-700';
                const riskLabel = product.risk === 'out' ? 'Out of stock' : product.risk === 'critical' ? 'Critical' : 'Low';

                return (
                  <tr key={product._id} className="table-row border-t border-neutral-border">
                    <td className="td">
                      <p className="font-semibold text-text-primary">{product.name}</p>
                      <p className="text-xs text-text-secondary">{product.brand || 'No brand'}</p>
                      <p className="text-xs text-text-secondary mt-1">
                        Avg/day: {product.avgDailySales || 0} - Stockout: {product.daysUntilStockout === null ? 'N/A' : `${product.daysUntilStockout} days`}
                      </p>
                    </td>
                    <td className="td font-semibold">{formatNPR(product.price || 0)}</td>
                    <td className="td">{qty}</td>
                    <td className="td">
                      <span className={`badge ${riskClass}`}>{riskLabel}</span>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <div className="mt-5">
        <Link to="/vendor/products" className="btn btn-primary">Update Product Stock</Link>
      </div>
    </div>
  );
}

