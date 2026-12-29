import * as THREE from 'three';
import { M, group, mesh, puck, ring, type Mat } from '../kit';

type P2 = [number, number];
/** Rounded-rectangle outline, always 4 * (n + 1) points so that insets can be lofted together. */
const outline = (w: number, d: number, r: number, n = 14) => {
  const q = Math.max(Math.min(r, w / 2 - 1e-4, d / 2 - 1e-4), 1e-4), pts: THREE.Vector2[] = [];
  [[1, 1], [-1, 1], [-1, -1], [1, -1]].forEach(([a, b], k) => {
    for (let i = 0; i <= n; i++) { const t = (k + i / n) * Math.PI / 2; pts.push(new THREE.Vector2(a * (w / 2 - q) + Math.cos(t) * q, b * (d / 2 - q) + Math.sin(t) * q)); }
  });
  return pts;
};
/** Rounded rectangle swept through [inset, height] steps from bottom to top; `cap` closes the last ring. */
const loft = (w: number, d: number, r: number, steps: P2[], mat: Mat, cap = true) => {
  const pos: number[] = [], idx: number[] = [], n = 60;
  steps.forEach(([i, y]) => outline(w - 2 * i, d - 2 * i, r - i).forEach((p) => pos.push(p.x, y, p.y)));
  for (let s = 0; s < steps.length - 1; s++) for (let i = 0; i < n; i++) {
    const a = s * n + i, b = s * n + ((i + 1) % n), c = a + n, e = b + n;
    idx.push(a, c, b, b, c, e);
  }
  if (cap) { const c = pos.length / 3, l = (steps.length - 1) * n; pos.push(0, steps[steps.length - 1][1], 0); for (let i = 0; i < n; i++) idx.push(l + i, c, l + ((i + 1) % n)); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return mesh(g, mat);
};
/** Quarter-round from the side wall to the top, as loft steps. */
const round = (b: number, y: number, from = 0, n = 8): P2[] => Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * Math.PI / 2; return [from + b - Math.cos(a) * b, y - b + Math.sin(a) * b]; });

