import { lazy, Suspense } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useSelector } from 'react-redux';
import Header from './components/layout/Header.jsx';
import Footer from './components/layout/Footer.jsx';
import BottomNav from './components/layout/BottomNav.jsx';
import OnlineStatusBanner from './components/system/OnlineStatusBanner.jsx';
import HomePage from './pages/HomePage.jsx';
import { PageLoader } from './components/ui/index.jsx';

const ProductsPage = lazy(() => import('./pages/ProductsPage.jsx'));
const ProductPage = lazy(() => import('./pages/ProductPage.jsx'));
const CartPage = lazy(() => import('./pages/CartPage.jsx').then((m) => ({ default: m.CartPage })));
const LoginPage = lazy(() => import('./pages/LoginPage.jsx'));
const ShippingPage = lazy(() => import('./pages/ShippingPage.jsx'));
const PaymentPage = lazy(() => import('./pages/PaymentPage.jsx'));
const PlaceOrderPage = lazy(() => import('./pages/PlaceOrderPage.jsx'));
const MyOrdersPage = lazy(() => import('./pages/MyOrdersPage.jsx'));
const OrderDetailPage = lazy(() => import('./pages/OrderDetailPage.jsx'));
const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard.jsx'));
const VendorDashboard = lazy(() => import('./pages/vendor/VendorDashboard.jsx'));
const CustomerDashboard = lazy(() => import('./pages/customer/CustomerDashboard.jsx'));
const ForgotPasswordPage = lazy(() => import('./pages/ForgotPasswordPage.jsx'));
const ResetPasswordPage = lazy(() => import('./pages/ResetPasswordPage.jsx'));

const Private = ({ children }) => {
  const { user } = useSelector((s) => s.auth);
  return user ? children : <Navigate to="/login" replace />;
};

const Admin = ({ children }) => {
  const { user } = useSelector((s) => s.auth);
  return (user?.isAdmin || user?.role === 'admin') ? children : <Navigate to="/" replace />;
};

const Vendor = ({ children }) => {
    const { user } = useSelector((s) => s.auth);
    return user?.role === 'vendor' ? children : <Navigate to="/" replace />;
};

export default function App() {
  const location = useLocation();
  const isWorkspaceRoute = location.pathname.startsWith('/vendor') || location.pathname.startsWith('/admin');

  return (
    <div className="min-h-screen flex flex-col">
      {!isWorkspaceRoute && <OnlineStatusBanner />}
      {!isWorkspaceRoute && <Header />}
      <main className="flex-1 pb-16 lg:pb-0">
        <Suspense fallback={<PageLoader />}>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/products" element={<ProductsPage />} />
            <Route path="/product/:id" element={<ProductPage />} />
            <Route path="/cart" element={<CartPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/seller/login" element={<LoginPage accountPortal="seller" initialMode="login" />} />
            <Route path="/seller/signup" element={<LoginPage accountPortal="seller" initialMode="signup" />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/reset-password/:token" element={<ResetPasswordPage />} />
            <Route path="/shipping" element={<Private><ShippingPage /></Private>} />
            <Route path="/payment" element={<Private><PaymentPage /></Private>} />
            <Route path="/placeorder" element={<Private><PlaceOrderPage /></Private>} />
            <Route path="/orders" element={<Private><MyOrdersPage /></Private>} />
            <Route path="/orders/:id" element={<Private><OrderDetailPage /></Private>} />
            
            {/* Dashboard Routes */}
            <Route path="/admin/*" element={<Admin><AdminDashboard /></Admin>} />
            <Route path="/vendor/*" element={<Vendor><VendorDashboard /></Vendor>} />
            <Route path="/account/*" element={<Private><CustomerDashboard /></Private>} />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </main>
      {!isWorkspaceRoute && <BottomNav />}
      {!isWorkspaceRoute && <Footer />}
    </div>
  );
}

