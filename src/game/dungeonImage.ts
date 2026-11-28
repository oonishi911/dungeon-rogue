// ダンジョンを選ぶ画面のカードの画像（2026-11-29。docs/dungeon-card-image.md）。
// 管理画面で画像を選ぶと、下書きには「data:image/...」の形（画像そのもの）で入る。公開するときに、
// public/dungeon-images/<ID>-<中身から作った8文字>.<拡張子> のファイルとして保存し、ダンジョンの設定ファイルには、そのパスを書く。

/** 公開版の設定ファイルに書く、画像のパス（public/ からの相対パス） */
export const IMAGE_PATH = /^dungeon-images\/[a-z0-9_-]+\.(webp|png|jpg)$/;
/** 下書きの画像（管理画面で選んだばかり。画像そのもの） */
export const IMAGE_DATA = /^data:image\/(webp|png|jpeg);base64,[A-Za-z0-9+/=]+$/;
/** 画像の大きさの上限（下書きの画像そのものの文字数。管理画面で 960×540 に縮めてから入れるので、ふつうは 100KB 前後） */
export const IMAGE_MAX_CHARS = 700_000;
/** カードの画像の大きさ（管理画面で、この大きさに切り抜いて縮める。横長 16:9） */
export const IMAGE_SIZE = { width: 960, height: 540 };

/** 画像のおかしいところ（なければ空）。画像はなくてもよい */
export function imageProblems(image: unknown): string[] {
  if (image === undefined) return [];
  if (typeof image !== 'string') return ['画像は、ファイルのパスにする'];
  if (IMAGE_DATA.test(image)) return image.length > IMAGE_MAX_CHARS ? ['画像が大きすぎる（もっと小さい画像にする）'] : [];
  return IMAGE_PATH.test(image) ? [] : ['画像のパスがおかしい（dungeon-images/ の中の webp・png・jpg）'];
}

/** 下書きの画像（選んだばかりで、まだ保存していない）か */
export const isImageData = (image: string | undefined): image is string => typeof image === 'string' && image.startsWith('data:');

/** 下書きの画像の中身（base64）と拡張子 */
export function imageDataParts(data: string): { base64: string; ext: 'webp' | 'png' | 'jpg' } {
  const m = /^data:image\/(webp|png|jpeg);base64,(.*)$/.exec(data);
  if (!m) throw new Error('画像の形がおかしい');
  return { base64: m[2]!, ext: m[1] === 'jpeg' ? 'jpg' : (m[1] as 'webp' | 'png') };
}

/** 中身から作る8文字（同じ画像なら同じ名前。画像を変えると名前が変わり、ブラウザに古い画像が残らない） */
export function contentTag(text: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

/** 下書きの画像を保存するときの、パス（設定ファイルに書くもの） */
export function imagePathFor(id: string, data: string): string {
  const { base64, ext } = imageDataParts(data);
  return `dungeon-images/${id.replace(/_/g, '-')}-${contentTag(base64)}.${ext}`;
}

/** 画面で使う画像の URL（下書きなら、そのまま。公開版なら、サイトの置き場所からのパス） */
export function imageUrl(image: string, base: string): string {
  return isImageData(image) ? image : `${base}${image}`;
}
