import { useEffect, useRef, useState } from 'react';
import {
  Camera,
  ChevronDown,
  ChevronUp,
  Layers,
  Pause,
  Play,
  RotateCcw,
  Scissors,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  CAR_VARIANTS,
  PARTS_CATALOG,
  type AnatomyMode,
  type CarVariantConfig,
  type PartCategory,
} from '../../data/cars';
import {
  AnatomyViewer3D,
  type AnatomyViewerHandle,
  type ProjectedHotspot,
  type ProjectedPartLabel,
} from '../three/AnatomyViewer3D';

const MODE_TABS: Array<{ id: AnatomyMode; label: string }> = [
  { id: 'exterior', label: 'Exterior' },
  { id: 'xray', label: 'X-Ray' },
  { id: 'exploded', label: 'Exploded' },
  { id: 'engine', label: 'Engine' },
  { id: 'interior', label: 'Interior' },
  { id: 'cutaway', label: 'Cutaway' },
];

const CATEGORIES: PartCategory[] = ['Powertrain', 'Chassis', 'Body', 'Interior', 'Electronics'];

interface AnatomySectionProps {
  selectedCar: CarVariantConfig;
  onSelectCar: (variant: CarVariantConfig) => void;
  onBackToLineup: () => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onRpmChange: (rpm: number) => void;
}

