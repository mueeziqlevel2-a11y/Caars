export function Watermark() {
  return (
    <div
      aria-hidden="true"
      className="fixed bottom-4 left-5 z-40 pointer-events-none select-none flex items-center gap-2 px-3 py-1.5 bg-[#090C12]/90 border border-[#1C69D4]/65 shadow-lg"
    >
      <span className="h-2 w-[3px] bg-[#1C69D4] shrink-0" />
      <span className="font-mono-tech text-[10px] font-semibold tracking-[0.2em] uppercase text-white whitespace-nowrap">
        Made by Mueez Ahmed
      </span>
    </div>
  );
}
