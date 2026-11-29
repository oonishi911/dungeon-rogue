// ボス戦の音楽の中身（src/audio/bossMusic.ts）：何をいつ鳴らすか（2026-11-29、重い曲に作り直した）
import { describe, expect, it } from 'vitest';
import { BOSS_TEMPO, LOOP_BARS, STEP_SECONDS, STEPS_PER_BAR, bossStep, semitones, type BossHit } from './bossMusic';

const all = (): BossHit[] => Array.from({ length: LOOP_BARS * STEPS_PER_BAR }, (_, i) => bossStep(Math.floor(i / STEPS_PER_BAR), i % STEPS_PER_BAR)).flat();
const count = (kind: BossHit['kind']) => all().filter((h) => h.kind === kind).length;

describe('ボス戦の音楽（重い曲）', () => {
  it('テンポ72のゆっくりした曲。8小節で約26.7秒', () => {
    expect(BOSS_TEMPO).toBe(72);
    expect(STEP_SECONDS * STEPS_PER_BAR * LOOP_BARS).toBeCloseTo(26.67, 1);
  });

  it('どの小節も、頭に持続音と太鼓。3拍目に重い打ち', () => {
    for (let bar = 0; bar < LOOP_BARS; bar++) {
      const head = bossStep(bar, 0).map((h) => h.kind);
      expect(head).toContain('drone');
      expect(head).toContain('boom');
      expect(bossStep(bar, 8).map((h) => h.kind)).toContain('thud');
    }
    expect(count('drone')).toBe(LOOP_BARS);
  });

  it('コードは2小節ごとに Am → B♭ → Am → E（A1=55Hz）。金管はコードの頭、合唱はその次の小節', () => {
    const rootAt = (bar: number) => (bossStep(bar, 0).find((h) => h.kind === 'drone') as { freqs: number[] }).freqs[0]!;
    expect([0, 2, 4, 6].map(rootAt).map((f) => Math.round(f * 10) / 10)).toEqual([55, 58.3, 55, 41.2]);
    expect(bossStep(0, 0).some((h) => h.kind === 'brass')).toBe(true);
    expect(bossStep(1, 0).some((h) => h.kind === 'choir')).toBe(true);
    expect(count('brass')).toBe(4);
  });

  it('弔いの鐘は、くり返しの頭と真ん中だけ', () => {
    expect(count('bell')).toBe(2);
    expect(bossStep(0, 0).some((h) => h.kind === 'bell')).toBe(true);
    expect(bossStep(4, 0).some((h) => h.kind === 'bell')).toBe(true);
  });

  it('和音は3つの音。Am は短3和音、B♭ は長3和音', () => {
    const am = (bossStep(0, 0).find((h) => h.kind === 'brass') as { freqs: number[] }).freqs;
    const bb = (bossStep(2, 0).find((h) => h.kind === 'brass') as { freqs: number[] }).freqs;
    expect(am[1]! / am[0]!).toBeCloseTo(2 ** (3 / 12), 5);
    expect(bb[1]! / bb[0]!).toBeCloseTo(2 ** (4 / 12), 5);
    expect(semitones(220, 12)).toBeCloseTo(440, 5);
  });

  it('ループは同じ小節番号に戻る（8小節ごと）', () => {
    expect(bossStep(8, 0)).toEqual(bossStep(0, 0));
    expect(bossStep(-8, 10)).toEqual(bossStep(0, 10));
  });
});
