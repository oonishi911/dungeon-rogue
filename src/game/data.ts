import type {
  Body,
  Element,
  ElementComponent,
  EnemyDef,
  EnemyId,
  ItemDef,
  ItemId,
  SpellDef,
  SpellId,
  TraitDef,
  TraitId,
  WeaponType,
} from './types';
import enemyMasterJson from './enemies.json';
import echoesJson from './echoes.json';
import statusesJson from './statuses.json';
import itemsJson from './items.json';
import { itemDefs, parseItemMaster, type ItemMaster } from './itemMaster';
import { parseEchoMaster, type EchoMaster } from './echoMaster';
import { parseStatusMaster, type StatusMaster } from './statusMaster';
import { enemyDefs, enemyRewards, parseEnemyMaster, type EnemyReward } from './enemyMaster';
import type { GrowthSettings } from './genMaster';

// ===== 持ち物の上限 =====
export const LOADOUT_CONFIG = {
  maxItems: 8, // 道具（消耗品）を持てる数。防具は1つ、武器はメインとサブの2本まで
  subWeaponSlots: 1, // サブ武器を持っていくと、道具を持てる数がこれだけ減る
  maxSpellbooks: 5, // 持っていける呪文書の数（同じ呪文書は1冊まで。2026-11-23 に3冊から増やした。探索のキーは Z・X・C・V・B）
} as const;

export const TRAITS: Record<TraitId, TraitDef> = {
  fire: { id: 'fire', name: '炎' },
  ice: { id: 'ice', name: '氷' },
  neutral: { id: 'neutral', name: '無属性' },
  light: { id: 'light', name: '光' },
  dark: { id: 'dark', name: '闇' },
};

export const TRAIT_IDS: readonly TraitId[] = ['fire', 'ice', 'neutral', 'light', 'dark'];

/** 属性を成分に分解したときの割合。複合属性のダメージは半分ずつに分けて計算する */
export const ELEMENT_COMPONENTS: Record<Element, Partial<Record<ElementComponent, number>>> = {
  fire: { fire: 1 },
  ice: { ice: 1 },
  neutral: { neutral: 1 },
  light: { fire: 0.5, neutral: 0.5 },
  dark: { ice: 0.5, neutral: 0.5 },
};

export const BODY_NAMES: Record<Body, string> = {
  normal: '普通',
  soft: '柔らかい',
  hard: '硬い',
  spirit: '霊体',
};

