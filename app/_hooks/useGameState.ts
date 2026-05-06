'use client';

import { useReducer, useRef, useEffect } from 'react';
import {
  GameState, GameAction, Tsumo, AnimEvent,
} from '@/app/_lib/game/types';
import {
  SPAWN_AXIS_COL, SPAWN_AXIS_ROW,
  LOCK_DELAY_MS, LOCK_RESET_MAX, RESOLVE_STEP_MS,
  GRAVITY_MS_PER_CELL, SOFT_DROP_GRAVITY_MS,
} from '@/app/_lib/game/constants';
import {
  createBoard, cloneBoard, applyGravity, resolveChain, getBoardAfterChain,
} from '@/app/_lib/game/board';
import {
  createSpawnTsumo, moveTsumo, rotateTsumo,
  dropOnce, hardDrop, getChildPosition,
} from '@/app/_lib/game/tsumo';
import { levelForScore } from '@/app/_lib/game/score';
import { TsumoGenerator } from '@/app/_lib/game/generator';
import { loadHighScore, saveHighScore } from '@/app/_lib/game/storage';

function makeTsumo(gen: TsumoGenerator): Tsumo {
  const [a, b] = gen.next();
  return createSpawnTsumo(a, b);
}

function initialState(): GameState {
  return {
    board: createBoard(),
    tsumo: null,
    nextQueue: [
      { axisCol: SPAWN_AXIS_COL, axisRow: SPAWN_AXIS_ROW, rotation: 0, axisColor: null, childColor: null },
      { axisCol: SPAWN_AXIS_COL, axisRow: SPAWN_AXIS_ROW, rotation: 0, axisColor: null, childColor: null },
    ],
    phase: 'idle',
    score: 0,
    highScore: 0,
    level: 0,
    chainCount: 0,
    gravityTimer: 0,
    lockTimer: 0,
    lockResetCount: 0,
    pendingChain: [],
    resolveTimer: 0,
    animEvents: [],
  };
}

function placeTsumoOnBoard(state: GameState): GameState {
  const { board, tsumo } = state;
  if (!tsumo) return state;

  const next = cloneBoard(board);
  const child = getChildPosition(tsumo);
  next[tsumo.axisRow][tsumo.axisCol] = { color: tsumo.axisColor };
  next[child.row][child.col] = { color: tsumo.childColor };

  const { board: settled } = applyGravity(next);
  return { ...state, board: settled, tsumo: null };
}

function spawnNext(state: GameState, gen: TsumoGenerator): GameState {
  const [first, second] = state.nextQueue;
  const newNext: [Tsumo, Tsumo] = [second, makeTsumo(gen)];
  const tsumo = first;

  // game over check
  const child = getChildPosition(tsumo);
  const isBlocked =
    state.board[tsumo.axisRow][tsumo.axisCol].color !== null ||
    state.board[child.row][child.col].color !== null;

  if (isBlocked) {
    const newHigh = Math.max(state.score, state.highScore);
    if (newHigh > state.highScore) saveHighScore(newHigh);
    return { ...state, phase: 'gameover', highScore: newHigh, nextQueue: newNext };
  }

  return {
    ...state,
    tsumo,
    nextQueue: newNext,
    phase: 'falling',
    gravityTimer: 0,
    lockTimer: 0,
    lockResetCount: 0,
    animEvents: [],
  };
}

