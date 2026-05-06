'use client';

import { useEffect, useRef } from 'react';
import { GameAction } from '@/app/_lib/game/types';

const DAS_MS = 167;
const ARR_MS = 33;

type Dispatch = (action: GameAction) => void;

export function useKeyboard(dispatch: Dispatch, active: boolean): void {
  const activeRef = useRef(active);
  activeRef.current = active;
  const dispatchRef = useRef(dispatch);
  dispatchRef.current = dispatch;

  useEffect(() => {
    const heldKeys = new Map<string, ReturnType<typeof setTimeout>>();
    const intervals = new Map<string, ReturnType<typeof setInterval>>();

    function fireAction(key: string) {
      if (!activeRef.current) return;
      const d = dispatchRef.current;
      switch (key) {
        case 'ArrowLeft':  d({ type: 'MOVE', dx: -1 }); break;
        case 'ArrowRight': d({ type: 'MOVE', dx: 1 }); break;
        case 'ArrowDown':  d({ type: 'SOFT_DROP' }); break;
        case 'ArrowUp':    d({ type: 'ROTATE', cw: true }); break;
        case 'KeyZ':       d({ type: 'ROTATE', cw: false }); break;
        case 'Space':      d({ type: 'HARD_DROP' }); break;
      }
    }

    function onKeyDown(e: KeyboardEvent) {
      const key = e.code;
      if (heldKeys.has(key)) return;

      if (['ArrowLeft','ArrowRight','ArrowDown','ArrowUp','KeyZ','Space'].includes(key)) {
        e.preventDefault();
      }

      if (!activeRef.current) {
        if (key === 'Space' || key === 'Enter') dispatchRef.current({ type: 'START' });
        return;
      }

      fireAction(key);

      if (['ArrowLeft', 'ArrowRight', 'ArrowDown'].includes(key)) {
        const timeout = setTimeout(() => {
          const interval = setInterval(() => fireAction(key), ARR_MS);
          intervals.set(key, interval);
        }, DAS_MS);
        heldKeys.set(key, timeout);
      } else {
        heldKeys.set(key, 0 as unknown as ReturnType<typeof setTimeout>);
      }
    }

    function onKeyUp(e: KeyboardEvent) {
      const key = e.code;
      const timeout = heldKeys.get(key);
      if (timeout) clearTimeout(timeout);
      heldKeys.delete(key);

      const interval = intervals.get(key);
      if (interval) clearInterval(interval);
      intervals.delete(key);
    }

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      heldKeys.forEach(t => clearTimeout(t));
      intervals.forEach(i => clearInterval(i));
    };
  }, []);
}
