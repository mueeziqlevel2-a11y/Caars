/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useState } from 'react';
import { CAR_VARIANTS, type CarVariantConfig } from './data/cars';
import { useReducedMotion } from './hooks/useReducedMotion';
import { useMousePosition } from './hooks/useMousePosition';
import { useLenis } from './hooks/useLenis';
import { useEngineSound } from './hooks/useEngineSound';
import { Preloader } from './components/ui/Preloader';
import { CustomCursor } from './components/ui/CustomCursor';
import { Navbar } from './components/ui/Navbar';
import { Watermark } from './components/ui/Watermark';
import { HeroSection } from './components/sections/HeroSection';
import { CarSelectorSection } from './components/sections/CarSelectorSection';
import { AnatomySection } from './components/sections/AnatomySection';
import { ConfiguratorSection } from './components/sections/ConfiguratorSection';
import { PerformanceSection } from './components/sections/PerformanceSection';
import { HeritageSection } from './components/sections/HeritageSection';
import { PartnersSection } from './components/sections/PartnersSection';
import { GallerySection } from './components/sections/GallerySection';
import { TestDriveSection } from './components/sections/TestDriveSection';
import { FooterSection } from './components/sections/FooterSection';

const TRACKED_SECTIONS = [
  'hero',
  'lineup',
  'anatomy',
  'configurator',
  'performance',
  'heritage',
  'gallery',
  'test-drive',
];

export default function App() {
  const reducedMotion = useReducedMotion();
  const { mouseRef } = useMousePosition();
  const lenisRef = useLenis(!reducedMotion);
  const { enabled: soundEnabled, toggleSound, setRpm } = useEngineSound();

  const [heroReady, setHeroReady] = useState(false);
  const [preloaderDone, setPreloaderDone] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [anatomyCar, setAnatomyCar] = useState<CarVariantConfig>(CAR_VARIANTS[0]);
  const [activeSection, setActiveSection] = useState('hero');
  const [scrollProgress, setScrollProgress] = useState(0);
  const [cursorOverride, setCursorOverride] = useState<string | null>(null);

  // Fallback readiness so preloader never stalls on restricted devices
  useEffect(() => {
    const t = window.setTimeout(() => setHeroReady(true), 2200);
    return () => window.clearTimeout(t);
  }, []);

  // Track global scroll progress & active section for Navbar
  useEffect(() => {
    const onScroll = () => {
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      setScrollProgress(window.scrollY / max);

      const mid = window.scrollY + window.innerHeight * 0.38;
      let found = 'hero';
      for (const id of TRACKED_SECTIONS) {
        const el = document.getElementById(id);
        if (el && el.offsetTop <= mid) {
          found = id;
        }
      }
      setActiveSection(found);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Keyboard navigation support for carousel left/right arrows
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLSelectElement) {
        return;
      }
      if (activeSection === 'lineup') {
        if (e.key === 'ArrowRight') {
          setActiveIndex((i) => (i + 1) % CAR_VARIANTS.length);
        } else if (e.key === 'ArrowLeft') {
          setActiveIndex((i) => (i - 1 + CAR_VARIANTS.length) % CAR_VARIANTS.length);
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeSection]);

  const navigateTo = useCallback(
    (id: string) => {
      const target = document.getElementById(id);
      if (!target) return;
      if (lenisRef.current) {
        lenisRef.current.scrollTo(target, { duration: 1.1 });
      } else {
        target.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' });
      }
    },
    [lenisRef, reducedMotion]
  );

  const handleExploreAnatomy = useCallback(
    (variant: CarVariantConfig) => {
      setAnatomyCar(variant);
      navigateTo('anatomy');
    },
    [navigateTo]
  );

  return (
    <div className="relative min-h-screen w-full bg-[#0A0A0A] text-white overflow-x-hidden">
      {/* Preloader with BMW Roundel + Made by Mueez Ahmed */}
      {!preloaderDone && (
        <Preloader
          ready={heroReady}
          onComplete={() => setPreloaderDone(true)}
        />
      )}

      {/* Custom Trailing Cursor */}
      <CustomCursor overrideLabel={cursorOverride} />

      {/* Persistent Fixed Corner Watermark */}
      <Watermark />

      {/* Sticky Glassmorphism Navbar with M Tricolor Progress Bar */}
      <Navbar
        activeSection={activeSection}
        onNavigate={navigateTo}
        scrollProgress={scrollProgress}
      />

      <main>
        <HeroSection
          mouseRef={mouseRef}
          reducedMotion={reducedMotion}
          soundEnabled={soundEnabled}
          onToggleSound={toggleSound}
          onExploreLineup={() => navigateTo('lineup')}
          onSceneReady={() => setHeroReady(true)}
        />

        <CarSelectorSection
          activeIndex={activeIndex}
          onSelectIndex={setActiveIndex}
          onExploreAnatomy={handleExploreAnatomy}
          onDragCursorChange={setCursorOverride}
        />

        <AnatomySection
          selectedCar={anatomyCar}
          onSelectCar={setAnatomyCar}
          onBackToLineup={() => navigateTo('lineup')}
          soundEnabled={soundEnabled}
          onToggleSound={toggleSound}
          onRpmChange={setRpm}
        />

        <ConfiguratorSection
          onBookConfigured={() => navigateTo('test-drive')}
        />

        <PerformanceSection />

        <HeritageSection />

        <PartnersSection />

        <GallerySection />

        <TestDriveSection />
      </main>

      <FooterSection onNavigate={navigateTo} />
    </div>
  );
}
