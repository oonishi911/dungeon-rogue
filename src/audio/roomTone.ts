// 記憶の画面の「部屋の音」（2026-12-02。docs/post-boss.md）。カーテンの閉まった部屋の、静かな空気。
// 壁の時計の音（チッ・タッ）、部屋の低いうなり（冷蔵庫や遠くの機械のような）、ときどき窓の外を通りすぎる遠い音。
// 何をいつ鳴らすかは roomStep（音を出さない純粋な関数）で決め、startRoomTone が少し先まで予約していく。

import { hiss, tone } from './synthParts';

/** 1拍（時計の1秒） */
export const ROOM_BEAT = 1;
/** くり返しの長さ（拍） */
export const ROOM_LOOP = 24;

export type RoomHit = { kind: 'tick'; tock: boolean } | { kind: 'passing' } | { kind: 'creak' };

/** くり返しの中の beat 拍目（0〜23）に鳴らす音。時計は毎拍、遠い音は2回、家のきしみは1回 */
export function roomStep(beat: number): RoomHit[] {
  const b = ((beat % ROOM_LOOP) + ROOM_LOOP) % ROOM_LOOP;
  const out: RoomHit[] = [{ kind: 'tick', tock: b % 2 === 1 }];
  if (b === 5 || b === 17) out.push({ kind: 'passing' });
  if (b === 11) out.push({ kind: 'creak' });
  return out;
}

function playHit(ctx: BaseAudioContext, out: AudioNode, hit: RoomHit, at: number) {
  const c = ctx as AudioContext;
  switch (hit.kind) {
    case 'tick':
      tone(c, out, at, { type: 'triangle', freq: hit.tock ? 1650 : 2100, endFreq: hit.tock ? 1500 : 1900, len: 0.025, gain: 0.035 });
      hiss(c, out, at, { type: 'highpass', from: 5000, len: 0.012, gain: 0.02 });
      break;
    case 'passing': // 窓の外を、遠くの何かが通りすぎる（こもった、ゆっくりふくらんで消える音）
      hiss(c, out, at, { type: 'lowpass', from: 180, to: 420, len: 4.5, gain: 0.05, attack: 2.0, color: 'brown' });
      break;
    case 'creak': // 家のどこかが、小さくきしむ
      tone(c, out, at, { type: 'sawtooth', freq: 190, endFreq: 150, len: 0.35, gain: 0.012, attack: 0.08 });
      break;
  }
}

/** 部屋の低いうなり（ずっと鳴っている）。止めるための関数を返す */
function hum(ctx: AudioContext, out: AudioNode): () => void {
  const g = ctx.createGain();
  g.gain.value = 0.018;
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 240;
  lp.connect(g).connect(out);
  const oscs = [55, 110.4, 165].map((f) => {
    const o = ctx.createOscillator();
    o.frequency.value = f;
    o.connect(lp);
    o.start();
    return o;
  });
  return () => {
    for (const o of oscs) o.stop();
    g.disconnect();
  };
}

/** 部屋の音を流し始める。出力先 out（環境音と同じ音量の線）につなぎ、止めるための関数を返す */
export function startRoomTone(ctx: AudioContext, out: AudioNode): () => void {
  const bus = ctx.createGain();
  bus.gain.setValueAtTime(0, ctx.currentTime);
  bus.gain.linearRampToValueAtTime(1.6, ctx.currentTime + 2.5); // じわりと聞こえてくる
  bus.connect(out);
  const stopHum = hum(ctx, bus);
  let next = ctx.currentTime + 0.3;
  let index = 0;
  const tick = () => {
    while (next < ctx.currentTime + 1.2) {
      for (const hit of roomStep(index)) playHit(ctx, bus, hit, next);
      next += ROOM_BEAT;
      index++;
    }
  };
  tick();
  const timer = window.setInterval(tick, 300);
  return () => {
    window.clearInterval(timer);
    bus.gain.cancelScheduledValues(ctx.currentTime);
    bus.gain.setValueAtTime(bus.gain.value, ctx.currentTime);
    bus.gain.linearRampToValueAtTime(0, ctx.currentTime + 1.2);
    window.setTimeout(() => {
      stopHum();
      bus.disconnect();
    }, 5000);
  };
}

/** count 拍ぶんを、at 秒から一度に予約する（音のファイルに書き出して聞くとき用） */
export function scheduleRoomTone(ctx: BaseAudioContext, out: AudioNode, at: number, count: number) {
  for (let i = 0; i < count; i++) for (const hit of roomStep(i)) playHit(ctx, out, hit, at + i * ROOM_BEAT);
}
