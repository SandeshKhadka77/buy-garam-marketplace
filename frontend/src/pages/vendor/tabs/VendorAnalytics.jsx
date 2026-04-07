import { useMemo } from 'react';
import { FiBarChart2, FiTrendingUp } from 'react-icons/fi';
import { LineChart, Line, BarChart, Bar, CartesianGrid, Tooltip, XAxis, YAxis, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { useFetch } from '../../../hooks/index.js';
import { orderApi, productApi } from '../../../api/index.js';
import { Alert, Spinner } from '../../../components/ui/index.jsx';
import { formatNPR } from '../../../utils/index.js';

const COLORS = ['#2563eb', '#059669', '#d97706', '#4f46e5', '#db2777'];

const byDayLabel = (isoDate) => {
  const date = new Date(isoDate);
  return date.toLocaleDateString('en-NP', { month: 'short', day: 'numeric' });
};

export default function VendorAnalytics() {
  const { data: ordersData, loading: ordersLoading, error: ordersError } = useFetch(() => orderApi.getVendorMine({ limit: 120 }));
  const { data: productsData, loading: productsLoading } = useFetch(() => productApi.getMyProducts({ limit: 200 }));

  const orders = ordersData?.orders || [];
  const products = productsData?.products || [];

  const salesTrend = useMemo(() => {
    const map = new Map();
    orders.forEach((order) => {
      const key = String(order.createdAt || '').slice(0, 10);
      if (!key) return;
      const current = map.get(key) || { date: key, revenue: 0, orders: 0 };
      current.revenue += Number(order.vendorItemsPrice || 0);
      current.orders += 1;
      map.set(key, current);
    });

    return Array.from(map.values())
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(-14)
      .map((d) => ({ ...d, label: byDayLabel(d.date) }));
  }, [orders]);

  const categoryMix = useMemo(() => {
    const byCategory = new Map();
    products.forEach((product) => {
      const category = product.category?.name || 'Uncategorized';
      byCategory.set(category, (byCategory.get(category) || 0) + 1);
    });
    return Array.from(byCategory.entries()).map(([name, value]) => ({ name, value }));
  }, [products]);

  const totals = useMemo(() => {
    const revenue = orders.reduce((sum, order) => sum + Number(order.vendorItemsPrice || 0), 0);
    const avgOrderValue = orders.length ? revenue / orders.length : 0;
    const activeProducts = products.filter((p) => p.isActive !== false).length;
    return { revenue, avgOrderValue, activeProducts };
  }, [orders, products]);

  if (ordersLoading || productsLoading) {
    return <div className="flex justify-center py-16"><Spinner /></div>;
  }

  return (
    <div>
      {ordersError ? <Alert type="error" className="mb-4">{ordersError?.message || ordersError}</Alert> : null}

      <div className="flex items-center gap-2 mb-5">
        <FiBarChart2 className="text-action-primary" />
        <h2 className="text-2xl font-bold text-text-primary">Business Analytics</h2>
      </div>

      <div className="grid sm:grid-cols-3 gap-4 mb-6">
        <div className="rounded-xl border border-neutral-border bg-white p-4">
          <p className="text-sm text-text-secondary">Revenue (recent pipeline)</p>
          <p className="text-2xl font-bold text-text-primary mt-1">{formatNPR(totals.revenue)}</p>
        </div>
        <div className="rounded-xl border border-neutral-border bg-white p-4">
          <p className="text-sm text-text-secondary">Average Order Value</p>
          <p className="text-2xl font-bold text-text-primary mt-1">{formatNPR(totals.avgOrderValue)}</p>
        </div>
        <div className="rounded-xl border border-neutral-border bg-white p-4">
          <p className="text-sm text-text-secondary">Active SKUs</p>
          <p className="text-2xl font-bold text-text-primary mt-1">{totals.activeProducts}</p>
        </div>
      </div>

      <div className="grid xl:grid-cols-2 gap-6">
        <section className="rounded-xl border border-neutral-border bg-white p-5">
          <div className="flex items-center gap-2 mb-4">
            <FiTrendingUp className="text-action-primary" />
            <h3 className="font-semibold text-text-primary">Revenue Trend (14 days)</h3>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={salesTrend}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="label" />
                <YAxis />
                <Tooltip formatter={(value) => formatNPR(value)} />
                <Line type="monotone" dataKey="revenue" stroke="#2563eb" strokeWidth={3} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="rounded-xl border border-neutral-border bg-white p-5">
          <h3 className="font-semibold text-text-primary mb-4">Order Volume by Day</h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={salesTrend}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="label" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="orders" fill="#059669" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      <section className="rounded-xl border border-neutral-border bg-white p-5 mt-6">
        <h3 className="font-semibold text-text-primary mb-4">Catalog Mix by Category</h3>
        {categoryMix.length === 0 ? (
          <p className="text-sm text-text-secondary">No products available for category analysis.</p>
        ) : (
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={categoryMix} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={100} label>
                  {categoryMix.map((entry, index) => (
                    <Cell key={entry.name} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>
    </div>
  );
}

