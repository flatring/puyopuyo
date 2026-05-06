'use client';

import { useRef, useEffect, forwardRef, useImperativeHandle, MutableRefObject } from 'react';
import { Board, Tsumo, Particle } from '@/app/_lib/game/types';
import { CELL_SIZE_PX, BOARD_COLS, BOARD_ROWS, VISIBLE_ROWS, COLOR_HEX } from '@/app/_lib/game/constants';
import { getChildPosition, getGhostTsumo } from '@/app/_lib/game/tsumo';

interface Props {
  board: Board;
  tsumo: Tsumo | null;
  particlesRef: MutableRefObject<Particle[]>;
  touchRef: MutableRefObject<HTMLDivElement | null>;
}

export interface GameBoardHandle {
  draw: () => void;
}

const EYE_ANIM_SPEED = 1.5;

function drawPuyo(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  color: string,
  alpha: number,
  eyePhase: number,
  isGhost: boolean
) {
  const r = CELL_SIZE_PX * 0.44;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(cx, cy);

  if (!isGhost) {
    ctx.shadowColor = color;
    ctx.shadowBlur = 14;
  }

  // body
  const grad = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.05, 0, 0, r);
  grad.addColorStop(0, lighten(color, 0.5));
  grad.addColorStop(1, darken(color, 0.25));

  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fillStyle = isGhost ? 'transparent' : grad;
  ctx.fill();

  if (isGhost) {
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 4]);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
    return;
  }

  // gloss
  ctx.shadowBlur = 0;
  const gloss = ctx.createRadialGradient(-r * 0.3, -r * 0.4, 0, -r * 0.2, -r * 0.3, r * 0.55);
  gloss.addColorStop(0, 'rgba(255,255,255,0.55)');
  gloss.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fillStyle = gloss;
  ctx.fill();

  // eyes (skip for garbage)
  if (color !== COLOR_HEX['garbage']) {
    const eyeY = -r * 0.1 + Math.sin(eyePhase) * 1.5;
    const eyeR = r * 0.18;
    const pupilR = eyeR * 0.55;
    const eyeSpacing = r * 0.35;

    for (const sign of [-1, 1]) {
      const ex = sign * eyeSpacing;
      // white
      ctx.beginPath();
      ctx.ellipse(ex, eyeY, eyeR, eyeR * 1.1, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'white';
      ctx.fill();
      // pupil
      ctx.beginPath();
      ctx.arc(ex, eyeY + eyeR * 0.15, pupilR, 0, Math.PI * 2);
      ctx.fillStyle = '#111';
      ctx.fill();
    }
  }

  ctx.restore();
}

function lighten(hex: string, amount: number): string {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.min(255, ((n >> 16) & 0xff) + Math.round(255 * amount));
  const g = Math.min(255, ((n >> 8) & 0xff) + Math.round(255 * amount));
  const b = Math.min(255, (n & 0xff) + Math.round(255 * amount));
  return `rgb(${r},${g},${b})`;
}

function darken(hex: string, amount: number): string {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.max(0, ((n >> 16) & 0xff) - Math.round(255 * amount));
  const g = Math.max(0, ((n >> 8) & 0xff) - Math.round(255 * amount));
  const b = Math.max(0, (n & 0xff) - Math.round(255 * amount));
  return `rgb(${r},${g},${b})`;
}

