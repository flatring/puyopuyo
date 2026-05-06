import { LEVEL_THRESHOLDS } from './constants';

export function levelForScore(score: number): number {
  let level = 0;
  for (let i = 0; i < LEVEL_THRESHOLDS.length; i++) {
    if (score >= LEVEL_THRESHOLDS[i]) level = i;
    else break;
  }
  return Math.min(level, LEVEL_THRESHOLDS.length - 1);
}
