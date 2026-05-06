'use client';

import { Tsumo } from '@/app/_lib/game/types';
import { COLOR_HEX } from '@/app/_lib/game/constants';
import { getChildPosition } from '@/app/_lib/game/tsumo';

interface Props {
  nextQueue: [Tsumo, Tsumo];
}

function PuyoDot({ color }: { color: string | null }) {
  const hex = color ? (COLOR_HEX[color] ?? '#555') : '#222';
  return (
    <div
      className="w-8 h-8 rounded-full"
      style={{
        background: color
          ? `radial-gradient(circle at 35% 35%, ${lighten(hex)}, ${hex})`
          : '#1a1a2e',
        boxShadow: color ? `0 0 8px ${hex}88` : 'none',
      }}
    />
  );
}

function lighten(hex: string): string {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.min(255, ((n >> 16) & 0xff) + 80);
  const g = Math.min(255, ((n >> 8) & 0xff) + 80);
  const b = Math.min(255, (n & 0xff) + 80);
  return `rgb(${r},${g},${b})`;
}

function TsumoPreview({ tsumo, label }: { tsumo: Tsumo; label: string }) {
  const child = getChildPosition(tsumo);
  // Normalize positions to 0-based for display
  const axisPos = { row: tsumo.axisRow, col: tsumo.axisCol };
  const childPos = { row: child.row, col: child.col };

  const minRow = Math.min(axisPos.row, childPos.row);
  const minCol = Math.min(axisPos.col, childPos.col);
  const rows = Math.max(axisPos.row, childPos.row) - minRow + 1;
  const cols = Math.max(axisPos.col, childPos.col) - minCol + 1;

  const grid: (string | null)[][] = Array.from({ length: rows }, () =>
    Array(cols).fill(null)
  );
  grid[axisPos.row - minRow][axisPos.col - minCol] = tsumo.axisColor;
  grid[childPos.row - minRow][childPos.col - minCol] = tsumo.childColor;

  return (
    <div className="flex flex-col items-center gap-1">
      <span className="text-xs text-indigo-300 uppercase tracking-widest">{label}</span>
      <div className="flex flex-col gap-1">
        {grid.map((row, ri) => (
          <div key={ri} className="flex gap-1">
            {row.map((color, ci) => (
              <PuyoDot key={ci} color={color} />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export default function NextPiecePanel({ nextQueue }: Props) {
  return (
    <div
      className="flex flex-col gap-6 p-4 rounded-xl"
      style={{
        background: 'rgba(10,10,30,0.7)',
        border: '1px solid rgba(100,120,255,0.2)',
        backdropFilter: 'blur(12px)',
        minWidth: 96,
      }}
    >
      <TsumoPreview tsumo={nextQueue[0]} label="Next" />
      <TsumoPreview tsumo={nextQueue[1]} label="After" />
    </div>
  );
}
