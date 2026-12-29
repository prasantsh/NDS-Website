import * as THREE from 'three';
import { M, box, display, group, mesh, puck, slab, trace } from '../kit';

const N = 8;
/** Flat multi-core cable: a ribbed ribbon, width along x, following points in the ZY plane. */
function ribbon(pts: [number, number][], width: number, cores: number) {
  const curve = new THREE.CatmullRomCurve3(pts.map(([z, y]) => new THREE.Vector3(0, y, z)), false, 'centripetal');
  const S = 90, per = 6, top = cores * per, r = width / cores / 2, sec: [number, number][] = [];
  const lump = (i: number) => 0.012 + r * 0.62 * Math.abs(Math.sin((i / per) * Math.PI));
  for (let i = 0; i <= top; i++) sec.push([-width / 2 + (i / top) * width, lump(i)]);
  for (let i = top; i >= 0; i--) sec.push([-width / 2 + (i / top) * width, -lump(i)]);
  const K = sec.length, pos: number[] = [], idx: number[] = [];
  for (let i = 0; i <= S; i++) {
    const p = curve.getPointAt(i / S), t = curve.getTangentAt(i / S);
    sec.forEach(([x, h], j) => {
      pos.push(x, p.y - t.z * -h, p.z - t.y * h);
      if (i < S) { const a = i * K + j, b = i * K + ((j + 1) % K); idx.push(a, a + K, b, b, a + K, b + K); }
    });
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  const mat = M.tint.clone(); mat.side = THREE.DoubleSide;
  return mesh(g, mat);
}
/** Light round pad, standing on y = 0: the array repeats it 64 times. */
const dot = (r: number, h: number, b: number) => new THREE.LatheGeometry([[r, 0], [r, h - b], [r - b * 0.3, h - b * 0.3], [r - b, h], [0, h]].map(([x, y]) => new THREE.Vector2(x, y)), 32);
/** Solid with a rounded side profile (z, y), extruded along x. */
function wedge(profile: [number, number][], width: number, r: number, b: number) {
  const P = profile.map(([z, y]) => new THREE.Vector2(z, y)), s = new THREE.Shape();
  P.forEach((p, i) => {
    const a = P[(i + P.length - 1) % P.length], c = P[(i + 1) % P.length];
    const i0 = p.clone().add(a.clone().sub(p).setLength(r)), i1 = p.clone().add(c.clone().sub(p).setLength(r));
    if (i) s.lineTo(i0.x, i0.y); else s.moveTo(i0.x, i0.y);
    s.quadraticCurveTo(p.x, p.y, i1.x, i1.y);
  });
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: width - 2 * b, bevelEnabled: true, bevelSize: b, bevelOffset: -b, bevelThickness: b, bevelSegments: 6, curveSegments: 14 });
  g.translate(0, 0, -(width - 2 * b) / 2); g.rotateY(-Math.PI / 2);
  return g;
}

