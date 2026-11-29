// ダンジョンに入るときの黒い煙（entrySmoke.ts）
import { describe, expect, it } from 'vitest';
import { ENTRY, entryCoverAt, entryPuffAt, entryTitleAt, makeEntryPuffs } from './entrySmoke';

describe('ダンジョンに入るときの煙', () => {
  it('同じ種なら同じ粒。画面いっぱいに敷きつめる', () => {
    expect(makeEntryPuffs(4)).toEqual(makeEntryPuffs(4));
    const puffs = makeEntryPuffs(4);
    expect(puffs).toHaveLength(ENTRY.puffs);
    for (const [x0, y0] of [[0.1, 0.1], [0.9, 0.9], [0.5, 0.5], [0.1, 0.9]]) {
      expect(puffs.some((p) => Math.hypot(p.x - x0!, p.y - y0!) < p.r)).toBe(true);
    }
  });

  it('始めは真っ暗で、晴れ始めたら暗さが消えていく', () => {
    expect(entryCoverAt(0)).toBe(1);
    expect(entryCoverAt(ENTRY.holdSec)).toBe(1);
    expect(entryCoverAt(ENTRY.holdSec + ENTRY.coverFadeSec)).toBe(0);
  });

  it('真ん中の粒から先に晴れ、外へ流れて消える', () => {
    const puffs = makeEntryPuffs(4);
    const center = puffs.reduce((a, b) => (Math.hypot(a.x - 0.5, a.y - 0.5) < Math.hypot(b.x - 0.5, b.y - 0.5) ? a : b));
    const corner = puffs.reduce((a, b) => (Math.hypot(a.x - 0.5, a.y - 0.5) > Math.hypot(b.x - 0.5, b.y - 0.5) ? a : b));
    expect(center.start).toBeLessThan(corner.start);
    const mid = entryPuffAt(corner, corner.start + ENTRY.clearSec / 2, 1.5)!;
    expect(Math.hypot(mid.x - 0.5, mid.y - 0.5)).toBeGreaterThan(Math.hypot(corner.x - 0.5, corner.y - 0.5));
    expect(mid.alpha).toBeLessThan(corner.alpha);
    expect(entryPuffAt(corner, corner.start + ENTRY.clearSec, 1.5)).toBeNull();
  });

  it('演出の終わりまでに、すべての粒が晴れる', () => {
    const end = ENTRY.totalMs / 1000;
    for (const p of makeEntryPuffs(9)) expect(entryPuffAt(p, end, 1.5)).toBeNull();
  });

  it('名前は、すぐに浮かび、晴れていくあいだに消える', () => {
    expect(entryTitleAt(0)).toBe(0);
    expect(entryTitleAt(0.5)).toBe(1);
    expect(entryTitleAt(ENTRY.titleOut[1])).toBe(0);
  });
});
