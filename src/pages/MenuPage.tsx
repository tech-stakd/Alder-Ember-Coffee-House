import React, { useMemo, useState } from 'react';
import { Plus, Search, SlidersHorizontal, X } from 'lucide-react';
import type { Category, Product } from '../types/cafe.ts';
import { formatCents } from '../utils/format.ts';
import { SafeImage } from '../components/common/SafeImage.tsx';

interface MenuPageProps {
  categories: Category[];
  products: Product[];
  currency: string;
  initialCategorySlug: string;
  loading: boolean;
  onQuickAdd: (product: Product) => void;
  onCustomizeProduct: (product: Product) => void;
}

export function MenuPage({
  categories,
  products,
  currency,
  initialCategorySlug,
  loading,
  onQuickAdd,
  onCustomizeProduct,
}: MenuPageProps) {
  const [selectedCategory, setSelectedCategory] = useState(initialCategorySlug || 'all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showUnavailable, setShowUnavailable] = useState(false);

  // Sync if user navigates from a homepage category tile
  React.useEffect(() => {
    setSelectedCategory(initialCategorySlug || 'all');
  }, [initialCategorySlug]);

  const filteredProducts = useMemo(() => {
    return products.filter((item) => {
      if (!showUnavailable && !item.isAvailable) return false;
      if (selectedCategory !== 'all' && item.categorySlug !== selectedCategory) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        const text = `${item.name} ${item.description} ${item.categoryName}`.toLowerCase();
        if (!text.includes(q)) return false;
      }
      return true;
    });
  }, [products, selectedCategory, searchQuery, showUnavailable]);

  return (
    <div className="min-h-[80vh] bg-[#FAF7F2] py-14 lg:py-20">
      <div className="max-w-7xl mx-auto px-5 sm:px-8">
        {/* Menu Editorial Header */}
        <div className="max-w-2xl mb-10">
          <p className="text-sm font-medium text-[#875525] mb-2">Freshly Brewed &amp; Baked Daily</p>
          <h1 className="font-editorial text-4xl sm:text-5xl font-semibold text-[#1C1612]">
            Our Live Cafe Menu
          </h1>
          <p className="mt-3 text-base text-[#5A4B3E] leading-relaxed">
            Every espresso, cold brew, pastry, and tartine is prepared to order. Prices and
            availability sync live with our cafe kitchen.
          </p>
        </div>

        {/* Search & Filter Controls */}
        <div className="bg-white border border-[#E7DED2] rounded-xl p-4 sm:p-5 mb-10 space-y-4">
          <div className="flex flex-col sm:flex-row gap-3 sm:items-center justify-between">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-[#8B7B6B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search espresso, cold brew, croissant, cheesecake..."
                aria-label="Search menu items"
                className="w-full pl-10 pr-9 py-2.5 rounded-lg border border-[#DED3C5] bg-[#FAF7F2] text-sm text-[#1C1612] focus:outline-none focus:ring-2 focus:ring-[#A66E38]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#7A6B5D] hover:text-[#1C1612] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="flex items-center justify-between sm:justify-end gap-4 text-xs text-[#6B5D52]">
              <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={showUnavailable}
                  onChange={(e) => setShowUnavailable(e.target.checked)}
                  className="rounded border-[#C9B9A6] accent-[#A66E38]"
                />
                <span>Show sold-out items</span>
              </label>
              <span className="font-mono tabular-nums">
                {filteredProducts.length} {filteredProducts.length === 1 ? 'item' : 'items'}
              </span>
            </div>
          </div>

          {/* Interactive Category Filter Tabs */}
          <div
            role="tablist"
            aria-label="Menu categories"
            className="flex items-center gap-1.5 overflow-x-auto pb-1 pt-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={selectedCategory === 'all'}
              onClick={() => setSelectedCategory('all')}
              className={`px-3.5 py-2 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                selectedCategory === 'all'
                  ? 'bg-[#1C1612] text-[#FAF7F2]'
                  : 'bg-[#F2EBE0] text-[#5A4B3E] hover:text-[#1C1612]'
              }`}
            >
              All Menu
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                role="tab"
                aria-selected={selectedCategory === cat.slug}
                onClick={() => setSelectedCategory(cat.slug)}
                className={`px-3.5 py-2 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  selectedCategory === cat.slug
                    ? 'bg-[#1C1612] text-[#FAF7F2]'
                    : 'bg-[#F2EBE0] text-[#5A4B3E] hover:text-[#1C1612]'
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>
        </div>

        {/* Loading Skeleton */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="bg-white border border-[#E7DED2] rounded-xl overflow-hidden animate-pulse"
              >
                <div className="aspect-[4/3] bg-[#EAE1D4]" />
                <div className="p-6 space-y-3">
                  <div className="h-3 w-24 bg-[#EAE1D4] rounded" />
                  <div className="h-6 w-44 bg-[#EAE1D4] rounded" />
                  <div className="h-10 w-full bg-[#EFE7DC] rounded" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="bg-white border border-[#E7DED2] rounded-xl p-12 text-center space-y-3">
            <p className="font-editorial text-2xl font-semibold text-[#1C1612]">
              No menu items match your filter
            </p>
            <p className="text-sm text-[#6B5D52]">
              Try clearing your search phrase or selecting another menu category.
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('all');
                setSearchQuery('');
              }}
              className="mt-2 px-5 py-2.5 rounded-lg bg-[#1C1612] text-[#FAF7F2] text-sm font-medium cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
            {filteredProducts.map((product) => {
              const hasCustomizations = (product.customizationOptions || []).length > 0;
              return (
                <article
                  key={product.id}
                  className={`bg-white border border-[#E7DED2] rounded-xl overflow-hidden flex flex-col transition-transform duration-200 ${
                    product.isAvailable ? 'hover:-translate-y-0.5' : 'opacity-75'
                  }`}
                >
                  <div className="aspect-[4/3] overflow-hidden bg-[#EFE7DC]">
                    <SafeImage
                      src={product.imageUrl}
                      alt={product.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-6 flex-1 flex flex-col justify-between space-y-5">
                    <div>
                      <div className="flex items-center justify-between gap-2 text-xs text-[#6B5D52] mb-1.5">
                        <span>
                          {product.categoryName}
                          {product.calories ? ` · ${product.calories} cal` : ''}
                          {!product.isAvailable ? ' · Sold Out' : ''}
                        </span>
                        <span className="font-mono text-sm font-semibold tabular-nums text-[#1C1612]">
                          {formatCents(product.priceCents, currency)}
                        </span>
                      </div>

                      <h2 className="font-editorial text-2xl font-semibold text-[#1C1612]">
                        {product.name}
                      </h2>
                      <p className="mt-2 text-sm text-[#5A4B3E] leading-relaxed">
                        {product.description}
                      </p>

                      {hasCustomizations && (
                        <p className="mt-3 text-xs text-[#875525] flex items-center gap-1.5">
                          <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />
                          <span>
                            Customizable:{' '}
                            {product.customizationOptions.map((g) => g.label).join(', ')}
                          </span>
                        </p>
                      )}
                    </div>

                    <div className="pt-2 flex items-center gap-2.5">
                      {!product.isAvailable ? (
                        <button
                          type="button"
                          disabled
                          className="w-full py-2.5 px-4 rounded-lg bg-[#EAE1D4] text-[#7A6B5D] text-sm font-medium cursor-not-allowed"
                        >
                          Currently Unavailable
                        </button>
                      ) : hasCustomizations ? (
                        <>
                          <button
                            type="button"
                            onClick={() => onCustomizeProduct(product)}
                            className="flex-1 py-2.5 px-4 rounded-lg bg-[#1C1612] text-[#FAF7F2] text-sm font-medium hover:bg-[#34251C] transition-colors cursor-pointer whitespace-nowrap"
                          >
                            Customize &amp; Add
                          </button>
                          <button
                            type="button"
                            onClick={() => onQuickAdd(product)}
                            aria-label={`Quick add ${product.name}`}
                            className="px-3.5 py-2.5 rounded-lg border border-[#D8CBB9] text-[#1C1612] hover:bg-[#F2EBE0] transition-colors cursor-pointer"
                            title="Quick add with default options"
                          >
                            <Plus className="w-4 h-4" />
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onQuickAdd(product)}
                          className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-[#1C1612] text-[#FAF7F2] text-sm font-medium hover:bg-[#34251C] transition-colors cursor-pointer"
                        >
                          <Plus className="w-4 h-4" />
                          <span>Add to Cart</span>
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
