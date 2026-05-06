'use client';

import { GameAction } from '@/app/_lib/game/types';

interface Props {
  dispatch: (action: GameAction) => void;
}

function Btn({
  label,
  onPress,
  wide,
}: {
  label: string;
  onPress: () => void;
  wide?: boolean;
}) {
  return (
    <button
      className={`flex items-center justify-center rounded-xl font-bold text-lg select-none active:scale-95 transition-transform${wide ? ' flex-1' : ' w-14'} h-14`}
      style={{
        background: 'rgba(30,30,80,0.8)',
        border: '1px solid rgba(100,120,255,0.3)',
        color: '#a0b0ff',
        backdropFilter: 'blur(8px)',
        WebkitTapHighlightColor: 'transparent',
      }}
      onTouchStart={e => { e.preventDefault(); onPress(); }}
      onClick={onPress}
    >
      {label}
    </button>
  );
}

export default function TouchControls({ dispatch }: Props) {
  return (
    <div className="flex flex-col gap-2 w-full md:hidden px-2 pb-2">
      <div className="flex gap-2 justify-center">
        <Btn label="↶" onPress={() => dispatch({ type: 'ROTATE', cw: false })} />
        <Btn label="↷" onPress={() => dispatch({ type: 'ROTATE', cw: true })} />
      </div>
      <div className="flex gap-2 justify-center">
        <Btn label="←" onPress={() => dispatch({ type: 'MOVE', dx: -1 })} />
        <Btn label="↓" onPress={() => dispatch({ type: 'SOFT_DROP' })} />
        <Btn label="→" onPress={() => dispatch({ type: 'MOVE', dx: 1 })} />
      </div>
      <div className="flex gap-2 justify-center">
        <Btn label="Hard Drop ⬇" onPress={() => dispatch({ type: 'HARD_DROP' })} wide />
      </div>
    </div>
  );
}