/** 呪文。強さと使う魔力は、ダンジョンごとの設定（src/game/dungeons/*.json の spells。管理画面で変えられる） */
export const SPELLS: Record<SpellId, SpellDef> = {
  shockwave: { id: 'shockwave', name: '衝撃波', aim: false, effect: { kind: 'shockwave' } },
  shockwave_strong: { id: 'shockwave_strong', name: '強衝撃', aim: false, effect: { kind: 'shockwave', stun: true } },
  sweep: { id: 'sweep', name: 'なぎ払い', aim: true, effect: { kind: 'sweep' } },
  sweep_bleed: { id: 'sweep_bleed', name: '烈なぎ払い', aim: true, effect: { kind: 'sweep', bleed: true } },
  fire_bolt: { id: 'fire_bolt', name: '炎の矢', aim: true, effect: { kind: 'bolt', element: 'fire' } },
  fire_chain: { id: 'fire_chain', name: '炎の連矢', aim: true, effect: { kind: 'bolt', element: 'fire', splash: true } },
  ice_bolt: { id: 'ice_bolt', name: '氷の矢', aim: true, effect: { kind: 'bolt', element: 'ice' } },
  ice_chain: { id: 'ice_chain', name: '氷の連矢', aim: true, effect: { kind: 'bolt', element: 'ice', splash: true } },
  light_lance: { id: 'light_lance', name: '光の槍', aim: true, effect: { kind: 'bolt', element: 'light' } },
  light_chain: { id: 'light_chain', name: '光の連槍', aim: true, effect: { kind: 'bolt', element: 'light', splash: true } },
  dark_bolt: { id: 'dark_bolt', name: '闇の矢', aim: true, effect: { kind: 'bolt', element: 'dark' } },
  dark_chain: { id: 'dark_chain', name: '闇の連矢', aim: true, effect: { kind: 'bolt', element: 'dark', splash: true } },
  heal: { id: 'heal', name: '癒し', aim: false, effect: { kind: 'heal' } },
  regen: { id: 'regen', name: '再生', aim: false, effect: { kind: 'regen' } },
  silence: { id: 'silence', name: '静寂', aim: false, effect: { kind: 'silence' } },
  teleport: { id: 'teleport', name: '転移', aim: false, effect: { kind: 'teleport' } },
  stone_wall: { id: 'stone_wall', name: '石の壁', aim: true, effect: { kind: 'stone' } },
  sleep: { id: 'sleep', name: '眠りの霧', aim: false, effect: { kind: 'sleep' } },
  ward: { id: 'ward', name: '魔力の盾', aim: false, effect: { kind: 'ward' } },
  poison_mist: { id: 'poison_mist', name: '毒の霧', aim: true, effect: { kind: 'poison' } },
  cleanse: { id: 'cleanse', name: '解呪', aim: false, effect: { kind: 'cleanse' } },
  prism_fan: { id: 'prism_fan', name: '虹の扇', aim: true, effect: { kind: 'fan' } },
  fire_blade: { id: 'fire_blade', name: '炎の刃', aim: false, effect: { kind: 'blade', element: 'fire' } },
  ice_blade: { id: 'ice_blade', name: '氷の刃', aim: false, effect: { kind: 'blade', element: 'ice' } },
  light_blade: { id: 'light_blade', name: '光の刃', aim: false, effect: { kind: 'blade', element: 'light' } },
  dark_blade: { id: 'dark_blade', name: '闇の刃', aim: false, effect: { kind: 'blade', element: 'dark' } },
  drain: { id: 'drain', name: '吸命', aim: true, effect: { kind: 'drain' } },
  thunder_chain: { id: 'thunder_chain', name: '雷の鎖', aim: true, effect: { kind: 'thunder' } },
};

// 数値はすべて仮。遊んでみてバランス調整する
// 品物（名前・値段・武器と防具の段階ごとの性能）は、品物の設定ファイル（src/game/items.json。管理画面の「品物」タブ）にある。
// 品物の働き（回復薬の回復量など）と説明は itemMaster.ts
export const ITEM_MASTER: ItemMaster = parseItemMaster(itemsJson);
export const ITEMS: Record<ItemId, ItemDef> = itemDefs(ITEM_MASTER);

// 残響と刻印装備の設定（src/game/echoes.json。管理画面の「残響」タブ）。働きは echo.ts
export const ECHO_MASTER: EchoMaster = parseEchoMaster(echoesJson);

// 状態異常の設定（src/game/statuses.json。管理画面の「状態異常」タブ）。かかる確率・続く長さ・毒のダメージ・空腹で減る数。働きは status.ts
export const STATUS_MASTER: StatusMaster = parseStatusMaster(statusesJson);

