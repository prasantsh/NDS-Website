import * as THREE from 'three';
import { M, box, display, group, mesh, slab } from '../kit';

/** Closed band around Z from a rounded-rectangle section, r0..r1 across and depth d. */
function band(r0: number, r1: number, d: number, c: number, mat: THREE.Material) {
  const pts: THREE.Vector2[] = [], cx = [[r1 - c, d / 2 - c, 0], [r0 + c, d / 2 - c, 1], [r0 + c, -d / 2 + c, 2], [r1 - c, -d / 2 + c, 3]];
  for (const [x, y, q] of cx) for (let i = 0; i <= 6; i++) { const a = (q + i / 6) * (Math.PI / 2); pts.push(new THREE.Vector2(x + Math.cos(a) * c, y + Math.sin(a) * c)); }
  pts.push(pts[0].clone());
  const g = new THREE.LatheGeometry(pts, 160); g.rotateX(Math.PI / 2);
  return mesh(g, mat);
}
const phoneFace = (c: CanvasRenderingContext2D, W: number, H: number) => {
  const rr = (x: number, y: number, w: number, h: number, r: number, f: string | CanvasGradient) => { c.fillStyle = f; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
  rr(0, 0, W, H, 130, '#ffffff');
  // White-tuning wheel with its handle
  const cx = W / 2, cy = 640, g = c.createConicGradient(-Math.PI / 2, cx, cy);
  [['#eef3fc', 0], ['#9cc3ff', 0.3], ['#253b68', 0.55], ['#8ea9dd', 0.8], ['#eef3fc', 1]].forEach(([k, s]) => g.addColorStop(s as number, k as string));
  c.strokeStyle = g; c.lineWidth = 130; c.beginPath(); c.arc(cx, cy, 300, 0, 7); c.stroke();
  c.fillStyle = '#ffffff'; c.beginPath(); c.arc(cx + 300 * Math.cos(-0.4), cy + 300 * Math.sin(-0.4), 86, 0, 7); c.fill();
  c.fillStyle = '#9cc3ff'; c.beginPath(); c.arc(cx + 300 * Math.cos(-0.4), cy + 300 * Math.sin(-0.4), 60, 0, 7); c.fill();
  [[1180, 0.72], [1400, 0.45]].forEach(([y, v]) => { rr(110, y, W - 220, 120, 60, '#e3e9f4'); rr(110, y, (W - 220) * v, 120, 60, '#253b68'); });
  [0, 1, 2].forEach((i) => rr(110 + i * ((W - 220 + 40) / 3), 1650, (W - 300) / 3, 210, 60, i ? '#e3e9f4' : '#253b68'));
};

/** Ring luminaire, border router and the phone that controls them. */
export default () => {
  const R = 1.2, D = 0.42, lit = M.glow.clone();
  const hoop = group(band(R - 0.08, R, D, 0.034, M.navy), band(R - 0.2, R - 0.07, D - 0.05, 0.05, lit));
  hoop.position.y = R + 0.13;
  const lamp = group(
    hoop,
    slab(1.2, 0.12, 0.72, 0.34, M.navy, [0, 0.06, 0], { bevel: 0.035 }),
    box(0.4, 0.12, 0.36, 0.03, M.metal, [0, 0.13, 0]),
  );
  lamp.position.set(-0.12, 0, -0.72); lamp.rotation.y = 0.5;

  // Border router: low and flat, with a vent seam all round
  const w = 1.72, d = 1.16;
  const router = group(
    slab(w - 0.12, 0.05, d - 0.12, 0.2, M.deep, [0, 0.03, 0], { bevel: 0.012 }),
    slab(w, 0.13, d, 0.26, M.white, [0, 0.12, 0], { bevel: 0.04 }),
    slab(w - 0.05, 0.03, d - 0.05, 0.24, M.deep, [0, 0.196, 0], { bevel: 0.008 }),
    slab(w, 0.14, d, 0.26, M.white, [0, 0.275, 0], { bevel: 0.05 }),
    box(0.2, 0.02, 0.04, 0.01, M.glow, [0.52, 0.345, 0.32]),
  );
  // The phone leans on the router's front edge
  const lean = 0.4, L = 1.52, th = 0.085, s = 0.34 / Math.sin(lean);
  const phone = group(slab(0.76, th, L, 0.13, M.navy, [0, 0, 0], { bevel: 0.035 }), display(0.7, 1.46, phoneFace, [0, th / 2 + 0.004, 0]));
  phone.rotation.x = lean;
  phone.position.set(-0.3, (th / 2) * Math.cos(lean) + (L / 2) * Math.sin(lean) + 0.006, d / 2 - 0.02 + (s - L / 2) * Math.cos(lean) + (th / 2) * Math.sin(lean));
  const desk = group(router, phone); desk.position.set(0.42, 0, 0.5); desk.rotation.y = 0.12;

  const g = group(lamp, desk);
  g.userData.tick = (t: number) => { lit.emissiveIntensity = 0.7 + 0.25 * Math.sin(t * 0.8); };
  return g;
};
