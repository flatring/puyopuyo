'use client';

import { useEffect, useRef } from 'react';
import { GameAction } from '@/app/_lib/game/types';

type Dispatch = (action: GameAction) => void;

export function useTouch(
  elementRef: React.RefObject<HTMLElement | null>,
  dispatch: Dispatch,
  active: boolean
): void {
  const activeRef = useRef(active);
  activeRef.current = active;
  const dispatchRef = useRef(dispatch);
  dispatchRef.current = dispatch;

  useEffect(() => {
    const el = elementRef.current;
    if (!el) return;

    let startX = 0;
    let startY = 0;
    let startTime = 0;

    function onTouchStart(e: TouchEvent) {
      const t = e.touches[0];
      startX = t.clientX;
      startY = t.clientY;
      startTime = Date.now();
    }

    function onTouchEnd(e: TouchEvent) {
      const t = e.changedTouches[0];
      const dx = t.clientX - startX;
      const dy = t.clientY - startY;
      const dt = Date.now() - startTime;
      const d = dispatchRef.current;

      if (!activeRef.current) {
        d({ type: 'START' });
        return;
      }

      const absDx = Math.abs(dx);
      const absDy = Math.abs(dy);

      // swipe horizontal
      if (absDx > 30 && absDx > absDy) {
        d({ type: 'MOVE', dx: dx > 0 ? 1 : -1 });
        return;
      }

      // flick down (hard drop)
      if (absDy > 60 && dy > 0 && absDy > absDx && dt < 200) {
        const velocity = absDy / dt;
        if (velocity > 0.8) {
          d({ type: 'HARD_DROP' });
          return;
        }
      }

      // swipe down (soft drop)
      if (absDy > 40 && dy > 0 && absDy > absDx) {
        d({ type: 'SOFT_DROP' });
        return;
      }

      // tap to rotate
      if (absDx < 15 && absDy < 15) {
        const rect = (el as HTMLElement).getBoundingClientRect();
        const relX = t.clientX - rect.left;
        const cw = relX > rect.width / 2;
        d({ type: 'ROTATE', cw });
        return;
      }
    }

    el.addEventListener('touchstart', onTouchStart, { passive: true });
    el.addEventListener('touchend', onTouchEnd, { passive: true });
    return () => {
      el.removeEventListener('touchstart', onTouchStart);
      el.removeEventListener('touchend', onTouchEnd);
    };
  }, [elementRef]);
}
