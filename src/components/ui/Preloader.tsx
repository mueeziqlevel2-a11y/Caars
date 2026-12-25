import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface PreloaderProps {
  ready: boolean;
  onComplete: () => void;
}

export function Preloader({ ready, onComplete }: PreloaderProps) {
  const [progress, setProgress] = useState(0);
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    const start = performance.now();
    const minDuration = 1750;
    let raf = 0;

    const tick = (now: number) => {
      const elapsed = now - start;
      const baseRatio = Math.min(1, elapsed / minDuration);
      const target = ready ? baseRatio : Math.min(0.88, baseRatio);
      setProgress(Math.round(target * 100));

      if (target >= 1 && ready) {
        window.setTimeout(() => {
          setExiting(true);
          window.setTimeout(onComplete, 720);
        }, 320);
        return;
      }
      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [ready, onComplete]);

  const creditChars = 'Made by Mueez Ahmed'.split('');

  return (
    <AnimatePresence>
      {!exiting && (
        <motion.div
          key="preloader"
          initial={{ clipPath: 'inset(0% 0% 0% 0%)' }}
          exit={{ clipPath: 'inset(0% 0% 100% 0%)' }}
          transition={{ duration: 0.72, ease: [0.76, 0, 0.24, 1] }}
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#070709] text-white select-none"
          aria-live="polite"
          aria-label="Loading BMW M4 Competition showcase"
        >
          {/* Animated SVG BMW Roundel & M Stripes */}
          <div className="relative mb-10 flex flex-col items-center">
            <svg
              viewBox="0 0 120 120"
              className="w-24 h-24 md:w-28 md:h-28"
              fill="none"
            >
              <motion.circle
                cx="60"
                cy="60"
                r="52"
                stroke="#FFFFFF"
                strokeWidth="1.5"
                initial={{ pathLength: 0, opacity: 0.2 }}
                animate={{ pathLength: 1, opacity: 1 }}
                transition={{ duration: 1.25, ease: [0.16, 1, 0.3, 1] }}
              />
              <motion.circle
                cx="60"
                cy="60"
                r="36"
                stroke="#C8C8C8"
                strokeWidth="1"
                initial={{ pathLength: 0, opacity: 0.2 }}
                animate={{ pathLength: 1, opacity: 0.85 }}
                transition={{ duration: 1.1, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
              />
              <motion.path
                d="M60 60 V26 A34 34 0 0 0 26 60 Z"
                fill="#1C69D4"
                initial={{ opacity: 0, scale: 0.85 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.55, delay: 0.5 }}
                style={{ transformOrigin: '60px 60px' }}
              />
              <motion.path
                d="M60 60 H94 A34 34 0 0 1 60 94 Z"
                fill="#1C69D4"
                initial={{ opacity: 0, scale: 0.85 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.55, delay: 0.6 }}
                style={{ transformOrigin: '60px 60px' }}
              />
              <motion.path
                d="M60 60 V26 A34 34 0 0 1 94 60 Z"
                fill="#FFFFFF"
                initial={{ opacity: 0, scale: 0.85 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.55, delay: 0.55 }}
                style={{ transformOrigin: '60px 60px' }}
              />
              <motion.path
                d="M60 60 H26 A34 34 0 0 0 60 94 Z"
                fill="#FFFFFF"
                initial={{ opacity: 0, scale: 0.85 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.55, delay: 0.65 }}
                style={{ transformOrigin: '60px 60px' }}
              />
            </svg>

            {/* M Tricolor silhouette underline */}
            <motion.div
              className="mt-5 h-[2px] w-32 m-tricolor-bar origin-left"
              initial={{ scaleX: 0 }}
              animate={{ scaleX: progress / 100 }}
              transition={{ ease: 'linear', duration: 0.1 }}
            />
          </div>

          {/* 0–100% Progress Counter */}
          <div className="font-mono-tech text-5xl md:text-6xl font-light tracking-tight text-white">
            {String(progress).padStart(3, '0')}
            <span className="text-lg text-white/40 ml-1">%</span>
          </div>

          {/* Prominent Preloader Credit: Made by Mueez Ahmed */}
          <div className="mt-6 flex items-center justify-center overflow-hidden">
            <a
              href="https://mueez-80.netlify.app/"
              target="_blank"
              rel="noopener noreferrer"
              className="font-display text-sm md:text-base tracking-[0.28em] uppercase text-white/85 hover:text-[#1C69D4] transition-colors flex"
            >
              {creditChars.map((ch, idx) => (
                <motion.span
                  key={`${ch}-${idx}`}
                  initial={{ y: '110%', opacity: 0 }}
                  animate={{ y: '0%', opacity: 1 }}
                  transition={{
                    duration: 0.55,
                    delay: 0.35 + idx * 0.028,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  className={ch === ' ' ? 'w-2 inline-block' : 'inline-block'}
                >
                  {ch}
                </motion.span>
              ))}
            </a>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