const GameBoard = forwardRef<GameBoardHandle, Props>(function GameBoard(
  { board, tsumo, particlesRef, touchRef },
  ref
) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const particleCanvasRef = useRef<HTMLCanvasElement>(null);
  const eyePhaseRef = useRef(0);
  const rafRef = useRef<number>(0);

  const boardRef = useRef(board);
  const tsumoRef = useRef(tsumo);
  boardRef.current = board;
  tsumoRef.current = tsumo;

  useImperativeHandle(ref, () => ({
    draw: () => { /* triggered externally */ },
  }));

  useEffect(() => {
    const canvas = canvasRef.current;
    const pCanvas = particleCanvasRef.current;
    if (!canvas || !pCanvas) return;

    const dpr = window.devicePixelRatio || 1;
    const W = CELL_SIZE_PX * BOARD_COLS;
    const H = CELL_SIZE_PX * VISIBLE_ROWS;

    canvas.width = W * dpr;
    canvas.height = H * dpr;
    canvas.style.width = `${W}px`;
    canvas.style.height = `${H}px`;

    pCanvas.width = W * dpr;
    pCanvas.height = H * dpr;
    pCanvas.style.width = `${W}px`;
    pCanvas.style.height = `${H}px`;

    const ctx = canvas.getContext('2d')!;
    ctx.scale(dpr, dpr);
    const pCtx = pCanvas.getContext('2d')!;
    pCtx.scale(dpr, dpr);

    let lastTime = 0;

    const loop = (time: number) => {
      const dt = lastTime ? (time - lastTime) / 1000 : 0;
      lastTime = time;
      eyePhaseRef.current += dt * EYE_ANIM_SPEED;

      const b = boardRef.current;
      const t = tsumoRef.current;

      // --- Board canvas ---
      ctx.clearRect(0, 0, W, H);

      // grid
      ctx.strokeStyle = 'rgba(100,120,255,0.08)';
      ctx.lineWidth = 1;
      for (let c = 0; c <= BOARD_COLS; c++) {
        ctx.beginPath();
        ctx.moveTo(c * CELL_SIZE_PX, 0);
        ctx.lineTo(c * CELL_SIZE_PX, H);
        ctx.stroke();
      }
      for (let r = 0; r <= VISIBLE_ROWS; r++) {
        ctx.beginPath();
        ctx.moveTo(0, r * CELL_SIZE_PX);
        ctx.lineTo(W, r * CELL_SIZE_PX);
        ctx.stroke();
      }

      // ghost
      if (t) {
        const ghost = getGhostTsumo(b, t);
        const ghostChild = getChildPosition(ghost);
        const ghostVisible = ghost.axisRow !== t.axisRow || ghost.axisCol !== t.axisCol;
        if (ghostVisible) {
          const axisHex = ghost.axisColor ? (COLOR_HEX[ghost.axisColor] ?? '#888') : '#888';
          const childHex = ghost.childColor ? (COLOR_HEX[ghost.childColor] ?? '#888') : '#888';
          if (ghost.axisRow >= 1) {
            drawPuyo(ctx,
              (ghost.axisCol + 0.5) * CELL_SIZE_PX,
              (ghost.axisRow - 1 + 0.5) * CELL_SIZE_PX,
              axisHex, 0.3, 0, true);
          }
          if (ghostChild.row >= 1) {
            drawPuyo(ctx,
              (ghostChild.col + 0.5) * CELL_SIZE_PX,
              (ghostChild.row - 1 + 0.5) * CELL_SIZE_PX,
              childHex, 0.3, 0, true);
          }
        }
      }

      // board cells (skip hidden row 0)
      for (let row = 1; row < BOARD_ROWS; row++) {
        for (let col = 0; col < BOARD_COLS; col++) {
          const cell = b[row][col];
          if (!cell.color) continue;
          const hex = COLOR_HEX[cell.color] ?? '#888';
          drawPuyo(
            ctx,
            (col + 0.5) * CELL_SIZE_PX,
            (row - 1 + 0.5) * CELL_SIZE_PX,
            hex, 1, eyePhaseRef.current + col * 0.7 + row * 0.3, false
          );
        }
      }

      // active tsumo
      if (t) {
        const axisHex = t.axisColor ? (COLOR_HEX[t.axisColor] ?? '#888') : '#888';
        const childHex = t.childColor ? (COLOR_HEX[t.childColor] ?? '#888') : '#888';
        const child = getChildPosition(t);
        if (t.axisRow >= 1) {
          drawPuyo(ctx,
            (t.axisCol + 0.5) * CELL_SIZE_PX,
            (t.axisRow - 1 + 0.5) * CELL_SIZE_PX,
            axisHex, 1, eyePhaseRef.current, false);
        }
        if (child.row >= 1) {
          drawPuyo(ctx,
            (child.col + 0.5) * CELL_SIZE_PX,
            (child.row - 1 + 0.5) * CELL_SIZE_PX,
            childHex, 1, eyePhaseRef.current + 1.2, false);
        }
      }

      // --- Particle canvas ---
      pCtx.clearRect(0, 0, W, H);
      for (const p of particlesRef.current) {
        pCtx.save();
        pCtx.globalAlpha = p.life;
        pCtx.shadowColor = p.color;
        pCtx.shadowBlur = 8;
        pCtx.beginPath();
        pCtx.arc(p.x, p.y, p.radius * p.life, 0, Math.PI * 2);
        pCtx.fillStyle = p.color;
        pCtx.fill();
        pCtx.restore();
      }

      rafRef.current = requestAnimationFrame(loop);
    };

    rafRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafRef.current);
  }, [particlesRef]);

  const W = CELL_SIZE_PX * BOARD_COLS;
  const H = CELL_SIZE_PX * VISIBLE_ROWS;

  return (
    <div
      ref={touchRef}
      className="relative"
      style={{ width: W, height: H }}
    >
      <canvas ref={canvasRef} className="absolute inset-0 rounded-lg" />
      <canvas
        ref={particleCanvasRef}
        className="absolute inset-0 rounded-lg pointer-events-none"
      />
    </div>
  );
});

export default GameBoard;
