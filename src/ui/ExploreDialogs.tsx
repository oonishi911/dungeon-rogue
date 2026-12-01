// 探索画面の3D画面に重ねて出す、確かめる画面と、終わったときの画面。

import type { CSSProperties } from 'react';

/** 「戻る」が押されたとき、ページを離れるかを確かめる */
export function LeaveDialog({ onStay, onLeave }: { onStay: () => void; onLeave: () => void }) {
  return (
    <div className="explore__ending explore__leave" role="alertdialog" aria-labelledby="explore-leave">
      <p id="explore-leave">ページを離れますか？</p>
      <p className="explore__leave-note">ここまでの探索は保存されています。次に開いたとき、続きから遊べます。</p>
      <button type="button" className="primary" autoFocus onClick={onStay}>
        探索に戻る
      </button>
      <button type="button" onClick={onLeave}>
        ページを離れる
      </button>
    </div>
  );
}

/** リタイアするかを確かめる */
export function RetireDialog({ onCancel, onRetire }: { onCancel: () => void; onRetire: () => void }) {
  return (
    <div className="explore__ending explore__leave" role="alertdialog" aria-labelledby="explore-retire">
      <p id="explore-retire">リタイアしますか？</p>
      <p className="explore__leave-note">
        探索をやめて、ダンジョンを出ます。踏破にはならず、拾った忘れ物は、力尽きたときと同じく半分だけ持ち帰ります。
      </p>
      <button type="button" className="primary" autoFocus onClick={onCancel}>
        探索に戻る
      </button>
      <button type="button" onClick={onRetire}>
        リタイアする
      </button>
    </div>
  );
}

/** 探索が終わったとき。結果の画面へ進む（開発用では、同じ条件でやり直す） */
/**
 * 探索が終わったときの表示。fall（ボスを倒したとき）があれば、倒れたときの一文を一文字ずつにじませて出し、
 * うすい一文と、次の場面へのボタンを添える（2026-12-02。docs/post-boss.md）
 */
export function EndingPanel({
  text,
  fall,
  onFinish,
  onRestart,
  smoke = false,
}: {
  text: string | undefined;
  fall?: { fall: string; after: string; button: string };
  onFinish?: () => void;
  onRestart: () => void;
  smoke?: boolean;
}) {
  return (
    <div className={`explore__ending${smoke ? ' explore__ending--smoke' : ''}${fall ? ' explore__ending--fall' : ''}`}>
      {fall ? (
        <>
          <p className="explore__fall" aria-label={fall.fall}>
            {[...fall.fall].map((ch, i) => (
              <span key={i} aria-hidden="true" style={{ '--i': i } as CSSProperties}>
                {ch}
              </span>
            ))}
          </p>
          <p className="explore__after" style={{ '--n': [...fall.fall].length } as CSSProperties}>
            {fall.after}
          </p>
        </>
      ) : (
        <p>{text}</p>
      )}
      {onFinish ? (
        <button type="button" className={fall ? 'explore__fall-go' : 'primary'} style={fall ? ({ '--n': [...fall.fall].length } as CSSProperties) : undefined} onClick={onFinish}>
          {fall ? fall.button : '結果を見る'}
        </button>
      ) : (
        <button type="button" className={fall ? 'explore__fall-go' : 'primary'} style={fall ? ({ '--n': [...fall.fall].length } as CSSProperties) : undefined} onClick={onRestart}>
          もう一度歩く
        </button>
      )}
    </div>
  );
}