// ===== 戦闘の設定値（仮） =====
export const COMBAT_CONFIG = {
  // HP・攻撃・守り・ダメージの数字は、細かく調整できるように、2026-11-25 にすべて10倍にした（docs/scale-x10.md）
  playerHp: 600, // 装備だけで組み立てたときの体力（buildPlayer）。ダンジョンに入ったときの値は、ダンジョンの設定 growth.startHp・startMaxHp（管理画面）で決める
  playerAtk: 60,
  playerDef: 10,
  minHit: 10, // 守りでどれだけ減っても、通常の攻撃で必ず与える（受ける）ダメージ（10倍にする前の「1」にあたる）
  // 2026-11-30：守りの効き方を、引き算から割合に変えた（docs/damage-formula.md）。守り D のときのダメージは 攻撃力 × defScale ÷ (defScale + D)。
  // 守り100で半分になる。攻撃力が上がっても、同じ守りなら同じ割合で減る（引き算だと、強い武器ほど守りが効かなくなっていた）
  defScale: 100,
  unarmedRate: 0.5, // 素手のときのダメージの倍率（武器を持つほうが、必ず強くなるように）
  maxRate: 4, // 通常攻撃のダメージの倍率（体質・属性・不意打ち・残響などを掛け合わせたもの）の上限。重なりすぎて跳ね上がらないように
} as const;

/** 武器と体質の相性。素手はどの体質にも COMBAT_CONFIG.unarmedRate 倍。いちばん効かない組み合わせでも0.5倍（2026-11-30：剣×霊体を0.25から上げた） */
export const WEAPON_VS_BODY: Record<WeaponType, Record<Body, number>> = {
  sword: { normal: 1, soft: 1.5, hard: 0.6, spirit: 0.5 },
  hammer: { normal: 1, soft: 1, hard: 1.5, spirit: 0.6 },
  staff: { normal: 1, soft: 0.6, hard: 1, spirit: 1.5 },
};

/** 武器に付けた属性と、敵の属性の相性。書いていない組み合わせは1倍 */
export const ENCHANT_VS_ELEMENT: Record<Element, Partial<Record<Element, number>>> = {
  fire: { ice: 2, dark: 1.5, fire: 0.5, light: 0.75 },
  ice: { fire: 2, light: 1.5, ice: 0.5, dark: 0.75 },
  light: { dark: 2, light: 0.5 },
  dark: { light: 2, dark: 0.5 },
  neutral: {},
};

// 敵のマスターデータは src/game/enemies.json にある（開発用の管理画面 ?view=admin から書き換えて公開できる）。
// 攻撃力は自動プレイのバランステスト（balance.test.ts）を満たすように調整している。
// ボス：ダンジョンの属性と体質の傾向に合わせる。動かない。正しい準備で挑んだとき、ボス戦で受ける合計ダメージが
// どのボスでも40前後になるようにそろえている。光のダンジョンは、光の指輪で防げない炎・無属性の敵も混ざり道中で消耗するので、
// ボスを少し弱くしている
export const ENEMY_MASTER = parseEnemyMaster(enemyMasterJson);
export const ENEMIES: Record<EnemyId, EnemyDef> = enemyDefs(ENEMY_MASTER);
const ENEMY_REWARDS: Record<EnemyId, EnemyReward> = enemyRewards(ENEMY_MASTER);

/** 倒したときの報酬（enemies.json の reward）。データにない敵なら何も落とさない */
export function enemyReward(id: EnemyId): EnemyReward {
  return ENEMY_REWARDS[id] ?? { gold: 0, exp: 0, drop: 0 };
}

/** 敵の能力（data の値。ボス以外はゲームの中で弱める前の値）。データにない敵の ID ならエラーにする */
export function enemyBase(id: EnemyId): EnemyDef {
  const def = ENEMIES[id];
  if (!def) throw new Error(`敵のデータ（enemies.json）にない敵：${id}`);
  return def;
}

/**
 * ダンジョンごとの有利な装備：その属性に効く指輪（防具は、どれも鎧。耐性は指輪だけ）と、出やすい体質の敵に効く武器。
 * バランステストの「正しい準備」と、開発用画面の ?best=1 で使う（ゲームでは、持ち物は店で買って選ぶ）
 */
export const FAVORABLE_GEAR: Record<TraitId, readonly ItemId[]> = {
  fire: ['sword', 'plate', 'ring_fire_1'],
  ice: ['hammer', 'plate', 'ring_ice_1'],
  neutral: ['hammer', 'plate', 'ring_neutral_1'],
  light: ['hammer', 'plate', 'ring_light_1'],
  dark: ['staff', 'plate', 'ring_dark_1'],
};

