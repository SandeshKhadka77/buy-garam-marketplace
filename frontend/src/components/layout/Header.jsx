import { useState, useRef, useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { FiShoppingCart, FiMenu, FiX, FiSearch, FiLogOut, FiPackage, FiChevronDown, FiGrid } from 'react-icons/fi';
import { logout } from '../../store/slices/authSlice.js';
import { productApi } from '../../api/index.js';
import { useDebounce } from '../../hooks/index.js';
import BrandLogo from './BrandLogo.jsx';

const getSuggestionScore = (product, rawQuery) => {
  const query = String(rawQuery || '').trim().toLowerCase();
  if (!query) return 0;

  const name = String(product?.name || '').toLowerCase();
  const brand = String(product?.brand || '').toLowerCase();
  const category = String(product?.category?.name || '').toLowerCase();

  let score = 0;

  if (name === query) score += 200;
  if (name.startsWith(query)) score += 120;
  if (brand.startsWith(query)) score += 70;
  if (category.startsWith(query)) score += 50;

  if (name.includes(query)) score += 40;
  if (brand.includes(query)) score += 20;
  if (category.includes(query)) score += 15;

  if (product?.isFeatured) score += 8;
  score += Math.min(Number(product?.numReviews || 0), 50) * 0.1;
  score += Math.min(Number(product?.rating || 0), 5);

  return score;
};

export default function Header() {
  const RECENT_SEARCHES_KEY = 'pg_recent_searches';
  const [mobileOpen, setMobileOpen] = useState(false);
  const [userOpen, setUserOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [suggestionsOpen, setSuggestionsOpen] = useState(false);
  const [activeSuggestionIndex, setActiveSuggestionIndex] = useState(-1);
  const [searchLoading, setSearchLoading] = useState(false);
  const [recentSearches, setRecentSearches] = useState([]);
  const menuRef = useRef(null);
  const searchRef = useRef(null);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const debouncedSearch = useDebounce(search, 180);

  const { items } = useSelector((s) => s.cart);
  const { user } = useSelector((s) => s.auth);
  const cartCount = items.reduce((s, i) => s + i.qty, 0);

  const dashboardLink = (user?.isAdmin || user?.role === 'admin') ? '/admin' 
                      : user?.role === 'vendor' ? '/vendor' 
                      : '/account';

  useEffect(() => {
    const handler = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) setUserOpen(false);
      if (searchRef.current && !searchRef.current.contains(e.target)) setSuggestionsOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(RECENT_SEARCHES_KEY) || '[]');
      if (Array.isArray(saved)) {
        setRecentSearches(saved.slice(0, 6));
      }
    } catch {
      setRecentSearches([]);
    }
  }, []);

  useEffect(() => {
    const query = debouncedSearch.trim();
    if (!query) {
      setSuggestions([]);
      setSuggestionsOpen(false);
      setActiveSuggestionIndex(-1);
      return;
    }

    let cancelled = false;
    const fetchSuggestions = async () => {
      setSearchLoading(true);
      try {
        const res = await productApi.getAll({ search: query, limit: 8 });
        const items = Array.isArray(res?.data?.products) ? res.data.products : [];
        if (cancelled) return;
        setSuggestions(items);
        setSuggestionsOpen(true);
        setActiveSuggestionIndex(-1);
      } catch {
        if (!cancelled) {
          setSuggestions([]);
          setSuggestionsOpen(true);
          setActiveSuggestionIndex(-1);
        }
      } finally {
        if (!cancelled) setSearchLoading(false);
      }
    };

    fetchSuggestions();
    return () => {
      cancelled = true;
    };
  }, [debouncedSearch]);

  const handleSearch = (e) => {
    e.preventDefault();
    const term = search.trim();
    if (!term) return;
    saveRecentSearch(term);
    setSuggestionsOpen(false);
    navigate(`/products?search=${encodeURIComponent(term)}`);
  };

  const saveRecentSearch = (term) => {
    const normalized = String(term || '').trim();
    if (!normalized) return;

    setRecentSearches((prev) => {
      const next = [normalized, ...prev.filter((item) => item.toLowerCase() !== normalized.toLowerCase())].slice(0, 6);
      localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(next));
      return next;
    });
  };

  const goToSearchTerm = (term) => {
    const safeTerm = String(term || '').trim();
    if (!safeTerm) return;
    setSearch(safeTerm);
    saveRecentSearch(safeTerm);
    setSuggestionsOpen(false);
    navigate(`/products?search=${encodeURIComponent(safeTerm)}`);
  };

  const goToProduct = (productId) => {
    if (!productId) return;
    setSuggestionsOpen(false);
    navigate(`/product/${productId}`);
  };

  const groupedSuggestions = useMemo(() => {
    const query = search.trim();

    const rankedProducts = [...suggestions]
      .sort((a, b) => getSuggestionScore(b, query) - getSuggestionScore(a, query));

    const uniqueBrands = [...new Set(rankedProducts.map((item) => item.brand).filter(Boolean))].slice(0, 4);
    const uniqueCategories = [...new Set(rankedProducts.map((item) => item.category?.name).filter(Boolean))].slice(0, 4);

    return {
      products: rankedProducts.slice(0, 6),
      brands: uniqueBrands,
      categories: uniqueCategories,
    };
  }, [search, suggestions]);

  const handleSearchKeyDown = (e) => {
    if (!suggestionsOpen) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveSuggestionIndex((prev) => Math.min(prev + 1, suggestions.length - 1));
    }

    if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveSuggestionIndex((prev) => Math.max(prev - 1, -1));
    }

    if (e.key === 'Enter' && activeSuggestionIndex >= 0 && suggestions[activeSuggestionIndex]) {
      e.preventDefault();
      goToProduct(suggestions[activeSuggestionIndex]._id);
    }

    if (e.key === 'Escape') {
      setSuggestionsOpen(false);
    }
  };

  const handleLogout = () => {
    dispatch(logout());
    setUserOpen(false);
    navigate('/');
  };

  const renderSuggestionDropdown = () => {
    if (!suggestionsOpen) return null;

    const query = search.trim();

    return (
      <div className="absolute top-full left-0 right-0 mt-2 z-50 rounded-xl border border-neutral-border bg-neutral-surface shadow-xl overflow-hidden">
        {query ? (
          <>
            <button
              type="button"
              onMouseDown={() => goToSearchTerm(search)}
              className="w-full flex items-center gap-2 px-3 py-2.5 text-sm text-text-primary hover:bg-neutral-bg text-left border-b border-neutral-border"
            >
              <FiSearch size={14} className="text-action-primary" />
              Search for "{query}"
            </button>

            {searchLoading && (
              <p className="px-3 py-2.5 text-xs text-text-secondary">Loading suggestions...</p>
            )}

            {!searchLoading && suggestions.length === 0 && (
              <p className="px-3 py-2.5 text-xs text-text-secondary">No matching products yet.</p>
            )}

            {!searchLoading && suggestions.length > 0 && (
              <div className="max-h-96 overflow-y-auto">
                <div className="px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wide text-text-secondary border-b border-neutral-border bg-neutral-bg/60">
                  Top Products
                </div>
                <ul>
                  {groupedSuggestions.products.map((item, idx) => (
                    <li key={item._id}>
                      <button
                        type="button"
                        onMouseDown={() => goToProduct(item._id)}
                        className={`w-full text-left px-3 py-2.5 hover:bg-neutral-bg ${idx === activeSuggestionIndex ? 'bg-neutral-bg' : ''}`}
                      >
                        <p className="text-sm font-medium text-text-primary line-clamp-1">{item.name}</p>
                        <p className="text-xs text-text-secondary line-clamp-1">
                          {item.brand || 'Generic'} {item.category?.name ? ` - ${item.category.name}` : ''}
                        </p>
                      </button>
                    </li>
                  ))}
                </ul>

                {groupedSuggestions.brands.length > 0 && (
                  <>
                    <div className="px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wide text-text-secondary border-y border-neutral-border bg-neutral-bg/60">
                      Brands
                    </div>
                    <ul>
                      {groupedSuggestions.brands.map((brand) => (
                        <li key={brand}>
                          <button
                            type="button"
                            onMouseDown={() => goToSearchTerm(brand)}
                            className="w-full text-left px-3 py-2 text-sm text-text-primary hover:bg-neutral-bg"
                          >
                            {brand}
                          </button>
                        </li>
                      ))}
                    </ul>
                  </>
                )}

                {groupedSuggestions.categories.length > 0 && (
                  <>
                    <div className="px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wide text-text-secondary border-y border-neutral-border bg-neutral-bg/60">
                      Categories
                    </div>
                    <ul>
                      {groupedSuggestions.categories.map((category) => (
                        <li key={category}>
                          <button
                            type="button"
                            onMouseDown={() => goToSearchTerm(category)}
                            className="w-full text-left px-3 py-2 text-sm text-text-primary hover:bg-neutral-bg"
                          >
                            {category}
                          </button>
                        </li>
                      ))}
                    </ul>
                  </>
                )}
              </div>
            )}
          </>
        ) : (
          <div className="py-2">
            <div className="px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wide text-text-secondary">
              Recent Searches
            </div>
            {recentSearches.length === 0 ? (
              <p className="px-3 py-2.5 text-xs text-text-secondary">Your recent searches will appear here.</p>
            ) : (
              <ul>
                {recentSearches.map((item) => (
                  <li key={item}>
                    <button
                      type="button"
                      onMouseDown={() => goToSearchTerm(item)}
                      className="w-full text-left px-3 py-2.5 text-sm text-text-primary hover:bg-neutral-bg"
                    >
                      {item}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <header className="bg-neutral-surface/95 backdrop-blur-md sticky top-0 z-40 border-b border-neutral-border">
      <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between gap-3 sm:gap-4">

        {/* Logo */}
        <Link to="/" className="flex-shrink-0">
          <BrandLogo size="header" />
        </Link>

        {/* Search - desktop */}
        <form onSubmit={handleSearch} className="hidden md:flex flex-1 max-w-xl relative" ref={searchRef}>
          <div className="flex items-center w-full rounded-xl border border-neutral-border bg-neutral-bg pl-3 pr-1.5 py-1 focus-within:ring-2 focus-within:ring-action-primary/20 focus-within:border-action-primary transition-all">
            <FiSearch size={16} className="text-text-secondary" />
            <input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setSuggestionsOpen(Boolean(e.target.value.trim()));
              }}
              onFocus={() => {
                setSuggestionsOpen(true);
              }}
              onKeyDown={handleSearchKeyDown}
              placeholder="Search products, brands and categories"
              className="w-full bg-transparent px-2.5 py-1.5 text-sm text-text-primary placeholder-text-secondary/60 focus:outline-none"
            />
            <button type="submit" className="btn btn-primary btn-sm whitespace-nowrap">
              Search
            </button>
          </div>
          {renderSuggestionDropdown()}
        </form>

        {/* Right actions */}
        <div className="flex items-center gap-2">
          {/* Cart */}
          <Link to="/cart" className="relative p-2 text-text-secondary hover:text-action-primary transition-colors">
            <FiShoppingCart size={22} />
            {cartCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 w-5 h-5 bg-action-primary text-white text-[11px] font-bold rounded-full flex items-center justify-center">
                {cartCount > 9 ? '9+' : cartCount}
              </span>
            )}
          </Link>

          {/* User menu */}
          {user ? (
            <div className="relative" ref={menuRef}>
              <button onClick={() => setUserOpen((v) => !v)}
                className="flex items-center gap-1.5 text-text-secondary hover:text-action-primary transition-colors text-sm font-medium px-2 py-1.5 rounded-lg hover:bg-neutral-bg">
                <div className="w-7 h-7 rounded-full bg-action-primary/10 text-action-primary font-bold flex items-center justify-center text-sm">
                  {(user?.name?.[0] || 'U').toUpperCase()}
                </div>
                <span className="hidden sm:block">{user.name.split(' ')[0]}</span>
                <FiChevronDown size={13} className={`transition-transform ${userOpen ? 'rotate-180' : ''}`} />
              </button>

              {userOpen && (
                <div className="absolute top-full right-0 mt-2 w-48 bg-neutral-surface rounded-lg shadow-lg border border-neutral-border py-1.5 animate-fade-in">
                  <Link to={dashboardLink} onClick={() => setUserOpen(false)} className="flex items-center gap-2.5 px-4 py-2 text-sm text-text-secondary hover:bg-neutral-bg">
                    <FiGrid size={15} /> Dashboard
                  </Link>
                  <Link to="/account/orders" onClick={() => setUserOpen(false)} className="flex items-center gap-2.5 px-4 py-2 text-sm text-text-secondary hover:bg-neutral-bg">
                    <FiPackage size={15} /> My Orders
                  </Link>
                  <div className="h-px bg-neutral-border my-1.5" />
                  <button onClick={handleLogout} className="w-full flex items-center gap-2.5 px-4 py-2 text-sm text-error hover:bg-neutral-bg">
                    <FiLogOut size={15} /> Logout
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="hidden sm:flex items-center gap-2">
              <Link to="/login" className="btn-primary btn-sm">
                Login
              </Link>
            </div>
          )}

          {/* Mobile menu toggle */}
          <button onClick={() => setMobileOpen((v) => !v)} className="lg:hidden text-text-primary p-1.5">
            {mobileOpen ? <FiX size={22} /> : <FiMenu size={22} />}
          </button>
        </div>
      </div>

      {/* Mobile panel */}
      {mobileOpen && (
        <div className="lg:hidden bg-neutral-surface border-t border-neutral-border px-4 pb-4 animate-fade-in">
          <form onSubmit={handleSearch} className="relative mt-3 mb-3" ref={searchRef}>
            <input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setSuggestionsOpen(Boolean(e.target.value.trim()));
              }}
              onFocus={() => {
                setSuggestionsOpen(true);
              }}
              onKeyDown={handleSearchKeyDown}
              placeholder="Search products and brands"
              className="w-full rounded-lg px-4 py-2.5 text-sm bg-neutral-bg text-text-primary placeholder-text-secondary/60 border border-neutral-border focus:outline-none focus:ring-2 focus:ring-action-primary/25"
            />
            <button type="submit" className="absolute right-3 top-2.5 text-text-secondary/70"><FiSearch size={16} /></button>
            {renderSuggestionDropdown()}
          </form>

          <div className="grid grid-cols-2 gap-2">
            <Link
              to="/products?featured=true"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg border border-neutral-border bg-neutral-bg px-3 py-2.5 text-sm font-medium text-text-secondary"
            >
              Featured Deals
            </Link>
            <Link
              to="/products?sort=top"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg border border-neutral-border bg-neutral-bg px-3 py-2.5 text-sm font-medium text-text-secondary"
            >
              Top Rated
            </Link>
          </div>
          {!user && (
            <div className="mt-2">
              <Link
                to="/login"
                onClick={() => setMobileOpen(false)}
                className="block rounded-lg border border-action-primary/30 bg-action-primary text-white px-3 py-2.5 text-sm font-medium text-center"
              >
                Login
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
}

