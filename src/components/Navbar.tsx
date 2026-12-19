import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Heart, Menu, Search, ShoppingBag, X } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';

export const Navbar: React.FC = () => {
  const { cartCount, wishlistIds, compareIds, setIsCartOpen, setSearchOpen, isAdmin } = useStore();
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  const navLinks = [
    { label: 'Shop', to: '/shop' },
    { label: 'Room Stylist', to: '/room-assistant' },
    { label: compareIds.length > 0 ? `Compare (${compareIds.length})` : 'Compare', to: '/compare' },
    { label: 'About', to: '/about' },
    ...(isAdmin ? [{ label: 'Admin', to: '/admin' }] : [{ label: 'Account', to: '/account' }]),
  ];

  const isActive = (to: string) =>
    location.pathname === to || (to !== '/' && location.pathname.startsWith(to));

  return (
    <header className="sticky top-0 z-40 bg-[#F7F4EF]/95 backdrop-blur-sm border-b border-[#E5DFD5]">
      <div className="max-w-[1380px] mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-element Brand Wordmark */}
        <Link
          to="/"
          className="font-editorial text-2xl tracking-[0.18em] text-[#181715] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#9A744B]"
        >
          MAISONÉ
        </Link>

        {/* Zone 2: 5 concise single-line text nav links */}
        <nav className="hidden lg:flex items-center gap-7" aria-label="Primary Navigation">
          {navLinks.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className={`text-xs uppercase tracking-[0.14em] whitespace-nowrap shrink-0 transition-colors pb-0.5 border-b ${
                isActive(item.to)
                  ? 'text-[#181715] border-[#9A744B]'
                  : 'text-[#57534E] border-transparent hover:text-[#181715] hover:border-[#E5DFD5]'
              }`}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        {/* Zone 3: Search, Wishlist, Primary Bag Action */}
        <div className="flex items-center gap-4 shrink-0">
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            aria-label="Search Catalogue"
            className="p-2 text-[#57534E] hover:text-[#181715] transition-colors"
          >
            <Search className="w-4 h-4" />
          </button>

          <Link
            to="/account?tab=wishlist"
            aria-label="Wishlist"
            className="hidden sm:flex items-center gap-1.5 p-2 text-[#57534E] hover:text-[#181715] transition-colors whitespace-nowrap"
          >
            <Heart className="w-4 h-4" />
            {wishlistIds.length > 0 && (
              <span className="text-[11px] font-mono tabular-nums text-[#181715]">
                {wishlistIds.length}
              </span>
            )}
          </Link>

          <button
            type="button"
            onClick={() => setIsCartOpen(true)}
            className="flex items-center gap-2 px-4 py-2 bg-[#181715] text-[#F7F4EF] text-xs uppercase tracking-[0.14em] hover:bg-[#9A744B] transition-colors whitespace-nowrap shrink-0"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span className="tabular-nums">Bag ({cartCount})</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            aria-label="Toggle Menu"
            className="lg:hidden p-2 text-[#181715]"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-[#E5DFD5] bg-[#F7F4EF] px-6 py-5 space-y-3">
          {navLinks.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              onClick={() => setMobileOpen(false)}
              className="block py-2 text-sm uppercase tracking-[0.14em] text-[#181715] border-b border-[#E5DFD5]/60"
            >
              {item.label}
            </Link>
          ))}
          <div className="pt-2 flex items-center justify-between text-xs text-[#57534E]">
            <Link to="/account" onClick={() => setMobileOpen(false)} className="uppercase tracking-wider">
              Account & Orders
            </Link>
            <Link to="/cart" onClick={() => setMobileOpen(false)} className="uppercase tracking-wider">
              Full Bag ({cartCount})
            </Link>
          </div>
        </div>
      )}
    </header>
  );
};
