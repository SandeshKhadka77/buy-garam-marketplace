
import { lazy, Suspense } from 'react';
import { Route, Routes, Navigate } from 'react-router-dom';
import { FiGrid, FiPackage, FiShoppingBag, FiBriefcase, FiBarChart2, FiAlertTriangle, FiDollarSign, FiBell } from 'react-icons/fi';
import VendorWorkspaceLayout from '../../components/layout/VendorWorkspaceLayout';
import { PageLoader } from '../../components/ui';

// Lazy load the different tab components for the vendor dashboard to optimize initial load time.
const VendorOverview = lazy(() => import('./tabs/VendorOverview.jsx'));
const VendorBusinessProfile = lazy(() => import('./tabs/VendorBusinessProfile.jsx'));
const VendorProducts = lazy(() => import('./tabs/VendorProducts.jsx'));
const VendorOrders = lazy(() => import('./tabs/VendorOrders.jsx'));
const VendorAnalytics = lazy(() => import('./tabs/VendorAnalytics.jsx'));
const VendorInventory = lazy(() => import('./tabs/VendorInventory.jsx'));
const VendorPayouts = lazy(() => import('./tabs/VendorPayouts.jsx'));
const VendorNotifications = lazy(() => import('./tabs/VendorNotifications.jsx'));

// Define the sidebar links for the vendor dashboard, including their paths, labels, sections, and icons.
const VENDOR_LINKS = [
  { to: '/vendor', label: 'Overview', section: 'Workspace', icon: <FiGrid size={16} /> },
  { to: '/vendor/products', label: 'My Products', section: 'Catalog', icon: <FiPackage size={16} /> },
  { to: '/vendor/orders', label: 'My Orders', section: 'Catalog', icon: <FiShoppingBag size={16} /> },
  { to: '/vendor/inventory', label: 'Inventory Alerts', section: 'Operations', icon: <FiAlertTriangle size={16} /> },
  { to: '/vendor/payouts', label: 'Payouts', section: 'Operations', icon: <FiDollarSign size={16} /> },
  { to: '/vendor/notifications', label: 'Notifications', section: 'Operations', icon: <FiBell size={16} /> },
  { to: '/vendor/analytics', label: 'Analytics', section: 'Growth', icon: <FiBarChart2 size={16} /> },
  { to: '/vendor/business', label: 'Business Profile', section: 'Growth', icon: <FiBriefcase size={16} /> },
];

export default function VendorDashboard() {
  return (
    <VendorWorkspaceLayout
      links={VENDOR_LINKS}
      title="Vendor Command Center"
      subtitle="Run catalog, fulfillment, and revenue operations from one cleaner seller workspace"
    >
      <Suspense fallback={<PageLoader />}>
        <Routes>
          <Route index element={<VendorOverview />} />
          <Route path="business" element={<VendorBusinessProfile />} />
          <Route path="analytics" element={<VendorAnalytics />} />
          <Route path="inventory" element={<VendorInventory />} />
          <Route path="payouts" element={<VendorPayouts />} />
          <Route path="notifications" element={<VendorNotifications />} />
          <Route path="products" element={<VendorProducts />} />
          <Route path="orders" element={<VendorOrders />} />
          <Route path="*" element={<Navigate to="/vendor" replace />} />
        </Routes>
      </Suspense>
    </VendorWorkspaceLayout>
  );
}
