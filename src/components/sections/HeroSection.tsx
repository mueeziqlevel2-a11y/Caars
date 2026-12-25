import { useEffect, useRef, type MutableRefObject } from 'react';
import { Volume2, VolumeX, ArrowDown } from 'lucide-react';
import { HeroScene3D } from '../three/HeroScene3D';
import { SplitText } from '../ui/SplitText';
import { MagneticButton } from '../ui/MagneticButton';
import type { MouseState } from '../../hooks/useMousePosition';

interface HeroSectionProps {
  mouseRef: MutableRefObject<MouseState>;
  reducedMotion: boolean;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onExploreLineup: () => void;
  onSceneReady: () => void;
}

export function HeroSection({
  mouseRef,
  reducedMotion,
  soundEnabled,
  onToggleSound,
  onExploreLineup,
  onSceneReady,
}: HeroSectionProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const headlineRef = useRef<HTMLDivElement | null>(null);
  const scrollProgressRef = useRef(0);

  useEffect(() => {
    const onScroll = () => {
      const el = sectionRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const total = Math.max(1, el.offsetHeight - window.innerHeight);
      const prog = Math.max(0, Math.min(1, -rect.top / total));
      scrollProgressRef.current = prog;

      if (headlineRef.current && !reducedMotion) {
        headlineRef.current.style.transform = `translate3d(0, ${-prog * 70}px, 0) scale(${1 + prog * 0.16})`;
        headlineRef.current.style.opacity = String(Math.max(0, 1 - prog * 1.65));
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, [reducedMotion]);

  return (
    <section
      id="hero"
      ref={sectionRef}
      className="relative h-[100svh] md:h-[165vh] w-full bg-[#0A0A0C]"
    >
      <div className="sticky top-0 h-[100svh] md:h-screen w-full overflow-hidden">
        {/* Full-screen 3D Canvas */}
        <div className="absolute inset-0 z-0" data-cursor="VIEW">
          <HeroScene3D
            scrollProgressRef={scrollProgressRef}
            mouseRef={mouseRef}
            reducedMotion={reducedMotion}
            onReady={onSceneReady}
          />
        </div>

        {/* Measured cinema gradient scrims for crisp WCAG contrast */}
        <div className="pointer-events-none absolute inset-0 z-10 bg-gradient-to-b from-[#0A0A0A]/70 via-transparent to-[#0A0A0A]/90" />
        <div className="pointer-events-none absolute inset-0 z-10 bg-[radial-gradient(ellipse_at_center,transparent_45%,rgba(0,0,0,0.68)_100%)]" />

        {/* Subtle Hero Typography Overlay */}
        <div
          ref={headlineRef}
          className="pointer-events-none relative z-20 flex h-full flex-col justify-between px-4 sm:px-6 md:px-14 pt-18 sm:pt-20 pb-14 md:pb-20"
        >
          <div className="max-w-4xl">
            <p className="font-mono-tech text-[10px] sm:text-[11px] tracking-[0.2em] sm:tracking-[0.26em] uppercase text-[#C8C8C8] mb-2">
              BMW M4 Competition Coupé · G82 · S58
            </p>
            <SplitText
              as="h1"
              immediate
              delay={0.18}
              text="Sheer driving precision."
              className="font-display font-extrabold tracking-[-0.04em] leading-[0.94] text-white text-[clamp(2.35rem,9vw,6.2rem)] max-w-3xl"
            />
          </div>

          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 sm:gap-6">
            <div className="pointer-events-auto grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2.5 sm:gap-4 w-full sm:w-auto">
              <MagneticButton
                onClick={onExploreLineup}
                cursorLabel="EXPLORE"
                className="min-h-[44px] px-4 sm:px-7 py-3 bg-white text-[#0A0A0A] text-[11px] sm:text-xs font-bold tracking-[0.08em] sm:tracking-[0.1em] uppercase hover:bg-[#1C69D4] hover:text-white transition-colors whitespace-nowrap"
              >
                Explore Lineup
              </MagneticButton>

              <button
                onClick={onToggleSound}
                aria-label={soundEnabled ? 'Mute S58 engine sound' : 'Play S58 engine cold start'}
                data-cursor={soundEnabled ? 'MUTE' : 'AUDIO'}
                className="min-h-[44px] flex items-center justify-center gap-2 px-3 sm:px-5 py-3 bg-black/60 border border-white/20 text-white text-[11px] sm:text-xs font-semibold tracking-[0.06em] sm:tracking-[0.08em] uppercase hover:border-[#1C69D4] transition-colors whitespace-nowrap"
              >
                {soundEnabled ? <Volume2 className="w-4 h-4 text-[#1C69D4] shrink-0" /> : <VolumeX className="w-4 h-4 text-white/70 shrink-0" />}
                <span>{soundEnabled ? 'Audio On' : 'S58 Audio'}</span>
              </button>
            </div>

            {/* Key baseline metrics (unboxed typographic separators) */}
            <div className="grid grid-cols-3 sm:flex items-center gap-3 sm:gap-6 text-left sm:text-right border-t border-white/10 pt-3 sm:border-t-0 sm:pt-0">
              <div>
                <div className="font-mono-tech text-sm sm:text-lg font-semibold text-white">550 PS</div>
                <div className="text-[10px] sm:text-[11px] text-white/55 tracking-[0.06em] sm:tracking-[0.08em]">Max Output</div>
              </div>
              <div className="sm:border-l sm:border-white/15 sm:pl-6">
                <div className="font-mono-tech text-sm sm:text-lg font-semibold text-white">3.4 s</div>
                <div className="text-[10px] sm:text-[11px] text-white/55 tracking-[0.06em] sm:tracking-[0.08em]">0–100 km/h</div>
              </div>
              <div className="sm:border-l sm:border-white/15 sm:pl-6">
                <div className="font-mono-tech text-sm sm:text-lg font-semibold text-white">7:18.1</div>
                <div className="text-[10px] sm:text-[11px] text-white/55 tracking-[0.06em] sm:tracking-[0.08em]">Nordschleife</div>
              </div>
            </div>
          </div>
        </div>

        {/* Animated Scroll-down Indicator (desktop/tablet so mobile stays clean) */}
        <div className="hidden md:flex pointer-events-none absolute bottom-5 left-1/2 -translate-x-1/2 z-20 flex-col items-center gap-2 opacity-70">
          <span className="font-mono-tech text-[10px] tracking-[0.2em] uppercase text-white/60">
            Scroll
          </span>
          <ArrowDown className="w-3.5 h-3.5 text-white animate-bounce" />
        </div>
      </div>
    </section>
  );
}
