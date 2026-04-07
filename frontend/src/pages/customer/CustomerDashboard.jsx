import { lazy, Suspense } from 'react';
import { Route, Routes, Navigate } from 'react-router-dom';
import { FiUser, FiShoppingBag, FiBell, FiRefreshCw } from 'react-icons/fi';
import DashboardLayout from '../../components/layout/DashboardLayout';
import { PageLoader } from '../../components/ui';

// Lazily load the tab components.
const CustomerProfile = lazy(() => import('./tabs/CustomerProfile.jsx'));
// We can reuse the existing MyOrdersPage for the customer's order history.
const MyOrdersPage = lazy(() => import('../MyOrdersPage.jsx'));
const CustomerNotifications = lazy(() => import('./tabs/CustomerNotifications.jsx'));
const CustomerReturns = lazy(() => import('./tabs/CustomerReturns.jsx'));


// Define the navigation links for the customer dashboard sidebar.
const CUSTOMER_LINKS = [
  { to: '/account', label: 'My Profile', icon: <FiUser size={16} /> },
  { to: '/account/orders', label: 'My Orders', icon: <FiShoppingBag size={16} /> },
  { to: '/account/returns', label: 'Returns & Refunds', icon: <FiRefreshCw size={16} /> },
  { to: '/account/notifications', label: 'Notifications', icon: <FiBell size={16} /> },
];

export default function CustomerDashboard() {
  return (
    <DashboardLayout links={CUSTOMER_LINKS}>
      <Suspense fallback={<PageLoader />}>
        <Routes>
          {/* The index route defaults to the CustomerProfile. */}
          <Route index element={<CustomerProfile />} />
          <Route path="orders" element={<MyOrdersPage />} />
          <Route path="returns" element={<CustomerReturns />} />
          <Route path="notifications" element={<CustomerNotifications />} />
          {/* Redirect any other paths back to the main account page. */}
          <Route path="*" element={<Navigate to="/account" replace />} />
        </Routes>
      </Suspense>
    </DashboardLayout>
  );
}
