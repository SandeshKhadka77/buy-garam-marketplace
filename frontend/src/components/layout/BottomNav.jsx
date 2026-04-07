import { NavLink } from 'react-router-dom';
import { FiHome, FiGrid, FiShoppingCart, FiUser } from 'react-icons/fi';
import { useSelector } from 'react-redux';

const NAV_ITEMS = [
  { href: '/', label: 'Home', icon: FiHome },
  { href: '/products', label: 'Shop', icon: FiGrid },
  { href: '/cart', label: 'Cart', icon: FiShoppingCart },
  { href: '/login', label: 'Account', icon: FiUser },
];

export default function BottomNav() {
  const { items } = useSelector((s) => s.cart);
  const cartCount = items.reduce((s, i) => s + i.qty, 0);

  return (
    <nav className="lg:hidden fixed bottom-0 left-0 right-0 bg-neutral-surface border-t border-neutral-border shadow-[0_-1px_4px_rgba(0,0,0,0.05)] h-16 flex z-30">
      {NAV_ITEMS.map(({ href, label, icon: Icon }) => (
        <NavLink
          key={label}
          to={href}
          className={({ isActive }) =>
            `flex-1 flex flex-col items-center justify-center gap-1 text-xs font-medium transition-colors ${
              isActive ? 'text-action-primary' : 'text-text-secondary hover:text-action-primary'
            }`
          }
        >
          {label === 'Cart' && cartCount > 0 && (
            <span className="absolute top-1.5 right-[20%] w-5 h-5 bg-action-primary text-white text-[10px] font-bold rounded-full flex items-center justify-center animate-pop-in">
              {cartCount > 9 ? '9+' : cartCount}
            </span>
          )}
          <Icon size={20} />
          <span>{label}</span>
        </NavLink>
      ))}
    </nav>
  );
}

