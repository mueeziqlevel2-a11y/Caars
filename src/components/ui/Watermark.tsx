export function Watermark() {
  return (
    <a
      href="https://mueez-80.netlify.app/"
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Visit Mueez Ahmed's portfolio"
      data-cursor="VISIT"
      className="fixed bottom-3 left-3 md:bottom-4 md:left-5 z-40 select-none flex items-center gap-1.5 md:gap-2 px-2.5 py-1 md:px-3 md:py-1.5 bg-[#090C12]/92 border border-[#1C69D4]/65 hover:border-[#1C69D4] hover:bg-[#101826] shadow-lg transition-colors cursor-pointer group"
    >
      <span className="h-2 w-[3px] bg-[#1C69D4] shrink-0" />
      <span className="font-mono-tech text-[9px] md:text-[10px] font-semibold tracking-[0.16em] md:tracking-[0.2em] uppercase text-white group-hover:text-[#7db4ff] whitespace-nowrap transition-colors">
        Made by Mueez Ahmed
      </span>
    </a>
  );
}
