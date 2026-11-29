// ボスを倒したときの黒い煙（bossSmoke.ts）
import { describe, expect, it } from 'vitest';
import { coverAt, makePuffs, puffAt, SMOKE, smokeColors } from './bossSmoke';

describe('黒い煙', () => {
  it('同じ種なら同じ粒。真ん中から噴き出す粒と、ふちから湧く粒がある', () => {
    expect(makePuffs(3)).toEqual(makePuffs(3));
    const puffs = makePuffs(3);
    expect(puffs).toHaveLength(SMOKE.puffs);
    const center = puffs.filter((p) => Math.abs(p.x - 0.5) <= 0.15 && Math.abs(p.y - 0.5) <= 0.125);
    expect(center.length).toBeGreaterThanOrEqual(Math.floor(SMOKE.puffs * SMOKE.centerShare));
    expect(puffs.some((p) => p.x < 0 || p.x > 1 || p.y < 0 || p.y > 1)).toBe(true);
  });

  it('粒は遅れて出てきて、広がっていく', () => {
    const p = makePuffs(5)[0]!;
    expect(puffAt(p, p.delay - 0.01, 1.5)).toBeNull();
    const early = puffAt(p, p.delay + 0.2, 1.5)!;
    const late = puffAt(p, p.delay + SMOKE.growSec, 1.5)!;
    expect(late.r).toBeGreaterThan(early.r);
    expect(late.r).toBeCloseTo(p.r1, 5);
    expect(late.alpha).toBeCloseTo(p.alpha, 5);
  });

  it('画面全体の暗さは、始めは0で、覆いきると coverAlpha', () => {
    expect(coverAt(0)).toBe(0);
    expect(coverAt(SMOKE.coverSec)).toBeCloseTo(SMOKE.coverAlpha, 5);
    expect(coverAt(SMOKE.coverSec + 10)).toBeCloseTo(SMOKE.coverAlpha, 5);
    expect(coverAt(2)).toBeGreaterThan(0);
  });

  it('色はほぼ黒（いちばん明るくても、RGB が 30 以下）', () => {
    for (const shade of [0, 0.5, 1]) for (const c of smokeColors(shade)) for (const v of c.split(',').map(Number)) expect(v).toBeLessThanOrEqual(31);
  });
});
