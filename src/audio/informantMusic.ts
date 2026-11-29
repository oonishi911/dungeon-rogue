// 情報屋の音楽（2026-11-29。docs/informant-music.md）。音のファイルを持たず、Web Audio で鳴らすくり返し。
// 教会のオルガンのような音色で、「これから重い気持ちになる前の、まだ辛うじて正気を保てている、ぎりぎりの精神状態」のモヤモヤした曲。
// - 遅いテンポ（52）。和音は Dm(9) → B♭maj7(#11) → Gm6 → A7sus(♭9)：どこにも落ち着かない、宙に浮いた響き
// - オルガンの音程が、鳴っているあいだにわずかにずれていく（正気が少しずつ揺らぐ）
// - 遠くの合唱、時を刻む小さな音、ときどき音程の外れたオルゴールのような音、息のようなざわめき
// 何をいつ鳴らすかは informantStep（音を出さない純粋な関数）で決め、startInformantMusic が少し先まで予約していく。

import { hiss, tone } from './synthParts';

export const INFORMANT_TEMPO = 52;
export const BEATS_PER_BAR = 4;
export const LOOP_BARS = 8;
/** 4分音符1つの長さ（秒） */
export const BEAT_SECONDS = 60 / INFORMANT_TEMPO;
const CHORD_SECONDS = BEAT_SECONDS * BEATS_PER_BAR * 2;

/** 2小節ごとの和音（周波数 Hz。低い順）。どれも、落ち着く先を持たない響き */
const CHORDS: { root: number; voices: number[] }[] = [
  { root: 73.42, voices: [146.83, 220, 261.63, 329.63, 349.23] }, // Dm(9)：レ・ラ・ド・ミ・ファ
  { root: 58.27, voices: [116.54, 233.08, 293.66, 329.63, 440] }, // B♭maj7(#11)：シ♭・レ・ミ・ラ
  { root: 49, voices: [98, 233.08, 293.66, 329.63, 392] }, // Gm6：ソ・シ♭・レ・ミ
  { root: 55, voices: [110, 220, 293.66, 311.13, 392] }, // A7sus(♭9)：ラ・レ・ミ♭・ソ
];

/** オルゴールのような音の旋律（小節, 拍, 周波数）。わざと少し音程を外す（OFF_KEY） */
const CHIMES: [number, number, number][] = [
  [0, 2, 880],
  [0, 3, 698.46],
  [1, 1, 659.25],
  [3, 0, 932.33],
  [3, 2, 880],
  [4, 3, 587.33],
  [5, 1, 622.25],
  [6, 2, 783.99],
  [7, 0, 740],
  [7, 2, 659.25],
];
/** オルゴールの音を、どれだけ外すか（1 で正しい高さ。0.988 は約20セント低い） */
export const OFF_KEY = 0.988;

export type InformantHit =
  | { kind: 'organ'; freqs: number[]; drift: number } // オルガンの和音（鳴っているあいだに、音程が drift だけずれていく）
  | { kind: 'pedal'; freq: number } // 足鍵盤の低い音
  | { kind: 'choir'; freqs: number[] } // 遠くの合唱
  | { kind: 'tick'; high: boolean } // 時を刻む小さな音
  | { kind: 'chime'; freq: number } // 音程の外れたオルゴール
  | { kind: 'breath' }; // 息のようなざわめき

/** くり返しの中の bar 小節目（0〜7）の beat 拍目（0〜3）で鳴らす音 */
export function informantStep(bar: number, beat: number): InformantHit[] {
  const b = ((bar % LOOP_BARS) + LOOP_BARS) % LOOP_BARS;
  const chord = CHORDS[Math.floor(b / 2)]!;
  const out: InformantHit[] = [];
  if (beat === 0 && b % 2 === 0) out.push({ kind: 'organ', freqs: chord.voices, drift: b % 4 === 0 ? -0.006 : 0.005 });
  if (beat === 0) out.push({ kind: 'pedal', freq: chord.root });
  if (beat === 2 && b % 2 === 1) out.push({ kind: 'choir', freqs: chord.voices.slice(2).map((f) => f * 2) });
  out.push({ kind: 'tick', high: beat % 2 === 0 });
  for (const [cb, cbeat, f] of CHIMES) if (cb === b && cbeat === beat) out.push({ kind: 'chime', freq: f * OFF_KEY });
  if (beat === 1 && b % 4 === 3) out.push({ kind: 'breath' });
  return out;
}

/** オルガンの音色（倍音の強さ。教会のパイプオルガンのように、低い倍音を厚く） */
const ORGAN_HARMONICS = [0, 1, 0.55, 0.3, 0.32, 0.12, 0.1, 0.05, 0.06];
const waves = new WeakMap<BaseAudioContext, PeriodicWave>();
function organWave(ctx: BaseAudioContext): PeriodicWave {
  let w = waves.get(ctx);
  if (!w) {
    w = ctx.createPeriodicWave(new Float32Array(ORGAN_HARMONICS.length), new Float32Array(ORGAN_HARMONICS));
    waves.set(ctx, w);
  }
  return w;
}

