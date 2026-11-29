// 見えている敵の簡易表示で、どの敵を並べるか（nearbyFoes.ts）
import { describe, expect, it } from 'vitest';
import { startExplore } from '../game/explore';
import type { MapEnemy } from '../game/enemies';
import { foeDigest, MAX_FOES } from './nearbyFoes';

const base = startExplore(1, { enemyDensity: 0 });
const at = (uid: number, dx: number, extra: Partial<MapEnemy> = {}): MapEnemy =>
  ({ uid, id: base.enemies[0]?.id ?? 'slime', elite: false, pos: { x: base.player.x + dx, y: base.player.y }, hp: 10, mode: 'wander', justNoticed: false, lastSeen: null, searchTurns: 0, ...extra }) as MapEnemy;
const all = (s: typeof base) => new Set(s.enemies.map((e) => e.pos.y * s.map.width + e.pos.x));

describe('見えている敵の簡易表示', () => {
  it(`並べるのは${MAX_FOES}体まで。残りは数でまとめ、追ってくる敵の数も数える`, () => {
    const s = { ...base, enemies: [at(1, 1), at(2, 2, { mode: 'chase' }), at(3, 3, { mode: 'chase' }), at(4, 4), at(5, 5, { mode: 'chase' })] };
    const d = foeDigest(s, all(s));
    expect(d.shown).toHaveLength(MAX_FOES);
    expect(d.rest).toBe(3);
    // 追ってくる敵が先（2・3）。残りの追ってくる敵は 5 の1体
    expect(d.shown.map((e) => e.uid)).toEqual([2, 3]);
    expect(d.restChasing).toBe(1);
  });

  it('強敵は、追ってくる敵より先。同じなら近い順', () => {
    const s = { ...base, enemies: [at(1, 1, { mode: 'chase' }), at(2, 5, { elite: true }), at(3, 2)] };
    expect(foeDigest(s, all(s)).shown.map((e) => e.uid)).toEqual([2, 1]);
  });

  it('見えていない敵は数えない。いなければ何も並べない', () => {
    const s = { ...base, enemies: [at(1, 1), at(2, 2)] };
    expect(foeDigest(s, new Set()).shown).toEqual([]);
    expect(foeDigest(s, new Set()).rest).toBe(0);
  });
});
