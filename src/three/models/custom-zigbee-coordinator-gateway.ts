import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { M, box, group, mesh, puck, slab, type Mat } from '../kit';

type P3 = [number, number, number];
const many = (geo: THREE.BufferGeometry, mat: Mat, at: P3[]) => mesh(mergeGeometries(at.map((p) => geo.clone().translate(...p)))!, mat);
const W = 2.7, D = 1.9, R = 0.34;

/** Rounded wall layer with rectangular bays cut into its +x side, [z centre, width, depth]. */
function bays(h: number, cut: P3[], mat: Mat, y: number) {
  const b = 0.012, s = new THREE.Shape(), x = W / 2 - b, d = D / 2 - b, r = R - b; // shape y is -z
  s.moveTo(-x + r, -d); s.lineTo(x - r, -d); s.absarc(x - r, -d + r, r, -Math.PI / 2, 0, false);
  for (const [z, w, deep] of cut) { s.lineTo(x, -z - w / 2); s.lineTo(x - deep, -z - w / 2); s.lineTo(x - deep, -z + w / 2); s.lineTo(x, -z + w / 2); }
  s.lineTo(x, d - r); s.absarc(x - r, d - r, r, 0, Math.PI / 2, false);
  s.lineTo(-x + r, d); s.absarc(-x + r, d - r, r, Math.PI / 2, Math.PI, false);
  s.lineTo(-x, -d + r); s.absarc(-x + r, -d + r, r, Math.PI, 1.5 * Math.PI, false);
  const g = new THREE.ExtrudeGeometry(s, { depth: h - 2 * b, bevelSize: b, bevelThickness: b, bevelSegments: 3, curveSegments: 28 });
  g.translate(0, 0, -(h - 2 * b) / 2); g.rotateX(-Math.PI / 2);
  return mesh(g, mat, [0, y, 0]);
}

/** Zigbee gateway: glossy shell, two antennas, wired network and power on the side. */
export default () => {
  const wall = 0.4, wy = 0.33, side = W / 2, seam = wy + wall / 2 + 0.002;
  const lan: P3 = [0.3, 0.46, 0.5], usb: P3 = [-0.28, 0.27, 0.3];
  const shell = group(
    slab(W - 0.16, 0.08, D - 0.16, R - 0.08, M.deep, [0, 0.01, 0], { bevel: 0.02 }),
    slab(W, 0.12, D, R, M.white, [0, 0.07, 0], { bevel: 0.025 }),
    bays(wall, [lan, usb], M.navy, wy),
    slab(W - 0.04, 0.05, D - 0.04, R - 0.02, M.deep, [0, seam, 0], { bevel: 0.004 }),
    slab(W, 0.2, D, R, M.navy, [0, seam + 0.037, 0], { bevel: 0.075 }),
  );
  const top = seam + 0.137;

  // Network socket: steel liner, dark throat, contacts, link lights
  const port = group(
    box(0.02, 0.36, 0.42, 0.004, M.deep, [-0.4, 0, 0]),
    // steel face with a keyed opening, dark walls behind it
    ...[-1, 1].map((k) => box(0.05, 0.392, 0.05, 0.008, M.metal, [-0.012, 0, k * 0.203])),
    box(0.05, 0.045, 0.45, 0.008, M.metal, [-0.012, 0.174, 0]), box(0.05, 0.05, 0.45, 0.008, M.metal, [-0.012, -0.171, 0]),
    ...[-1, 1].map((k) => box(0.05, 0.07, 0.13, 0.008, M.metal, [-0.0125, -0.125, k * 0.15])),
    ...[-1, 1].map((k) => box(0.36, 0.39, 0.04, 0.004, M.deep, [-0.22, 0, k * 0.208])),
    ...[-1, 1].map((k) => box(0.36, 0.04, 0.43, 0.004, M.deep, [-0.22, k * 0.176, 0])),
    many(new THREE.BoxGeometry(0.3, 0.014, 0.018), M.metal, Array.from({ length: 8 }, (_, i): P3 => [-0.2, 0.135, (i - 3.5) * 0.04])),
  );
  port.position.set(side, wy, lan[0]);
  // Power inlet
  const pill = new THREE.Shape(); pill.absarc(0.07, 0, 0.05, -Math.PI / 2, Math.PI / 2, false); pill.absarc(-0.07, 0, 0.05, Math.PI / 2, 1.5 * Math.PI, false);
  const inner = new THREE.Path(); inner.absarc(0.07, 0, 0.036, Math.PI / 2, -Math.PI / 2, true); inner.absarc(-0.07, 0, 0.036, 1.5 * Math.PI, Math.PI / 2, true);
  pill.holes.push(inner);
  const power = group(
    box(0.1, 0.396, 0.268, 0.004, M.deep, [-0.062, 0, 0]),
    mesh(new THREE.ExtrudeGeometry(pill, { depth: 0.05, bevelSize: 0.004, bevelThickness: 0.004, bevelSegments: 2, curveSegments: 14 }), M.metal, [-0.045, 0, 0], [0, Math.PI / 2, 0]),
  );
  power.position.set(side, wy, usb[0]);

  // Status lights on the front
  const lamps = [0, 1, 2, 3].map((i) => box(0.13, 0.032, 0.02, 0.01, i === 3 ? M.tint : M.glow.clone(), [-0.8 + i * 0.21, wy + 0.02, D / 2]));

  // Cooling slots along the lid
  const vents = Array.from({ length: 9 }, (_, i) => slab(0.05, 0.012, 0.62, 0.024, M.deep, [(i - 4) * 0.13, top + 0.001, 0.02], { bevel: 0.004 }));

  // Two hinged antennas at the rear corners
  const antenna = (k: number) => {
    const a = group(
      puck(0.115, 0.1, M.deep, [0, 0.03, 0], 0.025),
      box(0.12, 0.2, 0.12, 0.035, M.deep, [0, 0.13, 0]),
      puck(0.05, 0.15, M.metal, [0, 0.16, 0], 0.012, [0, 0, Math.PI / 2]),
      mesh(new THREE.LatheGeometry([[0, 0], [0.085, 0], [0.095, 0.02], [0.095, 0.3], [0.088, 0.32], [0.076, 1.26], [0.066, 1.31], [0.038, 1.34], [0, 1.35]].map(([r, y]) => new THREE.Vector2(r, y)), 48), M.navy, [0, 0.2, 0]),
    );
    a.position.set(k * (W / 2 - 0.36), top - 0.015, -D / 2 + 0.32); a.rotation.z = -k * 0.08;
    return a;
  };

  const g = group(shell, port, power, ...lamps, ...vents, antenna(-1), antenna(1));
  g.rotation.y = 0.12;
  const live = lamps[1].material as THREE.MeshStandardMaterial;
  g.userData.tick = (t: number) => { live.emissiveIntensity = 0.75 + 0.65 * Math.sin(t * 2); };
  return g;
};
