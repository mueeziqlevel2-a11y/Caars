import { useEffect, useState } from 'react';
import { Menu, X } from 'lucide-react';

interface NavbarProps {
  activeSection: string;
  onNavigate: (id: string) => void;
  scrollProgress: number;
}

const NAV_LINKS = [
  { id: 'lineup', label: 'Lineup' },
  { id: 'anatomy', label: 'Anatomy' },
  { id: 'configurator', label: 'Configure' },
  { id: 'performance', label: 'Performance' },
  { id: 'heritage', label: 'Heritage' },
];

const MOBILE_LINKS = [
  ...NAV_LINKS,
  { id: 'gallery', label: 'Gallery' },
];

export function Navbar({ activeSection, onNavigate, scrollProgress }: NavbarProps) {
  const [hidden, setHidden] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    let lastY = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      if (menuOpen) {
        setHidden(false);
        lastY = y;
        return;
      }
      if (y > 140 && y > lastY + 4) {
        setHidden(true);
      } else if (y < lastY - 4 || y <= 80) {
        setHidden(false);
      }
      lastY = y;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [menuOpen]);

  const handleNav = (id: string) => {
    setMenuOpen(false);
    onNavigate(id);
  };

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 transition-transform duration-300 ease-out ${
        hidden ? '-translate-y-full' : 'translate-y-0'
      }`}
    >
      {/* M Tricolor Scroll Progress Bar */}
      <div className="h-[2px] w-full bg-white/10">
        <div
          className="h-full m-tricolor-bar origin-left"
          style={{ transform: `scaleX(${Math.max(0.01, Math.min(1, scrollProgress))})` }}
        />
      </div>

      {/* Strict 3-Zone Top Bar Contract */}
      <div className="flex items-center justify-between gap-3 md:gap-8 px-4 sm:px-6 md:px-10 h-14 md:h-16 bg-[#0A0A0A]/94 border-b border-white/[0.08]">
        {/* Zone 1: Single-line Brand wordmark */}
        <button
          onClick={() => handleNav('hero')}
          data-cursor="HOME"
          className="font-display text-sm md:text-base font-bold tracking-[0.12em] text-white whitespace-nowrap shrink-0 flex items-center gap-2"
        >
          <img
            src="/logos/bmw-m.svg"
            alt="BMW M"
            className="h-3.5 md:h-4 w-auto"
          />
          <span className="hidden min-[390px]:inline">M4 COMPETITION</span>
          <span className="min-[390px]:hidden">M4</span>
        </button>

        {/* Zone 2: 5 concise single-line nav links (desktop) */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-xs font-medium tracking-[0.06em]"
        >
          {NAV_LINKS.map((link) => {
            const active = activeSection === link.id;
            return (
              <button
                key={link.id}
                onClick={() => handleNav(link.id)}
                className={`relative py-1 whitespace-nowrap shrink-0 transition-colors ${
                  active ? 'text-white' : 'text-white/60 hover:text-white'
                }`}
              >
                {link.label}
                <span
                  className={`absolute left-0 right-0 -bottom-0.5 h-[1.5px] bg-[#1C69D4] transition-transform duration-200 origin-left ${
                    active ? 'scale-x-100' : 'scale-x-0'
                  }`}
                />
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action + mobile menu toggle */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => handleNav('test-drive')}
            data-cursor="BOOK"
            className="px-3 md:px-4 py-2 text-[11px] md:text-xs font-semibold tracking-[0.06em] text-white bg-[#1C69D4] hover:bg-[#0653B6] transition-colors whitespace-nowrap shrink-0"
          >
            <span className="hidden sm:inline">Book Test Drive</span>
            <span className="sm:hidden">Book Drive</span>
          </button>

          <button
            onClick={() => setMenuOpen((o) => !o)}
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={menuOpen}
            className="md:hidden h-10 w-10 flex items-center justify-center border border-white/15 bg-black/60 text-white hover:border-[#1C69D4] transition-colors"
          >
            {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {menuOpen && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden bg-[#0A0A0D]/98 border-b border-white/12 px-4 py-3 flex flex-col divide-y divide-white/[0.06]"
        >
          {MOBILE_LINKS.map((link) => {
            const active = activeSection === link.id;
            return (
              <button
                key={link.id}
                onClick={() => handleNav(link.id)}
                className={`min-h-[44px] flex items-center justify-between text-left px-2 text-xs font-semibold uppercase tracking-[0.14em] transition-colors ${
                  active ? 'text-[#1C69D4]' : 'text-white/80 hover:text-white'
                }`}
              >
                <span>{link.label}</span>
                {active && <span className="h-1.5 w-1.5 rounded-full bg-[#1C69D4]" />}
              </button>
            );
          })}
          <button
            onClick={() => handleNav('test-drive')}
            className="mt-2 min-h-[44px] w-full bg-[#1C69D4] text-white text-xs font-bold uppercase tracking-[0.14em]"
          >
            Book Test Drive
          </button>
        </nav>
      )}
    </header>
  );
}
