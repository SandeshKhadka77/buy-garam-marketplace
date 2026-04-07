import React, { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import { authApi } from '../api';
import { Alert, Spinner } from '../components/ui';
import { FiLock, FiArrowLeft } from 'react-icons/fi';
import BrandLogo from '../components/layout/BrandLogo.jsx';

const ResetPasswordPage = () => {
  const { token } = useParams();
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      toast.error('Passwords do not match.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      await authApi.resetPassword(token, { password });
      toast.success('Password has been reset successfully! Please log in.');
      navigate('/login');
    } catch (err) {
      setError(err);
      toast.error(err.message || 'Failed to reset password. The token may be invalid or expired.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-50 to-neutral-bg flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8 page">
      <div className="max-w-md w-full space-y-8 bg-neutral-surface p-8 rounded-2xl border border-neutral-border shadow-sm">
        <div className="text-center">
          <Link to="/" className="inline-flex justify-center">
            <BrandLogo size="auth" className="h-20 sm:h-24" />
          </Link>
          <h2 className="mt-5 text-center text-3xl font-extrabold text-text-primary">
            Reset Your Password
          </h2>
          <p className="mt-2 text-center text-sm text-text-secondary">
            Enter your new password below.
          </p>
        </div>
        <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
          {error && <Alert type="error">{error.message}</Alert>}
          
          <div className="space-y-4">
            <div>
              <label htmlFor="password" className="label">New Password</label>
              <div className="relative">
                <FiLock size={15} className="absolute left-3.5 top-3 text-gray-400" />
                <input
                  id="password"
                  name="password"
                  type="password"
                  required
                  className="input pl-10"
                  placeholder="New Password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
            </div>
            <div>
              <label htmlFor="confirm-password" className="label">Confirm New Password</label>
              <div className="relative">
                <FiLock size={15} className="absolute left-3.5 top-3 text-gray-400" />
                <input
                  id="confirm-password"
                  name="confirmPassword"
                  type="password"
                  required
                  className="input pl-10"
                  placeholder="Confirm New Password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                />
              </div>
            </div>
          </div>

          <div>
            <button
              type="submit"
              className="btn-primary w-full py-3"
              disabled={loading}
            >
              {loading ? <Spinner /> : 'Reset Password'}
            </button>
          </div>
        </form>
         <div className="text-sm text-center">
          <Link to="/login" className="font-medium text-action-primary hover:text-action-primary-hover inline-flex items-center gap-1">
            <FiArrowLeft size={14} /> Back to Login
          </Link>
        </div>
      </div>
    </div>
  );
};

export default ResetPasswordPage;

