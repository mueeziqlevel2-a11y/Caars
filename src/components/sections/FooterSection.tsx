import { ArrowUp } from 'lucide-react';

interface FooterSectionProps {
  onNavigate: (id: string) => void;
}

export function FooterSection({ onNavigate }: FooterSectionProps) {
  return (
    <footer className="relative w-full bg-[#060608] border-t border-white/[0.08] pt-16 md:pt-20 pb-20 md:pb-16 px-4 sm:px-6 md:px-14 overflow-hidden">
      <div className="max-w-[1440px] mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-16 border-b border-white/[0.08]">
          <div className="md:col-span-5">
            <div className="flex items-center gap-3 mb-4">
              <img src="/logos/bmw-roundel.svg" alt="BMW Roundel" className="h-9 w-9" />
              <img src="/logos/bmw-m.svg" alt="BMW M" className="h-5 w-auto" />
            </div>
            <p className="text-sm text-white/55 max-w-sm leading-relaxed">
              Interactive 3D engineering showcase celebrating the G82 and G83 BMW M4 Competition, CS, and CSL lineage.
            </p>
          </div>

          <div className="md:col-span-2 space-y-2.5 text-xs">
            <div className="font-mono-tech text-[10px] tracking-[0.18em] uppercase text-white/40 mb-3">
              Showcase
            </div>
            {['hero', 'lineup', 'anatomy', 'configurator'].map((id) => (
              <button
                key={id}
                onClick={() => onNavigate(id)}
                className="block text-white/65 hover:text-white capitalize transition-colors"
              >
                {id === 'hero' ? 'Overview' : id}
              </button>
            ))}
          </div>

          <div className="md:col-span-2 space-y-2.5 text-xs">
            <div className="font-mono-tech text-[10px] tracking-[0.18em] uppercase text-white/40 mb-3">
              Engineering
            </div>
            {['performance', 'heritage', 'gallery', 'test-drive'].map((id) => (
              <button
                key={id}
                onClick={() => onNavigate(id)}
                className="block text-white/65 hover:text-white capitalize transition-colors"
              >
                {id.replace('-', ' ')}
              </button>
            ))}
          </div>

          <div className="md:col-span-3 flex flex-col justify-between items-start md:items-end">
            <button
              onClick={() => onNavigate('hero')}
              aria-label="Scroll back to top"
              className="flex items-center gap-2 px-4 py-2.5 border border-white/15 text-xs font-mono-tech uppercase tracking-[0.14em] text-white/80 hover:border-[#1C69D4] hover:text-white transition-colors"
            >
              <span>Back to Top</span>
              <ArrowUp className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Giant BMW M4 Display Wordmark */}
        <div className="py-10 overflow-hidden select-none">
          <div className="font-display font-extrabold tracking-[-0.05em] leading-[0.82] text-white/[0.08] text-[clamp(4.2rem,17vw,15rem)] whitespace-nowrap">
            BMW M4
          </div>
        </div>

        {/* Credit line & Copyright */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-6 border-t border-white/[0.08] text-xs text-white/55">
          <div>
            © {new Date().getFullYear()} BMW M4 Competition Showcase · Prototype made by a <span className="text-white/90 font-semibold">FAST NUCES Student</span> · 3D model by SRT Performance™ (CC BY 4.0)
          </div>
          <div className="flex flex-col sm:items-end gap-1 shrink-0">
            <a
              href="https://mueez-80.netlify.app/"
              target="_blank"
              rel="noopener noreferrer"
              className="font-mono-tech text-[11px] font-semibold tracking-[0.18em] uppercase text-[#1C69D4] hover:text-white transition-colors"
            >
              Made by Mueez Ahmed
            </a>
            <a
              href="https://mueez-80.netlify.app/"
              target="_blank"
              rel="noopener noreferrer"
              className="font-mono-tech text-[10px] tracking-[0.06em] text-white/60 hover:text-[#1C69D4] underline underline-offset-4 transition-colors"
            >
              https://mueez-80.netlify.app/
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
