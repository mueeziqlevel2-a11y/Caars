import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X } from 'lucide-react';
import { GALLERY_ITEMS, type GalleryItem } from '../../data/cars';

export function GallerySection() {
  const [selected, setSelected] = useState<GalleryItem | null>(null);

  return (
    <section
      id="gallery"
      className="relative w-full bg-[#0A0A0C] py-24 px-6 md:px-14 border-t border-white/[0.06]"
    >
      <div className="max-w-[1440px] mx-auto">
        <div className="mb-12">
          <p className="font-mono-tech text-[11px] tracking-[0.22em] uppercase text-[#1C69D4] mb-2">
            07. Gallery
          </p>
          <h2 className="font-display text-3xl md:text-5xl font-bold tracking-tight text-white">
            Precision from every angle.
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
          {GALLERY_ITEMS.map((item) => {
            const colSpan = item.span === 'wide' ? 'md:col-span-7' : 'md:col-span-5';
            return (
              <button
                key={item.id}
                onClick={() => setSelected(item)}
                data-cursor="EXPLORE"
                className={`${colSpan} group relative h-72 md:h-96 overflow-hidden border border-white/10 bg-[#121419] text-left focus:outline-none`}
              >
                {/* Base crisp photograph */}
                <img
                  src={item.image}
                  alt={item.title}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                />
                {/* Subtle RGB-shift chromatic hover overlay */}
                <img
                  src={item.image}
                  alt=""
                  aria-hidden="true"
                  referrerPolicy="no-referrer"
                  className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-0 mix-blend-screen transition-all duration-500 group-hover:opacity-25 group-hover:translate-x-1.5"
                  style={{ filter: 'hue-rotate(190deg) saturate(1.8)' }}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />

                <div className="absolute bottom-5 left-6 right-6 flex items-end justify-between gap-4">
                  <div>
                    <div className="font-mono-tech text-[10px] tracking-[0.16em] uppercase text-[#1C69D4]">
                      {item.spec}
                    </div>
                    <h3 className="font-display text-xl md:text-2xl font-bold text-white mt-0.5">
                      {item.title}
                    </h3>
                  </div>
                  <span className="font-mono-tech text-[10px] uppercase tracking-[0.16em] text-white/70 opacity-0 group-hover:opacity-100 transition-opacity">
                    Open +
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Lightbox Modal */}
      <AnimatePresence>
        {selected && (
          <motion.div
            key="lightbox"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelected(null)}
            className="fixed inset-0 z-[90] flex items-center justify-center bg-black/92 p-4 md:p-10"
            role="dialog"
            aria-modal="true"
            aria-label={selected.title}
          >
            <motion.div
              initial={{ scale: 0.94, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-5xl border border-white/15 bg-[#0C0D11] overflow-hidden"
            >
              <button
                onClick={() => setSelected(null)}
                aria-label="Close gallery lightbox"
                className="absolute top-4 right-4 z-10 h-10 w-10 flex items-center justify-center bg-black/75 border border-white/20 text-white hover:border-[#1C69D4]"
              >
                <X className="w-5 h-5" />
              </button>
              <img
                src={selected.image}
                alt={selected.title}
                referrerPolicy="no-referrer"
                className="w-full max-h-[70vh] object-cover"
              />
              <div className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="font-mono-tech text-[11px] uppercase tracking-[0.16em] text-[#1C69D4]">
                    {selected.spec}
                  </div>
                  <h3 className="font-display text-2xl font-bold text-white mt-0.5">
                    {selected.title}
                  </h3>
                  <p className="mt-1.5 text-sm text-white/70 max-w-2xl">
                    {selected.caption}
                  </p>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
