import { useEffect, useState } from 'react';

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

export function Navbar({ activeSection, onNavigate, scrollProgress }: NavbarProps) {
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    let lastY = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      if (y > 140 && y > lastY + 4) {
        setHidden(true);
      } else if (y < lastY - 4 || y <= 80) {
        setHidden(false);
      }
      lastY = y;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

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
      <div className="flex items-center justify-between gap-8 px-6 md:px-10 h-16 bg-[#0A0A0A]/92 border-b border-white/[0.08]">
        {/* Zone 1: Single-line Brand wordmark */}
        <button
          onClick={() => onNavigate('hero')}
          data-cursor="HOME"
          className="font-display text-base font-bold tracking-[0.12em] text-white whitespace-nowrap shrink-0 flex items-center gap-2.5"
        >
          <img
            src="/logos/bmw-m.svg"
            alt="BMW M"
            className="h-4 w-auto"
          />
          <span>M4 COMPETITION</span>
        </button>

        {/* Zone 2: 5 concise single-line nav links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-xs font-medium tracking-[0.06em]"
        >
          {NAV_LINKS.map((link) => {
            const active = activeSection === link.id;
            return (
              <button
                key={link.id}
                onClick={() => onNavigate(link.id)}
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

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center shrink-0">
          <button
            onClick={() => onNavigate('test-drive')}
            data-cursor="BOOK"
            className="px-4 py-2 text-xs font-semibold tracking-[0.06em] text-white bg-[#1C69D4] hover:bg-[#0653B6] transition-colors whitespace-nowrap shrink-0"
          >
            Book Test Drive
          </button>
        </div>
      </div>
    </header>
  );
}
