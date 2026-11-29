// ダンジョンに入るときの黒い煙（2026-11-29。docs/entry-smoke.md）。3D 画面の上に重ねる。動きは entrySmoke.ts。
// 遊ぶのは止めない（指やキーは下へ通る）。「動きを減らす」設定のときは、名前だけを短く出す。

import { useEffect, useRef } from 'react';
import { smokeColors } from './bossSmoke';
import { entryCoverAt, entryPuffAt, entryTitleAt, makeEntryPuffs } from './entrySmoke';

/**
 * onStart：煙が動き始めたとき（音を鳴らす合図）。onDone：晴れきったとき（外す合図）。
 * 3D 画面の準備（最初の数コマは重い）が済むまでは、真っ暗のまま待ち、コマが安定してから時計を進める
 */
export function EntrySmoke({ name, floor, onStart, onDone }: { name: string; floor: string; onStart?: () => void; onDone: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const titleRef = useRef<HTMLDivElement>(null);
  const started = useRef(false); // 音は一度だけ（開発時の二重の呼び出しでも）

  useEffect(() => {
    const canvas = canvasRef.current;
    const title = titleRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx || !title) return;
    const still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    if (still) {
      canvas.style.display = 'none';
      if (!started.current) {
        started.current = true;
        onStart?.();
      }
      const t = window.setTimeout(onDone, 1600);
      return () => window.clearTimeout(t);
    }
    const puffs = makeEntryPuffs(Math.floor(Math.random() * 1e9));
    let start: number | null = null;
    let last = performance.now();
    let steady = 0; // 続けて間に合ったコマの数
    let frame = 0;
    let elapsed = 0; // 煙の時計（秒）。重いコマで止まったときに、演出を飛ばさないよう、1コマで進むのは長くても50msまで
    let prev = 0;
    const draw = (now: number) => {
      // 3D 画面の準備が済み、コマが安定して進むまで（50ms 未満のコマが4つ続くまで）は、覆ったまま待つ。長くても1.5秒
      if (start === null) {
        steady = now - last < 50 ? steady + 1 : 0;
        last = now;
        if (steady >= 4 || now - waitFrom > 1500) {
          start = now;
          prev = now;
          if (!started.current) {
            started.current = true;
            onStart?.();
          }
        }
      }
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      if (start !== null) {
        elapsed += Math.min(now - prev, 50) / 1000;
        prev = now;
      }
      const t = elapsed;
      const long = Math.max(w, h);
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = `rgba(4, 3, 7, ${entryCoverAt(t)})`;
      ctx.fillRect(0, 0, w, h);
      let alive = false;
      for (const p of puffs) {
        const s = entryPuffAt(p, t, w / Math.max(h, 1));
        if (!s) continue;
        alive = true;
        const x = s.x * w;
        const y = s.y * h;
        const r = s.r * long;
        const [core, rim] = smokeColors(s.shade);
        const g = ctx.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, `rgba(${core}, ${s.alpha})`);
        g.addColorStop(0.5, `rgba(${rim}, ${s.alpha * 0.6})`);
        g.addColorStop(1, `rgba(${rim}, 0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
      title.style.opacity = String(entryTitleAt(t));
      if (start === null || alive || entryCoverAt(t) > 0 || entryTitleAt(t) > 0) frame = requestAnimationFrame(draw);
      else onDone();
    };
    const waitFrom = performance.now();
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
    // 一度だけ動かす（onStart・onDone が変わっても、やり直さない）
  }, []);

  return (
    <div className="entry-smoke" aria-hidden="true">
      <canvas ref={canvasRef} className="entry-smoke__canvas" />
      <div ref={titleRef} className="entry-smoke__title">
        <span className="entry-smoke__name">{name}</span>
        <span className="entry-smoke__floor">{floor}</span>
      </div>
    </div>
  );
}
