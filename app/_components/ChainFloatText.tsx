'use client';

import { FloatText } from '@/app/_lib/game/types';

interface Props {
  floatTexts: FloatText[];
}

export default function ChainFloatText({ floatTexts }: Props) {
  return (
    <>
      {floatTexts.map(ft => (
        <span
          key={ft.id}
          className="absolute pointer-events-none font-black text-xl select-none"
          style={{
            left: ft.x,
            top: ft.y,
            transform: 'translate(-50%, -50%)',
            color: '#ffdd22',
            textShadow: '0 0 12px #ffdd22, 0 0 24px #ff8800',
            animation: 'chainFloat 1.3s ease-out forwards',
            whiteSpace: 'nowrap',
            zIndex: 10,
          }}
        >
          {ft.label}
        </span>
      ))}
    </>
  );
}
