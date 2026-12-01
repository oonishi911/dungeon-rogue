// 効果音と環境音を鳴らす（Web Audio API）。
// スマホのブラウザは、画面に触れるまで音を出させてくれないので、最初に触れたとき（unlockSound）に音の準備をする。
// 音の素材は scripts/build-sounds.py で作る（public/sounds/）。読み込めない音は鳴らさないだけで、遊ぶのには困らない

import type { Body, SpellId, TraitId, WeaponType } from '../game/types';
import { loadSoundSettings, writeSoundSettings } from '../storage';
import { gainOf, type SoundSettings } from './settings';
import { startBossMusic } from './bossMusic';
import { startInformantMusic } from './informantMusic';
import { startRoomTone } from './roomTone';
import { sceneLimiter, synthSfx, type SynthKind } from './synth';

// 特性ごとの足音（一歩ごとにこの中から選ぶ。scripts/build-sounds.py の VARIATIONS と数を合わせる）。
// 無属性は土（低く重い音）、炎は焼けて尖った細かい石（先端が砕けるゴリッという音）、
// 氷は雪（シャリとジャリを左右の足で交互に、氷の洞窟に響かせる）、光は磨かれた石の神殿、闇は硬い石の洞窟
// （音のファイルは public/sounds/ にある。決まったら、ここに特性を足す）
const STEP_VARIATIONS = 4;
const STEP_TRAITS: readonly TraitId[] = ['neutral', 'fire', 'ice', 'light', 'dark'];
const STEP_SOUNDS: Partial<Record<TraitId, string[]>> = Object.fromEntries(
  STEP_TRAITS.map((trait) => [
    trait,
    Array.from({ length: STEP_VARIATIONS }, (_, i) => `step-${trait}-${i + 1}.mp3`),
  ]),
);
// 足音の高さを一歩ごとに少し変える範囲（再生の速さの倍率）
const STEP_PITCH = { min: 0.96, max: 1.04 };
// 宝箱から中身を取ったときの音（木の宝箱が「ぎー」ときしみながら開き、「ガコッ」と当たって止まる。約0.9秒）
const CHEST_SOUND = 'chest-open.mp3';
// 敵を攻撃したときの音。武器ごとに変える（武器なしは素手で打つ音）。振る「ヒュッ」のあと、約0.1秒で当たる音が鳴る
// 剣は斬る「ザシュッ」と刃の「キン」、槌は重い「ブォン」と「ドゴッ」、杖は木の「コツッ」と魔法の「シャラン」
const ATTACK_SOUNDS: Record<WeaponType | 'fist', string> = {
  sword: 'attack-sword.mp3',
  hammer: 'attack-hammer.mp3',
  staff: 'attack-staff.mp3',
  fist: 'attack-fist.mp3',
};
// 攻撃の音の高さを1回ごとに少し変える範囲（再生の速さの倍率）
const ATTACK_PITCH = { min: 0.95, max: 1.05 };
// 敵に攻撃されたときの音。敵の体質で変え、ボスは体質によらずボスの音（敵を足しても、体質で音が決まる）
// ふつうの体は爪で引っかく「シャッ」、やわらかい体はかみつく「ガブッ」、かたい体はぶつかる「ゴッ」、霊の体は冷たく通り抜ける「ヒュオォ」、ボスは「ズドン」
const ENEMY_ATTACK_SOUNDS: Record<Body | 'boss', string> = {
  normal: 'enemy-attack-normal.mp3',
  soft: 'enemy-attack-soft.mp3',
  hard: 'enemy-attack-hard.mp3',
  spirit: 'enemy-attack-spirit.mp3',
  boss: 'enemy-attack-boss.mp3',
};
// 呪文を唱えたときの音（呪文ごと）。衝撃波は低い「ドゥン」と広がる風、なぎ払いは光の刃の「シュバッ」、
// 炎の矢は噴き出す炎とパチパチ、氷の矢は結晶の「キィン」と砕ける音、光の槍は上がっていく鐘のような和音、
// 闇の矢は低くうなる濁った響き、癒しは上がっていく分散和音、再生はあたたかくふくらむ和音、
// 静寂は音が吸い込まれて消える「スッ」、転移はうねって飛ぶ音、石の壁は地面からせり上がる「ゴゴッ」、眠りの霧はやわらかい下りの和音、
// 魔力の盾は澄んだ「キィーン」と張る音、毒の霧はぶくぶくとしたもや、解呪はほどけて上がるきらめき、
// 虹の扇は、きらめく和音が前へ広がって、はじける音。属性の刃は、刃が鳴る「シャキン」に属性の響き（炎のゆらぎ・氷の鈴・光の和音・闇のうなり）、
// 吸命は、吸い込まれて戻ってくる低いうねり、雷の鎖は、はじける「バチバチ」が跳んでいく音
const SPELL_SOUNDS: Record<SpellId, string> = {
  shockwave: 'spell-shockwave.mp3',
  shockwave_strong: 'spell-shockwave_strong.mp3',
  sweep: 'spell-sweep.mp3',
  sweep_bleed: 'spell-sweep_bleed.mp3',
  fire_bolt: 'spell-fire_bolt.mp3',
  fire_chain: 'spell-fire_chain.mp3',
  ice_bolt: 'spell-ice_bolt.mp3',
  ice_chain: 'spell-ice_chain.mp3',
  light_lance: 'spell-light_lance.mp3',
  light_chain: 'spell-light_chain.mp3',
  dark_bolt: 'spell-dark_bolt.mp3',
  dark_chain: 'spell-dark_chain.mp3',
  heal: 'spell-heal.mp3',
  regen: 'spell-regen.mp3',
  silence: 'spell-silence.mp3',
  teleport: 'spell-teleport.mp3',
  stone_wall: 'spell-stone_wall.mp3',
  sleep: 'spell-sleep.mp3',
  ward: 'spell-ward.mp3',
  poison_mist: 'spell-poison_mist.mp3',
  cleanse: 'spell-cleanse.mp3',
  prism_fan: 'spell-prism_fan.mp3',
  fire_blade: 'spell-fire_blade.mp3',
  ice_blade: 'spell-ice_blade.mp3',
  light_blade: 'spell-light_blade.mp3',
  dark_blade: 'spell-dark_blade.mp3',
  drain: 'spell-drain.mp3',
  thunder_chain: 'spell-thunder_chain.mp3',
};
// 特性ごとの環境音（ダンジョンにいるあいだ、くり返し流す）。ない特性は流さない
// 無属性は洞窟を吹き抜ける風のうなり、炎は溶岩の流れる火山の洞窟（地鳴り・溶岩の泡・火のはぜる音・蒸気）、
// 氷は氷の洞窟（細い風・氷のきしみ・水滴・きらめき）、光は神殿の広間（合唱のような和音・鐘・そよ風）、
// 闇は光の届かない洞窟の奥（不気味なうなり・ささやき・うめき声・石の音）
const AMBIENT_SOUNDS: Partial<Record<TraitId, string>> = {
  neutral: 'ambient-neutral.mp3',
  fire: 'ambient-fire.mp3',
  ice: 'ambient-ice.mp3',
  light: 'ambient-light.mp3',
  dark: 'ambient-dark.mp3',
};
// 環境音のくり返す長さ（秒。scripts/build-sounds.py の ambient_wind の length と合わせる）
const AMBIENT_LOOP_SECONDS = 24;
// mp3 は頭に短い無音が入ることがある（ブラウザによっては取り除かれない）。その長さ（サンプル数、44.1kHz）
const MP3_PRIMING = 1105;
// 環境音を流し始める・止めるときに、なめらかに大きく・小さくする時間（秒）
const AMBIENT_FADE = { in: 2, out: 1 };
// 設定画面で音量を試すときに鳴らす音
const SAMPLE_SOUND = STEP_SOUNDS.light?.[0] ?? null;

