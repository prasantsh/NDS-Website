import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { M, box, display, group, mesh, puck, slab, type Mat } from '../kit';

type P2 = [number, number];
const many = (geo: THREE.BufferGeometry, mat: Mat, at: [number, number, number][]) => mesh(mergeGeometries(at.map((p) => geo.clone().translate(...p)))!, mat);

/** Side profile (z forward, y up, radius per corner) pushed across the width with a soft edge. */
function profile(pts: [number, number, number][], width: number, bevel: number, mat: Mat) {
  const s = new THREE.Shape(), n = pts.length;
  pts.forEach(([x, y, r], i) => {
    const c = new THREE.Vector2(x, y);
    const a = new THREE.Vector2(pts[(i + n - 1) % n][0], pts[(i + n - 1) % n][1]).sub(c), b = new THREE.Vector2(pts[(i + 1) % n][0], pts[(i + 1) % n][1]).sub(c);
    const p = c.clone().add(a.setLength(r)), q = c.clone().add(b.setLength(r));
    if (i) s.lineTo(p.x, p.y); else s.moveTo(p.x, p.y);
    s.quadraticCurveTo(x, y, q.x, q.y);
  });
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: width - 2 * bevel, bevelSize: bevel, bevelThickness: bevel, bevelOffset: -bevel, bevelSegments: 8, curveSegments: 20 });
  g.translate(0, 0, -(width - 2 * bevel) / 2); g.rotateY(-Math.PI / 2);
  return mesh(g, mat);
}
/** Local frame on a sloped face: x across, -z up the slope, y out of it. */
function face(front: P2, back: P2, ...kids: THREE.Object3D[]) {
  const g = group(...kids);
  g.position.set(0, (front[1] + back[1]) / 2, (front[0] + back[0]) / 2);
  g.rotation.x = Math.atan2(back[1] - front[1], front[0] - back[0]);
  return g;
}

/** Countertop payment terminal: tilted display, keypad, chip card going in, receipt coming out. */
export default () => {
  const W = 1.9;
  const A: P2 = [1.75, 0.5], B: P2 = [0.3, 0.86], C: P2 = [-0.4, 2.28];
  const body = profile([[1.75, 0.08, 0.05], [...A, 0.14], [...B, 0.16], [...C, 0.12], [-0.98, 2.14, 0.25], [-1.12, 1.25, 0.3], [-1.6, 1.05, 0.25], [-1.6, 0.08, 0.05]], W, 0.1, M.white);
  const foot = slab(W - 0.1, 0.14, 3.2, 0.12, M.deep, [0, 0.03, 0.075], { bevel: 0.04 });

  // Display
  const glass = face(B, C,
    slab(1.6, 0.05, 1.34, 0.12, M.screen, [0, 0.005, -0.01], { bevel: 0.015 }),
    display(1.56, 1.3, (c, w, h) => {
      const rr = (x: number, y: number, a: number, b: number, r: number, f: string) => { c.fillStyle = f; c.beginPath(); c.roundRect(x, y, a, b, r); c.fill(); };
      rr(0, 0, w, h, 66, '#0f1a33'); rr(66, 66, w - 132, h - 132, 34, '#ffffff');
      const n = 21, q = 23, x0 = (w - n * q) / 2, y0 = 108;
      c.fillStyle = '#17233c';
      let seed = 7;
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
        seed = (seed * 16807) % 2147483647;
        const eye = (i < 8 && j < 8) || (i > 12 && j < 8) || (i < 8 && j > 12);
        if (!eye && seed % 100 < 48) c.fillRect(x0 + i * q, y0 + j * q, q + 0.5, q + 0.5);
      }
      for (const [i, j] of [[0, 0], [14, 0], [0, 14]]) {
        const x = x0 + i * q, y = y0 + j * q;
        rr(x, y, 7 * q, 7 * q, 34, '#253b68'); rr(x + q, y + q, 5 * q, 5 * q, 20, '#fff'); rr(x + 2 * q, y + 2 * q, 3 * q, 3 * q, 14, '#253b68');
      }
      c.fillStyle = '#17233c'; c.textAlign = 'center'; c.font = '600 134px "Mona Sans Variable", sans-serif'; c.fillText('1,250.00', w / 2, h - 116);
    }, [0, 0.033, -0.01]),
  );

  // Keypad: 12 keys and three action keys
  const kx = [-0.62, -0.25, 0.12], kz = [-0.42, -0.15, 0.12, 0.39];
  const pad = face(A, B,
    ...kz.flatMap((z) => kx.map((x) => box(0.31, 0.1, 0.21, 0.045, M.navy, [x, 0.02, z]))),
    puck(0.018, 0.012, M.tint, [kx[1], 0.073, kz[1]], 0.004),
    box(0.36, 0.1, 0.21, 0.045, M.grey, [0.57, 0.02, kz[0]]),
    box(0.36, 0.1, 0.21, 0.045, M.tint, [0.57, 0.02, kz[1]]),
    box(0.36, 0.1, 0.48, 0.045, M.navy, [0.57, 0.02, 0.255]),
  );

  // Chip card, half way into the front slot
  const slot = slab(1.4, 0.12, 0.1, 0.045, M.deep, [0, 0.27, 1.72], { bevel: 0.02 });
  const card = group(
    slab(1.16, 0.022, 1.7, 0.08, M.navy, [0, 0, 0], { bevel: 0.008 }),
    slab(0.27, 0.01, 0.22, 0.04, M.metal, [-0.3, 0.012, -0.1], { bevel: 0.003 }),
  );
  card.position.set(0, 0.27, 2.2);

  // Speaker holes on the side of the head
  const dots: [number, number, number][] = [];
  for (let i = 0; i < 4; i++) for (let j = 0; j < 7; j++) dots.push([W / 2 + 0.001, 1.36 + j * 0.085, -0.78 + i * 0.085 - j * 0.004]);
  const grille = many(new THREE.CylinderGeometry(0.022, 0.022, 0.006, 16).rotateZ(Math.PI / 2), M.deep, dots);

  // Receipt from the top of the head
  const pw = 1.12, path = new THREE.QuadraticBezierCurve(new THREE.Vector2(-0.72, 2.1), new THREE.Vector2(-0.73, 2.55), new THREE.Vector2(-0.93, 2.76));
  const sheet = (out: number) => {
    const geo = new THREE.PlaneGeometry(pw, 1, 1, 24), p = geo.attributes.position, uv = geo.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      const c = path.getPoint(uv.getY(i)), t = path.getTangent(uv.getY(i));
      p.setXYZ(i, p.getX(i), c.y + -t.x * out, c.x + t.y * out);
    }
    geo.computeVertexNormals(); return geo;
  };
  const back = sheet(-0.004); back.index!.array.reverse(); back.computeVertexNormals();
  const print = display(pw, 0.9, (c, w, h) => {
    c.fillStyle = '#8b9cbd';
    [[0.12, 0.5, 34], [0.24, 0.72, 20], [0.33, 0.6, 20], [0.42, 0.68, 20]].forEach(([y, a, b]) => { c.beginPath(); c.roundRect(w * 0.12, h * y, w * a, b, 10); c.fill(); });
  }, [0, 0, 0], [0, 0, 0]);
  print.geometry = sheet(0.006);
  const receipt = group(mesh(sheet(0.002), M.white), mesh(back, M.white), print, slab(1.26, 0.05, 0.12, 0.05, M.deep, [0, 2.215, -0.71], { bevel: 0.015 }));

  const g = group(body, foot, glass, pad, slot, card, grille, receipt);
  g.rotation.y = 0.32;
  return g;
};
