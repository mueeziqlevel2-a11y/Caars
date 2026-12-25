import { useEffect, useRef, useState } from 'react';

interface CustomCursorProps {
  overrideLabel?: string | null;
}

export function CustomCursor({ overrideLabel }: CustomCursorProps) {
  const dotRef = useRef<HTMLDivElement | null>(null);
  const ringRef = useRef<HTMLDivElement | null>(null);
  const [enabled, setEnabled] = useState(false);
  const [hoverLabel, setHoverLabel] = useState<string | null>(null);
  const [isPointer, setIsPointer] = useState(false);

  useEffect(() => {
    const isTouch =
      window.matchMedia('(pointer: coarse)').matches ||
      'ontouchstart' in window;
    if (isTouch) return;

    setEnabled(true);
    document.body.classList.add('custom-cursor-active');

    let targetX = window.innerWidth / 2;
    let targetY = window.innerHeight / 2;
    let curX = targetX;
    let curY = targetY;
    let ringX = targetX;
    let ringY = targetY;
    let raf = 0;

    const onMove = (e: MouseEvent) => {
      targetX = e.clientX;
      targetY = e.clientY;
      const el = document.elementFromPoint(e.clientX, e.clientY) as HTMLElement | null;
      const cursorTarget = el?.closest('[data-cursor]') as HTMLElement | null;
      const interactive = el?.closest('a, button, input, select, textarea, [role="button"]');
      setHoverLabel(cursorTarget?.dataset.cursor || null);
      setIsPointer(Boolean(interactive || cursorTarget));
    };

    const tick = () => {
      curX += (targetX - curX) * 0.45;
      curY += (targetY - curY) * 0.45;
      ringX += (targetX - ringX) * 0.14;
      ringY += (targetY - ringY) * 0.14;

      if (dotRef.current) {
        dotRef.current.style.transform = `translate3d(${curX - 3}px, ${curY - 3}px, 0)`;
      }
      if (ringRef.current) {
        const size = hoverLabel || overrideLabel ? 76 : isPointer ? 48 : 34;
        ringRef.current.style.width = `${size}px`;
        ringRef.current.style.height = `${size}px`;
        ringRef.current.style.transform = `translate3d(${ringX - size / 2}px, ${ringY - size / 2}px, 0)`;
      }
      raf = requestAnimationFrame(tick);
    };

    window.addEventListener('mousemove', onMove, { passive: true });
    raf = requestAnimationFrame(tick);

    return () => {
      document.body.classList.remove('custom-cursor-active');
      window.removeEventListener('mousemove', onMove);
      cancelAnimationFrame(raf);
    };
  }, [hoverLabel, isPointer, overrideLabel]);

  if (!enabled) return null;
  const activeLabel = overrideLabel || hoverLabel;

  return (
    <div className="pointer-events-none fixed inset-0 z-[95] hidden md:block">
      <div
        ref={dotRef}
        className="fixed top-0 left-0 h-1.5 w-1.5 rounded-full bg-white mix-blend-difference"
      />
      <div
        ref={ringRef}
        className="fixed top-0 left-0 flex items-center justify-center rounded-full border border-white/55 transition-[width,height,background-color,border-color] duration-200"
        style={{
          backgroundColor: activeLabel ? 'rgba(28, 105, 212, 0.22)' : 'transparent',
          borderColor: activeLabel ? 'rgba(255,255,255,0.9)' : 'rgba(255,255,255,0.42)',
        }}
      >
        {activeLabel && (
          <span className="font-mono-tech text-[9px] font-semibold tracking-[0.14em] text-white uppercase whitespace-nowrap">
            {activeLabel}
          </span>
        )}
      </div>
    </div>
  );
}