let settings: SoundSettings = loadSoundSettings();
let context: AudioContext | null = null;
let master: GainNode | null = null; // すべての音（オン・オフ）
let effects: GainNode | null = null; // 効果音の音量
let ambience: GainNode | null = null; // 環境音の音量
let ambientTrait: TraitId | null = null; // 今流したい環境音の特性（音の準備の前でも覚えておく）
// 音楽（ボス戦・情報屋）。流したいものを覚えておき（音の準備の前でも）、流れているものと違えば入れ替える。両方なら、ボス戦が先
type MusicKind = 'boss' | 'informant' | 'room';
let bossWanted = false; // ボス戦の音楽を流したいか
let informantWanted = false; // 情報屋の音楽を流したいか
let roomWanted = false; // 記憶の画面の部屋の音を流したいか（docs/post-boss.md）
let musicPlaying: { kind: MusicKind; stop: () => void } | null = null;
const musicWanted = (): MusicKind | null => (bossWanted ? 'boss' : roomWanted ? 'room' : informantWanted ? 'informant' : null);
let ambientPlaying: { trait: TraitId; source: AudioBufferSourceNode; fade: GainNode } | null = null;
const files = new Map<string, Promise<ArrayBuffer | null>>(); // 読み込んだ音のファイル（音の準備の前から読み込める）
const buffers = new Map<string, Promise<AudioBuffer | null>>(); // 鳴らせる形にした音
let lastStep: string | null = null;
let foot = 0; // 次に鳴らす足（0 と 1 を交互に）

