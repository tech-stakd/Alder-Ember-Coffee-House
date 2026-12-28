import React from 'react';
import { ArrowRight, Plus, Star } from 'lucide-react';
import type { CafeSettings, Category, Product, Review } from '../types/cafe.ts';
import { formatCents } from '../utils/format.ts';
import { SafeImage } from '../components/common/SafeImage.tsx';
import { HeroSection } from '../components/home/HeroSection.tsx';
import { ScrollBrewShowcase } from '../components/home/ScrollBrewShowcase.tsx';
import { CafeMapSection } from '../components/home/CafeMapSection.tsx';

interface HomePageProps {
  settings: CafeSettings;
  categories: Category[];
  featuredProducts: Product[];
  reviews: Review[];
  mapsQuotaExceeded: boolean;
  onExploreMenu: (categorySlug?: string) => void;
  onQuickAdd: (product: Product) => void;
  onCustomizeProduct: (product: Product) => void;
}

const EXPERIENCE_GALLERY = [
  {
    src: '/src/assets/images/gallery_cafe_interior_1796655712998.jpg',
    caption: 'Sunlit White Oak Dining Room',
    detail: 'Morning light across saddle-leather banquettes and communal tables.',
    span: 'lg:col-span-7',
  },
  {
    src: '/src/assets/images/story_roastery_craft_1796655706051.jpg',
    caption: 'Barista Pour Craft',
    detail: 'Precision microfoam folded over freshly extracted single-origin shots.',
    span: 'lg:col-span-5',
  },
  {
    src: '/src/assets/images/product_cold_brew_1796655709564.jpg',
    caption: '18-Hour Slow Cold Brew',
    detail: 'Steeped overnight for low acidity and rich dark-chocolate clarity.',
    span: 'lg:col-span-4',
  },
  {
    src: '/src/assets/images/product_artisan_bakery_1796655708531.jpg',
    caption: '5 AM Deck-Oven Bakery',
    detail: 'Laminated Valrhona chocolate croissants, wild blueberry muffins, and cheesecake.',
    span: 'lg:col-span-4',
  },
  {
    src: '/src/assets/images/hero_cafe_bar_1796655715947.jpg',
    caption: 'The Walnut Espresso Bar',
    detail: 'Stoneware ceramics, brass accents, and warm neighborhood hospitality.',
    span: 'lg:col-span-4',
  },
];