export function AnatomySection({
  selectedCar,
  onSelectCar,
  onBackToLineup,
  soundEnabled,
  onToggleSound,
  onRpmChange,
}: AnatomySectionProps) {
  const viewerRef = useRef<AnatomyViewerHandle | null>(null);
  const [mode, setMode] = useState<AnatomyMode>('xray');
  const [explodeAmount, setExplodeAmount] = useState(0.75);
  const [autoPlaying, setAutoPlaying] = useState(false);
  const [rpm, setRpm] = useState(2400);
  const [engineCutaway, setEngineCutaway] = useState(false);
  const [cutawayAxis, setCutawayAxis] = useState<'z' | 'y'>('z');
  const [cutawayPos, setCutawayPos] = useState(0.2);
  const [photoMode, setPhotoMode] = useState(false);
  const [dockOpen, setDockOpen] = useState(true);
  const [showPartsTree, setShowPartsTree] = useState(false);
  const [isolatedPartId, setIsolatedPartId] = useState<string | null>(null);
  const [hoveredPartId, setHoveredPartId] = useState<string | null>(null);
  const [hotspots, setHotspots] = useState<ProjectedHotspot[]>([]);
  const [partLabels, setPartLabels] = useState<ProjectedPartLabel[]>([]);
  const [activeHotspotId, setActiveHotspotId] = useState<string | null>(null);

  useEffect(() => {
    onRpmChange(rpm);
  }, [rpm, onRpmChange]);

  // Exploded auto-play oscillation
  useEffect(() => {
    if (!autoPlaying || mode !== 'exploded') return;
    let raf = 0;
    const start = performance.now();
    const step = (now: number) => {
      const t = (now - start) * 0.0008;
      setExplodeAmount(0.5 + Math.sin(t) * 0.48);
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [autoPlaying, mode]);

  const activePart = PARTS_CATALOG.find(
    (p) => p.id === (isolatedPartId || hoveredPartId)
  );
  const activeHotspot = hotspots.find((h) => h.id === activeHotspotId);

  return (
    <section
      id="anatomy"
      className="relative w-full h-[100svh] min-h-[600px] md:min-h-[700px] blueprint-grid overflow-hidden flex flex-col"
    >
      {/* Full-bleed 3D Anatomy Viewport */}
      <div className="absolute inset-0 z-0">
        <AnatomyViewer3D
          ref={viewerRef}
          carConfig={selectedCar}
          mode={mode}
          explodeAmount={explodeAmount}
          rpm={rpm}
          engineCutaway={engineCutaway}
          cutawayAxis={cutawayAxis}
          cutawayPos={cutawayPos}
          photoMode={photoMode}
          isolatedPartId={isolatedPartId}
          hoveredPartId={hoveredPartId}
          onSelectPart={setIsolatedPartId}
          onHoverPart={setHoveredPartId}
          onHotspotsUpdate={setHotspots}
          onPartLabelsUpdate={setPartLabels}
        />
      </div>

      {/* Projected 3D Hotspots (Exterior & Interior) */}
      {(mode === 'exterior' || mode === 'interior') && !photoMode && (
        <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
          {hotspots.map(
            (hs) =>
              hs.visible && (
                <button
                  key={hs.id}
                  onClick={() =>
                    setActiveHotspotId(activeHotspotId === hs.id ? null : hs.id)
                  }
                  style={{ left: hs.x, top: hs.y }}
                  className="pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 flex items-center gap-2 group"
                  aria-label={`Inspect ${hs.label}`}
                >
                  <span
                    className={`h-6 w-6 rounded-full flex items-center justify-center border text-[10px] font-bold transition-transform group-hover:scale-110 ${
                      activeHotspotId === hs.id
                        ? 'bg-[#1C69D4] border-white text-white'
                        : 'bg-black/75 border-white/70 text-white'
                    }`}
                  >
                    +
                  </span>
                  <span className="hidden sm:inline font-mono-tech text-[10px] uppercase tracking-[0.12em] bg-black/80 px-2 py-0.5 text-white whitespace-nowrap border border-white/15">
                    {hs.label}
                  </span>
                </button>
              )
          )}
        </div>
      )}

      {/* Projected Exploded Part Labels */}
      {mode === 'exploded' && !photoMode && !isolatedPartId && (
        <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
          {partLabels.map(
            (lbl) =>
              lbl.visible && (
                <button
                  key={lbl.id}
                  onClick={() => setIsolatedPartId(lbl.id)}
                  style={{ left: lbl.x, top: lbl.y }}
                  className="pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 px-2 py-0.5 bg-black/75 border border-white/20 text-[10px] font-mono-tech text-white/90 hover:border-[#1C69D4] hover:text-white whitespace-nowrap transition-colors"
                >
                  {lbl.name}
                </button>
              )
          )}
        </div>
      )}

      {/* Top Overlay Header (minimal, never occludes center) */}
      <div className="relative z-20 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-4 px-3 sm:px-5 md:px-10 pt-16 md:pt-20">
        <div className="min-w-0">
          <div className="font-mono-tech text-[9px] sm:text-[10px] tracking-[0.16em] sm:tracking-[0.2em] uppercase text-[#1C69D4] truncate">
            02. Engineering Explorer · {selectedCar.code}
          </div>
          <div className="flex items-center gap-2 sm:gap-3 mt-0.5 sm:mt-1">
            <h2 className="font-display text-base sm:text-xl md:text-2xl font-bold text-white truncate">
              {selectedCar.name}
            </h2>
            <select
              aria-label="Switch M4 model in anatomy viewer"
              value={selectedCar.id}
              onChange={(e) => {
                const found = CAR_VARIANTS.find((v) => v.id === e.target.value);
                if (found) onSelectCar(found);
              }}
              className="shrink-0 bg-black/80 border border-white/15 text-[11px] sm:text-xs text-white px-2 py-1 font-mono-tech focus:border-[#1C69D4]"
            >
              {CAR_VARIANTS.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.shortName}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto no-scrollbar">
          <button
            onClick={() => setShowPartsTree((s) => !s)}
            aria-label="Toggle assembly parts list"
            className={`min-h-[38px] px-2.5 sm:px-3 py-1.5 text-xs font-medium border flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
              showPartsTree
                ? 'bg-[#1C69D4] border-[#1C69D4] text-white'
                : 'bg-black/75 border-white/15 text-white/85 hover:border-white/40'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Parts</span>
          </button>

          <button
            onClick={() => setPhotoMode((p) => !p)}
            aria-label={photoMode ? 'Exit photo mode' : 'Enter photo mode'}
            className={`min-h-[38px] px-2.5 sm:px-3 py-1.5 text-xs font-medium border flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
              photoMode
                ? 'bg-white text-black border-white'
                : 'bg-black/75 border-white/15 text-white/85 hover:border-white/40'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{photoMode ? 'Exit Photo' : 'Photo Mode'}</span>
          </button>

          <button
            onClick={() => viewerRef.current?.captureScreenshot()}
            aria-label="Capture PNG screenshot"
            className="min-h-[38px] px-2.5 sm:px-3 py-1.5 text-xs font-medium border bg-black/75 border-white/15 text-white/85 hover:border-[#1C69D4] flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Camera className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Screenshot</span>
          </button>

          <button
            onClick={onBackToLineup}
            className="min-h-[38px] px-2.5 sm:px-3 py-1.5 text-[11px] sm:text-xs font-medium border bg-black/75 border-white/15 text-white/80 hover:text-white whitespace-nowrap shrink-0"
          >
            <span className="hidden sm:inline">Back to Lineup</span>
            <span className="sm:hidden">Lineup</span>
          </button>
        </div>
      </div>

      {/* On-demand Collapsible Parts Tree Drawer */}
      {showPartsTree && !photoMode && (
        <aside className="absolute left-3 right-3 sm:right-auto sm:left-5 md:left-10 top-[148px] sm:top-40 z-30 sm:w-64 max-h-[42svh] sm:max-h-[54vh] overflow-y-auto bg-[#0A0E14]/95 border border-white/12 p-4">
          <div className="flex items-center justify-between mb-3">
            <span className="font-mono-tech text-[10px] tracking-[0.18em] uppercase text-white/60">
              Assembly Tree
            </span>
            <button
              onClick={() => {
                setIsolatedPartId(null);
                viewerRef.current?.resetCamera();
              }}
              className="text-[10px] text-[#1C69D4] hover:underline"
            >
              Reset
            </button>
          </div>
          {CATEGORIES.map((cat) => {
            const items = PARTS_CATALOG.filter((p) => p.category === cat);
            return (
              <div key={cat} className="mb-3">
                <div className="text-[10px] font-semibold text-white/45 uppercase tracking-[0.14em] mb-1">
                  {cat}
                </div>
                <div className="flex flex-col gap-0.5">
                  {items.map((part) => (
                    <button
                      key={part.id}
                      onClick={() => {
                        viewerRef.current?.focusPart(part.id);
                        if (mode === 'exploded') {
                          setIsolatedPartId(
                            isolatedPartId === part.id ? null : part.id
                          );
                        }
                      }}
                      className={`text-left px-2 py-1.5 text-xs transition-colors flex items-center justify-between ${
                        isolatedPartId === part.id
                          ? 'bg-[#1C69D4]/25 text-white'
                          : 'text-white/75 hover:bg-white/[0.06] hover:text-white'
                      }`}
                    >
                      <span className="truncate">{part.name}</span>
                      <span
                        className="h-2 w-2 rounded-full shrink-0 ml-2"
                        style={{ backgroundColor: part.xrayColor }}
                      />
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </aside>
      )}

      {/* Contextual Active Hotspot or Part Spec Popup */}
      {(activePart || activeHotspot) && !photoMode && (
        <div className="absolute left-3 right-3 sm:left-auto sm:right-5 md:right-10 top-[148px] sm:top-40 z-30 sm:w-72 bg-[#0A0E14]/95 border border-white/15 p-3.5 sm:p-4">
          {activePart ? (
            <>
              <div className="flex items-center justify-between">
                <span className="font-mono-tech text-[10px] uppercase tracking-[0.16em] text-[#1C69D4]">
                  {activePart.category}
                </span>
                {isolatedPartId && (
                  <button
                    onClick={() => setIsolatedPartId(null)}
                    className="text-[10px] text-white/60 hover:text-white"
                  >
                    Exit Isolate
                  </button>
                )}
              </div>
              <h4 className="font-display text-base font-bold text-white mt-1">
                {activePart.name}
              </h4>
              <p className="mt-2 text-xs text-white/70 leading-relaxed">
                {activePart.functionText}
              </p>
              <div className="mt-3 pt-3 border-t border-white/10 grid grid-cols-2 gap-2 text-xs font-mono-tech">
                <div>
                  <span className="block text-[10px] text-white/45">Material</span>
                  <span className="text-white/90">{activePart.material}</span>
                </div>
                <div>
                  <span className="block text-[10px] text-white/45">Mass</span>
                  <span className="text-white/90">{activePart.weight}</span>
                </div>
              </div>
            </>
          ) : (
            activeHotspot && (
              <>
                <div className="flex items-center justify-between">
                  <span className="font-mono-tech text-[10px] uppercase tracking-[0.16em] text-[#1C69D4]">
                    {activeHotspot.subtitle}
                  </span>
                  <button
                    onClick={() => setActiveHotspotId(null)}
                    className="text-[10px] text-white/60 hover:text-white"
                  >
                    Close
                  </button>
                </div>
                <h4 className="font-display text-base font-bold text-white mt-1">
                  {activeHotspot.label}
                </h4>
                <p className="mt-2 text-xs text-white/75 leading-relaxed">
                  {activeHotspot.description}
                </p>
              </>
            )
          )}
        </div>
      )}

      {/* Unified Collapsible Bottom Control Dock (Zero Center Occlusion) */}
      <div className="absolute bottom-12 md:bottom-5 left-1/2 -translate-x-1/2 z-30 w-[min(960px,95vw)] flex flex-col items-center">
        <button
          onClick={() => setDockOpen((o) => !o)}
          className="mb-1.5 px-3 py-1 bg-black/80 border border-white/15 text-[10px] font-mono-tech uppercase tracking-[0.16em] text-white/75 hover:text-white flex items-center gap-1"
        >
          {dockOpen ? <ChevronDown className="w-3 h-3" /> : <ChevronUp className="w-3 h-3" />}
          <span>{dockOpen ? 'Hide Controls' : 'Show Controls'}</span>
        </button>

        {dockOpen && (
          <div className="w-full bg-[#0B0E14]/92 border border-white/15 p-3 md:p-4 flex flex-col gap-3">
            {/* Mode Switcher Tabs */}
            <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
              {MODE_TABS.map((tab) => {
                const isActive = mode === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => {
                      setMode(tab.id);
                      setIsolatedPartId(null);
                      setActiveHotspotId(null);
                    }}
                    className={`px-3.5 py-2 text-xs font-semibold tracking-[0.06em] uppercase whitespace-nowrap shrink-0 transition-colors ${
                      isActive
                        ? 'bg-[#1C69D4] text-white'
                        : 'text-white/65 hover:text-white hover:bg-white/[0.06]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}

              <div className="ml-auto flex items-center gap-2 shrink-0 pl-2">
                <button
                  onClick={() => viewerRef.current?.resetCamera()}
                  aria-label="Reset camera view"
                  className="p-2 text-white/65 hover:text-white transition-colors"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
                <button
                  onClick={onToggleSound}
                  aria-label="Toggle S58 audio"
                  className="p-2 text-white/65 hover:text-white transition-colors"
                >
                  {soundEnabled ? (
                    <Volume2 className="w-4 h-4 text-[#1C69D4]" />
                  ) : (
                    <VolumeX className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            {/* Mode-Specific Interactive Controls */}
            {mode === 'exploded' && (
              <div className="flex items-center gap-4 pt-2 border-t border-white/10">
                <button
                  onClick={() => setAutoPlaying((p) => !p)}
                  aria-label={autoPlaying ? 'Pause explosion timeline' : 'Play explosion timeline'}
                  className="h-8 w-8 flex items-center justify-center border border-white/20 text-white hover:border-[#1C69D4] shrink-0"
                >
                  {autoPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                </button>
                <div className="flex-1">
                  <div className="flex justify-between text-[10px] font-mono-tech text-white/60 mb-1">
                    <span>EXPLODED SEPARATION</span>
                    <span>{Math.round(explodeAmount * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.01}
                    value={explodeAmount}
                    onChange={(e) => {
                      setAutoPlaying(false);
                      setExplodeAmount(parseFloat(e.target.value));
                    }}
                    className="m-slider"
                    aria-label="Exploded view separation amount"
                  />
                </div>
              </div>
            )}

            {mode === 'engine' && (
              <div className="flex flex-wrap items-center gap-4 pt-2 border-t border-white/10">
                <div className="flex-1 min-w-[200px]">
                  <div className="flex justify-between text-[10px] font-mono-tech text-white/70 mb-1">
                    <span>S58 INLINE-SIX · FIRING ORDER 1-5-3-6-2-4</span>
                    <span className="text-[#E22718] font-semibold">{rpm} RPM</span>
                  </div>
                  <input
                    type="range"
                    min={1000}
                    max={7200}
                    step={50}
                    value={rpm}
                    onChange={(e) => setRpm(parseInt(e.target.value, 10))}
                    className="m-slider"
                    aria-label="S58 Engine RPM"
                  />
                </div>
                <button
                  onClick={() => setEngineCutaway((c) => !c)}
                  className={`px-3 py-1.5 text-xs font-medium border flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                    engineCutaway
                      ? 'bg-[#E22718] border-[#E22718] text-white'
                      : 'border-white/20 text-white/80 hover:border-white/50'
                  }`}
                >
                  <Scissors className="w-3.5 h-3.5" />
                  <span>Block Cutaway</span>
                </button>
              </div>
            )}

            {mode === 'cutaway' && (
              <div className="flex flex-wrap items-center gap-4 pt-2 border-t border-white/10">
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => setCutawayAxis('z')}
                    className={`px-3 py-1 text-[11px] font-mono-tech border ${
                      cutawayAxis === 'z'
                        ? 'bg-[#1C69D4] border-[#1C69D4] text-white'
                        : 'border-white/15 text-white/65'
                    }`}
                  >
                    Front–Rear
                  </button>
                  <button
                    onClick={() => setCutawayAxis('y')}
                    className={`px-3 py-1 text-[11px] font-mono-tech border ${
                      cutawayAxis === 'y'
                        ? 'bg-[#1C69D4] border-[#1C69D4] text-white'
                        : 'border-white/15 text-white/65'
                    }`}
                  >
                    Top–Bottom
                  </button>
                </div>
                <div className="flex-1 min-w-[180px]">
                  <div className="flex justify-between text-[10px] font-mono-tech text-white/60 mb-1">
                    <span>SECTION PLANE</span>
                    <span>{cutawayPos.toFixed(2)} m</span>
                  </div>
                  <input
                    type="range"
                    min={cutawayAxis === 'z' ? -2.4 : 0.1}
                    max={cutawayAxis === 'z' ? 2.4 : 1.5}
                    step={0.02}
                    value={cutawayPos}
                    onChange={(e) => setCutawayPos(parseFloat(e.target.value))}
                    className="m-slider"
                    aria-label="Cutaway plane position"
                  />
                </div>
              </div>
            )}

            {mode === 'xray' && (
              <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 pt-2 border-t border-white/10 text-[10px] font-mono-tech text-white/75">
                <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-[#E22718]" /> Engine</span>
                <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-[#F58216]" /> Transmission</span>
                <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-[#27AE60]" /> Subframes</span>
                <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-[#F2C94C]" /> Brakes</span>
                <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-[#9B51E0]" /> Cockpit</span>
                <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-[#C8CFD6]" /> Exhaust</span>
              </div>
            )}

            {(mode === 'exterior' || mode === 'interior') && (
              <div className="flex items-center justify-between pt-2 border-t border-white/10 text-[11px] text-white/65">
                <span>
                  {mode === 'interior'
                    ? 'Move cursor to steer wheel · Drag to look around the cockpit · Click + markers to inspect.'
                    : 'Drag to orbit freely · Scroll to zoom · Click + markers to inspect aerodynamic features.'}
                </span>
                <span className="hidden md:inline font-mono-tech text-white/90">
                  {selectedCar.powerPs} PS · {selectedCar.torqueNm} Nm · {selectedCar.weightKg} kg
                </span>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
