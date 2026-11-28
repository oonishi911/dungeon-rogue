// 挑戦の始まり：どのダンジョンに挑むかを選ぶ画面。
// 並ぶのは src/game/dungeons/ にある設定ファイル（管理画面で作ったダンジョン）すべて。
// 2026-11-29：見せるのはダンジョンの名前と、カードの画像だけ（画像は管理画面で設定する。なくてもよい）。広い画面では横に並べる

import { useState } from 'react';
import { DUNGEON_IDS, dungeonOf } from '../game/dungeons';
import { imageUrl } from '../game/dungeonImage';
import { GearIcon, SettingsDialog } from './SettingsDialog';

interface DungeonSelectScreenProps {
  onChoose: (dungeon: string) => void;
  onNotice: () => void; // 注意書きと相談窓口を読む
  onBestiary: () => void; // 敵の図鑑を開く
}

export function DungeonSelectScreen({ onChoose, onNotice, onBestiary }: DungeonSelectScreenProps) {
  const [settingsOpen, setSettingsOpen] = useState(false);
  return (
    <main className="screen screen--narrow screen--fit choose">
      <header className="top">
        <div>
          <h1 className="top__title">ダンジョンを選ぶ</h1>
        </div>
        <div className="choose__tools">
          <button type="button" className="choose__bestiary" onClick={onBestiary}>
            敵の図鑑
          </button>
          <button type="button" className="choose__bestiary choose__settings" aria-haspopup="dialog" onClick={() => setSettingsOpen(true)}>
            <GearIcon />
            設定
          </button>
        </div>
      </header>
      {settingsOpen && <SettingsDialog keyboard={!(typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches)} onClose={() => setSettingsOpen(false)} />}

      {/* スマホでは、画面全体は動かさず、この一覧の中だけを動かす */}
      <ul className="choose__list screen__scroll" aria-label="挑めるダンジョン">
        {DUNGEON_IDS.map((id) => {
          const d = dungeonOf(id);
          const headingId = `choose-${id}`;
          return (
            <li key={id} className="choose__item">
              <section aria-labelledby={headingId}>
                {d.image && <img className="choose__image" src={imageUrl(d.image, import.meta.env.BASE_URL)} alt="" loading="lazy" decoding="async" />}
                <h2 id={headingId} className="panel__title choose__name">
                  {d.name}
                </h2>
                <button type="button" className="primary choose__go" onClick={() => onChoose(id)} aria-describedby={headingId}>
                  このダンジョンに挑む
                </button>
              </section>
            </li>
          );
        })}
      </ul>
      <button type="button" className="notice__link" onClick={onNotice}>
        注意書きと相談窓口
      </button>
    </main>
  );
}
