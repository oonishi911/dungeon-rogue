// 珍しいものを手に入れたときの演出（2026-11-29。docs/rare-get.md）。3D 画面の上に重ねる。遊ぶのは止めない（指やキーは下へ通る）。
// 後ろで光の筋がゆっくり回り、きらめく粒がはじけ、「とても珍しい／珍しい」と、手に入れたものの名前が浮かび上がって消える。

import type { CSSProperties } from 'react';
import { RARE_TIER_NAMES, topTier, type RareFind } from './rareFind';

/** はじける粒の向き（360度を等分して、少しずつずらす） */
const SPARKS = Array.from({ length: 18 }, (_, i) => ({ angle: (i * 360) / 18 + (i % 2) * 9, dist: 90 + ((i * 37) % 60), delay: (i % 3) * 0.06 }));

export function RareGet({ finds }: { finds: RareFind[] }) {
  const tier = topTier(finds);
  const [first, ...rest] = [...finds].sort((a, b) => (a.tier === b.tier ? 0 : a.tier === 'epic' ? -1 : 1));
  if (!first) return null;
  return (
    <div className={`rare-get rare-get--${tier}`} role="status" aria-live="polite">
      <div className="rare-get__rays" aria-hidden="true" />
      <div className="rare-get__sparks" aria-hidden="true">
        {SPARKS.map((s, i) => (
          <span key={i} style={{ '--a': `${s.angle}deg`, '--d': `${s.dist}px`, animationDelay: `${0.1 + s.delay}s` } as CSSProperties} />
        ))}
      </div>
      <div className="rare-get__card">
        <span className="rare-get__tier">★ {RARE_TIER_NAMES[tier]}ものを手に入れた ★</span>
        <span className="rare-get__name">{first.name}</span>
        {rest.length > 0 && <span className="rare-get__more">ほかに {rest.map((r) => r.name).join('・')}</span>}
      </div>
    </div>
  );
}
