// ボスを倒したときの黒い煙（2026-11-29。docs/boss-smoke.md）。3D 画面の上に重ねるキャンバスに、煙の粒を描く。動きは bossSmoke.ts。
// 「動きを減らす」設定のときは、動かさずに、覆いきった姿をすぐ出す。

import { useEffect, useRef } from 'react';
import { coverAt, makePuffs, puffAt, SMOKE, smokeColors } from './bossSmoke';

export function BossSmoke() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const puffs = makePuffs(Math.floor(Math.random() * 1e9));
    const still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    const start = performance.now();
    let frame = 0;

    const draw = (now: number) => {
      // 煙はぼやけたものなので、端末の細かさは使わず、画面の大きさのまま描く（軽くするため）
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      const t = still ? SMOKE.growSec + 1 : (now - start) / 1000;
      const long = Math.max(w, h);
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = `rgba(6, 4, 9, ${coverAt(t)})`;
      ctx.fillRect(0, 0, w, h);
      for (const p of puffs) {
        const s = puffAt(p, t, w / Math.max(h, 1));
        if (!s) continue;
        const x = s.x * w;
        const y = s.y * h;
        const r = s.r * long;
        const g = ctx.createRadialGradient(x, y, 0, x, y, r);
        const [core, rim] = smokeColors(s.shade);
        g.addColorStop(0, `rgba(${core}, ${s.alpha})`);
        g.addColorStop(0.5, `rgba(${rim}, ${s.alpha * 0.55})`);
        g.addColorStop(1, `rgba(${rim}, 0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
      if (!still) frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, []);

  return <canvas ref={ref} className="explore__smoke" aria-hidden="true" />;
}
