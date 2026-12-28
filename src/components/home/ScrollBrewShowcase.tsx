import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { CoffeeBrewScene } from '../three/CoffeeBrewScene.tsx';

interface ScrollBrewShowcaseProps {
  onOrderFeatured: () => void;
}

const RITUAL_STAGES = [
  {
    id: 0,
    target: 0.06,
    number: '01',
    title: 'Warmed Handmade Stoneware',
    description:
      'Every drink begins in a wheel-thrown ceramic cup pre-warmed on our espresso bar to preserve delicate aromatics from the very first sip.',
  },
  {
    id: 1,
    target: 0.28,
    number: '02',
    title: 'Precision Espresso Extraction',
    description:
      '19 grams of our small-batch Alder Blend, pulled at 9 bars of pressure into a syrupy amber stream rich with hazelnut and dark cacao.',
  },
  {
    id: 2,
    target: 0.48,
    number: '03',
    title: 'Rising Depth & Crema',
    description:
      'As the liquid rises through the vessel, golden tiger-striped crema forms an aromatic seal that locks in bright citrus sweetness.',
  },
  {
    id: 3,
    target: 0.65,
    number: '04',
    title: 'Fragrant Rising Steam',
    description:
      'Steamed organic milk heated to 145°F releases gentle plumes of toasted almond and warm caramel across the walnut counter.',
  },
  {
    id: 4,
    target: 0.84,
    number: '05',
    title: 'Hand-Poured Barista Rosetta',
    description:
      'Velvety microfoam folds through the espresso crema, blooming into a crisp rosetta finish with satin texture down to the bottom.',
  },
  {
    id: 5,
    target: 0.98,
    number: '06',
    title: 'Served Fresh to Your Table',
    description:
      'Ready for pickup at our Crosby Street bar or brought warm to your table. Continue below to explore our daily best sellers.',
  },
];

export function ScrollBrewShowcase({ onOrderFeatured }: ScrollBrewShowcaseProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const [scrollProgress, setScrollProgress] = useState(0.06);
  const [manualOverride, setManualOverride] = useState<number | null>(null);

  useEffect(() => {
    const onScroll = () => {
      const el = sectionRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const scrollable = Math.max(1, el.offsetHeight - window.innerHeight);
      const raw = -rect.top / scrollable;
      const clamped = Math.min(1, Math.max(0, raw));
      setManualOverride(null);
      setScrollProgress(clamped);
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const activeProgress = manualOverride !== null ? manualOverride : scrollProgress;
  const activeStageIndex = Math.min(
    RITUAL_STAGES.length - 1,
    Math.floor(activeProgress * RITUAL_STAGES.length)
  );
  const currentStage = RITUAL_STAGES[activeStageIndex];

  const handleStageSelect = (stageTarget: number) => {
    setManualOverride(stageTarget);
    const el = sectionRef.current;
    if (!el) return;
    const scrollable = Math.max(1, el.offsetHeight - window.innerHeight);
    const sectionTop = el.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({
      top: sectionTop + stageTarget * scrollable,
      behavior: 'smooth',
    });
  };

  return (
    <section
      id="brew-ritual"
      ref={sectionRef}
      className="relative bg-[#1F1712] text-[#FAF7F2] lg:min-h-[300vh]"
    >
      <div className="lg:sticky lg:top-16 lg:h-[calc(100vh-4rem)] flex flex-col justify-between py-12 lg:py-10 px-5 sm:px-8 max-w-7xl mx-auto">
        {/* Top Row: Editorial Context */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#FAF7F2]/12 pb-5">
          <div>
            <p className="text-xs tracking-wide text-[#DFB88A] font-medium mb-1">
              Craft in Motion · Scroll-Driven Pour Study
            </p>
            <h2 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#FAF7F2]">
              From Empty Ceramic to Morning Rosetta
            </h2>
          </div>
          <div className="font-mono text-xs tabular-nums text-[#C9B9A6] whitespace-nowrap shrink-0">
            Stage {currentStage.number} / 06 · {Math.round(activeProgress * 100)}%
          </div>
        </div>

        {/* Center Unobstructed 3D Viewport + Synchronized Narrative */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center flex-1 py-4">
          <div className="lg:col-span-7 h-[340px] sm:h-[420px] lg:h-[500px] relative">
            <CoffeeBrewScene progress={activeProgress} />
          </div>

          <div className="lg:col-span-5 space-y-6">
            <div className="space-y-3">
              <div className="font-mono text-sm text-[#DFB88A] tabular-nums">
                {currentStage.number}.
              </div>
              <h3 className="font-editorial text-3xl sm:text-4xl font-semibold leading-tight text-[#FAF7F2]">
                {currentStage.title}
              </h3>
              <p className="text-base text-[#D6C9BA] leading-relaxed">
                {currentStage.description}
              </p>
            </div>

            {/* Clean Progress Hairline */}
            <div className="w-full h-1 bg-[#FAF7F2]/12 rounded-full overflow-hidden">
              <div
                className="h-full bg-[#C68649] transition-transform duration-150 origin-left"
                style={{ transform: `scaleX(${Math.max(0.04, activeProgress)})` }}
              />
            </div>

            {activeStageIndex >= 4 && (
              <div className="pt-2">
                <button
                  type="button"
                  onClick={onOrderFeatured}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#FAF7F2] text-[#1C1612] text-sm font-semibold hover:bg-[#EDE3D6] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>Taste Our Featured Menu</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Bottom Interactive Stage Selector Rail (Unobstructed 3D Canvas) */}
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 pt-4 border-t border-[#FAF7F2]/12">
          {RITUAL_STAGES.map((stage, idx) => {
            const isActive = idx === activeStageIndex;
            return (
              <button
                key={stage.id}
                type="button"
                onClick={() => handleStageSelect(stage.target)}
                className={`text-left px-3 py-2.5 rounded-lg transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-[#FAF7F2]/12 text-[#FAF7F2]'
                    : 'text-[#A89888] hover:text-[#FAF7F2] hover:bg-[#FAF7F2]/5'
                }`}
              >
                <div className="font-mono text-[11px] tabular-nums text-[#DFB88A]">
                  {stage.number}
                </div>
                <div className="text-xs font-medium truncate mt-0.5">{stage.title}</div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
