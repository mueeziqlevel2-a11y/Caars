export function Watermark() {
  return (
    <div
      aria-hidden="true"
      className="fixed bottom-4 right-5 z-40 pointer-events-none select-none flex items-center gap-2 px-3 py-1.5 bg-[#090C12]/88 border border-[#1C69D4]/55 shadow-lg"
    >
      <span className="h-2 w-[3px] bg-[#1C69D4]" />
      <span className="font-mono-tech text-[10px] font-semibold tracking-[0.2em] uppercase text-white/95">
        Made by Mueez Ahmed
      </span>
    </div>
  );
}
