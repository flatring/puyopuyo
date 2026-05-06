import { Board, Cell, ClearedGroup, ChainStepResult, PuyoColor } from './types';
import { BOARD_COLS, BOARD_ROWS, CHAIN_BONUS, COLOR_BONUS } from './constants';

export function createBoard(): Board {
  return Array.from({ length: BOARD_ROWS }, () =>
    Array.from({ length: BOARD_COLS }, (): Cell => ({ color: null }))
  );
}

export function cloneBoard(board: Board): Board {
  return board.map(row => row.map(cell => ({ ...cell })));
}

export function applyGravity(board: Board): { board: Board; moved: boolean } {
  const next = cloneBoard(board);
  let moved = false;

  for (let col = 0; col < BOARD_COLS; col++) {
    const stack: PuyoColor[] = [];
    for (let row = 0; row < BOARD_ROWS; row++) {
      if (next[row][col].color !== null) {
        stack.push(next[row][col].color);
      }
    }
    const emptyCount = BOARD_ROWS - stack.length;
    for (let row = 0; row < BOARD_ROWS; row++) {
      const newColor = row < emptyCount ? null : stack[row - emptyCount];
      if (next[row][col].color !== newColor) moved = true;
      next[row][col] = { color: newColor };
    }
  }

  return { board: next, moved };
}

export function findConnectedGroups(board: Board): ClearedGroup[] {
  const visited = new Uint8Array(BOARD_ROWS * BOARD_COLS);
  const groups: ClearedGroup[] = [];

  for (let startRow = 0; startRow < BOARD_ROWS; startRow++) {
    for (let startCol = 0; startCol < BOARD_COLS; startCol++) {
      const idx = startRow * BOARD_COLS + startCol;
      const color = board[startRow][startCol].color;
      if (!color || color === 'garbage' || visited[idx]) continue;

      const cells: Array<{ row: number; col: number }> = [];
      const queue: number[] = [idx];
      let head = 0;
      visited[idx] = 1;

      while (head < queue.length) {
        const cur = queue[head++];
        const r = Math.floor(cur / BOARD_COLS);
        const c = cur % BOARD_COLS;
        cells.push({ row: r, col: c });

        const neighbors = [
          [r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1],
        ];
        for (const [nr, nc] of neighbors) {
          if (nr < 0 || nr >= BOARD_ROWS || nc < 0 || nc >= BOARD_COLS) continue;
          const nIdx = nr * BOARD_COLS + nc;
          if (!visited[nIdx] && board[nr][nc].color === color) {
            visited[nIdx] = 1;
            queue.push(nIdx);
          }
        }
      }

      if (cells.length >= 4) {
        groups.push({ color, cells });
      }
    }
  }

  return groups;
}

export function findAdjacentGarbage(
  board: Board,
  clearedCells: Array<{ row: number; col: number }>
): Array<{ row: number; col: number }> {
  const seen = new Set<number>();
  const result: Array<{ row: number; col: number }> = [];

  for (const { row, col } of clearedCells) {
    const neighbors = [
      [row - 1, col], [row + 1, col], [row, col - 1], [row, col + 1],
    ];
    for (const [nr, nc] of neighbors) {
      if (nr < 0 || nr >= BOARD_ROWS || nc < 0 || nc >= BOARD_COLS) continue;
      const idx = nr * BOARD_COLS + nc;
      if (!seen.has(idx) && board[nr][nc].color === 'garbage') {
        seen.add(idx);
        result.push({ row: nr, col: nc });
      }
    }
  }

  return result;
}

export function clearCells(
  board: Board,
  cells: Array<{ row: number; col: number }>
): Board {
  const next = cloneBoard(board);
  for (const { row, col } of cells) {
    next[row][col] = { color: null };
  }
  return next;
}

function computeStepScore(groups: ClearedGroup[], chainNumber: number): number {
  const clearedCount = groups.reduce((n, g) => n + g.cells.length, 0);
  const chainBonus = CHAIN_BONUS[Math.min(chainNumber - 1, CHAIN_BONUS.length - 1)];
  const distinctColors = new Set(groups.map(g => g.color)).size;
  const colorBonus = COLOR_BONUS[Math.min(distinctColors, 4)] ?? 0;
  return clearedCount * (10 + chainBonus + colorBonus);
}

export function resolveChain(initialBoard: Board): ChainStepResult[] {
  let board = initialBoard;
  const results: ChainStepResult[] = [];

  for (;;) {
    const groups = findConnectedGroups(board);
    if (groups.length === 0) break;

    const allCleared = groups.flatMap(g => g.cells);
    const ojamaCells = findAdjacentGarbage(board, allCleared);

    board = clearCells(board, [...allCleared, ...ojamaCells]);
    const { board: settled } = applyGravity(board);
    board = settled;

    const scoreGained = computeStepScore(groups, results.length + 1);
    results.push({ cleared: groups, ojamaCells, scoreGained });
  }

  return results;
}

export function getBoardAfterChain(initialBoard: Board): Board {
  let board = initialBoard;

  for (;;) {
    const groups = findConnectedGroups(board);
    if (groups.length === 0) break;

    const allCleared = groups.flatMap(g => g.cells);
    const ojamaCells = findAdjacentGarbage(board, allCleared);
    board = clearCells(board, [...allCleared, ...ojamaCells]);
    const { board: settled } = applyGravity(board);
    board = settled;
  }

  return board;
}
