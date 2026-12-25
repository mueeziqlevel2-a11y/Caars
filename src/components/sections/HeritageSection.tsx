import { useRef } from 'react';
import { motion } from 'framer-motion';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { HERITAGE_ITEMS } from '../../data/cars';

export function HeritageSection() {
  const scrollRef = useRef<HTMLDivElement | null>(null);

  const nudge = (dir: number) => {
    scrollRef.current?.scrollBy({ left: dir * 420, behavior: 'smooth' });
  };

  return (
    <section
      id="heritage"
      className="relative w-full bg-[#0A0A0C] py-24 border-t border-white/[0.06] overflow-hidden"
    >
      <div className="px-6 md:px-14 max-w-[1440px] mx-auto flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
        <div>
          <p className="font-mono-tech text-[11px] tracking-[0.22em] uppercase text-[#1C69D4] mb-2">
            05. Bloodline · 1986–2024
          </p>
          <h2 className="font-display text-3xl md:text-5xl font-bold tracking-tight text-white">
            Four decades of motorsport DNA.
          </h2>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => nudge(-1)}
            aria-label="Scroll heritage timeline left"
            className="h-11 w-11 flex items-center justify-center border border-white/15 text-white hover:border-[#1C69D4] transition-colors"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            onClick={() => nudge(1)}
            aria-label="Scroll heritage timeline right"
            className="h-11 w-11 flex items-center justify-center border border-white/15 text-white hover:border-[#1C69D4] transition-colors"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Horizontal Scrolling Heritage Rail */}
      <div
        ref={scrollRef}
        className="flex gap-6 overflow-x-auto no-scrollbar px-6 md:px-14 pb-6 snap-x snap-mandatory"
      >
        {HERITAGE_ITEMS.map((item, idx) => (
          <motion.article
            key={item.chassis}
            initial={{ opacity: 0, clipPath: 'inset(0 12% 0 0)' }}
            whileInView={{ opacity: 1, clipPath: 'inset(0 0% 0 0)' }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.65, delay: idx * 0.06, ease: [0.16, 1, 0.3, 1] }}
            className="snap-start shrink-0 w-[84vw] sm:w-[400px] border border-white/10 bg-[#101217] flex flex-col overflow-hidden"
          >
            {/* Visual Plate */}
            <div className="relative h-56 w-full bg-[#151821] overflow-hidden">
              {item.image ? (
                <img
                  src={item.image}
                  alt={`${item.year} BMW ${item.chassis}`}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover hover:scale-105 transition-transform duration-700"
                />
              ) : (
                <div
                  className="h-full w-full flex flex-col justify-between p-6"
                  style={{
                    background: `radial-gradient(circle at 80% 20%, ${item.accentHex}38 0%, #0F1116 70%)`,
                  }}
                >
                  <span className="font-mono-tech text-[10px] tracking-[0.2em] uppercase text-white/50">
                    Archival Specification
                  </span>
                  <div className="font-display text-4xl font-extrabold tracking-tight text-white/90">
                    {item.chassis}
                  </div>
                </div>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-[#101217] via-transparent to-transparent" />
              <div className="absolute bottom-3 left-5 font-mono-tech text-2xl font-bold text-white">
                {item.year}
              </div>
            </div>

            <div className="p-6 flex flex-col flex-1 justify-between">
              <div>
                <div className="font-mono-tech text-[11px] uppercase tracking-[0.14em] text-[#1C69D4]">
                  {item.chassis} · {item.engine}
                </div>
                <h3 className="mt-1.5 font-display text-xl font-bold text-white">
                  {item.name}
                </h3>
                <p className="mt-2.5 text-sm text-white/65 leading-relaxed">
                  {item.highlight}
                </p>
              </div>

              <div className="mt-6 pt-4 border-t border-white/10 flex items-center justify-between font-mono-tech text-xs">
                <span className="text-white font-semibold">{item.power}</span>
                <span className="text-white/55">{item.weight}</span>
              </div>
            </div>
          </motion.article>
        ))}
      </div>
    </section>
  );
}
