const KEY = 'puyo_highscore';

export function loadHighScore(): number {
  if (typeof window === 'undefined') return 0;
  return parseInt(localStorage.getItem(KEY) ?? '0', 10) || 0;
}

export function saveHighScore(score: number): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(KEY, String(score));
}
