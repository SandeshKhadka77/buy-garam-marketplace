import { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { FiMail, FiLock, FiUser, FiEye, FiEyeOff, FiShield, FiTruck, FiRefreshCw } from 'react-icons/fi';
import { login, register, clearError } from '../store/slices/authSlice.js';
import { Alert } from '../components/ui/index.jsx';
import BrandLogo from '../components/layout/BrandLogo.jsx';

export default function LoginPage({ accountPortal = 'customer', initialMode = 'login' }) {
  const [isLogin, setIsLogin] = useState(initialMode === 'login');
  const [showPass, setShowPass] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const [params] = useSearchParams();
  const redirect = params.get('redirect') || '';
  const portalParam = params.get('portal') || '';
  const isSellerRoute = location.pathname.startsWith('/seller');
  const currentPortal = isSellerRoute || portalParam === 'seller' || accountPortal === 'seller' ? 'seller' : 'customer';
  const { user, loading, error } = useSelector((s) => s.auth);

  useEffect(() => {
    if (user) {
      if (redirect) {
        navigate(`/${redirect}`);
      } else if (user.role === 'vendor') {
        navigate('/vendor/business');
      } else if (user.isAdmin || user.role === 'admin') {
        navigate('/admin');
      } else {
        navigate('/');
      }
    }
    return () => dispatch(clearError());
  }, [user]);

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const onSubmit = (e) => {
    e.preventDefault();
    if (isLogin) {
      dispatch(login({
        email: form.email,
        password: form.password,
        portal: currentPortal,
        accountType: currentPortal,
      }));
    } else {
      dispatch(register({
        ...form,
        role: currentPortal === 'seller' ? 'vendor' : 'customer',
        accountType: currentPortal,
        portal: currentPortal,
        isSeller: currentPortal === 'seller',
      }));
    }
  };

  const toggle = () => { setIsLogin((v) => !v); dispatch(clearError()); };

  return (
    <div className="min-h-[80vh] bg-gradient-to-b from-blue-50 to-neutral-bg px-4 py-12 page">
      <div className="max-w-6xl mx-auto grid lg:grid-cols-2 gap-8 items-center">
        <div className="hidden lg:block rounded-3xl border border-neutral-border bg-white p-8 shadow-sm">
          <div className="mb-6">
            <p className="text-xs uppercase tracking-wider text-action-primary font-semibold mb-2">Welcome to Buy Garam</p>
            <h1 className="font-display text-4xl font-extrabold text-text-primary leading-tight">
              Shop Smarter with
              <br />
              Trusted Sellers.
            </h1>
            <p className="text-text-secondary mt-3">Secure checkout, fast delivery, and easy returns across Nepal.</p>
            {currentPortal === 'customer' && (
              <div className="mt-5">
                <Link to="/seller/login" className="btn btn-primary text-base px-6 py-3">
                  Become a Seller
                </Link>
              </div>
            )}
          </div>
          <div className="space-y-3">
            {[
              { Icon: FiShield, label: 'Secure payments with buyer protection' },
              { Icon: FiTruck, label: 'Fast delivery in major cities' },
              { Icon: FiRefreshCw, label: 'Simple returns and support' },
            ].map((item) => (
              <div key={item.label} className="flex items-center gap-3 rounded-xl border border-neutral-border bg-neutral-bg p-3">
                <div className="w-9 h-9 rounded-lg bg-action-primary/10 text-action-primary flex items-center justify-center">
                  <item.Icon size={17} />
                </div>
                <p className="text-sm font-medium text-text-primary">{item.label}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="w-full max-w-md mx-auto">
        <div className="text-center mb-8">
          <Link to="/" className="inline-flex justify-center">
            <BrandLogo size="auth" className="h-20 sm:h-24" />
          </Link>
          <h2 className="text-xl font-bold text-text-primary mt-4">
            {isLogin
              ? (currentPortal === 'seller' ? 'Seller Sign In' : 'Sign in to your account')
              : (currentPortal === 'seller' ? 'Create Seller Account' : 'Create an account')}
          </h2>
          {currentPortal === 'seller' && (
            <div className="mt-3">
              <Link to="/login" className="text-xs font-semibold text-action-primary hover:underline">
                Back to Customer Login
              </Link>
            </div>
          )}
          <p className="text-sm text-gray-500 mt-1">
            {isLogin ? "Don't have an account? " : 'Already have an account? '}
            <button onClick={toggle} className="text-action-primary font-semibold hover:underline">
              {isLogin ? 'Sign up' : 'Sign in'}
            </button>
          </p>
          {currentPortal === 'seller' && (
            <p className="text-xs text-text-secondary mt-2">Seller accounts get access to vendor dashboard, catalog and operations tools.</p>
          )}
        </div>

        <div className="card p-7 border-neutral-border shadow-sm">
          {error && <Alert type="error" className="mb-4">{error}</Alert>}

          <form onSubmit={onSubmit} className="space-y-4">
            {!isLogin && (
              <div>
                <label className="label">Full Name</label>
                <div className="relative">
                  <FiUser size={15} className="absolute left-3.5 top-3 text-gray-400" />
                  <input name="name" type="text" required placeholder="Ram Shrestha"
                    value={form.name} onChange={onChange} className="input pl-10" />
                </div>
              </div>
            )}
            <div>
              <label className="label">Email</label>
              <div className="relative">
                <FiMail size={15} className="absolute left-3.5 top-3 text-gray-400" />
                <input name="email" type="email" required placeholder="you@example.com"
                  value={form.email} onChange={onChange} className="input pl-10" />
              </div>
            </div>
            <div>
              <label className="label">Password</label>
              <div className="relative">
                <FiLock size={15} className="absolute left-3.5 top-3 text-gray-400" />
                <input name="password" type={showPass ? 'text' : 'password'} required
                  minLength={6} placeholder="********"
                  value={form.password} onChange={onChange} className="input pl-10 pr-10" />
                <button type="button" onClick={() => setShowPass((v) => !v)}
                  className="absolute right-3 top-2.5 text-gray-400 hover:text-gray-600">
                  {showPass ? <FiEyeOff size={16} /> : <FiEye size={16} />}
                </button>
              </div>
              {isLogin && (
                <div className="text-right mt-2">
                  <Link to="/forgot-password"
                    className="text-sm font-medium text-action-primary hover:text-action-primary-hover">
                    Forgot password?
                  </Link>
                </div>
              )}
            </div>
            <button type="submit" disabled={loading} className="btn-primary w-full py-3 text-base mt-2">
              {loading ? 'Please wait...' : isLogin ? 'Sign In' : 'Create Account'}
            </button>
          </form>
        </div>
      </div>
      </div>
    </div>
  );
}

