import React, { useMemo, useState } from 'react';
import { NavLink } from 'react-router-dom';
import { FiLogOut, FiMenu, FiX, FiChevronRight } from 'react-icons/fi';
import { useDispatch, useSelector } from 'react-redux';
import { logout } from '../../store/slices/authSlice.js';

const LinkItem = ({ to, icon, label, end = true, compact = false, onClick }) => (
  <NavLink
    to={to}
    end={end}
    onClick={onClick}
    className={({ isActive }) =>
      `group flex items-center justify-between rounded-xl border px-3 py-2.5 text-sm transition-all ${
        isActive
          ? 'border-action-primary/30 bg-action-primary text-white shadow-sm'
          : 'border-transparent text-text-secondary hover:border-neutral-border hover:bg-neutral-bg hover:text-text-primary'
      }`
    }
  >
    <span className="flex items-center gap-2.5">
      <span className="opacity-90">{icon}</span>
      <span className={compact ? 'text-xs font-medium' : 'font-medium'}>{label}</span>
    </span>
    {!compact && <FiChevronRight size={14} className="opacity-60" />}
  </NavLink>
);

const VendorWorkspaceLayout = ({ links, title, subtitle, children }) => {
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const groupedLinks = useMemo(() => {
    const groups = new Map();
    links.forEach((link) => {
      const section = link.section || 'Workspace';
      if (!groups.has(section)) groups.set(section, []);
      groups.get(section).push(link);
    });
    return Array.from(groups.entries());
  }, [links]);

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-100 via-slate-50 to-slate-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        <header className="relative overflow-hidden rounded-3xl border border-slate-200 bg-white/95 p-5 sm:p-7 shadow-sm">
          <div className="absolute right-0 top-0 h-28 w-28 rounded-bl-[120px] bg-action-primary/10" />
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-[11px] uppercase tracking-[0.2em] text-action-primary font-semibold">Seller Workspace</p>
              <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-slate-900">{title}</h1>
              {subtitle ? <p className="mt-1 text-sm text-slate-600 max-w-2xl">{subtitle}</p> : null}
            </div>
            <button
              type="button"
              className="md:hidden btn btn-secondary btn-sm"
              onClick={() => setMobileNavOpen((prev) => !prev)}
            >
              {mobileNavOpen ? <FiX /> : <FiMenu />} Menu
            </button>
          </div>
        </header>

        <div className="mt-6 grid grid-cols-1 md:grid-cols-12 gap-6">
          <aside className="md:col-span-4 lg:col-span-3">
            <div className="hidden md:block sticky top-5 rounded-2xl border border-neutral-border bg-white p-4 shadow-sm">
              <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-3 mb-4">
                <div className="h-11 w-11 rounded-full bg-action-primary/10 text-action-primary font-bold text-lg flex items-center justify-center">
                  {user?.name?.charAt(0) || 'V'}
                </div>
                <div className="min-w-0">
                  <p className="font-semibold text-slate-900 truncate">{user?.name || 'Vendor'}</p>
                  <p className="text-xs text-slate-500 truncate">{user?.email || 'seller@workspace.local'}</p>
                </div>
              </div>

              <div className="space-y-4">
                {groupedLinks.map(([section, sectionLinks]) => (
                  <div key={section}>
                    <p className="text-[11px] uppercase tracking-widest text-slate-400 mb-2 px-1">{section}</p>
                    <div className="space-y-1.5">
                      {sectionLinks.map((link) => (
                        <LinkItem key={link.to} to={link.to} icon={link.icon} label={link.label} end={link.to === '/vendor'} />
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              <button
                onClick={() => dispatch(logout())}
                className="mt-4 w-full btn btn-ghost justify-start"
                type="button"
              >
                <FiLogOut size={16} /> Logout
              </button>
            </div>

            {mobileNavOpen && (
              <div className="md:hidden rounded-2xl border border-neutral-border bg-white p-3 shadow-sm space-y-3">
                {links.map((link) => (
                  <LinkItem
                    key={link.to}
                    to={link.to}
                    icon={link.icon}
                    label={link.label}
                    compact
                    end={link.to === '/vendor'}
                    onClick={() => setMobileNavOpen(false)}
                  />
                ))}
                <button
                  onClick={() => dispatch(logout())}
                  className="w-full btn btn-ghost justify-start"
                  type="button"
                >
                  <FiLogOut size={16} /> Logout
                </button>
              </div>
            )}
          </aside>

          <main className="md:col-span-8 lg:col-span-9">
            <div className="rounded-2xl border border-neutral-border bg-white p-4 sm:p-6 shadow-sm min-h-[420px]">
              {children}
            </div>
          </main>
        </div>
      </div>
    </div>
  );
};

export default VendorWorkspaceLayout;

