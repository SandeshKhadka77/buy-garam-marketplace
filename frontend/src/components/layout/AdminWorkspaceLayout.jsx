import React, { useMemo, useState } from 'react';
import { NavLink } from 'react-router-dom';
import { FiChevronRight, FiLogOut, FiMenu, FiShield, FiX } from 'react-icons/fi';
import { useDispatch, useSelector } from 'react-redux';
import { logout } from '../../store/slices/authSlice.js';

const LinkRow = ({ to, label, icon, section, onClick }) => (
  <NavLink
    to={to}
    end={to === '/admin'}
    onClick={onClick}
    className={({ isActive }) =>
      `group flex items-center justify-between rounded-xl border px-3 py-2.5 text-sm transition-all ${
        isActive
          ? 'border-slate-900 bg-slate-900 text-white'
          : 'border-transparent text-slate-600 hover:border-slate-200 hover:bg-slate-50 hover:text-slate-900'
      }`
    }
  >
    <span className="flex items-center gap-2.5">
      {icon}
      <span className="font-medium">{label}</span>
    </span>
    <FiChevronRight size={14} className="opacity-60" />
  </NavLink>
);

const AdminWorkspaceLayout = ({ links, title = 'Admin Control Room', subtitle = '', children }) => {
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);
  const [mobileOpen, setMobileOpen] = useState(false);

  const groupedLinks = useMemo(() => {
    const map = new Map();
    links.forEach((link) => {
      const key = link.section || 'Operations';
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(link);
    });
    return Array.from(map.entries());
  }, [links]);

  return (
    <div className="min-h-screen bg-slate-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        <header className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-7 shadow-sm">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-[11px] uppercase tracking-[0.2em] text-slate-500 font-semibold">Governance Workspace</p>
              <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-slate-900">{title}</h1>
              {subtitle ? <p className="mt-1 text-sm text-slate-600">{subtitle}</p> : null}
            </div>
            <button type="button" className="md:hidden btn btn-secondary btn-sm" onClick={() => setMobileOpen((v) => !v)}>
              {mobileOpen ? <FiX /> : <FiMenu />} Menu
            </button>
          </div>
        </header>

        <div className="mt-6 grid grid-cols-1 md:grid-cols-12 gap-6">
          <aside className="md:col-span-4 lg:col-span-3">
            <div className="hidden md:block sticky top-5 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-3 mb-4">
                <div className="h-11 w-11 rounded-full bg-slate-900 text-white font-semibold flex items-center justify-center">
                  {user?.name?.charAt(0) || <FiShield />}
                </div>
                <div className="min-w-0">
                  <p className="font-semibold text-slate-900 truncate">{user?.name || 'Super Admin'}</p>
                  <p className="text-xs text-slate-500 truncate">{user?.email || 'admin@workspace.local'}</p>
                </div>
              </div>

              <div className="space-y-4">
                {groupedLinks.map(([section, items]) => (
                  <div key={section}>
                    <p className="text-[11px] uppercase tracking-widest text-slate-400 mb-2 px-1">{section}</p>
                    <div className="space-y-1.5">
                      {items.map((item) => (
                        <LinkRow key={item.to} {...item} />
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              <button type="button" className="w-full btn btn-ghost justify-start mt-4" onClick={() => dispatch(logout())}>
                <FiLogOut size={16} /> Logout
              </button>
            </div>

            {mobileOpen && (
              <div className="md:hidden rounded-2xl border border-slate-200 bg-white p-3 shadow-sm space-y-2">
                {links.map((item) => (
                  <LinkRow key={item.to} {...item} onClick={() => setMobileOpen(false)} />
                ))}
                <button type="button" className="w-full btn btn-ghost justify-start" onClick={() => dispatch(logout())}>
                  <FiLogOut size={16} /> Logout
                </button>
              </div>
            )}
          </aside>

          <main className="md:col-span-8 lg:col-span-9">
            <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 shadow-sm min-h-[440px]">
              {children}
            </div>
          </main>
        </div>
      </div>
    </div>
  );
};

export default AdminWorkspaceLayout;