/** Sensor test plate seated in a reader dock, wired by flat cable to a small readout with a heat map. */
export default () => {
  // Reader dock
  const D = 2.5, pt = 0.36;
  const dock = group(
    slab(D, 0.34, D, 0.26, M.navy, [0, 0.21, 0], { bevel: 0.06, hole: 0.2 }),
    slab(D - 0.1, 0.16, D - 0.1, 0.22, M.navy, [0, 0.13, 0]),
    ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => puck(0.13, 0.06, M.deep, [a * 0.95, 0.03, b * 0.95], 0.02)),
    slab(2.04, 0.12, 2.04, 0.1, M.white, [0, pt - 0.06, 0], { bevel: 0.025 }),
  );
  // Sensing elements: a round pad in a metal electrode, on row lines that run to the contacts
  const ringGeo = dot(0.074, 0.02, 0.006), padGeo = dot(0.052, 0.029, 0.01);
  const step = 0.205, z0 = 0.86 - step * (N - 1);
  for (let i = 0; i < N; i++) {
    const x = (i - (N - 1) / 2) * step;
    dock.add(trace([[x, z0 + step * (N - 1)], [x, -0.9]], pt + 0.004, 0.022));
    for (let j = 0; j < N; j++) dock.add(
      mesh(ringGeo, M.metal, [x, pt - 0.002, z0 + j * step]), mesh(padGeo, M.navy, [x, pt - 0.002, z0 + j * step]),
    );
  }
  // Clamp bar that presses the contacts, with two thumb screws
  dock.add(
    box(2.3, 0.2, 0.34, 0.07, M.navy, [0, 0.48, -0.93]),
    ...[-1, 1].map((s) => puck(0.1, 0.1, M.metal, [s * 0.95, 0.61, -0.93], 0.025)),
    box(0.16, 0.012, 0.045, 0.006, M.glow, [0, 0.58, -0.93]),
    box(1.12, 0.16, 0.2, 0.03, M.deep, [0, 0.3, -1.28]),
  );

  // Readout
  const slope: [number, number][] = [[0.75, 0.06], [0.75, 0.3], [-0.5, 1.2], [-0.75, 1.2], [-0.75, 0.06]];
  const body = mesh(wedge(slope, 2.1, 0.1, 0.06), M.white);
  let ctx: CanvasRenderingContext2D, cw = 0, ch = 0;
  const paint = (t: number) => {
    ctx.fillStyle = '#0f1a33'; ctx.fillRect(0, 0, cw, ch);
    const m = 46, s = (ch - 2 * m) / N, sx = (cw - 2 * m) / N, c = new THREE.Color();
    const stops = ['#1a2c55', '#2f569f', '#6f9ae6', '#e6efff'].map((h) => new THREE.Color(h));
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
      const a = Math.hypot(i - 4.7 - 0.5 * Math.sin(t * 0.4), j - 2.9 - 0.4 * Math.cos(t * 0.33)), b = Math.hypot(i - 1.4, j - 5.6);
      const v = Math.min(Math.exp(-a * a / 4.2) + 0.42 * Math.exp(-b * b / 2.4) + 0.07 * (0.5 + 0.5 * Math.sin(i * 7.3 + j * 4.1)), 1);
      const q = Math.min(v * 3, 2.999), k = Math.floor(q);
      ctx.fillStyle = '#' + c.copy(stops[k]).lerp(stops[k + 1], q - k).getHexString();
      ctx.beginPath(); ctx.roundRect(m + i * sx + 6, m + j * s + 6, sx - 12, s - 12, 14); ctx.fill();
    }
  };
  const tilt = Math.atan2(0.9, 1.25), panel = group(slab(1.72, 0.05, 1.2, 0.1, M.screen, [0, 0.005, -0.03], { bevel: 0.015 }));
  const map = display(1.6, 1.08, (c, w, h) => { ctx = c; cw = w; ch = h; paint(0); }, [0, 0.034, -0.03]);
  panel.add(map); panel.rotation.x = tilt; panel.position.set(0, 0.75, 0.125);
  const unit = group(body, panel,
    ...[-1, 1].flatMap((s) => [-1, 1].map((q) => puck(0.1, 0.07, M.deep, [s * 0.8, 0.035, q * 0.5], 0.02))));
  unit.add(box(0.03, 0.12, 0.3, 0.012, M.deep, [1.045, 0.26, -0.3]));
  unit.position.set(0, 0, -2.95);

  const lead = ribbon([[-1.3, 0.3], [-1.42, 0.31], [-1.58, 0.4], [-1.76, 0.47], [-1.94, 0.4], [-2.1, 0.22], [-2.3, 0.17]], 0.96, 14);
  const g = group(dock, unit, lead);
  g.rotation.y = 0.2;
  let last = -1;
  g.userData.tick = (t: number) => {
    if (t - last < 0.15) return;
    last = t; paint(t); (map.material as THREE.MeshBasicMaterial).map!.needsUpdate = true;
  };
  return g;
};
