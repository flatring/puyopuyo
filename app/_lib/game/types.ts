export type PuyoColor = 'red' | 'green' | 'blue' | 'yellow' | 'garbage' | null;

export type Cell = {
  color: PuyoColor;
  fallFrom?: number;
};

export type Board = Cell[][];

export type Rotation = 0 | 1 | 2 | 3;

export type Tsumo = {
  axisCol: number;
  axisRow: number;
  rotation: Rotation;
  axisColor: PuyoColor;
  childColor: PuyoColor;
};

export type ClearedGroup = {
  color: PuyoColor;
  cells: Array<{ row: number; col: number }>;
};

export type ChainStepResult = {
  cleared: ClearedGroup[];
  ojamaCells: Array<{ row: number; col: number }>;
  scoreGained: number;
};

export type Particle = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
  radius: number;
};

export type SpringState = {
  pos: number;
  vel: number;
};

export type FloatText = {
  id: number;
  label: string;
  x: number;
  y: number;
};

export type AnimEvent =
  | { type: 'clear'; cells: Array<{ row: number; col: number }>; color: PuyoColor }
  | { type: 'chain'; count: number; x: number; y: number }
  | { type: 'shake'; intensity: number }
  | { type: 'land' }
  | { type: 'levelup' };

export type GamePhase =
  | 'idle'
  | 'spawning'
  | 'falling'
  | 'locking'
  | 'resolving'
  | 'gameover';

export type GameState = {
  board: Board;
  tsumo: Tsumo | null;
  nextQueue: [Tsumo, Tsumo];
  phase: GamePhase;
  score: number;
  highScore: number;
  level: number;
  chainCount: number;
  gravityTimer: number;
  lockTimer: number;
  lockResetCount: number;
  pendingChain: ChainStepResult[];
  resolveTimer: number;
  animEvents: AnimEvent[];
};

export type GameAction =
  | { type: 'TICK'; deltaMs: number }
  | { type: 'MOVE'; dx: -1 | 1 }
  | { type: 'ROTATE'; cw: boolean }
  | { type: 'SOFT_DROP' }
  | { type: 'HARD_DROP' }
  | { type: 'START' }
  | { type: 'RESTART' };
