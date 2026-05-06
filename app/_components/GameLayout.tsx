'use client';

import { ReactNode } from 'react';
import { FloatText, GameAction, GamePhase, Tsumo } from '@/app/_lib/game/types';
import NextPiecePanel from './NextPiecePanel';
import ScorePanel from './ScorePanel';
import ChainFloatText from './ChainFloatText';
import TouchControls from './TouchControls';
import GameOverOverlay from './GameOverOverlay';

interface Props {
  children: ReactNode; // GameBoard
  nextQueue: [Tsumo, Tsumo];
  score: number;
  highScore: number;
  level: number;
  chainCount: number;
  floatTexts: FloatText[];
  shakeOffset: { x: number; y: number };
  phase: GamePhase;
  dispatch: (action: GameAction) => void;
}

export default function GameLayout({
  children,
  nextQueue,
  score,
  highScore,
  level,
  chainCount,
  floatTexts,
  shakeOffset,
  phase,
  dispatch,
}: Props) {
  const isOver = phase === 'gameover' || phase === 'idle';

  return (
    <div
      className="flex flex-col items-center justify-center min-h-screen w-full"
      style={{ background: 'linear-gradient(135deg, #050510 0%, #0a0a20 50%, #080818 100%)' }}
    >
      {/* desktop: row; mobile: column */}
      <div
        className="flex flex-col md:flex-row items-center md:items-start gap-4 md:gap-6"
        style={{
          transform: `translate(${shakeOffset.x}px, ${shakeOffset.y}px)`,
        }}
      >
        {/* Left panel */}
        <div className="hidden md:flex">
          <NextPiecePanel nextQueue={nextQueue} />
        </div>

        {/* Center: board + overlays */}
        <div className="relative">
          {children}
          {floatTexts.length > 0 && (
            <div className="absolute inset-0 pointer-events-none overflow-hidden">
              <ChainFloatText floatTexts={floatTexts} />
            </div>
          )}
          {isOver && (
            <GameOverOverlay
              score={score}
              highScore={highScore}
              dispatch={dispatch}
              isIdle={phase === 'idle'}
            />
          )}
        </div>

        {/* Right panel */}
        <div className="hidden md:flex">
          <ScorePanel score={score} highScore={highScore} level={level} chainCount={chainCount} />
        </div>

        {/* Mobile bottom bar */}
        <div className="flex md:hidden gap-4 w-full justify-around px-4">
          <NextPiecePanel nextQueue={nextQueue} />
          <ScorePanel score={score} highScore={highScore} level={level} chainCount={chainCount} />
        </div>
      </div>

      <TouchControls dispatch={dispatch} />
    </div>
  );
}
