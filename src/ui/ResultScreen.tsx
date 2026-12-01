import { ITEMS, TRAITS } from '../game/data';
import { echoName, gearName } from '../game/echo';
import { hasDungeon, dungeonOf } from '../game/dungeons';
import type { ExploreResult } from '../game/exploreTypes';
import { LOST, lost, NEXT_DIVE, RESULT_TITLES, rewindLines } from '../game/story';
import type { CSSProperties } from 'react';
import type { Departure } from '../game/types';
import { ItemList } from './ItemIcon';

interface ResultScreenProps {
  run: number;
  outcome: Departure;
  expedition: ExploreResult;
  gold: number; // 持ち帰った分を足した、貯めた金貨（次の店で使える）
  onNextRun: () => void;
}

// 2026-12-02：ボスを倒したあとの余韻を壊さないよう、成績表ではなく「戻ってきた」場面にした（docs/post-boss.md）。
// 見出しは静かな一文、どう終わったかは小さな見出しに。成績は、帳面に書きつけたように、1行ずつ浮かび上がる

export function ResultScreen({ run, outcome, expedition, gold, onNextRun }: ResultScreenProps) {
  const ending = expedition.outcome === 'cleared' ? 'cleared' : expedition.outcome === 'retired' ? 'retired' : 'defeated';
  const where = expedition.bossFloor ? '最深部' : `地下${expedition.floorReached}階`;
  const dungeonName = hasDungeon(outcome.dungeon) ? dungeonOf(outcome.dungeon).name : '';
  const how = ending === 'cleared' ? '最深部まで、たどりついた' : ending === 'retired' ? `${where}で、引き返した` : `${where}で、力尽きた`;
  let row = 0; // 帳面の行の番号（1行ずつ、少しずつ遅れて浮かぶ）
  const line = (): CSSProperties => ({ '--i': row++ }) as CSSProperties;

  return (
    <main className={`screen screen--narrow screen--fit result result--${ending}`}>
      <header className="top result__top">
        <div>
          <p className="top__run result__where">
            {dungeonName}
            {dungeonName && '　'}
            {how}
          </p>
          <h1 className="top__title result__title">{RESULT_TITLES[ending]}</h1>
        </div>
      </header>

      {/* スマホでは、画面全体は動かさず、この枠の中だけを動かす（下のボタンは、いつも見えている） */}
      <section className="panel reveal screen__scroll" aria-labelledby="reveal-heading">
        {/* 力尽きたとき：時が巻き戻る（ストーリー。終わらせたい気持ちは、ほのめかすだけ） */}
        {expedition.outcome === 'defeated' && (
          <div className="rewind">
            {rewindLines(run).map((line) => (
              <p key={line}>{line}</p>
            ))}
          </div>
        )}
        <h2 id="reveal-heading" className="panel__title result__ledger-title">書きとめたこと</h2>
        <p className="reveal__trait result__line" style={line()}>
          ここは、{TRAITS[outcome.trait].name}のダンジョンだった
        </p>
        <dl className="facts result__ledger">
          <div className="result__line" style={line()}>
            <dt>持っていったもの</dt>
            <dd>{outcome.loadout.length ? <ItemList ids={outcome.loadout} /> : 'なし'}</dd>
          </div>
          <div className="result__line" style={line()}>
            <dt>倒した敵</dt>
            <dd>{expedition.defeated}体</dd>
          </div>
          <div className="result__line" style={line()}>
            <dt>持ち帰った{LOST.name}</dt>
            <dd>
              {lost(expedition.goldBrought)}
              {expedition.goldBrought < expedition.gold && `（拾った${lost(expedition.gold)}のうち）`}
            </dd>
          </div>
          {expedition.found && (expedition.found.gear.length > 0 || expedition.found.echoes.length > 0) && (
            <div className="result__line" style={line()}>
              <dt>拾った刻印武器と残響</dt>
              <dd>
                {[...expedition.found.gear.map((g) => `${gearName(g.base)}（スロット${g.slots}）`), ...expedition.found.echoes.map(echoName)].join('、')}
                （{LOST.shop}の「刻印」に届いた。失うことはない）
              </dd>
            </div>
          )}
          {expedition.found && expedition.found.rings.length > 0 && (
            <div className="result__line" style={line()}>
              <dt>拾った指輪</dt>
              <dd>
                {expedition.found.rings.map((id) => ITEMS[id].name).join('、')}
                （{LOST.shop}の「指輪」に届いた。失うことはない）
              </dd>
            </div>
          )}
          <div className="result__line" style={line()}>
            <dt>貯めた{LOST.name}</dt>
            <dd>{lost(gold)}（次の{LOST.shop}で使える。使わなかった道具は倉庫に戻った）</dd>
          </div>
        </dl>
      </section>

      <button type="button" className="primary primary--wide result__next" style={{ '--i': row + 1 } as CSSProperties} onClick={onNextRun}>
        {NEXT_DIVE}
      </button>
    </main>
  );
}
