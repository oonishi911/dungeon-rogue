// ダンジョンに入るときの黒い煙（2026-11-29。docs/entry-smoke.md）。ボスを倒したときの煙（bossSmoke.ts）の逆：
// 画面は黒い煙に覆われて始まり、ダンジョンの名前が浮かび、真ん中から煙が裂けるように外へ流れて晴れ、ダンジョンが見えてくる。
// 煙の粒の動きを決める、描かない純粋な関数だけ。描くのは EntrySmoke.tsx。

export const ENTRY = {
  puffs: 70, // 煙の粒の数
  holdSec: 0.6, // 覆ったまま、名前を見せる時間
  clearSec: 1.6, // 粒が流れ去るまでの時間（粒ごと）
  spreadSec: 0.7, // 真ん中の粒から、ふちの粒まで、晴れ始めがずれる時間
  coverFadeSec: 0.9, // すきまを埋める暗さが消えるまでの時間
  totalMs: 3000, // 演出の全体（これを過ぎたら外す）
  titleIn: 0.15, // 名前が浮かぶまで
  titleOut: [1.0, 1.7] as const, // 名前が消え始める時間と、消えきる時間
} as const;

export interface EntryPuff {
  x: number; // 始めの位置（画面の幅・高さを1とした割合）
  y: number;
  dx: number; // 真ん中から外への向き（長さ1）
  dy: number;
  r: number; // 始めの半径（画面の長い辺を1として）
  alpha: number;
  speed: number; // 流れ去る速さ（画面の長い辺を1として、晴れきるまでに動く距離）
  start: number; // 晴れ始める時間（秒）
  shade: number; // 色の明るさ（bossSmoke.ts の smokeColors に渡す）
}

function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return (s >>> 0) / 4294967296;
  };
}

/** 画面いっぱいに、煙の粒を敷きつめる（格子に少しずつずらして並べ、すきまができないように） */
export function makeEntryPuffs(seed = 1, count: number = ENTRY.puffs): EntryPuff[] {
  const r = rng(seed);
  const cols = Math.ceil(Math.sqrt(count * 1.6));
  const rows = Math.ceil(count / cols);
  return Array.from({ length: count }, (_, i) => {
    const x = ((i % cols) + 0.5 + (r() - 0.5) * 0.8) / cols;
    const y = (Math.floor(i / cols) + 0.5 + (r() - 0.5) * 0.8) / rows;
    const len = Math.hypot(x - 0.5, y - 0.5) || 1;
    const dist = Math.min(len / 0.7, 1); // 真ん中 0 〜 角 1
    return {
      x,
      y,
      dx: (x - 0.5) / len,
      dy: (y - 0.5) / len,
      r: 0.2 + r() * 0.18,
      alpha: 0.75 + r() * 0.2,
      speed: 0.45 + r() * 0.35,
      start: ENTRY.holdSec + dist * ENTRY.spreadSec + r() * 0.15,
      shade: r(),
    };
  });
}

const easeIn = (t: number) => Math.min(Math.max(t, 0), 1) ** 2;
const clamp01 = (t: number) => Math.min(Math.max(t, 0), 1);

/** t 秒のときの粒の姿（晴れきったら null）。aspect は 幅÷高さ */
export function entryPuffAt(p: EntryPuff, t: number, aspect: number): { x: number; y: number; r: number; alpha: number; shade: number } | null {
  const u = clamp01((t - p.start) / ENTRY.clearSec);
  if (u >= 1) return null;
  const move = easeIn(u) * p.speed;
  const long = Math.max(aspect, 1);
  // 渦を巻きながら外へ（少しだけ横へ回り込む）
  const twist = 0.25 * u;
  const dx = p.dx * Math.cos(twist) - p.dy * Math.sin(twist);
  const dy = p.dx * Math.sin(twist) + p.dy * Math.cos(twist);
  return { x: p.x + dx * move * (long / aspect), y: p.y + dy * move * long, r: p.r * (1 + 0.6 * u), alpha: p.alpha * (1 - easeIn(u)), shade: p.shade };
}

/** t 秒のときの、すきまを埋める暗さ（始めは真っ暗、晴れ始めたら消えていく） */
export function entryCoverAt(t: number): number {
  return 1 - clamp01((t - ENTRY.holdSec) / ENTRY.coverFadeSec);
}

/** t 秒のときの、名前の濃さ */
export function entryTitleAt(t: number): number {
  const [outStart, outEnd] = ENTRY.titleOut;
  if (t < ENTRY.titleIn) return clamp01(t / ENTRY.titleIn);
  return 1 - clamp01((t - outStart) / (outEnd - outStart));
}