export function HomePage({
  settings,
  categories,
  featuredProducts,
  reviews,
  mapsQuotaExceeded,
  onExploreMenu,
  onQuickAdd,
  onCustomizeProduct,
}: HomePageProps) {
  const currency = settings.currency || 'USD';
  const cityState = `${settings.city}, ${settings.state}`;

  return (
    <div>
      {/* 1. Full-Screen Cinematic Hero + Live 3D Cup */}
      <HeroSection
        tagline={settings.tagline}
        cityState={cityState}
        onExploreMenu={() => onExploreMenu('all')}
        onOrderOnline={() => onExploreMenu('all')}
      />

      {/* 2. Scroll-Driven 3D Coffee Pouring & Latte Art Ritual */}
      <ScrollBrewShowcase
        onOrderFeatured={() => {
          document.getElementById('best-sellers')?.scrollIntoView({ behavior: 'smooth' });
        }}
      />

      {/* 3. Best Sellers (Live Featured Products from PostgreSQL) */}
      <section id="best-sellers" className="py-20 lg:py-28 bg-[#FAF7F2]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
            <div className="max-w-xl">
              <p className="text-sm font-medium text-[#875525] mb-2">House Favorites</p>
              <h2 className="font-editorial text-4xl sm:text-5xl font-semibold text-[#1C1612]">
                Best Sellers From the Bar
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onExploreMenu('all')}
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#1C1612] hover:text-[#875525] transition-colors cursor-pointer self-start md:self-auto"
            >
              <span>View Full Menu</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
            {featuredProducts.map((product) => {
              const hasCustomizations = (product.customizationOptions || []).length > 0;
              return (
                <article
                  key={product.id}
                  className="group bg-white border border-[#E7DED2] rounded-xl overflow-hidden flex flex-col transition-transform duration-200 hover:-translate-y-0.5"
                >
                  <div className="aspect-[4/3] overflow-hidden bg-[#EFE7DC]">
                    <SafeImage
                      src={product.imageUrl}
                      alt={product.name}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                  </div>
                  <div className="p-6 flex-1 flex flex-col justify-between space-y-5">
                    <div>
                      <div className="flex items-center justify-between gap-3 text-xs text-[#6B5D52] mb-1.5">
                        <span>{product.categoryName}</span>
                        <span className="font-mono text-sm font-semibold tabular-nums text-[#1C1612]">
                          {formatCents(product.priceCents, currency)}
                        </span>
                      </div>
                      <h3 className="font-editorial text-2xl font-semibold text-[#1C1612]">
                        {product.name}
                      </h3>
                      <p className="mt-2 text-sm text-[#5A4B3E] leading-relaxed line-clamp-2">
                        {product.description}
                      </p>
                    </div>

                    <div className="flex items-center gap-2.5 pt-2">
                      <button
                        type="button"
                        onClick={() =>
                          hasCustomizations ? onCustomizeProduct(product) : onQuickAdd(product)
                        }
                        className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-[#1C1612] text-[#FAF7F2] text-sm font-medium hover:bg-[#34251C] transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <Plus className="w-4 h-4" />
                        <span>{hasCustomizations ? 'Customize & Add' : 'Add to Cart'}</span>
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. Our Story */}
      <section id="our-story" className="py-20 lg:py-28 bg-[#F2EBE0] border-y border-[#E5DCD0]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-stretch">
            <div className="lg:col-span-6 rounded-xl overflow-hidden border border-[#DFD3C3] bg-[#E8DFD3]">
              <SafeImage
                src="/src/assets/images/story_roastery_craft_1796655706051.jpg"
                alt="Barista pouring latte art at Alder & Ember"
                className="w-full h-full min-h-[360px] object-cover"
              />
            </div>

            <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
              <p className="text-sm font-medium text-[#875525]">Our Story</p>
              <h2 className="font-editorial text-4xl sm:text-5xl font-semibold leading-[1.08] text-[#1C1612]">
                Rooted in Craft, Warmth, and Unhurried Mornings.
              </h2>
              <p className="text-base text-[#4D3F34] leading-relaxed">
                Founded on Crosby Street in {settings.city}, {settings.cafeName} was built around a
                simple American cafe ideal: coffee should feel both elevated and deeply welcoming.
                We partner directly with family-run highland farms in Colombia, Ethiopia, and
                Guatemala, roasting in small batches every week to highlight natural sweetness rather
                than bitter char.
              </p>
              <p className="text-base text-[#4D3F34] leading-relaxed">
                Behind the walnut counter, our pastry kitchen begins laminating cultured butter
                croissants before dawn. Whether you linger for an hour with a single-origin
                pour-over or order ahead online for a quick counter pickup, every cup is dialed in
                to the gram.
              </p>

              <div className="grid grid-cols-3 gap-6 pt-6 border-t border-[#DCD0C0]">
                <div>
                  <div className="font-editorial text-3xl font-semibold text-[#1C1612] tabular-nums">
                    18 hrs
                  </div>
                  <div className="text-xs text-[#6B5D52] mt-1">Cold Brew Steep</div>
                </div>
                <div>
                  <div className="font-editorial text-3xl font-semibold text-[#1C1612] tabular-nums">
                    72 hrs
                  </div>
                  <div className="text-xs text-[#6B5D52] mt-1">Croissant Ferment</div>
                </div>
                <div>
                  <div className="font-editorial text-3xl font-semibold text-[#1C1612] tabular-nums">
                    100%
                  </div>
                  <div className="text-xs text-[#6B5D52] mt-1">Direct-Trade Beans</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Explore Our Menu (8 Categories) */}
      <section id="explore-categories" className="py-20 lg:py-28 bg-[#FAF7F2]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <div className="max-w-2xl mb-12">
            <p className="text-sm font-medium text-[#875525] mb-2">Explore Our Menu</p>
            <h2 className="font-editorial text-4xl sm:text-5xl font-semibold text-[#1C1612]">
              Eight Chapters of Daily Craft
            </h2>
            <p className="mt-3 text-base text-[#5A4B3E]">
              Select any category below to filter our live menu, customize your preparation, and
              order online.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => onExploreMenu(cat.slug)}
                className="group text-left bg-white border border-[#E7DED2] rounded-xl overflow-hidden flex flex-col hover:border-[#A66E38] transition-colors cursor-pointer"
              >
                <div className="aspect-[16/10] overflow-hidden bg-[#EFE7DC]">
                  <SafeImage
                    src={cat.imageUrl}
                    alt={cat.name}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                </div>
                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <h3 className="font-editorial text-2xl font-semibold text-[#1C1612] group-hover:text-[#875525] transition-colors">
                      {cat.name}
                    </h3>
                    <p className="mt-1.5 text-xs text-[#5A4B3E] leading-relaxed line-clamp-2">
                      {cat.description}
                    </p>
                  </div>
                  <div className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#875525]">
                    <span>Browse Category</span>
                    <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* 6. Experience Our Cafe (Editorial Gallery) */}
      <section id="gallery" className="py-20 lg:py-28 bg-[#1C1612] text-[#FAF7F2]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <div className="max-w-2xl mb-12">
            <p className="text-sm font-medium text-[#DFB88A] mb-2">Experience Our Cafe</p>
            <h2 className="font-editorial text-4xl sm:text-5xl font-semibold text-[#FAF7F2]">
              Warm Wood, Stoneware &amp; Sunlight
            </h2>
            <p className="mt-3 text-base text-[#CFC2B2]">
              A look inside our morning prep, espresso bar service, and neighborhood dining space.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {EXPERIENCE_GALLERY.map((item) => (
              <figure
                key={item.caption}
                className={`${item.span} group relative rounded-xl overflow-hidden bg-[#2A2019] border border-[#FAF7F2]/10`}
              >
                <div className="aspect-[16/10] w-full overflow-hidden">
                  <SafeImage
                    src={item.src}
                    alt={item.caption}
                    className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                  />
                </div>
                <figcaption className="p-5 bg-[#231B15]">
                  <p className="font-editorial text-xl font-semibold text-[#FAF7F2]">
                    {item.caption}
                  </p>
                  <p className="text-xs text-[#C6B6A4] mt-1">{item.detail}</p>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      {/* 7. Sample Customer Testimonials (Clearly Labeled as Demonstration Sample) */}
      <section id="testimonials" className="py-20 lg:py-28 bg-[#FAF7F2]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12">
            <div className="max-w-2xl">
              <p className="text-sm font-medium text-[#875525] mb-2">
                Guest Voices · Sample Testimonials (Demonstration Content)
              </p>
              <h2 className="font-editorial text-4xl sm:text-5xl font-semibold text-[#1C1612]">
                What Neighborhood Regulars Say
              </h2>
            </div>
            <p className="text-xs text-[#6B5D52] max-w-xs">
              Note: The testimonials below are clearly labeled sample entries illustrating how
              verified guest reviews appear on your live cafe storefront.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
            {reviews.map((review) => (
              <blockquote
                key={review.id}
                className="bg-white border border-[#E7DED2] rounded-xl p-7 flex flex-col justify-between space-y-6"
              >
                <div className="space-y-4">
                  <div className="flex items-center gap-1 text-[#A66E38]" aria-label={`${review.rating} out of 5 stars`}>
                    {Array.from({ length: review.rating }).map((_, idx) => (
                      <Star key={idx} className="w-4 h-4 fill-current" />
                    ))}
                  </div>
                  <p className="text-sm sm:text-base text-[#3A2E25] leading-relaxed">
                    “{review.comment}”
                  </p>
                </div>

                <footer className="pt-4 border-t border-[#EFE6DA]">
                  <div className="text-sm font-semibold text-[#1C1612]">{review.authorName}</div>
                  <div className="text-xs text-[#6B5D52] mt-0.5">{review.authorRole}</div>
                </footer>
              </blockquote>
            ))}
          </div>
        </div>
      </section>

      {/* 8. Location, Contact & Interactive Google Maps */}
      <CafeMapSection settings={settings} mapsQuotaExceeded={mapsQuotaExceeded} />
    </div>
  );
}