/** Slim coin-cell remote: two-part glossy shell, dished keys in their own wells, a dial and a lanyard slot. */
export default () => {
  const W = 1.12, D = 2.74, R = 0.32, top = 0.15, b = 0.075, seam = -0.03;
  const under = round(b, 0.15).map(([i, y]) => [i, -y] as P2).reverse();
  const shell = loft(W, D, R, [...under, [0, seam - 0.018], [0.006, seam - 0.011], [0.022, seam - 0.009], [0.022, seam + 0.009], [0.006, seam + 0.011], [0, seam + 0.018], ...round(b, top), [b + 0.004, top]], M.navy, false);

  const keyAt: P2[] = [-0.245, 0.245].flatMap((x) => [0.12, 0.62].map((z) => [x, z] as P2)), kw = 0.41, kd = 0.41, kr = 0.11, dialZ = -0.6;
  // Top face with real openings, each with its own wall going down to a dark floor
  const wells: { pts: THREE.Vector2[]; at: P2 }[] = [
    ...keyAt.map((at) => ({ pts: outline(kw + 0.036, kd + 0.036, kr + 0.018), at })),
    { pts: outline(0.8, 0.8, 0.4), at: [0, dialZ] }, { pts: outline(0.3, 0.075, 0.037), at: [0, -1.2] },
  ];
  const face = new THREE.Shape(outline(W - 2 * b - 0.004, D - 2 * b - 0.004, R - b));
  const lids: THREE.Object3D[] = [];
  for (const { pts, at } of wells) {
    const p = pts.map((v) => new THREE.Vector2(v.x + at[0], v.y + at[1])), n = p.length, pos: number[] = [], idx: number[] = [];
    face.holes.push(new THREE.Path(p));
    p.forEach((v) => pos.push(v.x, top, v.y, v.x, top - 0.085, v.y));
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; idx.push(2 * i, 2 * i + 1, 2 * j, 2 * j, 2 * i + 1, 2 * j + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex([...idx, ...idx.slice().reverse()]);
    const wall = new THREE.Mesh(new THREE.BufferGeometry().copy(g), M.deep);
    g.setIndex(idx); wall.geometry.setIndex(idx); wall.geometry.computeVertexNormals(); wall.receiveShadow = true;
    const back = new THREE.Mesh(wall.geometry.clone(), M.deep); back.geometry.setIndex(idx.slice().reverse()); back.geometry.computeVertexNormals();
    lids.push(wall, back);
  }
  const fg = new THREE.ShapeGeometry(face); fg.rotateX(Math.PI / 2); fg.translate(0, top, 0);                     // shape y becomes +z
  const ix = fg.index!.array as Uint16Array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = t; }
  fg.computeVertexNormals();
  const floor = mesh(new THREE.BoxGeometry(W - 0.2, 0.02, D - 0.24), M.deep, [0, top - 0.09, 0]);

  // Keys: soft edge, then a shallow finger dish
  const h = 0.2, dish: P2[] = Array.from({ length: 9 }, (_, i) => { const t = (i + 1) / 9; return [0.045 + t * 0.12, h - 0.024 * (0.5 - 0.5 * Math.cos(t * Math.PI))]; });
  const mark = (i: number) => {
    const y = h - 0.021, bar = (r: number) => { const s = mesh(new THREE.CapsuleGeometry(0.0125, 0.09, 6, 12), M.navy, [0, y, 0], [Math.PI / 2, 0, r]); s.scale.set(1, 1, 0.4); return s; };
    return [group(bar(Math.PI / 2), bar(0)), group(bar(Math.PI / 2)), group(ring(0.05, 0.009, M.navy, [0, y, 0])), group(puck(0.03, 0.01, M.navy, [0, y, 0], 0.004))][i];
  };
  const keys = keyAt.map(([x, z], i) => { const k = group(loft(kw, kd, kr, [[0, 0.07], ...round(0.035, h), [0.04, h], ...dish], M.white), mark(i)); k.position.set(x, 0, z); return k; });

  // Dial: metal collar, white cap with a wide dish, lit pointer
  const cap: THREE.Vector2[] = [new THREE.Vector2(0.335, 0.07)];
  for (let i = 0; i <= 8; i++) { const a = (i / 8) * Math.PI / 2; cap.push(new THREE.Vector2(0.29 + Math.cos(a) * 0.045, 0.18 + Math.sin(a) * 0.045)); }
  for (let i = 1; i <= 12; i++) { const t = i / 12; cap.push(new THREE.Vector2(0.28 * (1 - t), 0.225 - 0.03 * (0.5 - 0.5 * Math.cos(t * Math.PI)))); }
  const dial = group(ring(0.372, 0.018, M.metal, [0, top + 0.003, 0]), mesh(new THREE.LatheGeometry(cap, 96), M.white));
  const lit = M.glow.clone(); dial.add(puck(0.026, 0.012, lit, [0, 0.22, -0.2], 0.004)); dial.position.z = dialZ;

  // Coin-cell tray let into the long side: a fine outline and a thumbnail notch
  const tray = new THREE.Group(), tw = 0.72, th = 0.085, line = new THREE.Shape(outline(tw, th, 0.03)); line.holes.push(new THREE.Path(outline(tw - 0.018, th - 0.018, 0.022)));
  const ink = mesh(new THREE.ShapeGeometry(line), M.deep); ink.castShadow = false; tray.add(ink);
  tray.position.set(W / 2 + 0.002, 0.055, 0.2); tray.rotation.y = Math.PI / 2;

  const pin = mesh(new THREE.CapsuleGeometry(0.014, 0.13, 6, 12), lit, [0, top + 0.001, 1.05], [0, 0, Math.PI / 2]);
  const g = group(shell, mesh(fg, M.navy), floor, ...lids, ...keys, dial, tray, pin);
  g.rotation.y = 0.12;
  g.userData.tick = (t: number) => { lit.emissiveIntensity = 0.75 + 0.45 * Math.sin(t * 1.4); };
  return g;
};
