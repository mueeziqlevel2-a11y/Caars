const PARTNERS = [
  { name: 'Michelin', logo: '/logos/michelin.svg', role: 'Cup 2 R Track Tyres' },
  { name: 'Pirelli', logo: '/logos/pirelli.svg', role: 'P Zero Compound Partner' },
  { name: 'Bosch', logo: '/logos/bosch.svg', role: 'Motorsport Electronics' },
  { name: 'ZF', logo: '/logos/zf.svg', role: '8-Speed M Steptronic' },
];

export function PartnersSection() {
  const repeated = [...PARTNERS, ...PARTNERS, ...PARTNERS, ...PARTNERS];

  return (
    <section className="relative w-full bg-[#08090C] py-16 border-t border-white/[0.06] overflow-hidden">
      <div className="px-6 md:px-14 max-w-[1440px] mx-auto mb-8 flex items-center justify-between">
        <p className="font-mono-tech text-[11px] tracking-[0.22em] uppercase text-white/45">
          06. Technical Partners
        </p>
        <p className="text-xs text-white/40 hidden sm:block">
          Hover any emblem to reveal full motorsport color
        </p>
      </div>

      <div className="relative w-full overflow-hidden">
        <div className="animate-m-marquee items-center gap-16 md:gap-24 px-8">
          {repeated.map((partner, idx) => (
            <div
              key={`${partner.name}-${idx}`}
              className="group flex flex-col items-center gap-2 shrink-0 px-4"
            >
              <img
                src={partner.logo}
                alt={`${partner.name} logo`}
                className="h-9 md:h-11 w-auto grayscale opacity-60 transition-all duration-300 group-hover:grayscale-0 group-hover:opacity-100 group-hover:scale-105"
              />
              <span className="font-mono-tech text-[10px] tracking-[0.12em] uppercase text-white/35 group-hover:text-white/70 transition-colors">
                {partner.role}
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
