import { Board, Tsumo, Rotation } from './types';
import { BOARD_COLS, BOARD_ROWS, SPAWN_AXIS_COL, SPAWN_AXIS_ROW } from './constants';

const CHILD_OFFSET: Record<Rotation, [number, number]> = {
  0: [-1,  0],
  1: [ 0,  1],
  2: [ 1,  0],
  3: [ 0, -1],
};

export function getChildPosition(tsumo: Tsumo): { row: number; col: number } {
  const [dr, dc] = CHILD_OFFSET[tsumo.rotation];
  return { row: tsumo.axisRow + dr, col: tsumo.axisCol + dc };
}

function isInBounds(row: number, col: number): boolean {
  return row >= 0 && row < BOARD_ROWS && col >= 0 && col < BOARD_COLS;
}

export function canPlace(board: Board, tsumo: Tsumo): boolean {
  const { row: ar, col: ac } = { row: tsumo.axisRow, col: tsumo.axisCol };
  const { row: cr, col: cc } = getChildPosition(tsumo);

  if (!isInBounds(ar, ac) || !isInBounds(cr, cc)) return false;
  if (board[ar][ac].color !== null) return false;
  if (board[cr][cc].color !== null) return false;
  return true;
}

export function createSpawnTsumo(axisColor: import('./types').PuyoColor, childColor: import('./types').PuyoColor): Tsumo {
  return {
    axisCol: SPAWN_AXIS_COL,
    axisRow: SPAWN_AXIS_ROW,
    rotation: 0,
    axisColor,
    childColor,
  };
}

export function moveTsumo(board: Board, tsumo: Tsumo, dx: -1 | 1): Tsumo | null {
  const moved: Tsumo = { ...tsumo, axisCol: tsumo.axisCol + dx };
  return canPlace(board, moved) ? moved : null;
}

export function rotateTsumo(board: Board, tsumo: Tsumo, cw: boolean): Tsumo | null {
  const newRotation = ((tsumo.rotation + (cw ? 1 : -1) + 4) % 4) as Rotation;
  const rotated: Tsumo = { ...tsumo, rotation: newRotation };

  const kicks: Array<[number, number]> = [[0, 0], [0, 1], [0, -1]];

  // Floor kick: when child would end up below axis (rotation=2), allow moving axis up
  if (newRotation === 2) {
    kicks.push([-1, 0]);
  }

  for (const [dr, dc] of kicks) {
    const candidate: Tsumo = {
      ...rotated,
      axisRow: rotated.axisRow + dr,
      axisCol: rotated.axisCol + dc,
    };
    if (canPlace(board, candidate)) return candidate;
  }

  return null;
}

export function dropOnce(board: Board, tsumo: Tsumo): Tsumo | null {
  const dropped: Tsumo = { ...tsumo, axisRow: tsumo.axisRow + 1 };
  return canPlace(board, dropped) ? dropped : null;
}

export function hardDrop(board: Board, tsumo: Tsumo): Tsumo {
  let current = tsumo;
  for (;;) {
    const next = dropOnce(board, current);
    if (!next) return current;
    current = next;
  }
}

export function getGhostTsumo(board: Board, tsumo: Tsumo): Tsumo {
  return hardDrop(board, tsumo);
}
