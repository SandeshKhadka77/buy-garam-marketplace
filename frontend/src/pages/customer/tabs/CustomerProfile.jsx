import React, { useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { toast } from 'react-toastify';
import { updateProfile } from '../../../store/slices/authSlice.js';

const Field = ({ name, label, value, onChange, type = 'text', placeholder, required = true, disabled = false }) => (
    <div className="form-control">
      <label htmlFor={name} className="label">
        <span className="label-text text-text-secondary">{label} {required && '*'}</span>
      </label>
      <input
        type={type}
        id={name}
        name={name}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        required={required}
        disabled={disabled}
        className="input input-bordered w-full bg-neutral-bg"
      />
    </div>
);

const CustomerProfile = () => {
  const dispatch = useDispatch();
  const { user, loading } = useSelector((state) => state.auth);

  // State for the profile update form
  const [form, setForm] = useState({
    name: user?.name || '',
    email: user?.email || '',
    password: '',
    confirmPassword: '',
  });

  const handleSet = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.password && form.password !== form.confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }

    try {
      await dispatch(updateProfile({
        name: form.name,
        password: form.password || undefined,
      })).unwrap();
      setForm((prev) => ({ ...prev, password: '', confirmPassword: '' }));
      toast.success('Profile updated successfully');
    } catch (err) {
      toast.error(err || 'Failed to update profile');
    }
  };

  return (
    <div>
      <h1 className="text-2xl font-bold text-text-primary mb-6">My Profile</h1>
      <div className="mb-5 rounded-xl border border-neutral-border bg-slate-50 p-4">
        <p className="text-xs uppercase tracking-wider text-text-secondary">Account Summary</p>
        <p className="font-semibold text-text-primary mt-1">{user?.name}</p>
        <p className="text-sm text-text-secondary">{user?.email}</p>
      </div>
      <form onSubmit={handleSubmit} className="max-w-lg">
        <div className="space-y-4">
            <Field 
                name="name" 
                label="Full Name" 
                value={form.name} 
                onChange={handleSet} 
            />
            <Field 
                name="email" 
                label="Email Address" 
                value={form.email} 
                onChange={() => {}} // Email is not editable
                disabled={true}
            />
            <div className="pt-4 mt-4 border-t border-neutral-border">
                 <h2 className="text-lg font-semibold text-text-primary mb-1">Update Password</h2>
                 <p className="text-sm text-text-secondary mb-4">Leave blank if you don't want to change it.</p>
                <Field 
                    name="password" 
                    label="New Password" 
                    type="password"
                    value={form.password} 
                    onChange={handleSet} 
                    required={false}
                />
                <Field 
                    name="confirmPassword" 
                    label="Confirm New Password" 
                    type="password"
                    value={form.confirmPassword} 
                    onChange={handleSet} 
                    required={form.password !== ''}
                />
            </div>
        </div>
        <div className="mt-8">
          <button type="submit" className="btn-primary" disabled={loading}>
            {loading ? 'Saving...' : 'Update Profile'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default CustomerProfile;
