import React, { useState } from 'react';
import { Menu, ShoppingBag, X } from 'lucide-react';
import { useCart } from '../../context/CartContext.tsx';

export type AppView = 'home' | 'menu' | 'track' | 'admin';

interface NavbarProps {
  cafeName: string;
  currentView: AppView;
  onNavigate: (view: AppView, anchor?: string) => void;
}

export function Navbar({ cafeName, currentView, onNavigate }: NavbarProps) {
  const { itemCount, openCart } = useCart();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleNav = (view: AppView, anchor?: string) => {
    setMobileMenuOpen(false);
    onNavigate(view, anchor);
  };

  return (
    <header className="sticky top-0 z-40 bg-[#FAF7F2]/95 border-b border-[#E5DCD0]">
      <div className="max-w-7xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single text element wordmark */}
        <button
          type="button"
          onClick={() => handleNav('home')}
          className="font-editorial text-2xl font-semibold tracking-tight text-[#1C1612] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A66E38] rounded"
        >
          {cafeName}
        </button>

        {/* Zone 2: 5 concise single-line nav links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-[#5A4B3E]"
        >
          <button
            type="button"
            onClick={() => handleNav('home')}
            className={`cursor-pointer whitespace-nowrap shrink-0 transition-colors pb-0.5 border-b-2 ${
              currentView === 'home'
                ? 'text-[#1C1612] border-[#A66E38]'
                : 'border-transparent hover:text-[#1C1612] hover:border-[#D4C3AE]'
            }`}
          >
            Home
          </button>
          <button
            type="button"
            onClick={() => handleNav('menu')}
            className={`cursor-pointer whitespace-nowrap shrink-0 transition-colors pb-0.5 border-b-2 ${
              currentView === 'menu'
                ? 'text-[#1C1612] border-[#A66E38]'
                : 'border-transparent hover:text-[#1C1612] hover:border-[#D4C3AE]'
            }`}
          >
            Menu
          </button>
          <button
            type="button"
            onClick={() => handleNav('home', 'our-story')}
            className="cursor-pointer whitespace-nowrap shrink-0 transition-colors pb-0.5 border-b-2 border-transparent hover:text-[#1C1612] hover:border-[#D4C3AE]"
          >
            Our Story
          </button>
          <button
            type="button"
            onClick={() => handleNav('track')}
            className={`cursor-pointer whitespace-nowrap shrink-0 transition-colors pb-0.5 border-b-2 ${
              currentView === 'track'
                ? 'text-[#1C1612] border-[#A66E38]'
                : 'border-transparent hover:text-[#1C1612] hover:border-[#D4C3AE]'
            }`}
          >
            Track Order
          </button>
          <button
            type="button"
            onClick={() => handleNav('admin')}
            className={`cursor-pointer whitespace-nowrap shrink-0 transition-colors pb-0.5 border-b-2 ${
              currentView === 'admin'
                ? 'text-[#1C1612] border-[#A66E38]'
                : 'border-transparent hover:text-[#1C1612] hover:border-[#D4C3AE]'
            }`}
          >
            Admin
          </button>
        </nav>

        {/* Zone 3: 1 Primary Action + Mobile Menu Trigger */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={openCart}
            aria-label={`Open order bag with ${itemCount} items`}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#1C1612] text-[#FAF7F2] text-sm font-medium hover:bg-[#34251C] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A66E38] focus-visible:ring-offset-2"
          >
            <ShoppingBag className="w-4 h-4" />
            <span>Bag</span>
            <span className="font-mono tabular-nums text-xs text-[#E4B88A]">({itemCount})</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg border border-[#D9CCBC] text-[#1C1612] cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-[#E5DCD0] bg-[#FAF7F2] px-6 py-4 space-y-1">
          {(
            [
              { label: 'Home', view: 'home' as AppView },
              { label: 'Full Menu', view: 'menu' as AppView },
              { label: 'Our Story', view: 'home' as AppView, anchor: 'our-story' },
              { label: 'Track Order', view: 'track' as AppView },
              { label: 'Owner Admin', view: 'admin' as AppView },
            ]
          ).map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => handleNav(item.view, item.anchor)}
              className="block w-full text-left py-3 text-base font-medium text-[#1C1612] border-b border-[#EFE6DA] last:border-b-0 cursor-pointer"
            >
              {item.label}
            </button>
          ))}
        </div>
      )}
    </header>
  );
}
