import * as THREE from 'three';
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { M, box, group, mesh, puck, slab, type Mat } from '../kit';

const T = 0.1, W = 0.92;                       // webbing thickness and width
const A = 1.62, B = 1.4;                       // half width and half depth of the loop
/** Collar centre line seen from above: flat behind the pod, round at the neck. a = 0 is the right flank, PI/2 the front. */
const path = (a: number, off = 0) => {
  const at = (q: number) => {
    const c = Math.cos(q), s = Math.sin(q), n = 2 / (s > 0 ? 2.7 : 2.15);
    return new THREE.Vector2(Math.sign(c) * A * Math.abs(c) ** n, Math.sign(s) * B * Math.abs(s) ** n);
  };
  const p = at(a), t = at(a + 0.004).sub(at(a - 0.004)).normalize(), out = new THREE.Vector2(t.y, -t.x);
  p.addScaledVector(out, off);
  return { p, out, y: 0.17 * (p.y / B - 1) };  // the back of the loop sags to the floor
};
/** Woven strap following the path on its edge, with fine cross ribs. `tip` rounds the far end. */
function strap(from: number, to: number, mat: Mat, { off = 0, w = W, thick = T, rib = 0.007, tip = false } = {}) {
  const SEG = 160, fine = Array.from({ length: SEG + 1 }, (_, i) => path(from + ((to - from) * i) / SEG, off).p);
  let len = 0; for (let i = 0; i < SEG; i++) len += fine[i].distanceTo(fine[i + 1]);
  const pitch = 0.058, n = Math.round((len / pitch) * 5), sec: [number, number][] = [], r = thick / 2;
  for (let i = 0; i <= 12; i++) sec.push([r, -0.5 + i / 12]);
  for (let i = 1; i < 6; i++) sec.push([Math.cos((i / 6) * Math.PI) * r, 0.5 + 0.0001 * i]);
  for (let i = 0; i <= 12; i++) sec.push([-r, 0.5 - i / 12]);
  for (let i = 1; i < 6; i++) sec.push([-Math.cos((i / 6) * Math.PI) * r, -0.5 - 0.0001 * i]);
  const K = sec.length, pos: number[] = [], idx: number[] = [];
  for (let i = 0; i <= n; i++) {
    const { p, out, y } = path(from + ((to - from) * i) / n, off), s = (i / n) * len;
    const left = len - s, cap = w * 0.42, k = tip && left < cap ? Math.sqrt(Math.max(1 - (1 - left / cap) ** 2, 0.004)) : 1;
    sec.forEach(([d, v], j) => {
      const edge = Math.abs(v) > 0.5 ? Math.sqrt(r * r - d * d) : 0, side = Math.sign(d);
      const e = d + side * rib * Math.sin((s / pitch) * Math.PI * 2 + (j % 2) * Math.PI) * (Math.abs(v) < 0.43 ? 1 : 0.25);
      pos.push(p.x + out.x * e, y + ((v > 0 ? 1 : -1) * (Math.min(Math.abs(v), 0.5) * (w - thick) + edge)) * k, p.y + out.y * e);
      if (i < n) { const a = i * K + j, b = i * K + ((j + 1) % K); idx.push(a, b, a + K, b, b + K, a + K); }
    });
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return mesh(g, mat);
}
/** Puts a part on the outside of the strap: local x runs along it, y up, z outwards. */
const onStrap = (a: number, off: number, ...kids: THREE.Object3D[]) => {
  const { p, out, y } = path(a, off), g = group(...kids);
  g.position.set(p.x, y, p.y); g.rotation.y = Math.atan2(out.x, out.y);
  return g;
};
/** Lid with a deep, fully smooth edge. */
function pillow(w: number, h: number, d: number, r: number, b: number, mat: Mat, y: number) {
  const s = new THREE.Shape(), x = w / 2 - b, z = d / 2 - b, q = r - b;
  s.absarc(x - q, z - q, q, 0, Math.PI / 2, false); s.absarc(-x + q, z - q, q, Math.PI / 2, Math.PI, false);
  s.absarc(-x + q, -z + q, q, Math.PI, Math.PI * 1.5, false); s.absarc(x - q, -z + q, q, Math.PI * 1.5, Math.PI * 2, false);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: h - 2 * b, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 12, curveSegments: 20 });
  g.translate(0, 0, -(h - 2 * b) / 2); g.rotateX(-Math.PI / 2);
  return mesh(toCreasedNormals(g, 0.7), mat, [0, y, 0]);
}
const screw = (x: number, z: number, y: number) => group(puck(0.062, 0.03, M.metal, [x, y, z], 0.012), box(0.07, 0.008, 0.016, 0.003, M.deep, [x, y + 0.0145, z], [0, 0.7, 0]));

