import { useFetch } from '../../../hooks/index.js';
import { orderApi, userAdminApi, productApi, vendorAdminApi } from '../../../api/index.js';
import { formatNPR } from '../../../utils/index.js';
import { Spinner, Alert } from '../../../components/ui/index.jsx';
import { Link } from 'react-router-dom';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  BarChart, Bar, PieChart, Pie, Cell, Legend,
} from 'recharts';
import { FiTrendingUp, FiShoppingBag, FiPackage, FiUsers, FiAlertCircle } from 'react-icons/fi';

const STATUS_COLORS = {
  Pending: '#fbbf24', Processing: '#3b82f6', Shipped: '#8b5cf6',
  Delivered: '#22c55e', Cancelled: '#ef4444',
};

function StatCard({ label, value, Icon, color, sub }) {
  return (
    <div className="card p-5">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-gray-500 mb-1">{label}</p>
          <p className="font-display text-2xl font-bold text-gray-900">{value}</p>
          {sub && <p className="text-xs text-gray-400 mt-1">{sub}</p>}
        </div>
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${color}`}>
          <Icon size={20} />
        </div>
      </div>
    </div>
  );
}

export default function AdminOverview() {
  const { data: stats, loading: sLoad, error: sErr } = useFetch(orderApi.getStats);
  const { data: usersData } = useFetch(() => userAdminApi.getAll({ limit: 1 }));
  const { data: productsData } = useFetch(() => productApi.getAdminAll({ limit: 1 }));
  const { data: specGapData } = useFetch(() => productApi.getAdminAll({ limit: 1, missingSpecs: 'true' }));
  const { data: storesData } = useFetch(() => vendorAdminApi.getStores({ limit: 1 }));
  const { data: payoutsData } = useFetch(() => vendorAdminApi.getPayouts({ limit: 1, status: 'scheduled' }));

  if (sLoad) return <div className="flex justify-center py-16"><Spinner size="lg" /></div>;
  if (sErr) return <Alert type="error">{sErr}</Alert>;

  const revenueData = stats?.recentDays?.map((d) => ({
    date: d._id.slice(5),
    revenue: d.revenue,
    orders: d.orders,
  })) || [];

  const pieData = stats?.byStatus?.map((s) => ({
    name: s._id, value: s.count, color: STATUS_COLORS[s._id] || '#94a3b8',
  })) || [];

  const STAT_CARDS = [
    { label: 'Total Revenue', value: formatNPR(stats?.totalRevenue || 0), Icon: FiTrendingUp, color: 'bg-green-100 text-green-600', sub: `${formatNPR(stats?.paidRevenue || 0)} collected` },
    { label: 'Total Orders', value: stats?.totalOrders || 0, Icon: FiShoppingBag, color: 'bg-blue-100 text-blue-600' },
    { label: 'Products', value: productsData?.total || 0, Icon: FiPackage, color: 'bg-purple-100 text-purple-600' },
    { label: 'Customers', value: usersData?.total || 0, Icon: FiUsers, color: 'bg-action-primary/10 text-action-primary' },
    { label: 'Seller Stores', value: storesData?.summary?.totalStores || 0, Icon: FiUsers, color: 'bg-indigo-100 text-indigo-700', sub: `${storesData?.summary?.pendingSetup || 0} low readiness`, to: '/admin/stores' },
    { label: 'Pending Payouts', value: payoutsData?.total || 0, Icon: FiTrendingUp, color: 'bg-amber-100 text-amber-700', sub: 'Requires settlement review', to: '/admin/payouts' },
    {
      label: 'Spec Gaps',
      value: specGapData?.total || 0,
      Icon: FiAlertCircle,
      color: 'bg-red-100 text-red-600',
      sub: 'Listings missing required specs',
      to: '/admin/products?missingSpecs=true',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        {STAT_CARDS.map((s) => (
          s.to ? (
            <Link key={s.label} to={s.to} className="block hover:opacity-95 transition-opacity">
              <StatCard {...s} />
            </Link>
          ) : (
            <StatCard key={s.label} {...s} />
          )
        ))}
      </div>

      {/* Charts row */}
      <div className="grid lg:grid-cols-3 gap-5">
        {/* Revenue chart */}
        <div className="card p-5 lg:col-span-2">
          <h3 className="font-semibold text-sm text-gray-700 mb-4">Revenue - Last 7 Days</h3>
          {revenueData.length > 0 ? (
            <ResponsiveContainer width="100%" height={200}>
              <AreaChart data={revenueData}>
                <defs>
                  <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#003366" stopOpacity={0.15} />
                    <stop offset="95%" stopColor="#003366" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#94a3b8' }} />
                <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} tickFormatter={(v) => `NPR ${(v/1000).toFixed(0)}k`} />
                <Tooltip formatter={(v) => [formatNPR(v), 'Revenue']} contentStyle={{ fontSize: 12 }} />
                <Area type="monotone" dataKey="revenue" stroke="#003366" strokeWidth={2} fill="url(#revGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-48 text-gray-400 text-sm">
              <FiAlertCircle className="mr-2" /> No data for last 7 days
            </div>
          )}
        </div>

        {/* Order status pie */}
        <div className="card p-5">
          <h3 className="font-semibold text-sm text-gray-700 mb-4">Orders by Status</h3>
          {pieData.length > 0 ? (
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie data={pieData} cx="50%" cy="50%" innerRadius={50} outerRadius={75}
                  dataKey="value" paddingAngle={3}>
                  {pieData.map((entry, i) => <Cell key={i} fill={entry.color} />)}
                </Pie>
                <Tooltip formatter={(v, name) => [v, name]} contentStyle={{ fontSize: 12 }} />
                <Legend iconSize={10} wrapperStyle={{ fontSize: 11 }} />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-48 text-gray-400 text-sm">No orders yet</div>
          )}
        </div>
      </div>

      {/* Orders bar chart */}
      {revenueData.length > 0 && (
        <div className="card p-5">
          <h3 className="font-semibold text-sm text-gray-700 mb-4">Daily Orders - Last 7 Days</h3>
          <ResponsiveContainer width="100%" height={160}>
            <BarChart data={revenueData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#94a3b8' }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#94a3b8' }} />
              <Tooltip contentStyle={{ fontSize: 12 }} />
              <Bar dataKey="orders" fill="#DC3545" radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}

