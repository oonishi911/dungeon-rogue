// 情報屋の音楽の中身（src/audio/informantMusic.ts）：何をいつ鳴らすか
import { describe, expect, it } from 'vitest';
import { BEAT_SECONDS, BEATS_PER_BAR, INFORMANT_TEMPO, informantStep, LOOP_BARS, OFF_KEY, type InformantHit } from './informantMusic';

const all = (): InformantHit[] => Array.from({ length: LOOP_BARS * BEATS_PER_BAR }, (_, i) => informantStep(Math.floor(i / BEATS_PER_BAR), i % BEATS_PER_BAR)).flat();
const count = (kind: InformantHit['kind']) => all().filter((h) => h.kind === kind).length;

describe('情報屋の音楽', () => {
  it('テンポ52のゆっくりした曲。8小節で約37秒', () => {
    expect(INFORMANT_TEMPO).toBe(52);
    expect(BEAT_SECONDS * BEATS_PER_BAR * LOOP_BARS).toBeCloseTo(36.9, 1);
  });

  it('オルガンの和音は2小節ごとに4つ。どれも5つの音で、鳴っているあいだに音程がずれていく', () => {
    const organs = all().filter((h): h is Extract<InformantHit, { kind: 'organ' }> => h.kind === 'organ');
    expect(organs).toHaveLength(4);
    for (const o of organs) {
      expect(o.freqs).toHaveLength(5);
      expect(o.drift).not.toBe(0);
    }
  });

  it('足鍵盤は毎小節の頭、時を刻む音は毎拍', () => {
    expect(count('pedal')).toBe(LOOP_BARS);
    expect(count('tick')).toBe(LOOP_BARS * BEATS_PER_BAR);
    expect(informantStep(0, 0).some((h) => h.kind === 'pedal')).toBe(true);
  });

  it('オルゴールの音は、どれもわざと少し低く外す', () => {
    const chimes = all().filter((h): h is Extract<InformantHit, { kind: 'chime' }> => h.kind === 'chime');
    expect(chimes.length).toBeGreaterThan(5);
    expect(OFF_KEY).toBeLessThan(1);
    expect(chimes.some((c) => Math.abs(c.freq - 880 * OFF_KEY) < 0.01)).toBe(true);
  });

  it('合唱とざわめきは、ときどき', () => {
    expect(count('choir')).toBe(4);
    expect(count('breath')).toBe(2);
  });

  it('ループは同じ小節番号に戻る（8小節ごと）', () => {
    expect(informantStep(8, 0)).toEqual(informantStep(0, 0));
    expect(informantStep(-8, 2)).toEqual(informantStep(0, 2));
  });
});