function reducer(state: GameState, action: GameAction, gen: TsumoGenerator): GameState {
  switch (action.type) {
    case 'START':
    case 'RESTART': {
      const highScore = action.type === 'RESTART' ? state.highScore : loadHighScore();
      const s = initialState();
      const t1 = makeTsumo(gen);
      const t2 = makeTsumo(gen);
      return spawnNext(
        { ...s, highScore, nextQueue: [t1, t2] },
        gen
      );
    }

    case 'TICK': {
      const { deltaMs } = action;
      const { phase } = state;

      if (phase === 'falling') {
        const gravityMs = GRAVITY_MS_PER_CELL[Math.min(state.level, GRAVITY_MS_PER_CELL.length - 1)];
        const newTimer = state.gravityTimer + deltaMs;

        if (newTimer >= gravityMs) {
          const tsumo = state.tsumo!;
          const dropped = dropOnce(state.board, tsumo);
          if (dropped) {
            return { ...state, tsumo: dropped, gravityTimer: newTimer - gravityMs };
          } else {
            return { ...state, gravityTimer: 0, lockTimer: 0, phase: 'locking', animEvents: [] };
          }
        }
        return { ...state, gravityTimer: newTimer };
      }

      if (phase === 'locking') {
        const newLock = state.lockTimer + deltaMs;
        if (newLock >= LOCK_DELAY_MS) {
          const placed = placeTsumoOnBoard(state);
          const pendingChain = resolveChain(placed.board);
          const finalBoard = getBoardAfterChain(placed.board);

          const animEvents: AnimEvent[] = [];
          if (pendingChain.length > 0) {
            const step = pendingChain[0];
            animEvents.push({ type: 'shake', intensity: Math.min(pendingChain.length, 5) });
            for (const g of step.cleared) {
              animEvents.push({ type: 'clear', cells: g.cells, color: g.color });
            }
            for (const cell of step.ojamaCells) {
              animEvents.push({ type: 'clear', cells: [cell], color: 'garbage' });
            }
          }

          return {
            ...placed,
            board: finalBoard,
            phase: 'resolving',
            pendingChain,
            resolveTimer: 0,
            chainCount: 0,
            animEvents,
          };
        }
        return { ...state, lockTimer: newLock };
      }

      if (phase === 'resolving') {
        if (state.pendingChain.length === 0) {
          return spawnNext({ ...state, animEvents: [] }, gen);
        }

        const newTimer = state.resolveTimer + deltaMs;
        if (newTimer >= RESOLVE_STEP_MS) {
          const [current, ...rest] = state.pendingChain;
          const newScore = state.score + current.scoreGained;
          const newLevel = levelForScore(newScore);
          const newChain = state.chainCount + 1;

          const allCleared = current.cleared.flatMap(g => g.cells);
          const chainX = allCleared.length > 0
            ? allCleared.reduce((s, c) => s + c.col, 0) / allCleared.length * 48 + 24
            : 150;
          const chainY = allCleared.length > 0
            ? allCleared.reduce((s, c) => s + c.row, 0) / allCleared.length * 48 + 24
            : 300;

          const animEvents: AnimEvent[] = [
            { type: 'chain', count: newChain, x: chainX, y: chainY },
          ];

          if (newLevel > state.level) {
            animEvents.push({ type: 'levelup' });
          }

          if (rest.length > 0) {
            const next = rest[0];
            animEvents.push({ type: 'shake', intensity: Math.min(newChain + 1, 5) });
            for (const g of next.cleared) {
              animEvents.push({ type: 'clear', cells: g.cells, color: g.color });
            }
          }

          return {
            ...state,
            score: newScore,
            highScore: Math.max(newScore, state.highScore),
            level: newLevel,
            chainCount: newChain,
            pendingChain: rest,
            resolveTimer: 0,
            animEvents,
          };
        }

        return { ...state, resolveTimer: newTimer };
      }

      return state;
    }

    case 'MOVE': {
      if (state.phase !== 'falling' && state.phase !== 'locking') return state;
      if (!state.tsumo) return state;
      const moved = moveTsumo(state.board, state.tsumo, action.dx);
      if (!moved) return state;

      const inLock = state.phase === 'locking';
      const newReset = inLock ? state.lockResetCount + 1 : state.lockResetCount;
      const resetTimer = inLock && newReset <= LOCK_RESET_MAX;

      return {
        ...state,
        tsumo: moved,
        lockResetCount: newReset,
        lockTimer: resetTimer ? 0 : state.lockTimer,
      };
    }

    case 'ROTATE': {
      if (state.phase !== 'falling' && state.phase !== 'locking') return state;
      if (!state.tsumo) return state;
      const rotated = rotateTsumo(state.board, state.tsumo, action.cw);
      if (!rotated) return state;

      const inLock = state.phase === 'locking';
      const newReset = inLock ? state.lockResetCount + 1 : state.lockResetCount;
      const resetTimer = inLock && newReset <= LOCK_RESET_MAX;

      return {
        ...state,
        tsumo: rotated,
        lockResetCount: newReset,
        lockTimer: resetTimer ? 0 : state.lockTimer,
      };
    }

    case 'SOFT_DROP': {
      if (state.phase !== 'falling') return state;
      if (!state.tsumo) return state;
      const newTimer = state.gravityTimer + (GRAVITY_MS_PER_CELL[0] / SOFT_DROP_GRAVITY_MS);
      const gravityMs = GRAVITY_MS_PER_CELL[Math.min(state.level, GRAVITY_MS_PER_CELL.length - 1)];

      if (state.gravityTimer + 1 >= gravityMs) {
        const dropped = dropOnce(state.board, state.tsumo);
        if (dropped) {
          return { ...state, tsumo: dropped, gravityTimer: 0, score: state.score + 1 };
        } else {
          return { ...state, gravityTimer: 0, lockTimer: 0, phase: 'locking' };
        }
      }
      return { ...state, gravityTimer: newTimer };
    }

    case 'HARD_DROP': {
      if (state.phase !== 'falling' && state.phase !== 'locking') return state;
      if (!state.tsumo) return state;

      const dropped = hardDrop(state.board, state.tsumo);
      const rowsDropped = dropped.axisRow - state.tsumo.axisRow;
      const placed = placeTsumoOnBoard({ ...state, tsumo: dropped });
      const pendingChain = resolveChain(placed.board);
      const finalBoard = getBoardAfterChain(placed.board);
      const newScore = state.score + rowsDropped * 2;

      const animEvents: AnimEvent[] = [];
      if (pendingChain.length > 0) {
        animEvents.push({ type: 'shake', intensity: Math.min(pendingChain.length, 5) });
        const step = pendingChain[0];
        for (const g of step.cleared) {
          animEvents.push({ type: 'clear', cells: g.cells, color: g.color });
        }
      }

      return {
        ...placed,
        board: finalBoard,
        score: newScore,
        highScore: Math.max(newScore, state.highScore),
        phase: 'resolving',
        pendingChain,
        resolveTimer: 0,
        chainCount: 0,
        animEvents,
      };
    }

    default:
      return state;
  }
}

export function useGameState(onAnimEvents: (events: AnimEvent[]) => void) {
  const genRef = useRef<TsumoGenerator>(new TsumoGenerator());

  const [state, dispatch] = useReducer(
    (s: GameState, a: GameAction) => {
      const next = reducer(s, a, genRef.current);
      return next;
    },
    undefined,
    () => initialState()
  );

  // forward anim events to animation queue
  const prevAnimRef = useRef<AnimEvent[]>([]);
  useEffect(() => {
    if (state.animEvents !== prevAnimRef.current && state.animEvents.length > 0) {
      prevAnimRef.current = state.animEvents;
      onAnimEvents(state.animEvents);
    }
  });

  return { state, dispatch };
}
