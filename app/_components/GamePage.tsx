'use client';

import { useRef } from 'react';
import { useGameState } from '@/app/_hooks/useGameState';
import { useGameLoop } from '@/app/_hooks/useGameLoop';
import { useKeyboard } from '@/app/_hooks/useKeyboard';
import { useTouch } from '@/app/_hooks/useTouch';
import { useAnimationQueue } from '@/app/_hooks/useAnimationQueue';
import GameBoard from './GameBoard';
import GameLayout from './GameLayout';
import { AnimEvent } from '@/app/_lib/game/types';

export default function GamePage() {
  const {
    particlesRef,
    shakeOffset,
    floatTexts,
    enqueue,
    tickAnimations,
  } = useAnimationQueue();

  const { state, dispatch } = useGameState((events: AnimEvent[]) => {
    enqueue(events);
  });

  const isRunning = state.phase !== 'idle' && state.phase !== 'gameover';
  const isActive = state.phase === 'falling' || state.phase === 'locking';

  useGameLoop((deltaMs) => {
    tickAnimations(deltaMs);
    if (isRunning) {
      dispatch({ type: 'TICK', deltaMs });
    }
  }, true);

  useKeyboard(dispatch, isActive);

  const boardDivRef = useRef<HTMLDivElement>(null);
  useTouch(boardDivRef, dispatch, isActive);

  return (
    <GameLayout
      nextQueue={state.nextQueue}
      score={state.score}
      highScore={state.highScore}
      level={state.level}
      chainCount={state.chainCount}
      floatTexts={floatTexts}
      shakeOffset={shakeOffset}
      phase={state.phase}
      dispatch={dispatch}
    >
      <GameBoard
        board={state.board}
        tsumo={state.tsumo}
        particlesRef={particlesRef}
        touchRef={boardDivRef}
      />
    </GameLayout>
  );
}
