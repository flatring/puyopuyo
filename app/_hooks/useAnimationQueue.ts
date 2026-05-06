'use client';

import { useRef, useState, useCallback } from 'react';
import { AnimEvent, Particle, SpringState, FloatText } from '@/app/_lib/game/types';
import { CELL_SIZE_PX, COLOR_HEX } from '@/app/_lib/game/constants';

let floatTextId = 0;

export function useAnimationQueue() {
  const particlesRef = useRef<Particle[]>([]);
  const springsRef = useRef<Map<string, SpringState>>(new Map());
  const shakeRef = useRef({ intensity: 0, t: 0 });
  const [shakeOffset, setShakeOffset] = useState({ x: 0, y: 0 });
  const floatTextsRef = useRef<FloatText[]>([]);
  const [floatTexts, setFloatTexts] = useState<FloatText[]>([]);

  const enqueue = useCallback((events: AnimEvent[]) => {
    for (const ev of events) {
      if (ev.type === 'clear') {
        const hex = ev.color ? (COLOR_HEX[ev.color] ?? '#ffffff') : '#ffffff';
        for (const cell of ev.cells) {
          const cx = (cell.col + 0.5) * CELL_SIZE_PX;
          const cy = (cell.row + 0.5) * CELL_SIZE_PX;
          const count = 8 + Math.floor(Math.random() * 5);
          for (let i = 0; i < count; i++) {
            const angle = (i / count) * Math.PI * 2 + Math.random() * 0.4;
            const speed = 60 + Math.random() * 80;
            particlesRef.current.push({
              x: cx, y: cy,
              vx: Math.cos(angle) * speed,
              vy: Math.sin(angle) * speed,
              life: 1,
              color: hex,
              radius: 3 + Math.random() * 4,
            });
          }
        }
      }

      if (ev.type === 'chain') {
        const id = ++floatTextId;
        const text: FloatText = {
          id,
          label: ev.count >= 2 ? `${ev.count} Chain!` : 'Clear!',
          x: ev.x,
          y: ev.y,
        };
        floatTextsRef.current = [...floatTextsRef.current, text];
        setFloatTexts([...floatTextsRef.current]);
        setTimeout(() => {
          floatTextsRef.current = floatTextsRef.current.filter(t => t.id !== id);
          setFloatTexts([...floatTextsRef.current]);
        }, 1300);
      }

      if (ev.type === 'shake') {
        shakeRef.current = { intensity: ev.intensity, t: 0 };
      }
    }
  }, []);

  const tickAnimations = useCallback((deltaMs: number) => {
    const dt = deltaMs / 1000;

    // particles
    particlesRef.current = particlesRef.current
      .map(p => ({
        ...p,
        x: p.x + p.vx * dt,
        y: p.y + p.vy * dt,
        vx: p.vx * 0.92,
        vy: p.vy * 0.92 + 200 * dt,
        life: p.life - 0.035,
      }))
      .filter(p => p.life > 0);

    // screen shake
    const shake = shakeRef.current;
    if (shake.intensity > 0.1) {
      shake.t += dt;
      const decay = shake.intensity * Math.exp(-shake.t * 8);
      setShakeOffset({
        x: Math.sin(shake.t * 40) * decay * 8,
        y: Math.cos(shake.t * 33) * decay * 4,
      });
      if (decay < 0.1) {
        shakeRef.current = { intensity: 0, t: 0 };
        setShakeOffset({ x: 0, y: 0 });
      }
    }
  }, []);

  const removeFloatText = useCallback((id: number) => {
    floatTextsRef.current = floatTextsRef.current.filter(t => t.id !== id);
    setFloatTexts([...floatTextsRef.current]);
  }, []);

  return {
    particlesRef,
    springsRef,
    shakeOffset,
    floatTexts,
    enqueue,
    tickAnimations,
    removeFloatText,
  };
}
