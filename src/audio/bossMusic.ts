// ボス戦の音楽（2026-11-28。docs/sound-fx-polish.md）。音のファイルを持たず、Web Audio の発振器とノイズで鳴らすくり返し。
// 2026-11-29：「ズッシリとした重い空気感」に作り直した。遅いテンポ（72）、地を這う低い持続音、太鼓のような重い一打、
// こもった金管のような和音、遠くの合唱のような響き、ときどき鳴る弔いの鐘。コードは Am → B♭ → Am → E（半音上の B♭ で不穏に）。
// 何をいつ鳴らすかは bossStep（音を出さない純粋な関数）で決め、startBossMusic が少し先まで予約していく。

import { hiss, tone } from './synthParts';

export const BOSS_TEMPO = 72;
export const STEPS_PER_BAR = 16;
export const LOOP_BARS = 8;
/** 16分音符1つの長さ（秒） */
export const STEP_SECONDS = 60 / BOSS_TEMPO / 4;
const BAR_SECONDS = STEP_SECONDS * STEPS_PER_BAR;

// 2小節ごとのコード（ルート、周波数 Hz）：Am → B♭ → Am → E
const ROOTS = [55, 58.27, 55, 41.2] as const;
const MINOR = [0, 3, 7] as const;
const MAJOR = [0, 4, 7] as const;
const CHORD_SHAPES = [MINOR, MAJOR, MINOR, MAJOR] as const;

export type BossHit =
  | { kind: 'drone'; freqs: number[] } // 地を這う低い持続音（1小節ずっと）
  | { kind: 'boom' } // 太鼓のような重い一打
  | { kind: 'thud' } // こもった、重い打ち（2拍目・4拍目の代わり）
  | { kind: 'brass'; freqs: number[] } // こもった金管のような和音
  | { kind: 'choir'; freqs: number[] } // 遠くの合唱のような響き
  | { kind: 'bell'; freq: number }; // 弔いの鐘

/** n 半音上の周波数 */
export const semitones = (freq: number, n: number): number => freq * 2 ** (n / 12);

/** くり返しの中の bar 小節目（0〜7）の step（0〜15）で鳴らす音 */
export function bossStep(bar: number, step: number): BossHit[] {
  const b = ((bar % LOOP_BARS) + LOOP_BARS) % LOOP_BARS;
  const chord = Math.floor(b / 2);
  const root = ROOTS[chord]!;
  const shape = CHORD_SHAPES[chord]!;
  const out: BossHit[] = [];
  if (step === 0) out.push({ kind: 'drone', freqs: [root, root * 1.5, root * 2] });
  // 太鼓：1拍目と、3拍目の少し前。奇数の小節は、食い込む一打を足す
  if (step === 0 || step === 10 || (b % 2 === 1 && step === 6)) out.push({ kind: 'boom' });
  if (step === 8) out.push({ kind: 'thud' });
  // 金管：コードが変わる小節の頭に、重く
  if (step === 0 && b % 2 === 0) out.push({ kind: 'brass', freqs: shape.map((n) => semitones(root * 2, n)) });
  // 合唱：コードの2小節目に、ゆっくり立ち上がる
  if (step === 0 && b % 2 === 1) out.push({ kind: 'choir', freqs: shape.map((n) => semitones(root * 4, n)) });
  // 弔いの鐘：くり返しの頭と、真ん中
  if (step === 0 && (b === 0 || b === 4)) out.push({ kind: 'bell', freq: root * 8 });
  return out;
}

/** 鳴らす先：dark は、こもらせる（高い音を削る）線 */
type Outs = { dark: AudioNode; clear: AudioNode };

