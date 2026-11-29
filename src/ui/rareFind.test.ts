// 珍しいものを手に入れたときの演出（rareFind.ts）
import { describe, expect, it } from 'vitest';
import { noFound } from '../game/echo';
import { rareFinds, topTier } from './rareFind';

describe('珍しいものを見つける', () => {
  const base = noFound();

  it('何も増えなければ、何もない', () => {
    expect(rareFinds(base, base)).toEqual([]);
    expect(rareFinds(base, { ...base, met: ['slime' as never] })).toEqual([]);
  });

  it('刻印武器と指輪は「とても珍しい」、残響は「珍しい」。とても珍しいものが先', () => {
    const next = { ...base, echoes: ['fire' as never], gear: [{ base: 'sword' as never, slots: 2 }] as never };
    const finds = rareFinds(base, next);
    expect(finds.map((f) => [f.kind, f.tier])).toEqual([
      ['gear', 'epic'],
      ['echo', 'rare'],
    ]);
    expect(finds[0]!.name).toContain('刻印スロット2つ');
    expect(topTier(finds)).toBe('epic');
    expect(topTier(finds.slice(1))).toBe('rare');
  });

  it('前からあったものは数えない。やり直しで減ったときは、何も出さない', () => {
    const one = { ...base, echoes: ['fire' as never] };
    const two = { ...base, echoes: ['fire' as never, 'fire' as never] };
    expect(rareFinds(one, two)).toHaveLength(1);
    expect(rareFinds(two, base)).toEqual([]);
  });
});
