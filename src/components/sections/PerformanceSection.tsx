import { useEffect, useRef, useState } from 'react';
import { TORQUE_CURVE_POINTS } from '../../data/cars';

export function PerformanceSection() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const [scrollT, setScrollT] = useState(0);

  useEffect(() => {
    const onScroll = () => {
      const el = sectionRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight;
      const raw = (vh - rect.top) / (vh + rect.height * 0.65);
      setScrollT(Math.max(0, Math.min(1, raw)));
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const sweep = Math.min(1, Math.max(0.1, scrollT * 1.25));
  const needleAngle = -125 + sweep * 250; // degrees across tachometer arc
  const displayRpm = Math.round(1000 + sweep * 6200);

  // Build SVG paths for Torque & Power curves
  const w = 640;
  const h = 240;
  const padX = 44;
  const padY = 24;
  const mapX = (rpm: number) => padX + ((rpm - 1000) / 6200) * (w - padX * 2);
  const mapY = (val: number) => h - padY - (val / 700) * (h - padY * 2);

  const torquePath = TORQUE_CURVE_POINTS.map(
    (pt, i) => `${i === 0 ? 'M' : 'L'} ${mapX(pt.rpm).toFixed(1)} ${mapY(pt.torque).toFixed(1)}`
  ).join(' ');

  const powerPath = TORQUE_CURVE_POINTS.map(
    (pt, i) => `${i === 0 ? 'M' : 'L'} ${mapX(pt.rpm).toFixed(1)} ${mapY(pt.power).toFixed(1)}`
  ).join(' ');

  const stats = [
    { value: `${(3.5 * Math.min(1, sweep + 0.1)).toFixed(1)} s`, label: '0–100 km/h', sub: 'M4 Competition M xDrive' },
    { value: `${Math.round(550 * Math.min(1, sweep + 0.08))} PS`, label: 'Peak Output', sub: 'M4 CS / CSL @ 6,250 rpm' },
    { value: `${Math.round(650 * Math.min(1, sweep + 0.08))} Nm`, label: 'Peak Torque', sub: '2,750–5,950 rpm plateau' },
    { value: `${Math.round(307 * Math.min(1, sweep + 0.06))} km/h`, label: 'Top Speed', sub: 'M4 CSL electronically limited' },
    { value: '7:18.14', label: 'Nürburgring Lap', sub: '20.832 km Nordschleife' },
  ];

  return (
    <section
      id="performance"
      ref={sectionRef}
      className="relative w-full bg-[#090A0D] py-24 px-6 md:px-14 border-t border-white/[0.06]"
    >
      <div className="max-w-[1440px] mx-auto">
        <div className="mb-14">
          <p className="font-mono-tech text-[11px] tracking-[0.22em] uppercase text-[#1C69D4] mb-2">
            04. Telemetry & Output
          </p>
          <h2 className="font-display text-3xl md:text-5xl font-bold tracking-tight text-white max-w-3xl">
            Engineered for relentless pull all the way to 7,200 rpm.
          </h2>
        </div>

        {/* Scroll-sweeping KPI strip */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-6 pb-14 border-b border-white/10">
          {stats.map((s) => (
            <div key={s.label} className="space-y-1">
              <div className="font-mono-tech text-2xl md:text-4xl font-bold text-white tracking-tight">
                {s.value}
              </div>
              <div className="text-xs font-semibold text-white/85">{s.label}</div>
              <div className="text-[11px] text-white/45">{s.sub}</div>
            </div>
          ))}
        </div>

        {/* Tachometer + Dyno Torque/Power Curve */}
        <div className="mt-14 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          {/* SVG Tachometer */}
          <div className="lg:col-span-5 flex flex-col items-center border border-white/10 bg-[#0D0F14] p-8">
            <svg viewBox="0 0 280 200" className="w-full max-w-[300px]">
              {/* Shift light arc segments */}
              {Array.from({ length: 14 }).map((_, i) => {
                const active = i / 14 <= sweep;
                const col = i < 8 ? '#1C69D4' : i < 11 ? '#E5C72E' : '#E22718';
                return (
                  <rect
                    key={i}
                    x={36 + i * 15}
                    y={10}
                    width={11}
                    height={6}
                    fill={active ? col : 'rgba(255,255,255,0.1)'}
                  />
                );
              })}

              {/* Dial arc */}
              <path
                d="M 48 164 A 96 96 0 1 1 232 164"
                fill="none"
                stroke="rgba(255,255,255,0.12)"
                strokeWidth="12"
                strokeLinecap="round"
              />
              <path
                d="M 48 164 A 96 96 0 1 1 232 164"
                fill="none"
                stroke={sweep > 0.82 ? '#E22718' : '#1C69D4'}
                strokeWidth="12"
                strokeLinecap="round"
                pathLength={100}
                strokeDasharray={`${sweep * 100} 100`}
              />

              {/* Redline indicator */}
              <path
                d="M 218 82 A 96 96 0 0 1 232 164"
                fill="none"
                stroke="#E22718"
                strokeWidth="4"
                opacity="0.9"
              />

              {/* Rotating needle */}
              <g transform={`translate(140 132) rotate(${needleAngle})`}>
                <line x1="0" y1="12" x2="0" y2="-82" stroke="#E22718" strokeWidth="3" strokeLinecap="round" />
                <circle cx="0" cy="0" r="8" fill="#1A1D24" stroke="#FFFFFF" strokeWidth="2" />
              </g>

              <text
                x="140"
                y="174"
                textAnchor="middle"
                fill="#FFFFFF"
                fontFamily="JetBrains Mono, monospace"
                fontSize="24"
                fontWeight="700"
              >
                {displayRpm}
              </text>
              <text
                x="140"
                y="192"
                textAnchor="middle"
                fill="rgba(255,255,255,0.5)"
                fontFamily="JetBrains Mono, monospace"
                fontSize="10"
                letterSpacing="2"
              >
                RPM · S58B30T0
              </text>
            </svg>
          </div>

          {/* Animated Stroke-Dashoffset Torque & Power Chart */}
          <div className="lg:col-span-7 border border-white/10 bg-[#0D0F14] p-6 md:p-8">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
              <div>
                <h3 className="font-display text-lg font-bold text-white">
                  Dyno Curve · S58 3.0L Twin-Turbo
                </h3>
                <p className="text-xs text-white/55">
                  Broad 650 Nm flat torque plateau sustaining 550 PS peak power.
                </p>
              </div>
              <div className="flex items-center gap-5 font-mono-tech text-[11px]">
                <span className="flex items-center gap-2 text-white/80">
                  <span className="h-[2px] w-4 bg-[#1C69D4]" /> Torque (Nm)
                </span>
                <span className="flex items-center gap-2 text-white/80">
                  <span className="h-[2px] w-4 bg-[#E22718]" /> Power (PS)
                </span>
              </div>
            </div>

            <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-auto overflow-visible">
              {/* Grid lines */}
              {[150, 300, 450, 600].map((val) => {
                const y = mapY(val);
                return (
                  <g key={val}>
                    <line x1={padX} x2={w - padX} y1={y} y2={y} stroke="rgba(255,255,255,0.08)" />
                    <text
                      x={padX - 8}
                      y={y + 4}
                      textAnchor="end"
                      fill="rgba(255,255,255,0.4)"
                      fontSize="10"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {val}
                    </text>
                  </g>
                );
              })}

              {/* X-axis RPM labels */}
              {[1000, 2500, 4000, 5500, 7000].map((r) => (
                <text
                  key={r}
                  x={mapX(r)}
                  y={h - 4}
                  textAnchor="middle"
                  fill="rgba(255,255,255,0.4)"
                  fontSize="10"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {r / 1000}k
                </text>
              ))}

              {/* Torque line */}
              <path
                d={torquePath}
                fill="none"
                stroke="#1C69D4"
                strokeWidth="3"
                pathLength={100}
                strokeDasharray="100"
                strokeDashoffset={100 - sweep * 100}
              />

              {/* Power line */}
              <path
                d={powerPath}
                fill="none"
                stroke="#E22718"
                strokeWidth="3"
                pathLength={100}
                strokeDasharray="100"
                strokeDashoffset={100 - sweep * 100}
              />
            </svg>
          </div>
        </div>
      </div>
    </section>
  );
}
