import React from 'react';
import { ArrowDown, ArrowRight } from 'lucide-react';
import { motion } from 'motion/react';
import { CoffeeBrewScene } from '../three/CoffeeBrewScene.tsx';
import { SafeImage } from '../common/SafeImage.tsx';

interface HeroSectionProps {
  tagline: string;
  cityState: string;
  onExploreMenu: () => void;
  onOrderOnline: () => void;
}

export function HeroSection({
  tagline,
  cityState,
  onExploreMenu,
  onOrderOnline,
}: HeroSectionProps) {
  return (
    <section className="relative min-h-[calc(100vh-4rem)] flex items-center overflow-hidden bg-[#17110D] text-[#FAF7F2]">
      {/* Sunlit Cafe Editorial Photography Backdrop with Measured Contrast Scrim */}
      <div className="absolute inset-0 pointer-events-none">
        <SafeImage
          src="/src/assets/images/hero_cafe_bar_1796655715947.jpg"
          alt="Alder & Ember sunlit walnut espresso bar"
          priority
          className="w-full h-full object-cover opacity-42"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#140E0A]/92 via-[#18110C]/78 to-[#18110C]/48" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#140E0A]/85 via-transparent to-[#140E0A]/40" />
      </div>

      <div className="relative z-10 max-w-7xl mx-auto w-full px-5 sm:px-8 py-14 lg:py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
          {/* Editorial Copy Column */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-6 space-y-6"
          >
            <p className="text-sm tracking-wide text-[#DFB88A] font-medium">
              Small-Batch Roastery &amp; Bakery · {cityState}
            </p>

            <h1 className="font-editorial text-[clamp(2.75rem,5.2vw,4.75rem)] font-semibold leading-[1.04] tracking-tight text-[#FAF7F2]">
              {tagline || 'Your Daily Ritual, Perfectly Brewed.'}
            </h1>

            <p className="text-base sm:text-lg text-[#DDD2C5] leading-relaxed max-w-xl">
              Discover handcrafted coffee, freshly baked treats, and unforgettable moments at
              your neighborhood cafe. Roasted in small batches each morning and brewed to order.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <button
                type="button"
                onClick={onOrderOnline}
                className="inline-flex items-center gap-2.5 px-7 py-3.5 rounded-lg bg-[#A66E38] text-[#FAF7F2] text-sm font-semibold hover:bg-[#BE8044] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DFB88A]"
              >
                <span>Order Online</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={onExploreMenu}
                className="inline-flex items-center gap-2 px-7 py-3.5 rounded-lg border border-[#F5EBDC]/35 bg-[#1C1612]/60 text-[#FAF7F2] text-sm font-medium hover:bg-[#FAF7F2]/12 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DFB88A]"
              >
                Explore Our Menu
              </button>
            </div>

            <div className="pt-6 border-t border-[#FAF7F2]/12 flex flex-wrap items-center gap-x-8 gap-y-2 text-xs sm:text-sm text-[#CBBBA9]">
              <span>Single-Origin Espresso</span>
              <span aria-hidden="true">·</span>
              <span>72-Hour Laminated Pastries</span>
              <span aria-hidden="true">·</span>
              <span>Pickup &amp; Dine-In Ordering</span>
            </div>
          </motion.div>

          {/* Realistic Live 3D Ceramic Coffee Cup */}
          <div className="lg:col-span-6 h-[380px] sm:h-[460px] lg:h-[540px] relative">
            <CoffeeBrewScene progress={0.85} ambient />
          </div>
        </div>

        {/* Scroll Cue to the 3D Scroll Ritual */}
        <div className="hidden lg:flex items-center justify-center pt-6">
          <a
            href="#brew-ritual"
            className="inline-flex items-center gap-2 text-xs tracking-wide text-[#CBBBA9] hover:text-[#FAF7F2] transition-colors"
          >
            <span>Scroll to experience the pour</span>
            <ArrowDown className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>
    </section>
  );
}
