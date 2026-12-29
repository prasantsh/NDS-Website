import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { M, box, chip, group, mesh, puck, slab, trace, type Mat } from '../kit';

type P3 = [number, number, number];
/** One mesh holding many copies of a small part. */
const many = (geo: THREE.BufferGeometry, mat: Mat, at: P3[]) => mesh(mergeGeometries(at.map((p) => geo.clone().translate(...p)))!, mat);
const small = (w: number, h: number, d: number, r = 0.01) => new RoundedBoxGeometry(w, h, d, 2, r);

/** USB-C receptacle: folded steel shell, real cavity and tongue. Opens towards +z. */
function usbC(w: number, h: number, d: number) {
  const pill = (W: number, H: number) => {
    const s = new THREE.Shape(), r = H / 2, x = W / 2 - r;
    s.moveTo(-x, -r); s.lineTo(x, -r); s.absarc(x, 0, r, -Math.PI / 2, Math.PI / 2, false);
    s.lineTo(-x, r); s.absarc(-x, 0, r, Math.PI / 2, 1.5 * Math.PI, false);
    return s;
  };
  const shell = pill(w - 0.02, h - 0.02);
  shell.holes.push(new THREE.Path(pill(w - 0.075, h - 0.075).getPoints(16).reverse()));
  // Dark throat, so the opening reads as a socket
  const throat = pill(w - 0.085, h - 0.085);
  throat.holes.push(new THREE.Path(pill(w - 0.125, h - 0.125).getPoints(16).reverse()));
  const lining = mesh(new THREE.ExtrudeGeometry(throat, { depth: d - 0.05, bevelEnabled: false, curveSegments: 16 }), M.deep, [0, 0, -d / 2 + 0.01]);
  return group(
    mesh(new THREE.ExtrudeGeometry(shell, { depth: d, bevelSize: 0.01, bevelThickness: 0.01, bevelSegments: 3, curveSegments: 16 }), M.metal, [0, 0, -d / 2]),
    mesh(new THREE.ExtrudeGeometry(pill(w - 0.06, h - 0.06), { depth: d * 0.35, bevelEnabled: false, curveSegments: 16 }), M.deep, [0, 0, -d / 2 + 0.01]),
    lining,
    box(w * 0.68, h * 0.2, d * 0.75, 0.01, M.deep, [0, 0, 0]),
    many(new THREE.BoxGeometry(w * 0.03, 0.006, d * 0.4), M.metal, Array.from({ length: 10 }, (_, i): P3 => [(i - 4.5) * w * 0.062, h * 0.1 + 0.002, d * 0.16])),
  );
}

/** Tactile switch: steel frame, round plunger, four feet. */
const button = (x: number, y: number, z: number) => group(
  box(0.3, 0.09, 0.3, 0.02, M.deep, [x, y + 0.05, z]),
  box(0.28, 0.025, 0.28, 0.012, M.metal, [x, y + 0.102, z]),
  puck(0.088, 0.1, M.white, [x, y + 0.135, z], 0.02),
  many(new THREE.BoxGeometry(0.06, 0.02, 0.05), M.metal, [[-0.09, 0.17], [0.09, 0.17], [-0.09, -0.17], [0.09, -0.17]].map(([a, b]): P3 => [x + a, y + 0.01, z + b])),
);

