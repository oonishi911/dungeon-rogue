// 珍しいものを手に入れたときの演出（2026-11-29。docs/rare-get.md）。何を手に入れたかを見つける、描かない純粋な関数だけ。
// 珍しいもの：刻印武器・二重耐性の指輪（ごく稀。金色の「とても珍しい」）と、残響（少し稀。紫の「珍しい」）。

import { echoName, gearName, type Found } from '../game/echo';
import { ITEMS } from '../game/data';

export type RareTier = 'epic' | 'rare';
export interface RareFind {
  kind: 'gear' | 'ring' | 'echo';
  name: string;
  tier: RareTier;
}

export const RARE_TIER_NAMES: Record<RareTier, string> = { epic: 'とても珍しい', rare: '珍しい' };
/** 演出の長さ（ミリ秒）。この間に次のものを拾ったら、演出をやり直す */
export const RARE_FX_MS = 2600;

/**
 * 前（prev）から今（next）までに新しく手に入れた珍しいもの（とても珍しいものが先）。
 * やり直し（拾ったものが減った）ときは、何も返さない
 */
export function rareFinds(prev: Found, next: Found): RareFind[] {
  if (next.gear.length < prev.gear.length || next.rings.length < prev.rings.length || next.echoes.length < prev.echoes.length) return [];
  return [
    ...next.gear.slice(prev.gear.length).map((g): RareFind => ({ kind: 'gear', name: `${gearName(g.base)}（刻印スロット${g.slots}つ）`, tier: 'epic' })),
    ...next.rings.slice(prev.rings.length).map((r): RareFind => ({ kind: 'ring', name: ITEMS[r].name, tier: 'epic' })),
    ...next.echoes.slice(prev.echoes.length).map((e): RareFind => ({ kind: 'echo', name: echoName(e), tier: 'rare' })),
  ];
}

/** いちばん目立たせる珍しさ（とても珍しいものがひとつでもあれば、とても珍しい） */
export const topTier = (finds: RareFind[]): RareTier => (finds.some((f) => f.tier === 'epic') ? 'epic' : 'rare');
