// 合成の効果音（2026-11-20。docs/combat-fun-spec.md ⑥）。音のファイルを持たず、Web Audio の発振器とノイズで鳴らす短い音。
// 凍る・燃える・砕く・焼き斬り・杖の共鳴・蒸気・持ち替え・倒した、の8つ。pitch は音の高さの倍率（連続で倒すと上げていく）。
// 記憶の動く場面の音（大きな声・炎・心音・チョーク・和音など）は sceneSynth.ts。部品（ノイズ・発振器・歪み・響き）は synthParts.ts。

import { sceneSfx, type SceneKind } from './sceneSynth';
import { hiss, tone } from './synthParts';

export { sceneLimiter } from './sceneSynth';

export type SynthKind = 'freeze' | 'burn' | 'smash' | 'sear' | 'arcane' | 'steam' | 'swap' | 'kill' | 'stairs' | 'clear' | 'smoke' | 'enter' | 'defeat' | 'rare' | 'epic' | SceneKind;

/** 効果音を1つ鳴らす。when は鳴らし始める時刻（AudioContext の時間） */
/** 珍しいものを手に入れたときの音の高さ（1 で元の高さ。2026-11-29 に、半音4つぶん低くした） */
export const RARE_PITCH = 2 ** (-4 / 12);

export function synthSfx(ctx: AudioContext, out: AudioNode, kind: SynthKind, when: number, pitch = 1) {
  switch (kind) {
    case 'freeze': // きらきらした氷の音：高い音が3つ、少しずつずれて鳴り、息のようなノイズが重なる
      [1800, 2400, 3200].forEach((f, i) => tone(ctx, out, when + i * 0.045, { freq: f * pitch, endFreq: f * pitch * 0.96, len: 0.38, gain: 0.16 }));
      hiss(ctx, out, when, { type: 'highpass', from: 5000, len: 0.18, gain: 0.12 });
      break;
    case 'burn': // 火がつく音：ごうっと立ち上がる風のノイズと、ぱちぱちとはぜる音
      hiss(ctx, out, when, { type: 'bandpass', from: 500, to: 1900, q: 0.8, len: 0.55, gain: 0.3, attack: 0.08 });
      for (let i = 0; i < 6; i++) hiss(ctx, out, when + 0.06 + Math.random() * 0.4, { type: 'highpass', from: 2500 + Math.random() * 2500, len: 0.03, gain: 0.18, offset: Math.random() * 0.8 });
      break;
    case 'smash': // 砕く音：重い一撃（低い音が落ちる）と、ガラスが割れるような高い音
      tone(ctx, out, when, { type: 'triangle', freq: 170 * pitch, endFreq: 45, len: 0.28, gain: 0.5 });
      hiss(ctx, out, when, { type: 'highpass', from: 1500, len: 0.22, gain: 0.35 });
      [2600, 3500, 4300].forEach((f, i) => tone(ctx, out, when + 0.02 + i * 0.03, { freq: f, endFreq: f * 0.9, len: 0.16, gain: 0.12 }));
      break;
    case 'sear': // 焼き斬り：鋭く走る音のあと、炎がはぜる
      hiss(ctx, out, when, { type: 'bandpass', from: 4200, to: 900, q: 1.4, len: 0.2, gain: 0.34, attack: 0.005 });
      for (let i = 0; i < 4; i++) hiss(ctx, out, when + 0.08 + Math.random() * 0.2, { type: 'highpass', from: 3000, len: 0.03, gain: 0.16, offset: Math.random() * 0.8 });
      break;
    case 'arcane': // 杖の共鳴：澄んだ和音が、すっと響く
      [523.25, 659.25, 783.99].forEach((f, i) => tone(ctx, out, when + i * 0.03, { freq: f * pitch, len: 0.5, gain: 0.14, attack: 0.02 }));
      break;
    case 'steam': // 蒸気：しゅうっと息のように抜ける
      hiss(ctx, out, when, { type: 'highpass', from: 3500, to: 7000, len: 0.5, gain: 0.2, attack: 0.05 });
      break;
    case 'swap': // 持ち替え：金属がこすれて、かちりと鳴る
      hiss(ctx, out, when, { type: 'bandpass', from: 2000, to: 5200, q: 3, len: 0.09, gain: 0.2 });
      tone(ctx, out, when + 0.07, { type: 'triangle', freq: 880, endFreq: 1100, len: 0.07, gain: 0.2 });
      tone(ctx, out, when + 0.1, { type: 'triangle', freq: 1320, len: 0.1, gain: 0.12 });
      break;
    case 'kill': // 倒した音：ぽんと弾ける。pitch が上がると高く鳴る（連続で倒すほど上がる）
      tone(ctx, out, when, { freq: 520 * pitch, endFreq: 780 * pitch, len: 0.16, gain: 0.3 });
      tone(ctx, out, when, { type: 'triangle', freq: 1040 * pitch, len: 0.1, gain: 0.14 });
      break;
    case 'stairs': // 階段を降りる音：石を踏む低い音が、一段ごとに下がり、最後に遠くへ響く
      [0, 0.09, 0.18].forEach((d, i) => {
        tone(ctx, out, when + d, { type: 'triangle', freq: 180 - i * 22, endFreq: 70, len: 0.14, gain: 0.3 });
        hiss(ctx, out, when + d, { type: 'lowpass', from: 1400, len: 0.06, gain: 0.12 });
      });
      tone(ctx, out, when + 0.3, { freq: 110, endFreq: 82, len: 0.7, gain: 0.12, attack: 0.1 });
      break;
    case 'clear': // 踏破：上がっていく和音（ド・ミ・ソ・高いド）に、きらめき
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(ctx, out, when + i * 0.11, { freq: f, len: 0.9 - i * 0.05, gain: 0.16, attack: 0.02 }));
      hiss(ctx, out, when + 0.4, { type: 'highpass', from: 6000, len: 0.6, gain: 0.08, attack: 0.1 });
      break;
    case 'smoke': // ボスを倒した：黒い煙が噴き出す（2026-11-29。docs/boss-smoke.md）。地鳴り・煙の噴き出す音・ささやき・ゆがんだ不協和音
      tone(ctx, out, when, { freq: 62, endFreq: 34, len: 2.4, gain: 0.42, attack: 0.12 }); // 地鳴り（低く沈む）
      tone(ctx, out, when, { type: 'triangle', freq: 65, endFreq: 36, len: 2.2, gain: 0.18, attack: 0.15 }); // わずかにずらして、うなりを出す
      hiss(ctx, out, when, { type: 'bandpass', from: 260, to: 1100, q: 0.8, len: 1.5, gain: 0.38, attack: 0.22, color: 'brown' }); // 煙が噴き出す
      hiss(ctx, out, when + 0.25, { type: 'bandpass', from: 2600, to: 1100, q: 7, len: 1.5, gain: 0.12, attack: 0.5 }); // ささやくような息
      // 三全音（悪魔の音程）を含む、ゆっくり立ち上がって沈んでいく和音
      [233.08, 329.63, 349.23].forEach((f, i) => tone(ctx, out, when + 0.12 + i * 0.05, { type: 'triangle', freq: f, endFreq: f * 0.93, len: 2.3, gain: 0.05, attack: 0.45 }));
      tone(ctx, out, when + 0.2, { freq: 1567.98, endFreq: 1480, len: 1.9, gain: 0.025, attack: 0.6 }); // 遠くで鳴る、冷たい高い音
      break;
    case 'rare': { // 珍しいもの（残響）を手に入れた：鈴のような音が、上へ駆け上がる（2026-11-29。docs/rare-get.md）。RARE_PITCH で全体を少し低く
      const p = RARE_PITCH;
      [783.99, 987.77, 1174.66, 1567.98].forEach((f, i) => tone(ctx, out, when + i * 0.07, { freq: f * p, len: 0.7, gain: 0.12, attack: 0.005 }));
      tone(ctx, out, when + 0.28, { type: 'triangle', freq: 2349.32 * p, len: 0.9, gain: 0.04, attack: 0.01 });
      hiss(ctx, out, when + 0.1, { type: 'highpass', from: 5000, len: 0.7, gain: 0.04, attack: 0.15 });
      break;
    }
    case 'epic': { // とても珍しいもの（刻印武器・二重耐性の指輪）を手に入れた：低い一打のあと、きらめく和音が駆け上がって、長く響く
      const p = RARE_PITCH;
      tone(ctx, out, when, { freq: 196 * p, endFreq: 98 * p, len: 0.5, gain: 0.3 });
      [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98].forEach((f, i) => tone(ctx, out, when + 0.08 + i * 0.06, { freq: f * p, len: 1.4 - i * 0.08, gain: 0.11, attack: 0.005 }));
      [1046.5, 1318.51, 1567.98, 2093].forEach((f) => tone(ctx, out, when + 0.5, { type: 'triangle', freq: f * p, len: 1.6, gain: 0.035, attack: 0.25 })); // 長く響く和音
      hiss(ctx, out, when + 0.15, { type: 'highpass', from: 4500, to: 7000, len: 1.3, gain: 0.05, attack: 0.2 });
      break;
    }
    case 'enter': // ダンジョンに入る（2026-11-29。docs/entry-smoke.md）：石の扉が重くきしみ、背後で閉じる一打。煙が晴れる風と、低くうなる不協和音
      hiss(ctx, out, when, { type: 'lowpass', from: 180, to: 420, len: 1.1, gain: 0.32, attack: 0.25, color: 'brown' }); // 石の扉がこすれる
      tone(ctx, out, when, { type: 'sawtooth', freq: 47, endFreq: 52, len: 1.1, gain: 0.07, attack: 0.3 }); // きしむ、低いうなり
      tone(ctx, out, when + 1.05, { freq: 88, endFreq: 30, len: 1.4, gain: 0.55 }); // 背後で扉が閉まる、重い一打
      hiss(ctx, out, when + 1.05, { type: 'lowpass', from: 600, to: 90, len: 0.7, gain: 0.3, color: 'brown' });
      hiss(ctx, out, when + 0.9, { type: 'bandpass', from: 350, to: 1600, q: 0.9, len: 1.6, gain: 0.16, attack: 0.5, color: 'pink' }); // 煙が晴れていく風
      // 低くうなる不協和音（三全音を含む）が、じわりと立ち上がって消える
      [73.42, 103.83, 155.56].forEach((f, i) => tone(ctx, out, when + 0.5 + i * 0.08, { type: 'triangle', freq: f, endFreq: f * 0.97, len: 2.2, gain: 0.07, attack: 0.7 }));
      tone(ctx, out, when + 0.7, { freq: 1244.51, endFreq: 1174.66, len: 1.8, gain: 0.018, attack: 0.6 }); // 遠くの、冷たい高い音
      break;
    case 'defeat': // 力尽きた：重い一撃のあと、音が沈んでいく
      tone(ctx, out, when, { type: 'triangle', freq: 120, endFreq: 38, len: 0.5, gain: 0.5 });
      [440, 392, 349.23, 293.66].forEach((f, i) => tone(ctx, out, when + 0.15 + i * 0.28, { type: 'triangle', freq: f, endFreq: f * 0.97, len: 0.7, gain: 0.12, attack: 0.03 }));
      break;
    default: // 記憶の動く場面の音
      sceneSfx(ctx, out, kind, when, pitch);
  }
}