function playHit(ctx: AudioContext, o: Outs, hit: BossHit, at: number) {
  switch (hit.kind) {
    case 'drone':
      hit.freqs.forEach((f, i) => {
        tone(ctx, o.dark, at, { type: 'sawtooth', freq: f, len: BAR_SECONDS * 1.08, gain: [0.16, 0.07, 0.05][i]!, attack: 0.8 });
        tone(ctx, o.dark, at, { type: 'sawtooth', freq: f * 1.004, len: BAR_SECONDS * 1.08, gain: [0.1, 0.04, 0.03][i]!, attack: 0.9 }); // わずかにずらして、うねらせる
      });
      break;
    case 'boom':
      tone(ctx, o.clear, at, { freq: 95, endFreq: 32, len: 1.3, gain: 0.6 });
      hiss(ctx, o.dark, at, { type: 'lowpass', from: 300, to: 80, len: 0.6, gain: 0.35, color: 'brown' });
      break;
    case 'thud':
      tone(ctx, o.clear, at, { type: 'triangle', freq: 140, endFreq: 70, len: 0.5, gain: 0.25 });
      hiss(ctx, o.dark, at, { type: 'bandpass', from: 500, to: 250, q: 1.2, len: 0.45, gain: 0.25, color: 'brown' });
      break;
    case 'brass':
      for (const f of hit.freqs) {
        tone(ctx, o.dark, at, { type: 'sawtooth', freq: f, len: 2.6, gain: 0.07, attack: 0.18 });
        tone(ctx, o.dark, at, { type: 'square', freq: f / 2, len: 2.2, gain: 0.035, attack: 0.2 });
      }
      break;
    case 'choir':
      for (const f of hit.freqs) {
        tone(ctx, o.clear, at, { type: 'triangle', freq: f, len: BAR_SECONDS, gain: 0.03, attack: 1.4 });
        tone(ctx, o.clear, at, { type: 'triangle', freq: f * 1.006, len: BAR_SECONDS, gain: 0.025, attack: 1.6 });
      }
      break;
    case 'bell':
      tone(ctx, o.clear, at, { freq: hit.freq, len: 4, gain: 0.07, attack: 0.005 });
      tone(ctx, o.clear, at, { freq: hit.freq * 2.76, len: 2.2, gain: 0.025, attack: 0.005 }); // 鐘らしい、ずれた倍音
      tone(ctx, o.clear, at, { freq: hit.freq * 0.5, len: 3.5, gain: 0.05, attack: 0.01 });
      break;
  }
}

/** こもらせる線（dark）を作る。持続音と金管は、高い音を削って、こもった重い響きにする */
function makeOuts(ctx: BaseAudioContext, bus: AudioNode): Outs {
  const dark = ctx.createBiquadFilter();
  dark.type = 'lowpass';
  dark.frequency.value = 520;
  dark.Q.value = 0.9;
  dark.connect(bus);
  return { dark, clear: bus };
}

/** bars 小節ぶんを、at 秒から一度に予約する（音のファイルに書き出して聞くとき用。ゲームでは startBossMusic） */
export function scheduleBars(ctx: BaseAudioContext, out: AudioNode, at: number, bars: number) {
  const outs = makeOuts(ctx, out);
  for (let i = 0; i < bars * STEPS_PER_BAR; i++) {
    for (const hit of bossStep(Math.floor(i / STEPS_PER_BAR), i % STEPS_PER_BAR)) playHit(ctx as AudioContext, outs, hit, at + i * STEP_SECONDS);
  }
}

/**
 * ボス戦の音楽を流し始める。出力先 out（環境音と同じ音量の線）につなぎ、止めるための関数を返す。
 * ブラウザのタイマーは少しずれるので、0.6秒先までの音をまとめて予約しながら進む
 */
export function startBossMusic(ctx: AudioContext, out: AudioNode): () => void {
  const bus = ctx.createGain();
  bus.gain.setValueAtTime(0, ctx.currentTime);
  bus.gain.linearRampToValueAtTime(1, ctx.currentTime + 1.5); // 流し始めは、じわりと大きくする
  bus.connect(out);
  const outs = makeOuts(ctx, bus);
  let next = ctx.currentTime + 0.1;
  let index = 0; // 通し番号（16分音符の）
  const tick = () => {
    while (next < ctx.currentTime + 0.6) {
      const bar = Math.floor(index / STEPS_PER_BAR) % LOOP_BARS;
      for (const hit of bossStep(bar, index % STEPS_PER_BAR)) playHit(ctx, outs, hit, next);
      next += STEP_SECONDS;
      index++;
    }
  };
  tick();
  const timer = window.setInterval(tick, 150);
  return () => {
    window.clearInterval(timer);
    bus.gain.cancelScheduledValues(ctx.currentTime);
    bus.gain.setValueAtTime(bus.gain.value, ctx.currentTime);
    bus.gain.linearRampToValueAtTime(0, ctx.currentTime + 1.2); // 止めるときは、1.2秒かけて小さくする
    window.setTimeout(() => bus.disconnect(), 1500);
  };
}
