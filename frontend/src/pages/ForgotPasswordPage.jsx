import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import { authApi } from '../api';
import { Alert, Spinner } from '../components/ui';
import { FiMail, FiArrowLeft } from 'react-icons/fi';
import BrandLogo from '../components/layout/BrandLogo.jsx';

const ForgotPasswordPage = () => {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [message, setMessage] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setMessage('');
    try {
      const res = await authApi.forgotPassword({ email });
      setMessage(res.message);
      toast.success('A password reset link has been sent to your email.');
      setEmail('');
    } catch (err) {
      setError(err);
      toast.error(err.message || 'An error occurred.');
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
            Forgot Your Password?
          </h2>
          <p className="mt-2 text-center text-sm text-text-secondary">
            No problem. Enter your email below and we'll send you a link to reset it.
          </p>
        </div>
        <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
          {error && <Alert type="error">{error.message}</Alert>}
          {message && <Alert type="success">{message}</Alert>}
          
          <div>
            <label htmlFor="email-address" className="label">Email Address</label>
            <div className="relative">
              <FiMail size={15} className="absolute left-3.5 top-3 text-gray-400" />
              <input
                id="email-address"
                name="email"
                type="email"
                autoComplete="email"
                required
                className="input pl-10"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
          </div>

          <div>
            <button
              type="submit"
              className="btn-primary w-full py-3"
              disabled={loading}
            >
              {loading ? <Spinner /> : 'Send Reset Link'}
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

export default ForgotPasswordPage;

