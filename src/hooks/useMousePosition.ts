import { useEffect, useRef, useState } from 'react';

export interface MouseState {
  x: number;
  y: number;
  normX: number;
  normY: number;
}

export function useMousePosition() {
  const ref = useRef<MouseState>({ x: 0, y: 0, normX: 0, normY: 0 });
  const [isTouch, setIsTouch] = useState(false);

  useEffect(() => {
    const touch =
      window.matchMedia('(pointer: coarse)').matches ||
      'ontouchstart' in window;
    setIsTouch(touch);

    const onMove = (e: PointerEvent) => {
      const w = window.innerWidth || 1;
      const h = window.innerHeight || 1;
      ref.current.x = e.clientX;
      ref.current.y = e.clientY;
      ref.current.normX = (e.clientX / w) * 2 - 1;
      ref.current.normY = (e.clientY / h) * 2 - 1;
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, []);

  return { mouseRef: ref, isTouch };
}
