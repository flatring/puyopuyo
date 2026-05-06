import { PuyoColor } from './types';

const COLORS: PuyoColor[] = ['red', 'green', 'blue', 'yellow'];

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export class TsumoGenerator {
  private bag: PuyoColor[] = [];

  private refill(): void {
    this.bag = shuffle([...COLORS, ...COLORS]);
  }

  next(): [PuyoColor, PuyoColor] {
    if (this.bag.length < 2) this.refill();
    return [this.bag.pop()!, this.bag.pop()!];
  }
}
