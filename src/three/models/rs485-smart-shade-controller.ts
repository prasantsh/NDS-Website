import * as THREE from 'three';
import { M, box, cable, group, mesh, puck, slab, type Mat } from '../kit';

/** Rectangular frame facing +z: a real opening, for sockets. */
const frame = (w: number, h: number, d: number, wall: number, mat: Mat, at: [number, number, number]) => {
  const s = new THREE.Shape([[-w, -h], [w, -h], [w, h], [-w, h]].map(([x, y]) => new THREE.Vector2(x / 2, y / 2)));
  const a = w / 2 - wall, b = h / 2 - wall;
  s.holes.push(new THREE.Path([[-a, -b], [-a, b], [a, b], [a, -b]].map(([x, y]) => new THREE.Vector2(x, y))));
  const g = new THREE.ExtrudeGeometry(s, { depth: d - 0.02, bevelSize: 0.01, bevelThickness: 0.01, bevelSegments: 2, bevelOffset: -0.01 });
  g.translate(0, 0, -d / 2 + 0.01);
  return mesh(g, mat, at);
};
const screw = (r: number, at: [number, number, number], turn = 0.5) =>
  group(mesh(new THREE.CylinderGeometry(r * 0.88, r, 0.03, 32), M.metal, at), mesh(new THREE.BoxGeometry(r * 1.5, 0.006, r * 0.3), M.deep, [at[0], at[1] + 0.016, at[2]], [0, turn, 0]));

/** Three-pole pluggable screw terminal: wires enter at +z, screws on top. */
const terminal = (x: number) => {
  const g = group(box(0.43, 0.1, 0.38, 0.015, M.deep, [0, 0.04, 0]), box(0.38, 0.19, 0.3, 0.025, M.white, [0, 0.175, 0.02]), box(0.38, 0.1, 0.15, 0.02, M.white, [0, 0.29, -0.055]));
  for (const i of [-1, 0, 1]) {
    g.add(box(0.082, 0.1, 0.02, 0.008, M.deep, [i * 0.115, 0.165, 0.163]));
    g.add(screw(0.036, [i * 0.115, 0.268, 0.095], 0.4 + i * 0.7));
  }
  g.position.x = x;
  return g;
};

/** Ten-channel controller in front of the roller shade it drives. */
export default () => {
  // Controller: stepped housing, five channels on each long edge.
  const ctl = group(
    slab(3, 0.26, 1.9, 0.12, M.navy, [0, 0.17, 0], { bevel: 0.035 }),
    box(2.86, 0.42, 0.94, 0.07, M.navy, [0, 0.42, 0]),
    ...[[-1.25, -0.72], [1.25, -0.72], [-1.25, 0.72], [1.25, 0.72]].map(([x, z]) => puck(0.1, 0.06, M.deep, [x, 0.03, z], 0.01)),
  );
  for (const side of [1, -1]) {
    const row = group(...[-2, -1, 0, 1, 2].map((i) => terminal(i * 0.5)));
    row.position.set(0, 0.296, side * 0.68); row.rotation.y = side > 0 ? 0 : Math.PI;
    ctl.add(row);
    // One lamp per channel, beside its terminal
    for (let i = -2; i <= 2; i++) ctl.add(puck(0.026, 0.02, side > 0 && i === 1 ? M.glow : M.tint, [i * 0.5, 0.632, side * 0.36], 0.006));
  }
  for (let i = 0; i < 9; i++) ctl.add(box(0.045, 0.012, 0.36, 0.006, M.deep, [-0.42 + i * 0.105, 0.63, 0]));
  for (const x of [-1.27, 1.27]) ctl.add(screw(0.05, [x, 0.634, 0], 0.6));
  // Ethernet, on the end that faces the viewer
  const jack = group(frame(0.42, 0.29, 0.16, 0.03, M.metal, [0, 0, 0]), box(0.38, 0.25, 0.02, 0.005, M.screen, [0, 0, -0.045]), box(0.38, 0.03, 0.1, 0.005, M.deep, [0, -0.1, 0]));
  for (let i = 0; i < 8; i++) jack.add(mesh(new THREE.BoxGeometry(0.015, 0.02, 0.09), M.metal, [-0.105 + i * 0.03, -0.083, 0.005]));
  jack.position.set(1.415, 0.465, 0); jack.rotation.y = Math.PI / 2;
  ctl.add(jack);
  ctl.position.set(0, 0, 0.5);

  // Roller shade: head brackets and side guides stand on the floor.
  const W = 2.5, H = 2.3, tubeY = H - 0.24, z = -1.22, X = -0.2;
  const shade = new THREE.Group();
  for (const s of [-1, 1]) shade.add(box(0.2, 0.07, 0.62, 0.03, M.white, [s * (W / 2 + 0.09), 0.035, 0]), box(0.1, H - 0.3, 0.14, 0.025, M.white, [s * (W / 2 + 0.09), H / 2 - 0.13, 0]), box(0.12, 0.46, 0.46, 0.05, M.white, [s * (W / 2 + 0.09), tubeY, 0]));
  const roll = group(puck(0.19, W - 0.06, M.tint, [0, 0, 0], 0.01), puck(0.12, W + 0.1, M.metal, [0, 0, 0], 0.01));
  roll.rotation.z = Math.PI / 2;
  const roller = group(roll); roller.position.y = tubeY; shade.add(roller);
  shade.add(puck(0.17, 0.06, M.navy, [W / 2 + 0.17, tubeY, 0], 0.02, [0, 0, Math.PI / 2]));
  const fabric = mesh(new THREE.BoxGeometry(W - 0.08, 1, 0.014), M.tint);
  const bar = box(W - 0.04, 0.12, 0.07, 0.03, M.metal);
  shade.add(fabric, bar);
  const set = (y: number) => { fabric.scale.y = tubeY - y; fabric.position.set(0, (tubeY + y) / 2, 0.182); bar.position.set(0, y, 0.182); };
  set(0.92);
  shade.position.set(X, 0, z);

  const lead = cable([[1, 0.46, -0.28], [1.02, 0.44, -0.46], [1.2, 0.06, -0.7], [1.5, 0.05, -0.85], [1.52, 0.2, z], [1.4, 0.75, z], [1.23, 1.5, z], [1.21, tubeY - 0.06, z]], 0.032, M.deep);
  const g = group(ctl, shade, lead);
  g.userData.tick = (t: number) => { set(0.92 - 0.4 * Math.sin(t * 0.35)); };
  return g;
};
