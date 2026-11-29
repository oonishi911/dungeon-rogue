// 見えている敵の簡易表示で、どの敵を並べるか（2026-11-29。docs/nearby-foes.md）。描かない純粋な関数だけ。
// 敵がたくさんいると表示が画面をふさぐので、並べるのは大事な順に2体まで。残りは「ほか○体」とまとめる。
// 大事な順：ボス → 強敵 → 追ってくる敵 → 近い敵（同じなら番号の順）

import { enemyDef, type MapEnemy as Enemy } from '../game/enemies';
import type { ExploreState } from '../game/exploreTypes';

/** 並べる敵の数 */
export const MAX_FOES = 2;

export interface FoeDigest {
  shown: Enemy[]; // 並べる敵
  rest: number; // 並べなかった、見えている敵の数
  restChasing: number; // そのうち、追ってくる敵の数
}

/** 見えている敵（visible：見えているマスの番号）から、並べる敵と、まとめる数を決める */
export function foeDigest(state: ExploreState, visible: ReadonlySet<number>, max: number = MAX_FOES): FoeDigest {
  const near = (e: Enemy) => Math.max(Math.abs(e.pos.x - state.player.x), Math.abs(e.pos.y - state.player.y));
  const rank = (e: Enemy) => {
    const def = enemyDef(e);
    return def.boss ? 0 : e.elite ? 1 : e.mode === 'chase' ? 2 : 3;
  };
  const seen = state.enemies.filter((e) => visible.has(e.pos.y * state.map.width + e.pos.x));
  const sorted = [...seen].sort((a, b) => rank(a) - rank(b) || near(a) - near(b) || a.uid - b.uid);
  const shown = sorted.slice(0, max);
  const others = sorted.slice(max);
  return { shown, rest: others.length, restChasing: others.filter((e) => e.mode === 'chase').length };
}