export function soundSettings(): SoundSettings {
  return settings;
}

/** 設定を変えて保存する。鳴っている音にもすぐ反映する */
export function setSoundSettings(next: SoundSettings) {
  settings = next;
  writeSoundSettings(next);
  if (!context || !master || !effects || !ambience) return;
  master.gain.setTargetAtTime(next.enabled ? 1 : 0, context.currentTime, 0.02);
  effects.gain.setTargetAtTime(gainOf({ ...next, enabled: true }), context.currentTime, 0.02);
  ambience.gain.setTargetAtTime(gainOf({ ...next, enabled: true }, 'ambient'), context.currentTime, 0.02);
}

/** 画面に触れたときに呼ぶ。音を出す準備をする（何度呼んでもよい） */
export function unlockSound() {
  if (!context) {
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;
    context = new Ctor();
    master = context.createGain();
    master.gain.value = settings.enabled ? 1 : 0;
    master.connect(context.destination);
    effects = context.createGain();
    effects.gain.value = gainOf({ ...settings, enabled: true });
    effects.connect(master);
    ambience = context.createGain();
    ambience.gain.value = gainOf({ ...settings, enabled: true }, 'ambient');
    ambience.connect(master);
    // 別のタブやアプリに切り替えたあいだは止め、戻ったら続きから鳴らす
    document.addEventListener('visibilitychange', () => {
      if (!context) return;
      if (document.hidden) void context.suspend();
      else void context.resume();
    });
    // 読み込み済みの音を、すぐ鳴らせる形にしておく（最初に鳴らすときに待たないように）
    for (const name of files.keys()) void bufferOf(context, name);
    // 画面に触れる前に入ったダンジョンの環境音を、ここで流し始める
    syncAmbient();
  }
  if (context.state === 'suspended' && !document.hidden) void context.resume();
}

/**
 * ダンジョンの環境音を流す（null で止める）。同じ特性のあいだは流し続け、特性が変わったら入れ替える。
 * 音の準備の前に呼ばれたときは覚えておき、準備ができたら流し始める
 */
export function setAmbient(trait: TraitId | null) {
  ambientTrait = trait && AMBIENT_SOUNDS[trait] ? trait : null;
  syncAmbient();
}

/**
 * ボス戦の音楽を流す・止める。流しているあいだは、ふだんの環境音を小さくして止める（音量は環境音と同じつまみ）。
 * 音の準備の前に呼ばれたときは覚えておき、準備ができたら流し始める
 */
export function setBossMusic(on: boolean) {
  bossWanted = on;
  syncAmbient();
}

/** 記憶の画面の部屋の音を流す・止める（記憶の静かな場面にいるあいだ） */
export function setRoomTone(on: boolean) {
  roomWanted = on;
  syncAmbient();
}