/** Cattle collar: sealed sensor pod on a thick webbing loop with a metal buckle. */
export default () => {
  // Pod is modelled lying down (y is outwards) and then stood up against the strap.
  const base = slab(1.5, 0.34, 1.72, 0.24, M.deep, [0, 0.19, 0], { bevel: 0.05 });
  // Side frames: the webbing threads behind the outer bar and shows through the slot
  const wings = [-1, 1].flatMap((s) => [
    box(0.17, 0.15, 1.1, 0.06, M.deep, [s * 1.06, 0.115, 0]),
    ...[-1, 1].map((q) => box(0.5, 0.15, 0.13, 0.05, M.deep, [s * 0.87, 0.115, q * 0.485])),
  ]);
  const lid = pillow(1.56, 0.36, 1.78, 0.3, 0.15, M.navy, 0.55);
  const lamp = M.glow.clone();
  const pod = group(
    base, ...wings, lid,
    slab(1.44, 0.05, 1.66, 0.22, M.tint, [0, 0.365, 0], { bevel: 0.015 }),
    ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => screw(a * 0.56, b * 0.67, 0.735)),
    mesh(new THREE.CapsuleGeometry(0.028, 0.16, 6, 16), lamp, [0, 0.725, 0.5], [0, 0, Math.PI / 2]),
    puck(0.075, 0.07, M.metal, [0.76, 0.24, 0], 0.02, [0, 0, -Math.PI / 2]),
  );
  pod.rotation.x = Math.PI / 2; pod.position.set(0, 0, B + T / 2 - 0.03);

  // Buckle: frame and prong over the free end, which runs on through a keeper to a rounded tip
  const outer = T * 1.5 + 0.012, bh = W + 0.17;
  const buckle = onStrap(0.06, outer + 0.04,
    ...[-1, 1].map((s) => mesh(new THREE.CapsuleGeometry(0.052, 0.42, 8, 20), M.metal, [0, s * (bh / 2 - 0.05), 0], [0, 0, Math.PI / 2])),
    ...[-1, 1].map((s) => mesh(new THREE.CapsuleGeometry(0.052, bh - 0.1, 8, 20), M.metal, [s * 0.21, 0, 0])),
    mesh(new THREE.CapsuleGeometry(0.036, 0.46, 8, 16), M.metal, [-0.02, 0, 0.055], [0, 0.06, Math.PI / 2]),
  );
  const eyelet = (a: number) => onStrap(a, outer, puck(0.075, 0.03, M.metal, [0, 0, 0.004], 0.012, [Math.PI / 2, 0, 0]), puck(0.043, 0.02, M.deep, [0, 0, 0.013], 0.004, [Math.PI / 2, 0, 0]));
  const g = group(
    strap(0, Math.PI * 2, M.tint),
    strap(-0.045, 0.72, M.tint, { off: T + 0.012, w: W - 0.06, tip: true }),
    pod, buckle, eyelet(0.225), eyelet(0.47),
    onStrap(0.335, 0.066, box(0.16, W + 0.1, 0.33, 0.045, M.navy)),
  );
  g.rotation.y = 0.08;
  g.userData.tick = (t: number) => { lamp.emissiveIntensity = 0.55 + 0.55 * (0.5 + 0.5 * Math.sin(t * 1.6)); };
  return g;
};
