import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { CAR_VARIANTS, type CarVariantConfig } from '../../data/cars';
import { CarSelector3D } from '../three/CarSelector3D';
import { MagneticButton } from '../ui/MagneticButton';
import { motion, AnimatePresence } from 'framer-motion';

interface CarSelectorSectionProps {
  activeIndex: number;
  onSelectIndex: (idx: number) => void;
  onExploreAnatomy: (variant: CarVariantConfig) => void;
  onDragCursorChange: (label: string | null) => void;
}

export function CarSelectorSection({
  activeIndex,
  onSelectIndex,
  onExploreAnatomy,
  onDragCursorChange,
}: CarSelectorSectionProps) {
  const [dragging, setDragging] = useState(false);
  const active = CAR_VARIANTS[activeIndex];

  const handlePrev = () => {
    onSelectIndex((activeIndex - 1 + CAR_VARIANTS.length) % CAR_VARIANTS.length);
  };
  const handleNext = () => {
    onSelectIndex((activeIndex + 1) % CAR_VARIANTS.length);
  };

  return (
    <section
      id="lineup"
      className="relative w-full min-h-[100svh] md:min-h-screen bg-[#0A0A0C] flex flex-col justify-between py-14 md:py-24 overflow-hidden"
    >
      {/* Dynamic subtle model tint glow behind carousel */}
      <div
        className="pointer-events-none absolute inset-0 transition-colors duration-700"
        style={{
          background: `radial-gradient(circle at 50% 45%, ${active.tintHex}55 0%, rgba(10,10,12,0.96) 65%)`,
        }}
      />

      {/* Section Header */}
      <div className="relative z-10 px-4 sm:px-6 md:px-14 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="font-mono-tech text-[11px] tracking-[0.22em] uppercase text-[#1C69D4] mb-2">
            01. The M4 Lineup · Drag to Rotate
          </p>
          <h2 className="font-display text-3xl md:text-5xl font-bold tracking-tight text-white">
            Five expressions of the G82/G83 chassis.
          </h2>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handlePrev}
            aria-label="Previous M4 model"
            className="h-11 w-11 flex items-center justify-center border border-white/15 bg-black/50 text-white hover:border-[#1C69D4] transition-colors"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            onClick={handleNext}
            aria-label="Next M4 model"
            className="h-11 w-11 flex items-center justify-center border border-white/15 bg-black/50 text-white hover:border-[#1C69D4] transition-colors"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Full-Width 3D Carousel Turntable */}
      <div
        className="relative z-10 w-full h-[42svh] sm:h-[52vh] min-h-[290px] sm:min-h-[380px] max-h-[580px] my-3 md:my-4"
        data-cursor={dragging ? '◀ DRAG ▶' : 'DRAG'}
        onMouseEnter={() => onDragCursorChange('◀ DRAG ▶')}
        onMouseLeave={() => {
          onDragCursorChange(null);
          setDragging(false);
        }}
      >
        <CarSelector3D
          activeIndex={activeIndex}
          onSelectIndex={onSelectIndex}
          onDragStateChange={(d) => {
            setDragging(d);
            onDragCursorChange(d ? '◀ DRAG ▶' : 'DRAG');
          }}
        />
      </div>

      {/* Active Variant Details & Thumbnail Strip */}
      <div className="relative z-10 px-4 sm:px-6 md:px-14">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 md:gap-8 pb-6 md:pb-8 border-b border-white/10">
          <AnimatePresence mode="wait">
            <motion.div
              key={active.id}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
              className="max-w-xl"
            >
              <div className="flex items-center gap-3 font-mono-tech text-xs text-white/60 mb-2">
                <span>{active.code}</span>
                <span>·</span>
                <span>{active.year}</span>
                <span>·</span>
                <span>{active.drivetrain}</span>
              </div>
              <h3 className="font-display text-3xl md:text-5xl font-bold tracking-tight text-white">
                {active.name}
              </h3>
              <p className="mt-3 text-sm md:text-base text-white/70 leading-relaxed">
                {active.tagline}
              </p>
            </motion.div>
          </AnimatePresence>

          {/* Animated key specs + Anatomy CTA */}
          <div className="flex flex-col sm:flex-row sm:items-end gap-8">
            <div className="grid grid-cols-3 gap-6 font-mono-tech">
              <div>
                <div className="text-xl md:text-2xl font-semibold text-white">{active.powerPs} PS</div>
                <div className="text-[11px] text-white/50">Output</div>
              </div>
              <div>
                <div className="text-xl md:text-2xl font-semibold text-white">{active.zeroToHundred}</div>
                <div className="text-[11px] text-white/50">0–100 km/h</div>
              </div>
              <div>
                <div className="text-xl md:text-2xl font-semibold text-white">{active.weightKg} kg</div>
                <div className="text-[11px] text-white/50">DIN Weight</div>
              </div>
            </div>

            <MagneticButton
              onClick={() => onExploreAnatomy(active)}
              cursorLabel="EXPLORE"
              className="w-full sm:w-auto min-h-[44px] px-7 py-3.5 bg-[#1C69D4] hover:bg-[#0653B6] text-white text-xs font-bold tracking-[0.1em] uppercase transition-colors whitespace-nowrap shrink-0"
            >
              Explore Anatomy
            </MagneticButton>
          </div>
        </div>

        {/* Bottom Model Strip with M Tricolor Progress Indicator */}
        <div className="flex overflow-x-auto no-scrollbar md:grid md:grid-cols-5 gap-2.5 md:gap-3 pt-5 md:pt-6 pb-2 snap-x">
          {CAR_VARIANTS.map((variant, idx) => {
            const isActive = idx === activeIndex;
            return (
              <button
                key={variant.id}
                onClick={() => onSelectIndex(idx)}
                className={`group shrink-0 w-[148px] sm:w-[170px] md:w-auto snap-start min-h-[52px] text-left py-3 px-3 transition-colors border-t-2 ${
                  isActive
                    ? 'border-[#1C69D4] bg-white/[0.06] text-white'
                    : 'border-white/10 text-white/55 hover:text-white hover:bg-white/[0.03]'
                }`}
              >
                <div className="font-mono-tech text-[10px] tracking-[0.14em] opacity-70">
                  {String(idx + 1).padStart(2, '0')} · {variant.code}
                </div>
                <div className="mt-1 text-xs font-semibold truncate">
                  {variant.shortName}
                </div>
                {isActive && (
                  <div className="mt-2 h-[2px] w-full m-tricolor-bar" />
                )}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
