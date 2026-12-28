import React, { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { cafeApi } from '../../services/api.ts';
import type { CafeSettings, Category } from '../../types/cafe.ts';
import { sanitizeExternalUrl } from '../../utils/format.ts';
import type { AppView } from './Navbar.tsx';

interface FooterProps {
  settings: CafeSettings;
  categories: Category[];
  onNavigate: (view: AppView, anchor?: string, categorySlug?: string) => void;
}

export function Footer({ settings, categories, onNavigate }: FooterProps) {
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMessage(null);
    setErrorMessage(null);
    if (!email.trim()) return;

    setSubmitting(true);
    try {
      const res = await cafeApi.subscribeNewsletter(email.trim());
      setStatusMessage(res.message);
      setEmail('');
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Unable to subscribe right now.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <footer className="bg-[#16110D] text-[#E8DFD3] border-t border-[#2E231B]">
      <div className="max-w-7xl mx-auto px-5 sm:px-8 py-16 lg:py-20">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-12">
          {/* Brand & Newsletter */}
          <div className="lg:col-span-5 space-y-5">
            <h2 className="font-editorial text-3xl font-semibold text-[#FAF7F2]">
              {settings.cafeName}
            </h2>
            <p className="text-sm text-[#B8A896] leading-relaxed max-w-sm">
              Small-batch specialty coffee, warm morning pastries, and neighborhood hospitality in{' '}
              {settings.city}, {settings.state}.
            </p>

            <form onSubmit={handleSubscribe} className="pt-2 space-y-2.5 max-w-sm">
              <label htmlFor="footer-newsletter" className="block text-xs font-semibold text-[#DFB88A]">
                Seasonal Roasts &amp; Bakery Dispatch
              </label>
              <div className="flex gap-2">
                <input
                  id="footer-newsletter"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email"
                  className="flex-1 px-3.5 py-2.5 rounded-lg bg-[#231B15] border border-[#3B2E24] text-sm text-[#FAF7F2] placeholder:text-[#8E7D6C] focus:outline-none focus:ring-2 focus:ring-[#A66E38]"
                />
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#A66E38] text-[#FAF7F2] text-sm font-semibold hover:bg-[#BD8045] disabled:opacity-60 transition-colors cursor-pointer shrink-0"
                >
                  <span>Join</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
              {statusMessage && <p className="text-xs text-emerald-400">{statusMessage}</p>}
              {errorMessage && <p className="text-xs text-red-400">{errorMessage}</p>}
            </form>
          </div>

          {/* Navigation Links */}
          <div className="lg:col-span-2 space-y-3">
            <h3 className="font-sans text-xs font-semibold text-[#DFB88A]">Explore</h3>
            <ul className="space-y-2.5 text-sm text-[#C7B8A7]">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('home')}
                  className="hover:text-[#FAF7F2] transition-colors cursor-pointer"
                >
                  Home
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('menu')}
                  className="hover:text-[#FAF7F2] transition-colors cursor-pointer"
                >
                  Order Online
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('home', 'our-story')}
                  className="hover:text-[#FAF7F2] transition-colors cursor-pointer"
                >
                  Our Story
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('track')}
                  className="hover:text-[#FAF7F2] transition-colors cursor-pointer"
                >
                  Track Order
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('admin')}
                  className="hover:text-[#FAF7F2] transition-colors cursor-pointer"
                >
                  Owner Dashboard
                </button>
              </li>
            </ul>
          </div>

          {/* Menu Categories */}
          <div className="lg:col-span-2 space-y-3">
            <h3 className="font-sans text-xs font-semibold text-[#DFB88A]">Menu</h3>
            <ul className="space-y-2.5 text-sm text-[#C7B8A7]">
              {categories.slice(0, 6).map((cat) => (
                <li key={cat.id}>
                  <button
                    type="button"
                    onClick={() => onNavigate('menu', undefined, cat.slug)}
                    className="hover:text-[#FAF7F2] transition-colors cursor-pointer"
                  >
                    {cat.name}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact & Social */}
          <div className="lg:col-span-3 space-y-3">
            <h3 className="font-sans text-xs font-semibold text-[#DFB88A]">Visit &amp; Contact</h3>
            <div className="space-y-2 text-sm text-[#C7B8A7]">
              <p>
                {settings.address}
                <br />
                {settings.city}, {settings.state} {settings.zipCode}
              </p>
              <p className="tabular-nums">{settings.phone}</p>
              <p>{settings.email}</p>
            </div>
            <div className="pt-2 flex items-center gap-5 text-sm text-[#DFB88A]">
              <a
                href={sanitizeExternalUrl(settings.instagramUrl)}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[#FAF7F2] transition-colors"
              >
                Instagram
              </a>
              <a
                href={sanitizeExternalUrl(settings.facebookUrl)}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[#FAF7F2] transition-colors"
              >
                Facebook
              </a>
            </div>
          </div>
        </div>

        <div className="mt-14 pt-6 border-t border-[#2A2019] flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#8E7D6C]">
          <p>
            © {new Date().getFullYear()} {settings.cafeName}. All rights reserved.
          </p>
          <p>Crafted in {settings.city}, {settings.state} · Prices in {settings.currency}</p>
        </div>
      </div>
    </footer>
  );
}
