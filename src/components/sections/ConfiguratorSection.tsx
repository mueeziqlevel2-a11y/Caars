import { useMemo, useState } from 'react';
import {
  CALIPER_OPTIONS,
  CAR_VARIANTS,
  PAINT_OPTIONS,
  WHEEL_OPTIONS,
  type CaliperId,
  type PaintId,
  type WheelId,
} from '../../data/cars';
import { Configurator3D } from '../three/Configurator3D';
import { MagneticButton } from '../ui/MagneticButton';

interface ConfiguratorSectionProps {
  onBookConfigured: () => void;
}

export function ConfiguratorSection({ onBookConfigured }: ConfiguratorSectionProps) {
  const [baseVariant] = useState(CAR_VARIANTS[0]); // M4 Competition Coupé
  const [paintId, setPaintId] = useState<PaintId>('isle-of-man');
  const [wheelId, setWheelId] = useState<WheelId>('826m-bicolor');
  const [caliperId, setCaliperId] = useState<CaliperId>('m-red');
  const [viewMode, setViewMode] = useState<'exterior' | 'interior'>('exterior');

  const selectedPaint = PAINT_OPTIONS.find((p) => p.id === paintId) ?? PAINT_OPTIONS[0];
  const selectedWheel = WHEEL_OPTIONS.find((w) => w.id === wheelId) ?? WHEEL_OPTIONS[0];
  const selectedCaliper = CALIPER_OPTIONS.find((c) => c.id === caliperId) ?? CALIPER_OPTIONS[0];

  const totalPrice = useMemo(
    () =>
      baseVariant.basePriceUsd +
      selectedPaint.priceDelta +
      selectedWheel.priceDelta +
      selectedCaliper.priceDelta,
    [baseVariant.basePriceUsd, selectedCaliper.priceDelta, selectedPaint.priceDelta, selectedWheel.priceDelta]
  );

  return (
    <section
      id="configurator"
      className="relative w-full min-h-[100svh] bg-[#0D0E12] py-16 md:py-24 px-4 sm:px-6 md:px-14 border-t border-white/[0.06]"
    >
      <div className="max-w-[1440px] mx-auto">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div>
            <p className="font-mono-tech text-[11px] tracking-[0.22em] uppercase text-[#1C69D4] mb-2">
              03. 360° Studio Configurator
            </p>
            <h2 className="font-display text-3xl md:text-5xl font-bold tracking-tight text-white">
              Tailor every surface.
            </h2>
          </div>

          <div className="flex items-center gap-1 bg-white/[0.05] p-1 border border-white/10">
            <button
              onClick={() => setViewMode('exterior')}
              className={`px-4 py-2 text-xs font-semibold uppercase tracking-[0.06em] transition-colors ${
                viewMode === 'exterior' ? 'bg-[#1C69D4] text-white' : 'text-white/60 hover:text-white'
              }`}
            >
              Exterior
            </button>
            <button
              onClick={() => setViewMode('interior')}
              className={`px-4 py-2 text-xs font-semibold uppercase tracking-[0.06em] transition-colors ${
                viewMode === 'interior' ? 'bg-[#1C69D4] text-white' : 'text-white/60 hover:text-white'
              }`}
            >
              Cockpit
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 md:gap-8 items-stretch">
          {/* 3D Interactive Studio Stage */}
          <div
            className="lg:col-span-8 relative h-[40svh] min-h-[280px] sm:min-h-[420px] lg:h-auto lg:min-h-[580px] border border-white/10 bg-[#0B0C10] overflow-hidden"
            data-cursor="ORBIT"
          >
            <Configurator3D
              baseVariant={baseVariant}
              paintId={paintId}
              wheelId={wheelId}
              caliperId={caliperId}
              viewMode={viewMode}
            />
            <div className="pointer-events-none absolute bottom-4 left-5 font-mono-tech text-[10px] tracking-[0.16em] uppercase text-white/50">
              Drag to orbit 360° · Scroll to zoom
            </div>
          </div>

          {/* Right Configuration Panel */}
          <div className="lg:col-span-4 flex flex-col justify-between border border-white/10 bg-[#12141A] p-4 sm:p-6 md:p-7">
            <div className="space-y-7">
              {/* Paint Swatches */}
              <div>
                <div className="flex items-baseline justify-between mb-3">
                  <span className="text-xs font-semibold uppercase tracking-[0.12em] text-white/80">
                    Exterior Paint
                  </span>
                  <span className="font-mono-tech text-[11px] text-white/55">
                    {selectedPaint.frozen ? 'Frozen Matte' : 'Metallic'}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2.5">
                  {PAINT_OPTIONS.map((p) => {
                    const active = p.id === paintId;
                    return (
                      <button
                        key={p.id}
                        onClick={() => setPaintId(p.id)}
                        className={`p-2 text-left border transition-colors ${
                          active ? 'border-[#1C69D4] bg-white/[0.06]' : 'border-white/10 hover:border-white/30'
                        }`}
                      >
                        <div
                          className="h-7 w-full mb-2 border border-white/15"
                          style={{ backgroundColor: p.hex }}
                        />
                        <div className="text-[11px] font-medium text-white truncate">
                          {p.name.replace(' Metallic', '')}
                        </div>
                        <div className="font-mono-tech text-[10px] text-white/50">
                          {p.priceDelta === 0 ? 'Included' : `+$${p.priceDelta.toLocaleString()}`}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Forged Wheel Finishes */}
              <div>
                <div className="text-xs font-semibold uppercase tracking-[0.12em] text-white/80 mb-3">
                  Forged Wheels
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  {WHEEL_OPTIONS.map((w) => {
                    const active = w.id === wheelId;
                    return (
                      <button
                        key={w.id}
                        onClick={() => setWheelId(w.id)}
                        className={`p-3 text-left border transition-colors ${
                          active ? 'border-[#1C69D4] bg-white/[0.06]' : 'border-white/10 hover:border-white/30'
                        }`}
                      >
                        <div className="flex items-center gap-2 mb-1.5">
                          <span
                            className="h-4 w-4 rounded-full border border-white/25"
                            style={{ backgroundColor: w.spokeColor }}
                          />
                          <span className="text-xs font-semibold text-white truncate">{w.name}</span>
                        </div>
                        <div className="font-mono-tech text-[10px] text-white/50">
                          {w.priceDelta === 0 ? 'Included' : `+$${w.priceDelta.toLocaleString()}`}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Brake Caliper Options */}
              <div>
                <div className="text-xs font-semibold uppercase tracking-[0.12em] text-white/80 mb-3">
                  Braking System
                </div>
                <div className="space-y-2">
                  {CALIPER_OPTIONS.map((c) => {
                    const active = c.id === caliperId;
                    return (
                      <button
                        key={c.id}
                        onClick={() => setCaliperId(c.id)}
                        className={`w-full px-3 py-2.5 text-left border flex items-center justify-between transition-colors ${
                          active ? 'border-[#1C69D4] bg-white/[0.06]' : 'border-white/10 hover:border-white/30'
                        }`}
                      >
                        <span className="flex items-center gap-2.5 text-xs font-medium text-white">
                          <span
                            className="h-3.5 w-3.5 rounded-full border border-white/20"
                            style={{ backgroundColor: c.hex }}
                          />
                          {c.name}
                        </span>
                        <span className="font-mono-tech text-[10px] text-white/55">
                          {c.priceDelta === 0 ? 'Incl.' : `+$${c.priceDelta.toLocaleString()}`}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Live Price Summary & CTA */}
            <div className="mt-8 pt-6 border-t border-white/12">
              <div className="flex items-baseline justify-between mb-4">
                <div>
                  <div className="text-[11px] uppercase tracking-[0.12em] text-white/50">
                    Estimated MSRP
                  </div>
                  <div className="text-xs text-white/65 mt-0.5 truncate max-w-[170px]">
                    {selectedPaint.name}
                  </div>
                </div>
                <div className="font-mono-tech text-2xl md:text-3xl font-bold text-white">
                  ${totalPrice.toLocaleString()}
                </div>
              </div>

              <MagneticButton
                onClick={onBookConfigured}
                cursorLabel="RESERVE"
                className="w-full py-3.5 bg-[#1C69D4] hover:bg-[#0653B6] text-white text-xs font-bold uppercase tracking-[0.12em] transition-colors"
              >
                Reserve This Build
              </MagneticButton>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
