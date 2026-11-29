// ボスを倒したときの黒い煙（2026-11-29。docs/boss-smoke.md）。煙の粒の動きを決める、描かない純粋な関数だけ。描くのは BossSmoke.tsx。
// 倒したボスのいる画面の真ん中から黒い煙が噴き出し、画面のふちからも湧いて、約1.6秒で画面を覆う（2026-11-29 に、速くした）。覆ったあとも、ゆっくり渦を巻き続ける。

export const SMOKE = {
  puffs: 110, // 煙の粒の数
  centerShare: 0.55, // 真ん中から噴き出す粒の割合（残りは画面のふちから湧く）
  spawnSec: 1.0, // 粒が出てくるまでの、いちばん長い遅れ
  growSec: 1.7, // 粒が広がりきるまでの時間
  coverStart: 0.3, // 画面全体が暗くなり始める時間
  coverSec: 1.6, // 画面全体が暗くなりきるまでの時間
  coverAlpha: 0.8, // 覆いきったときの、すきまの暗さ（粒の濃淡が見えるよう、真っ黒にはしない）
} as const;

export interface Puff {
  delay: number; // 出てくるまでの秒
  x: number; // 出てくる位置（画面の幅・高さを1とした割合）
  y: number;
  vx: number; // 流れていく速さ（画面の長い辺を1として、1秒あたり）
  vy: number;
  r0: number; // 出てきたときの半径（画面の長い辺を1として）
  r1: number; // 広がりきったときの半径
  alpha: number; // 濃さのいちばん高いところ
  swirl: number; // 渦を巻く速さ（1秒あたりの角度）
  phase: number; // 渦の始まりの角度
  shade: number; // 色の明るさ（0：真っ黒〜1：灰がかった黒。濃淡で、もくもくして見える）
}

/** 同じ種なら同じ並びになる、小さな乱数 */
function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return (s >>> 0) / 4294967296;
  };
}

/** 煙の粒を作る */
export function makePuffs(seed = 1, count: number = SMOKE.puffs): Puff[] {
  const r = rng(seed);
  return Array.from({ length: count }, (_, i) => {
    const fromCenter = i < count * SMOKE.centerShare;
    let x: number;
    let y: number;
    if (fromCenter) {
      x = 0.5 + (r() - 0.5) * 0.3;
      y = 0.5 + (r() - 0.5) * 0.25;
    } else {
      // 画面の四辺のどこか（下の辺から多めに）
      const side = r();
      const t = r();
      [x, y] = side < 0.4 ? [t, 1.05] : side < 0.6 ? [t, -0.05] : side < 0.8 ? [-0.05, t] : [1.05, t];
    }
    // 真ん中の粒は外へ、ふちの粒は内へ流れる
    const angle = Math.atan2(y - 0.5, x - 0.5) + (r() - 0.5) * 0.9;
    const speed = (fromCenter ? 0.32 : -0.18) * (0.6 + r() * 0.8);
    return {
      delay: fromCenter ? r() * SMOKE.spawnSec * 0.5 : 0.15 + r() * (SMOKE.spawnSec - 0.15),
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 0.03, // 煙は少し上へ昇る
      r0: 0.02 + r() * 0.03,
      r1: 0.16 + r() * 0.24,
      alpha: 0.45 + r() * 0.4,
      swirl: (r() - 0.5) * 1.6,
      shade: r(),
      phase: r() * Math.PI * 2,
    };
  });
}

const easeOut = (t: number) => 1 - (1 - Math.min(Math.max(t, 0), 1)) ** 3;

/**
 * t 秒のときの粒の姿（まだ出てこないなら null）。位置は画面の幅・高さを1とした割合、半径は画面の長い辺を1とした割合。
 * aspect は 幅÷高さ（横長の画面で、横の動きを長い辺に合わせるため）
 */
export function puffAt(p: Puff, t: number, aspect: number): { x: number; y: number; r: number; alpha: number; shade: number } | null {
  const age = t - p.delay;
  if (age < 0) return null;
  const grow = easeOut(age / SMOKE.growSec);
  // 渦：時間とともに、少しずつ円を描いてずれる
  const a = p.phase + p.swirl * age;
  const drift = 0.07 * grow;
  const long = Math.max(aspect, 1);
  const x = p.x + (p.vx * Math.min(age, SMOKE.growSec) + Math.cos(a) * drift) * (long / aspect);
  const y = p.y + (p.vy * Math.min(age, SMOKE.growSec) + Math.sin(a) * drift) * long;
  return { x, y, r: p.r0 + (p.r1 - p.r0) * grow, alpha: p.alpha * easeOut(age / 0.3), shade: p.shade };
}

/** t 秒のときの、画面全体を覆う暗さ（粒のすきまを埋める） */
export function coverAt(t: number): number {
  return SMOKE.coverAlpha * easeOut((t - SMOKE.coverStart) / (SMOKE.coverSec - SMOKE.coverStart));
}

/** 粒の色（中心とふち。"r, g, b" の形）。shade が大きいほど、灰がかった黒 */
export function smokeColors(shade: number): [string, string] {
  const c = Math.round(2 + shade * 10);
  const e = Math.round(10 + shade * 16);
  return [`${c}, ${c - 1 < 0 ? 0 : c - 1}, ${c + 4}`, `${e}, ${e - 3}, ${e + 5}`];
}
