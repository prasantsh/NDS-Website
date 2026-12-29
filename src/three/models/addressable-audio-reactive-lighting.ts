import * as THREE from 'three';
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { M, box, cable, group, mesh, puck, ring, slab } from '../kit';

const TAU = Math.PI * 2;
/** Reel side: a disc facing z with five rounded windows and a spindle hole. */
function flange(r: number, z: number) {
  const s = new THREE.Shape(); s.absarc(0, 0, r, 0, TAU, false);
  const hub = new THREE.Path(); hub.absarc(0, 0, 0.13, 0, TAU, true); s.holes.push(hub);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU + 0.31, w = 0.44, n = 0.32, ro = r * 0.71, ri = r * 0.38, h = new THREE.Path();
    const P = (q: number, k: number): [number, number] => [Math.cos(q) * k, Math.sin(q) * k];
    const side = (s: number, k: number): [number, number] => { const [ax, ay] = P(a + s * w, ro), [bx, by] = P(a + s * n, ri); return [ax + (bx - ax) * k, ay + (by - ay) * k]; };
    h.absarc(0, 0, ro, a - w + 0.09, a + w - 0.09, false);
    h.quadraticCurveTo(...side(1, 0), ...side(1, 0.2)); h.lineTo(...side(1, 0.8)); h.quadraticCurveTo(...side(1, 1), ...P(a + n - 0.13, ri));
    h.absarc(0, 0, ri, a + n - 0.13, a - n + 0.13, true);
    h.quadraticCurveTo(...side(-1, 1), ...side(-1, 0.8)); h.lineTo(...side(-1, 0.2)); h.quadraticCurveTo(...side(-1, 0), ...P(a - w + 0.09, ro));
    s.holes.push(h);
  }
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: true, bevelSize: 0.014, bevelThickness: 0.014, bevelSegments: 4, curveSegments: 72 });
  g.translate(0, 0, z - 0.015);
  return mesh(g, M.tint);
}