/** 情報屋の音楽を流す・止める（情報屋と店の画面にいるあいだ。docs/informant-music.md） */
export function setInformantMusic(on: boolean) {
  informantWanted = on;
  syncAmbient();
}

function syncAmbient() {
  if (!context || !ambience) return;
  const music = musicWanted();
  if (musicPlaying?.kind !== music) {
    musicPlaying?.stop();
    musicPlaying = music ? { kind: music, stop: { boss: startBossMusic, informant: startInformantMusic, room: startRoomTone }[music](context, ambience) } : null;
  }
  const wanted = music ? null : ambientTrait; // 音楽のあいだは、環境音を流さない
  if (ambientPlaying?.trait === wanted || (!ambientPlaying && !wanted)) return;
  // 前の環境音は、なめらかに小さくして止める
  if (ambientPlaying) {
    const { source, fade } = ambientPlaying;
    const now = context.currentTime;
    fade.gain.cancelScheduledValues(now);
    fade.gain.setValueAtTime(fade.gain.value, now);
    fade.gain.linearRampToValueAtTime(0, now + AMBIENT_FADE.out);
    source.stop(now + AMBIENT_FADE.out + 0.05);
    ambientPlaying = null;
  }
  const trait = wanted;
  const name = trait ? AMBIENT_SOUNDS[trait] : undefined;
  if (!trait || !name) return;
  const ctx = context;
  const out = ambience;
  void bufferOf(ctx, name).then((buffer) => {
    // 読み込んでいるあいだに、別のダンジョンへ移った・止めたときは流さない
    if (!buffer || (musicWanted() ? null : ambientTrait) !== trait || ambientPlaying) return;
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    // 頭に無音が残っていたら、それを飛ばしてくり返す
    const extra = buffer.duration - AMBIENT_LOOP_SECONDS;
    source.loopStart = extra > 0.001 ? Math.min(extra, MP3_PRIMING / buffer.sampleRate) : 0;
    source.loopEnd = source.loopStart + Math.min(AMBIENT_LOOP_SECONDS, buffer.duration);
    const fade = ctx.createGain();
    fade.gain.setValueAtTime(0, ctx.currentTime);
    fade.gain.linearRampToValueAtTime(1, ctx.currentTime + AMBIENT_FADE.in);
    source.connect(fade).connect(out);
    source.start(0, source.loopStart);
    ambientPlaying = { trait, source, fade };
  });
}

/** この特性で使う音を、前もって読み込んでおく（最初の一歩から遅れずに鳴るように） */
export function preloadSounds(trait: TraitId) {
  for (const name of STEP_SOUNDS[trait] ?? []) fetchFile(name);
  fetchFile(CHEST_SOUND);
  for (const name of [...Object.values(ATTACK_SOUNDS), ...Object.values(ENEMY_ATTACK_SOUNDS), ...Object.values(SPELL_SOUNDS)]) fetchFile(name);
  const ambient = AMBIENT_SOUNDS[trait];
  if (ambient) fetchFile(ambient);
}

/** すべての音のファイルの名前（ゲームの始まりに、まとめて読み込むため。preload.ts） */
export function allSoundFiles(): string[] {
  const names = [
    ...Object.values(STEP_SOUNDS).flat(),
    CHEST_SOUND,
    ...Object.values(ATTACK_SOUNDS),
    ...Object.values(ENEMY_ATTACK_SOUNDS),
    ...Object.values(SPELL_SOUNDS),
    ...Object.values(AMBIENT_SOUNDS),
  ].filter((n): n is string => typeof n === 'string');
  return [...new Set(names)];
}

/** 音のファイルを1つ読み込む（読み込めなくても失敗にはしない。鳴らさないだけ） */
export function loadSoundFile(name: string): Promise<void> {
  return fetchFile(name).then(() => undefined);
}

/** 宝箱から中身（金貨か道具）を取ったときの音 */
export function playChestOpen() {
  play(CHEST_SOUND, 1);
}

/** 敵を攻撃したときの音（持っている武器の音。武器なしなら素手の音） */
export function playAttack(weapon: WeaponType | null) {
  play(ATTACK_SOUNDS[weapon ?? 'fist'], ATTACK_PITCH.min + Math.random() * (ATTACK_PITCH.max - ATTACK_PITCH.min));
}

