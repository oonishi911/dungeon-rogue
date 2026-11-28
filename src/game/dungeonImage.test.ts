// ダンジョンのカードの画像（dungeonImage.ts）
import { describe, expect, it } from 'vitest';
import { DUNGEON_IDS, dungeonOf } from './dungeons';
import { contentTag, IMAGE_MAX_CHARS, imageDataParts, imagePathFor, imageProblems, imageUrl, isImageData } from './dungeonImage';

describe('カードの画像', () => {
  it('画像はなくてもよい。公開版はパス、下書きは画像そのもの', () => {
    expect(imageProblems(undefined)).toEqual([]);
    expect(imageProblems('dungeon-images/standard-1a2b3c4d.webp')).toEqual([]);
    expect(imageProblems('data:image/webp;base64,UklGRg==')).toEqual([]);
    expect(imageProblems('../secret.png')).toHaveLength(1);
    expect(imageProblems('https://example.com/a.png')).toHaveLength(1);
    expect(imageProblems(3)).toHaveLength(1);
    expect(imageProblems(`data:image/png;base64,${'A'.repeat(IMAGE_MAX_CHARS)}`)[0]).toContain('大きすぎる');
  });

  it('保存するパスは、ID と中身から作る（同じ画像なら同じ、違えば違う）', () => {
    const a = 'data:image/webp;base64,UklGRg==';
    expect(imagePathFor('a_1', a)).toBe(`dungeon-images/a-1-${contentTag('UklGRg==')}.webp`);
    expect(imagePathFor('a_1', a)).toBe(imagePathFor('a_1', a));
    expect(imagePathFor('a_1', 'data:image/webp;base64,UklGRh==')).not.toBe(imagePathFor('a_1', a));
    expect(imageDataParts('data:image/jpeg;base64,/9j/').ext).toBe('jpg');
  });

  it('画面で使う URL：下書きはそのまま、公開版はサイトの置き場所から', () => {
    expect(imageUrl('dungeon-images/x.webp', '/dungeon-rogue/')).toBe('/dungeon-rogue/dungeon-images/x.webp');
    expect(imageUrl('data:image/png;base64,AA==', '/x/')).toBe('data:image/png;base64,AA==');
    expect(isImageData('data:image/png;base64,AA==')).toBe(true);
    expect(isImageData('dungeon-images/x.webp')).toBe(false);
  });
});

describe('公開版のダンジョンの画像', () => {
  it('設定ファイルに書いた画像は、public/ にある', () => {
    // public/dungeon-images/ にあるファイルの名前（中身は読まない）
    const files = Object.keys(import.meta.glob('../../public/dungeon-images/*', { eager: true, query: '?url', import: 'default' })).map((p) => p.split('/').pop()!);
    for (const id of DUNGEON_IDS) {
      const image = dungeonOf(id).image;
      if (image) expect(files).toContain(image.replace('dungeon-images/', ''));
    }
  });
});
