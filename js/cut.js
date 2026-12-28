// The paper cut-outs, with their soft white rim made hard enough to print or to stand in front of a light.
const pics = {},
  clean = {};
export const pic = (src) =>
  (pics[src] ??= fetch(src)
    .then((r) => r.blob())
    .then(createImageBitmap));
export const cut = (n) =>
  (clean[n] ??= pic(`assets/cut/${n}.webp`).then((b) => {
    const c = document.createElement('canvas');
    c.width = b.width;
    c.height = b.height;
    const x = c.getContext('2d', { willReadFrequently: true });
    x.drawImage(b, 0, 0);
    const d = x.getImageData(0, 0, c.width, c.height),
      p = d.data;
    for (let i = 0; i < p.length; i += 4) {
      const a = p[i + 3] / 255;
      if (a > 0.16 && a < 0.8) {
        p[i] = 251;
        p[i + 1] = 246;
        p[i + 2] = 234;
      }
      p[i + 3] = 255 * Math.min(1, Math.max(0, (a - 0.16) / 0.2));
    }
    x.putImageData(d, 0, 0);
    return c;
  }));
// the outline alone, in one flat colour
export function shade(src, w, h, fill, box) {
  const c = document.createElement('canvas');
  c.width = Math.ceil(w);
  c.height = Math.ceil(h);
  const x = c.getContext('2d');
  if (box) x.drawImage(src, ...box, 0, 0, w, h);
  else x.drawImage(src, 0, 0, w, h);
  x.globalCompositeOperation = 'source-in';
  x.fillStyle = fill;
  x.fillRect(0, 0, w, h);
  return c;
}
