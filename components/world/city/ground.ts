import { CITY_W, CITY_H } from "@/lib/projectCity";
export const pad = 240;
export type Sprite = {
  img: HTMLCanvasElement;
  mask: HTMLCanvasElement;
  alpha: Uint8ClampedArray;
  w: number;
  h: number;
  /** anchor: bottom vertex inside the cell */
  ax: number;
  ay: number;
  /** first opaque row: the roof line */
  top: number;
  scale: number;
};
const SPRITE_URL = (night: boolean) =>
  "/world/city/" + (night ? "night" : "day") + ".webp";

async function loadSprites(night: boolean): Promise<Sprite[]> {
  const img = new Image();
  img.decoding = "async";
  img.src = SPRITE_URL(night);
  await img.decode();
  const cw = img.width / 12,
    half = img.height / 2;
  const out: Sprite[] = [];
  for (let k = 0; k < 12; k++) {
    const w = Math.round(cw),
      h = Math.round(half);
    const cv = document.createElement("canvas");
    cv.width = w;
    cv.height = h;
    const c = cv.getContext("2d", { willReadFrequently: true })!;
    c.drawImage(img, k * cw, 0, cw, half, 0, 0, w, h);
    const data = c.getImageData(0, 0, w, h).data;
    let minX = w,
      maxX = 0,
      maxY = 0,
      minY = h;
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++)
        if (data[(y * w + x) * 4 + 3] > 128) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y > maxY) maxY = y;
          if (y < minY) minY = y;
        }
    let bx0 = w,
      bx1 = 0;
    for (let x = 0; x < w; x++)
      if (data[(maxY * w + x) * 4 + 3] > 128) {
        bx0 = Math.min(bx0, x);
        bx1 = Math.max(bx1, x);
      }
    const mask = document.createElement("canvas");
    mask.width = w;
    mask.height = h;
    mask.getContext("2d")!.drawImage(img, k * cw, half, cw, half, 0, 0, w, h);
    out.push({
      img: cv,
      mask,
      alpha: data,
      w,
      h,
      ax: (bx0 + bx1) / 2,
      ay: maxY,
      top: minY,
      scale: 1 / Math.max(1, maxX - minX),
    });
  }
  return out;
}

export async function loadCity(night: boolean) {
  const image = new Image();
  image.decoding = "async";
  image.src = "/world/city/bay-" + (night ? "night" : "day") + ".webp";
  const [sprites] = await Promise.all([loadSprites(night), image.decode()]);
  return { sprites, image, night };
}
export type CityArt = Awaited<ReturnType<typeof loadCity>>;
export function backdrop(c: CanvasRenderingContext2D, art: CityArt) {
  c.drawImage(art.image, -pad, -pad, CITY_W + pad * 2, CITY_H + pad * 2);
}
