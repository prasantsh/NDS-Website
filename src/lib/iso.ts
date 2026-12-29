/** Isometric drawing helpers. World units: x right-down, y left-down, z up. */
export type P = [number, number];
const C = Math.cos(Math.PI / 6);
export const iso = (x: number, y: number, z = 0): P => [(x - y) * C, (x + y) * 0.5 - z];
const f = (n: number) => +n.toFixed(1);
export const poly = (pts: P[], close = true) =>
  pts.map((p, i) => `${i ? 'L' : 'M'}${f(p[0])} ${f(p[1])}`).join('') + (close ? 'Z' : '');
/** Polyline on the plane at height z. */
export const line = (pts: P[], z = 0) => poly(pts.map(([x, y]) => iso(x, y, z)), false);

const roundRect = (x: number, y: number, w: number, d: number, r: number, z: number): P[] => {
  const out: P[] = [];
  const corners: [number, number, number][] = [
    [x + w - r, y + r, -90], [x + w - r, y + d - r, 0], [x + r, y + d - r, 90], [x + r, y + r, 180],
  ];
  for (const [cx, cy, a0] of corners)
    for (let i = 0; i <= 8; i++) {
      const a = ((a0 + (i * 90) / 8) * Math.PI) / 180;
      out.push(iso(cx + r * Math.cos(a), cy + r * Math.sin(a), z));
    }
  return out;
};
export const face = (x: number, y: number, w: number, d: number, r: number, z: number) => poly(roundRect(x, y, w, d, r, z));
export const disc = (cx: number, cy: number, r: number, z: number) => face(cx - r, cy - r, 2 * r, 2 * r, r, z);

const hull = (pts: P[]): P[] => {
  const s = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o: P, a: P, b: P) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = (list: P[]) => {
    const h: P[] = [];
    for (const p of list) { while (h.length > 1 && cross(h[h.length - 2], h[h.length - 1], p) <= 0) h.pop(); h.push(p); }
    h.pop(); return h;
  };
  return [...half(s), ...half([...s].reverse())];
};
/** A rounded block: `body` is the full silhouette, `top` its upper face. */
export const block = (x: number, y: number, w: number, d: number, h: number, r: number, z = 0) => ({
  body: poly(hull([...roundRect(x, y, w, d, r, z), ...roundRect(x, y, w, d, r, z + h)])),
  top: face(x, y, w, d, r, z + h),
});
