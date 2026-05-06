'use client';

import { GameAction } from '@/app/_lib/game/types';

interface Props {
  score: number;
  highScore: number;
  dispatch: (action: GameAction) => void;
  isIdle: boolean;
}

export default function GameOverOverlay({ score, highScore, dispatch, isIdle }: Props) {
  return (
    <div
      className="absolute inset-0 flex flex-col items-center justify-center rounded-xl gap-6"
      style={{
        background: 'rgba(5,5,20,0.85)',
        backdropFilter: 'blur(8px)',
        animation: 'gameOver 0.4s ease-out',
      }}
    >
      {isIdle ? (
        <>
          <h1
            className="text-4xl font-black tracking-widest uppercase"
            style={{ color: '#3388ff', textShadow: '0 0 24px #3388ff' }}
          >
            PUYO PUYO
          </h1>
          <p className="text-indigo-300 text-sm">Space / Tap to start</p>
        </>
      ) : (
        <>
          <h2
            className="text-3xl font-black tracking-widest uppercase"
            style={{ color: '#ff3355', textShadow: '0 0 20px #ff3355' }}
          >
            GAME OVER
          </h2>
          <div className="flex flex-col items-center gap-1">
            <span className="text-indigo-300 text-xs uppercase tracking-widest">Score</span>
            <span className="text-2xl font-bold text-white">{score}</span>
          </div>
          {score >= highScore && score > 0 && (
            <span className="text-yellow-300 text-sm font-bold" style={{ textShadow: '0 0 8px #ffdd22' }}>
              🏆 New Best!
            </span>
          )}
        </>
      )}

      <button
        onClick={() => dispatch({ type: isIdle ? 'START' : 'RESTART' })}
        className="px-8 py-3 rounded-full font-bold uppercase tracking-widest text-sm transition-all duration-200 active:scale-95"
        style={{
          background: 'linear-gradient(135deg, #3388ff, #6644ff)',
          boxShadow: '0 0 20px #3388ff66',
          color: 'white',
        }}
        onMouseEnter={e => {
          (e.target as HTMLButtonElement).style.boxShadow = '0 0 30px #3388ffaa';
        }}
        onMouseLeave={e => {
          (e.target as HTMLButtonElement).style.boxShadow = '0 0 20px #3388ff66';
        }}
      >
        {isIdle ? 'Start' : 'Play Again'}
      </button>
    </div>
  );
}