/** ESP32 development board standing on its header pins. */
export default () => {
  const W = 2.1, L = 4.3, y = 0.055, pitch = 0.181, N = 19, hx = 0.9;
  const pinZ = Array.from({ length: N }, (_, i) => (i - (N - 1) / 2) * pitch);
  const g = new THREE.Group();

  // Board, with real mounting holes and plated rims
  const s = new THREE.Shape(), r = 0.14, w = W / 2 - 0.012, l = L / 2 - 0.012;
  s.moveTo(-w + r, -l); s.lineTo(w - r, -l); s.absarc(w - r, -l + r, r, -Math.PI / 2, 0, false);
  s.lineTo(w, l - r); s.absarc(w - r, l - r, r, 0, Math.PI / 2, false);
  s.lineTo(-w + r, l); s.absarc(-w + r, l - r, r, Math.PI / 2, Math.PI, false);
  s.lineTo(-w, -l + r); s.absarc(-w + r, -l + r, r, Math.PI, 1.5 * Math.PI, false);
  const holes: [number, number][] = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => [a * 0.88, b * 1.96]);
  for (const [a, b] of holes) { const h = new THREE.Path(); h.absarc(a, b, 0.075, 0, Math.PI * 2, true); s.holes.push(h); }
  const pcb = new THREE.ExtrudeGeometry(s, { depth: 0.086, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 3, curveSegments: 24 });
  pcb.translate(0, 0, -0.043); pcb.rotateX(-Math.PI / 2);
  g.add(mesh(pcb, M.board));
  const rim = new THREE.LatheGeometry([[0.066, -0.06], [0.125, -0.06], [0.125, 0.06], [0.066, 0.06], [0.066, -0.06]].map(([a, b]) => new THREE.Vector2(a, b)), 40);
  g.add(many(rim, M.metal, holes.map(([a, b]): P3 => [a, 0, b])));

  // Header rows: pins below, soldered on top
  const both = (h: number) => [-hx, hx].flatMap((x) => pinZ.map((z): P3 => [x, h, z]));
  g.add(
    many(small(0.172, 0.18, pitch - 0.004, 0.028), M.deep, both(-0.145)),
    many(small(0.048, 0.76, 0.048, 0.012), M.metal, both(-0.275)),
    many(new THREE.CylinderGeometry(0.066, 0.066, 0.012, 24), M.metal, both(y + 0.002)),
    many(new THREE.CylinderGeometry(0.027, 0.05, 0.036, 20), M.metal, both(y + 0.024)),
  );

  // Radio module: carrier, castellated pads, shield can, antenna
  const mz = -1.3, ml = 1.86, mw = 1.3, my = y + 0.062;
  const padZ = Array.from({ length: 14 }, (_, i) => -1.62 + i * 0.09);
  const padX = Array.from({ length: 10 }, (_, i) => (i - 4.5) * 0.105);
  // Pressed lid: a very slight crown, so the steel picks up the studio light
  const crown = new THREE.PlaneGeometry(1.06, 1.13, 28, 28).rotateX(-Math.PI / 2), cp = crown.attributes.position;
  for (let i = 0; i < cp.count; i++) {
    const a = 1 - (cp.getX(i) / 0.53) ** 2, b = 1 - (cp.getZ(i) / 0.565) ** 2;
    cp.setY(i, 0.03 * Math.pow(Math.max(a * b, 0), 0.6));
  }
  crown.computeVertexNormals();
  g.add(
    slab(mw, 0.06, ml, 0.03, M.deep, [0, y + 0.032, mz], { bevel: 0.008 }),
    many(new THREE.BoxGeometry(0.07, 0.07, 0.05), M.metal, [-1, 1].flatMap((k) => padZ.map((z): P3 => [k * (mw / 2 - 0.028), y + 0.032, z]))),
    many(new THREE.BoxGeometry(0.055, 0.07, 0.07), M.metal, padX.map((x): P3 => [x, y + 0.032, mz + ml / 2 - 0.028])),
    slab(1.13, 0.11, 1.2, 0.07, M.metal, [0, my + 0.052, -1.06], { bevel: 0.03 }),
    mesh(crown, M.metal, [0, my + 0.1075, -1.06]),
    puck(0.028, 0.008, M.deep, [-0.42, my + 0.113, -0.61], 0.002),
  );
  const zA = -2.14, zB = -1.79, meander: [number, number][] = [[-0.52, -1.7], [-0.52, zA]];
  for (let i = 0; i < 5; i++) { const x = -0.4 + i * 0.2; meander.push([x, zA], [x, zB], [x + 0.1, zB], [x + 0.1, zA]); }
  meander.push([0.54, zA], [0.54, zB]);
  g.add(trace(meander, my + 0.003, 0.034, M.metal), trace([[-0.4, zA], [-0.4, -1.7]], my + 0.003, 0.034, M.metal));

  // Copper: module to headers, then a fan-out to the lower pins
  for (const k of [-1, 1]) {
    for (let i = 0; i < 7; i++) g.add(trace([[k * 0.64, pinZ[i]], [k * 0.86, pinZ[i]]], y, 0.02));
    for (let i = 0; i < 5; i++) {
      const x = 0.0525 + i * 0.105, z = pinZ[13 - i];
      g.add(trace([[k * x, -0.37], [k * x, z - (0.7 - x)], [k * 0.7, z], [k * 0.86, z]], y, 0.02));
    }
    for (const i of [14, 15]) g.add(trace([[k * 0.25, pinZ[i]], [k * 0.86, pinZ[i]]], y, 0.02));
    g.add(trace([[k * 0.05, 1.2], [k * 0.05, 1.62]], y, 0.022));
  }
  g.add(many(new THREE.CylinderGeometry(0.026, 0.026, 0.01, 16), M.metal, [[0, 0.32], [0.14, 0.42], [-0.14, 0.42], [0, 0.52], [0.3, 1.5], [-0.3, 1.5]].map(([a, b]): P3 => [a, y + 0.002, b])));

  // Lower half: USB bridge, regulator, passives, switches, power light, connector
  g.add(chip(0.44, y, [0, 0.95], 0.075, 7), puck(0.022, 0.006, M.tint, [-0.15, y + 0.092, 1.1], 0.002));
  const parts = (at: [number, number][], body: Mat, turn = false) => {
    const [a, b] = turn ? [0.08, 0.15] : [0.15, 0.08];
    g.add(
      many(small(turn ? a : a * 0.62, 0.062, turn ? b * 0.62 : b, 0.008), body, at.map(([x, z]): P3 => [x, y + 0.034, z])),
      many(small(turn ? a * 0.98 : 0.034, 0.058, turn ? 0.034 : b * 0.98, 0.008), M.metal, at.flatMap(([x, z]) => [-1, 1].map((k): P3 => [x + (turn ? 0 : k * 0.058), y + 0.033, z + (turn ? k * 0.058 : 0)]))),
    );
  };
  parts([[0.2, 0.6], [0.2, 0.47], [-0.2, 0.6]], M.tint);
  parts([[-0.5, 1.34], [-0.36, 1.34]], M.deep, true);
  parts([[0.38, 1.3], [0.52, 1.3]], M.tint, true);
  g.add(
    box(0.2, 0.1, 0.3, 0.02, M.deep, [-0.56, y + 0.06, 1.0]), box(0.09, 0.03, 0.2, 0.008, M.metal, [-0.69, y + 0.017, 1.0]),
    many(new THREE.BoxGeometry(0.09, 0.02, 0.045), M.metal, [-0.1, 0, 0.1].map((z): P3 => [-0.44, y + 0.012, 1 + z])),
  );
  const lamp = M.glow.clone();
  g.add(box(0.13, 0.05, 0.13, 0.015, M.white, [0.68, y + 0.027, 1.3]), puck(0.045, 0.03, lamp, [0.68, y + 0.05, 1.3], 0.01));
  g.add(button(-0.56, y, 1.72), button(0.56, y, 1.72));
  const usb = usbC(0.64, 0.24, 0.52); usb.position.set(0, y + 0.115, 1.95); g.add(usb);

  g.rotation.y = 0.2;
  g.userData.tick = (t: number) => { lamp.emissiveIntensity = 0.9 + 0.7 * Math.sin(t * 1.6); };
  return g;
};