/** 敵に攻撃されたときの音。delay 秒あとに鳴らす（主人公の攻撃の音や、ほかの敵の攻撃の音と重ならないように） */
export function playEnemyAttack(enemy: { body: Body; boss?: boolean }, delay = 0) {
  play(ENEMY_ATTACK_SOUNDS[enemy.boss ? 'boss' : enemy.body], ATTACK_PITCH.min + Math.random() * (ATTACK_PITCH.max - ATTACK_PITCH.min), delay);
}

/** 呪文を唱えたときの音 */
export function playSpell(spell: SpellId) {
  play(SPELL_SOUNDS[spell], 1);
}

/** 主人公が1歩進んだときの足音。左右の足で交互に鳴らす（奇数番が片方の足、偶数番がもう片方の足の音） */
export function playFootstep(trait: TraitId) {
  const all = STEP_SOUNDS[trait];
  if (!all?.length) return;
  const names = all.filter((_, i) => i % 2 === foot);
  foot = (foot + 1) % 2;
  if (!names.length) return;
  // 同じ音が続かないように選ぶ
  const choices = names.length > 1 ? names.filter((n) => n !== lastStep) : names;
  const name = choices[Math.floor(Math.random() * choices.length)]!;
  lastStep = name;
  play(name, STEP_PITCH.min + Math.random() * (STEP_PITCH.max - STEP_PITCH.min));
}

/** 合成の効果音（凍る・燃える・砕く・持ち替え・倒したなど。音のファイルは使わない）。delay 秒あとに、pitch の高さで鳴らす */
export function playSynth(kind: SynthKind, pitch = 1, delay = 0) {
  if (!context || !effects || gainOf(settings) === 0) return;
  synthSfx(context, effects, kind, context.currentTime + delay, pitch);
}

/**
 * 長い場面（記憶の動く場面）の音をまとめて予約するための出口。ctx.currentTime を基準に、synthSfx で好きな時刻の音を予約し、
 * 場面が終わったら close() で、予約した音ごとすぐ静かにする。音の準備の前や、音がオフのときは null（鳴らさないだけ）
 */
export function openSoundBus(): { ctx: AudioContext; out: AudioNode; close: () => void } | null {
  if (!context || !effects || gainOf(settings) === 0) return null;
  const ctx = context;
  const bus = ctx.createGain();
  const limiter = sceneLimiter(ctx); // 重なった音が割れないように
  bus.connect(limiter).connect(effects);
  return {
    ctx,
    out: bus,
    close: () => {
      bus.gain.cancelScheduledValues(ctx.currentTime);
      bus.gain.setTargetAtTime(0, ctx.currentTime, 0.05);
      setTimeout(() => {
        bus.disconnect();
        limiter.disconnect();
      }, 600);
    },
  };
}

/** 音量を試すときの音 */
export function playSample() {
  if (SAMPLE_SOUND) play(SAMPLE_SOUND, 1);
}

function fetchFile(name: string): Promise<ArrayBuffer | null> {
  let file = files.get(name);
  if (!file) {
    file = fetch(`${import.meta.env.BASE_URL}sounds/${name}`)
      .then((res) => (res.ok ? res.arrayBuffer() : null))
      .catch(() => null);
    files.set(name, file);
  }
  return file;
}

function bufferOf(ctx: AudioContext, name: string): Promise<AudioBuffer | null> {
  let buffer = buffers.get(name);
  if (!buffer) {
    // decodeAudioData は受け取ったデータを使い切るので、写しを渡す
    buffer = fetchFile(name).then((data) => (data ? ctx.decodeAudioData(data.slice(0)).catch(() => null) : null));
    buffers.set(name, buffer);
  }
  return buffer;
}

function play(name: string, rate: number, delay = 0) {
  if (!context || !effects || gainOf(settings) === 0) return;
  const ctx = context;
  const out = effects;
  void bufferOf(ctx, name).then((buffer) => {
    if (!buffer) return;
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.value = rate;
    source.connect(out);
    source.start(ctx.currentTime + delay);
  });
}