/** オルガンの1音：ゆっくり立ち上がり、ゆらぎ（トレモロ）をつけ、音程を drift だけずらしながら、len 秒で消える */
function organVoice(ctx: BaseAudioContext, out: AudioNode, at: number, freq: number, len: number, gain: number, drift: number) {
  const osc = ctx.createOscillator();
  osc.setPeriodicWave(organWave(ctx));
  osc.frequency.setValueAtTime(freq, at);
  osc.frequency.linearRampToValueAtTime(freq * (1 + drift), at + len);
  const env = ctx.createGain();
  env.gain.value = 0;
  env.gain.setValueAtTime(0.0001, at);
  env.gain.linearRampToValueAtTime(gain, at + 0.9);
  env.gain.setValueAtTime(gain, at + len - 1.2);
  env.gain.linearRampToValueAtTime(0.0001, at + len);
  // ゆらぎ：音量を 1 秒に 4.5 回、わずかに揺らす（教会のオルガンのトレモロ）
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 4.5;
  const depth = ctx.createGain();
  depth.gain.value = gain * 0.18;
  lfo.connect(depth).connect(env.gain);
  osc.connect(env).connect(out);
  osc.start(at);
  lfo.start(at);
  osc.stop(at + len + 0.05);
  lfo.stop(at + len + 0.05);
}

type Outs = { hall: AudioNode; dry: AudioNode };

function playHit(ctx: BaseAudioContext, o: Outs, hit: InformantHit, at: number) {
  const c = ctx as AudioContext;
  switch (hit.kind) {
    case 'organ':
      hit.freqs.forEach((f) => organVoice(ctx, o.hall, at, f, CHORD_SECONDS + 0.6, 0.045, hit.drift));
      break;
    case 'pedal':
      organVoice(ctx, o.hall, at, hit.freq, BEAT_SECONDS * BEATS_PER_BAR + 0.4, 0.09, 0);
      break;
    case 'choir':
      for (const f of hit.freqs) {
        tone(c, o.hall, at, { type: 'triangle', freq: f, endFreq: f * 0.995, len: BEAT_SECONDS * 2.5, gain: 0.018, attack: 1.2 });
        tone(c, o.hall, at, { type: 'sine', freq: f * 1.007, len: BEAT_SECONDS * 2.5, gain: 0.014, attack: 1.4 });
      }
      break;
    case 'tick':
      tone(c, o.dry, at, { type: 'triangle', freq: hit.high ? 1900 : 1500, endFreq: hit.high ? 1700 : 1300, len: 0.04, gain: 0.018 });
      break;
    case 'chime':
      tone(c, o.hall, at, { freq: hit.freq, len: 2.4, gain: 0.04, attack: 0.004 });
      tone(c, o.hall, at, { freq: hit.freq * 3.01, len: 0.9, gain: 0.01, attack: 0.004 });
      break;
    case 'breath':
      hiss(c, o.hall, at, { type: 'bandpass', from: 700, to: 1400, q: 2.5, len: BEAT_SECONDS * 2.2, gain: 0.05, attack: BEAT_SECONDS, color: 'pink' });
      break;
  }
}

/**
 * 響き（hall）：教会のような広い部屋の残響を、遅れて重なる音（エコー）で作る。
 * 高い音を少し削ったものを、0.23秒・0.37秒あとに重ねて返す
 */
function makeOuts(ctx: BaseAudioContext, bus: AudioNode): Outs {
  const hall = ctx.createGain();
  hall.connect(bus);
  const soft = ctx.createBiquadFilter();
  soft.type = 'lowpass';
  soft.frequency.value = 2400;
  hall.connect(soft);
  for (const [delay, amount] of [
    [0.23, 0.35],
    [0.37, 0.28],
  ] as const) {
    const d = ctx.createDelay(1);
    d.delayTime.value = delay;
    const fb = ctx.createGain();
    fb.gain.value = amount;
    soft.connect(d);
    d.connect(fb);
    fb.connect(bus);
    fb.connect(d); // くり返し返して、尾を長くする
  }
  return { hall, dry: bus };
}

/** bars 小節ぶんを、at 秒から一度に予約する（音のファイルに書き出して聞くとき用。ゲームでは startInformantMusic） */
export function scheduleInformantBars(ctx: BaseAudioContext, out: AudioNode, at: number, bars: number) {
  const outs = makeOuts(ctx, out);
  for (let i = 0; i < bars * BEATS_PER_BAR; i++) {
    for (const hit of informantStep(Math.floor(i / BEATS_PER_BAR), i % BEATS_PER_BAR)) playHit(ctx, outs, hit, at + i * BEAT_SECONDS);
  }
}

/** 全体の大きさ（音が少ない曲なので、ボス戦の音楽と同じくらいに聞こえるよう、少し持ち上げる） */
const INFORMANT_LEVEL = 2;

/** 情報屋の音楽を流し始める。出力先 out（環境音と同じ音量の線）につなぎ、止めるための関数を返す */
export function startInformantMusic(ctx: AudioContext, out: AudioNode): () => void {
  const bus = ctx.createGain();
  bus.gain.setValueAtTime(0, ctx.currentTime);
  bus.gain.linearRampToValueAtTime(INFORMANT_LEVEL, ctx.currentTime + 2.5); // 流し始めは、ゆっくり大きくする
  bus.connect(out);
  const outs = makeOuts(ctx, bus);
  let next = ctx.currentTime + 0.1;
  let index = 0; // 通し番号（4分音符の）
  const tick = () => {
    while (next < ctx.currentTime + 0.8) {
      const bar = Math.floor(index / BEATS_PER_BAR) % LOOP_BARS;
      for (const hit of informantStep(bar, index % BEATS_PER_BAR)) playHit(ctx, outs, hit, next);
      next += BEAT_SECONDS;
      index++;
    }
  };
  tick();
  const timer = window.setInterval(tick, 200);
  return () => {
    window.clearInterval(timer);
    bus.gain.cancelScheduledValues(ctx.currentTime);
    bus.gain.setValueAtTime(bus.gain.value, ctx.currentTime);
    bus.gain.linearRampToValueAtTime(0, ctx.currentTime + 1.5); // 止めるときは、1.5秒かけて小さくする
    window.setTimeout(() => bus.disconnect(), 4000); // 響きの尾が消えるまで待ってから外す
  };
}
