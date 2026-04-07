import React from 'react';
import { NavLink } from 'react-router-dom';
import { FiLogOut } from 'react-icons/fi';
import { useSelector, useDispatch } from 'react-redux';
import { logout } from '../../store/slices/authSlice.js';

const SidebarLink = ({ to, icon, children }) => (
  <NavLink
    to={to}
    end
    className={({ isActive }) =>
      `flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-medium transition-colors ${
        isActive
          ? 'bg-action-primary text-white'
          : 'text-text-secondary hover:bg-neutral-bg hover:text-text-primary'
      }`
    }
  >
    {icon}
    <span>{children}</span>
  </NavLink>
);

const DashboardLayout = ({ links, title = 'Workspace', subtitle = '', children }) => {
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);

  const handleLogout = () => {
    dispatch(logout());
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="rounded-2xl border border-neutral-border bg-white px-5 py-4 mb-6">
          <p className="text-xs uppercase tracking-widest text-action-primary font-semibold">Seller Workspace</p>
          <h1 className="font-display text-2xl font-bold text-text-primary mt-1">{title}</h1>
          {subtitle ? <p className="text-sm text-text-secondary mt-1">{subtitle}</p> : null}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 lg:grid-cols-5 gap-6">
        <aside className="md:col-span-1">
          <div className="sticky top-6 bg-neutral-surface rounded-xl shadow-sm p-4 border border-neutral-border">
            <div className="flex items-center gap-3 p-2 mb-4">
                <div className="w-12 h-12 rounded-full bg-action-primary/10 text-action-primary font-bold text-xl flex items-center justify-center">
                    {user?.name.charAt(0)}
                </div>
                <div>
                    <p className="font-semibold text-text-primary text-sm">{user?.name}</p>
                    <p className="text-xs text-text-secondary">{user?.email}</p>
                </div>
            </div>
            <nav className="space-y-1">
              {links.map((link) => (
                <SidebarLink key={link.to} to={link.to} icon={link.icon}>
                  {link.label}
                </SidebarLink>
              ))}
               <button
                onClick={handleLogout}
                className="flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-medium transition-colors text-text-secondary hover:bg-neutral-bg hover:text-text-primary w-full mt-4"
                >
                <FiLogOut size={16} />
                <span>Logout</span>
              </button>
            </nav>
          </div>
        </aside>
        <main className="md:col-span-3 lg:col-span-4">
            <div className="bg-neutral-surface rounded-xl shadow-sm p-6 min-h-[360px] border border-neutral-border">
                 {children}
            </div>
        </main>
      </div>
    </div>
    </div>
  );
};

export default DashboardLayout;

