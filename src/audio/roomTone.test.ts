// 記憶の画面の部屋の音（roomTone.ts）
import { describe, expect, it } from 'vitest';
import { ROOM_LOOP, roomStep, type RoomHit } from './roomTone';

const all = (): RoomHit[] => Array.from({ length: ROOM_LOOP }, (_, i) => roomStep(i)).flat();

describe('部屋の音', () => {
  it('時計は毎拍、チッ・タッと交互に', () => {
    const ticks = all().filter((h): h is Extract<RoomHit, { kind: 'tick' }> => h.kind === 'tick');
    expect(ticks).toHaveLength(ROOM_LOOP);
    expect(ticks[0]!.tock).toBe(false);
    expect(ticks[1]!.tock).toBe(true);
  });

  it('遠くを通りすぎる音は2回、家のきしみは1回（静けさが主役）', () => {
    expect(all().filter((h) => h.kind === 'passing')).toHaveLength(2);
    expect(all().filter((h) => h.kind === 'creak')).toHaveLength(1);
  });

  it('くり返す', () => {
    expect(roomStep(ROOM_LOOP + 5)).toEqual(roomStep(5));
  });
});
