'use client';

interface Props {
  score: number;
  highScore: number;
  level: number;
  chainCount: number;
}

function ScoreRow({ label, value, highlight }: { label: string; value: number | string; highlight?: boolean }) {
  return (
    <div className="flex flex-col items-center gap-0.5">
      <span className="text-xs text-indigo-300 uppercase tracking-widest">{label}</span>
      <span
        key={String(value)}
        className="text-2xl font-bold tabular-nums"
        style={{
          color: highlight ? '#ffdd22' : '#e0e0ff',
          textShadow: highlight ? '0 0 12px #ffdd2288' : 'none',
          animation: highlight ? 'scorePopIn 0.3s ease-out' : 'none',
        }}
      >
        {value}
      </span>
    </div>
  );
}

export default function ScorePanel({ score, highScore, level, chainCount }: Props) {
  return (
    <div
      className="flex flex-col gap-5 p-4 rounded-xl"
      style={{
        background: 'rgba(10,10,30,0.7)',
        border: '1px solid rgba(100,120,255,0.2)',
        backdropFilter: 'blur(12px)',
        minWidth: 96,
      }}
    >
      <ScoreRow label="Score" value={score} />
      <ScoreRow label="Best" value={highScore} />
      <ScoreRow label="Level" value={level + 1} />
      {chainCount > 1 && (
        <ScoreRow label="Chain" value={`${chainCount}×`} highlight />
      )}
    </div>
  );
}