/** Pixel strip coming off its reel into a small controller that listens to the room. */
export default () => {
  const R = 1.12, wound = 0.86, W = 0.34, th = 0.02, cy = R + 0.014;
  // Strip centre line in the xy plane: round the reel, over the top, down to the floor.
  const from = -1.9, off = 0.95, end = 2.42, pts: THREE.Vector2[] = [];
  for (let i = 0; i <= 90; i++) { const a = from + ((off - from) * i) / 90; pts.push(new THREE.Vector2(Math.sin(a) * wound, cy + Math.cos(a) * wound)); }
  const p0 = pts[pts.length - 1], tx = Math.cos(off), ty = -Math.sin(off), floor = 0.03;
  pts.push(...new THREE.CubicBezierCurve(p0, new THREE.Vector2(p0.x + tx * 0.8, p0.y + ty * 0.8), new THREE.Vector2(1.12, floor), new THREE.Vector2(1.75, floor)).getPoints(90).slice(1));
  pts.push(new THREE.Vector2(end, floor));
  const line = new THREE.CurvePath<THREE.Vector2>();
  for (let i = 1; i < pts.length; i++) line.add(new THREE.LineCurve(pts[i - 1], pts[i]));
  const N = 260, mid = line.getSpacedPoints(N), nor = mid.map((_, i) => {
    const a = mid[Math.max(i - 1, 0)], b = mid[Math.min(i + 1, N)];
    return new THREE.Vector2(-(b.y - a.y), b.x - a.x).normalize();
  });
  const side = (k: number) => mid.map((p, i) => p.clone().addScaledVector(nor[i], k));
  const ribbon = (w: number, lo: number, hi: number, z: number, mat: THREE.Material) => {
    const g = new THREE.ExtrudeGeometry(new THREE.Shape([...side(lo), ...side(hi).reverse()]), { depth: w, bevelEnabled: false });
    g.translate(0, 0, z - w / 2);
    return mesh(toCreasedNormals(g, 0.6), mat);
  };
  const strip = group(ribbon(W, -th / 2, th / 2, 0, M.board));

  // One pixel per step: white package, round lens with its own brightness, copper pads between
  const len = line.getLength(), step = 0.3, count = Math.floor((len - 0.3) / step), first = len - 0.22 - (count - 1) * step, lenses: THREE.MeshStandardMaterial[] = [];
  const at = (o: THREE.Object3D, d: number) => {
    const i = Math.min(Math.round((d / len) * N), N), n = nor[i];
    const h = group(o); h.position.set(mid[i].x + (n.x * th) / 2, mid[i].y + (n.y * th) / 2, 0); h.rotation.z = Math.atan2(n.y, n.x) - Math.PI / 2;
    strip.add(h);
  };
  for (let i = 0; i < count; i++) {
    const m = M.glow.clone(); lenses.push(m);
    at(group(box(0.19, 0.06, 0.19, 0.018, M.white, [0, 0.03, 0]), puck(0.08, 0.02, m, [0, 0.056, 0], 0.006)), first + i * step);
    if (i) at(group(...[-0.1, 0, 0.1].map((z) => mesh(new THREE.BoxGeometry(0.045, 0.008, 0.05), M.metal, [0, 0.003, z]))), first + (i - 0.5) * step);
  }
  const dark = new THREE.Color('#253b68'), light = new THREE.Color('#dbe8ff');
  const play = (t: number) => lenses.forEach((m, i) => {
    const v = Math.pow(0.5 + 0.5 * Math.sin(i * 1.45 - t * 1.6) * Math.cos(i * 0.37 + t * 0.7), 1.7);
    m.color.lerpColors(dark, light, v); m.emissiveIntensity = v * 1.05;
  });
  play(0);

  // Wound turns seen through the windows
  const coil = group(mesh(new THREE.CylinderGeometry(wound - 0.03, wound - 0.03, W - 0.02, 96), M.deep, [0, 0, 0], [Math.PI / 2, 0, 0]));
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) coil.add(ring(0.42 + i * 0.075, 0.018, i % 2 ? M.board : M.trace, [0, 0, s * (W / 2 - 0.01)], TAU, [0, 0, 0]));
  const gap = W / 2 + 0.05;
  const reel = group(coil, flange(R, gap), flange(R, -gap), puck(0.2, W + 0.24, M.navy, [0, 0, 0], 0.03, [Math.PI / 2, 0, 0]), puck(0.1, W + 0.27, M.deep, [0, 0, 0], 0.01, [Math.PI / 2, 0, 0]));
  reel.position.y = cy;

  // Controller
  const top = 0.36, cx = 3.42;
  const ctrl = group(
    slab(1.0, 0.3, 1.24, 0.16, M.navy, [0, 0.21, 0], { bevel: 0.06 }),
    slab(0.9, 0.06, 1.14, 0.14, M.deep, [0, 0.03, 0], { bevel: 0.015 }),
    ring(0.085, 0.016, M.metal, [0.0, top - 0.008, 0.3]), puck(0.078, 0.02, M.screen, [0, top - 0.004, 0.3], 0.003),
    puck(0.15, 0.09, M.white, [0, top + 0.01, -0.18], 0.03),
    puck(0.03, 0.016, M.glow, [0.28, top - 0.004, 0.3], 0.005),
    box(0.06, 0.17, 0.42, 0.02, M.deep, [-0.49, 0.2, 0]),
    puck(0.085, 0.03, M.metal, [-0.18, 0.2, 0.62], 0.01, [Math.PI / 2, 0, 0]), puck(0.05, 0.036, M.screen, [-0.18, 0.2, 0.62], 0.004, [Math.PI / 2, 0, 0]),
    box(0.24, 0.09, 0.03, 0.03, M.deep, [0.18, 0.2, 0.615]),
  );
  ctrl.position.x = cx;
  const plug = group(box(0.3, 0.14, 0.34, 0.03, M.white, [cx - 0.62, 0.19, 0]));
  [-0.09, 0, 0.09].forEach((z, i) => plug.add(cable([[end - 0.05, floor + 0.02, z], [end + 0.04, 0.06, z], [cx - 0.82, 0.18, z], [cx - 0.72, 0.19, z]], 0.026, [M.navy, M.tint, M.white][i])));

  const g = group(reel, strip, ctrl, plug);
  g.userData.tick = play;
  return g;
};
