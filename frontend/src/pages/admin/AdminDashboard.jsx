import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { FiGrid, FiPackage, FiShoppingBag, FiUsers, FiBriefcase, FiDollarSign, FiRefreshCw } from 'react-icons/fi';
import AdminWorkspaceLayout from '../../components/layout/AdminWorkspaceLayout';
import { PageLoader } from '../../components/ui';

const AdminOverview = lazy(() => import('./tabs/AdminOverview.jsx'));
const AdminProducts = lazy(() => import('./tabs/AdminProducts.jsx'));
const AdminOrders = lazy(() => import('./tabs/AdminOrders.jsx'));
const AdminOrderDetail = lazy(() => import('./tabs/AdminOrderDetail.jsx'));
const AdminUsers = lazy(() => import('./tabs/AdminUsers.jsx'));
const AdminStores = lazy(() => import('./tabs/AdminStores.jsx'));
const AdminPayouts = lazy(() => import('./tabs/AdminPayouts.jsx'));
const AdminReturns = lazy(() => import('./tabs/AdminReturns.jsx'));

const ADMIN_LINKS = [
  { to: '/admin', label: 'Overview', section: 'Governance', icon: <FiGrid size={16} /> },
  { to: '/admin/products', label: 'Products', section: 'Governance', icon: <FiPackage size={16} /> },
  { to: '/admin/orders', label: 'Orders', section: 'Operations', icon: <FiShoppingBag size={16} /> },
  { to: '/admin/returns', label: 'Returns', section: 'Operations', icon: <FiRefreshCw size={16} /> },
  { to: '/admin/stores', label: 'Stores', section: 'Operations', icon: <FiBriefcase size={16} /> },
  { to: '/admin/payouts', label: 'Payouts', section: 'Finance', icon: <FiDollarSign size={16} /> },
  { to: '/admin/users', label: 'Users', section: 'Finance', icon: <FiUsers size={16} /> },
];

export default function AdminDashboard() {
  return (
    <AdminWorkspaceLayout
      links={ADMIN_LINKS}
      title="Admin Governance Console"
      subtitle="Moderate listings, monitor stores, and run marketplace operations from one clear workspace"
    >
      <Suspense fallback={<PageLoader />}>
        <Routes>
          <Route index element={<AdminOverview />} />
          <Route path="products" element={<AdminProducts />} />
          <Route path="orders" element={<AdminOrders />} />
          <Route path="orders/:id" element={<AdminOrderDetail />} />
          <Route path="returns" element={<AdminReturns />} />
          <Route path="stores" element={<AdminStores />} />
          <Route path="payouts" element={<AdminPayouts />} />
          <Route path="users" element={<AdminUsers />} />
          <Route path="*" element={<Navigate to="/admin" replace />} />
        </Routes>
      </Suspense>
    </AdminWorkspaceLayout>
  );
}