/** バランステストの「正しい準備」で、有利な装備に足して持たせる道具 */
export const START_SUPPLIES: readonly ItemId[] = ['potion', 'potion'];

/** 有利に働く呪文書を何冊選ぶか（bestLoadout.ts の favorableSpellbooks。開発用・テスト用） */
export const START_SPELLBOOKS = 2;

// ダンジョン特性ごとに出る敵は、ダンジョンの設定ファイル（src/game/dungeons/*.json の encounters）にある。
// 標準のダンジョンでは、その属性の敵が中心で、成分の属性の敵も混ざる。体質にも傾向がある
// （炎：柔らかい、氷：硬い、無属性：混在、光：硬い、闇：霊体）。

// ===== 宝箱と金貨（仮） =====
/**
 * 宝箱に入る道具の出やすさ（マップの宝箱と、強敵が落とす宝箱で共通）。同じ道具を何度も並べると出やすくなり、
 * 「並べた数 ÷ ぜんぶの数」が、道具が入っているときにその道具が選ばれる割合。
 * 2026-11-14：食料を以前（6種類を同じ割合、各1/6）の3倍の1/2に、回復薬を3分の1の1/18にした。ほかの4つは残りを等分して各1/9
 */
const CHEST_ITEM_WEIGHTS: readonly [ItemId, number][] = [
  ['potion', 1],
  ['food', 9],
  ['fire_whetstone', 2],
  ['ice_whetstone', 2],
  ['holy_water', 2],
  ['dark_oil', 2],
];
export const CHEST_ITEMS: readonly ItemId[] = CHEST_ITEM_WEIGHTS.flatMap(([id, n]) => Array.from({ length: n }, () => id));

export const TREASURE_CONFIG = {
  goldPerDepth: 5, // 宝箱の金貨＝本道からの距離×これ
  itemChance: 0.5, // 宝箱に道具が入っている確率
  items: CHEST_ITEMS, // 宝箱に入る道具（出やすさは CHEST_ITEM_WEIGHTS）
  eliteGold: 30, // 強敵を倒すと落とす宝箱に入っている金貨（敵ごとの金貨とは別）
  bossGold: 50, // ボスを倒したときの報酬
  keepOnDefeat: 0.5, // 力尽きたときに持ち帰れる金貨の割合
} as const;

/**
 * 敵を倒したときの報酬と、挑戦のあいだだけのレベル（数値はすべて仮。バランステストを満たすように調整する）。
 * - 金貨：敵ごとの金貨（enemies.json の reward.gold）。強敵は elite 倍
 * - 道具：敵ごとの確率（reward.drop %）で、dropItems のどれかを落とす。持ち物がいっぱいなら、その場に宝箱で残す
 * - 強敵：金貨と経験値は elite 倍。さらに必ず宝箱を落とし、eliteGold の金貨と eliteItems のどれかが入っている
 * - 経験値：たまるとレベルが上がり、最大HPと攻撃力が上がる（上がった分だけHPも回復する）。挑戦が終わると1に戻る
 */
// レベルの上がり方と強敵の倍率（金貨と経験値）は、ダンジョンごとの設定（src/game/dungeons/*.json の growth。
// 管理画面 ?view=admin の「HP・レベル・強敵の報酬」タブ）にある。
export const REWARD_CONFIG = {
  dropItems: ['potion', 'food'] as readonly ItemId[],
  eliteItems: CHEST_ITEMS, // 強敵が落とす宝箱の道具（マップの宝箱と同じ出やすさ）
};

/** レベル level から次のレベルに上がるのに必要な経験値（growth はダンジョンの設定） */
export function expToNext(level: number, growth: Pick<GrowthSettings, 'expBase' | 'expStep'>): number {
  return growth.expBase + growth.expStep * (level - 1);
}
