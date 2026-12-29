import * as THREE from 'three';
import { M, box, cable, group, mesh, puck, ring, type Mat } from '../kit';

/** Turned part standing on Y. Each point is [radius, y, corner rounding]. */
const turn = (pts: [number, number, number?][], mat: Mat) => {
  const out: THREE.Vector2[] = [];
  pts.forEach(([x, y, r = 0], i) => {
    const p = new THREE.Vector2(x, y);
    if (!r || !i || i === pts.length - 1) return out.push(p);
    const a = p.clone().add(new THREE.Vector2(...pts[i - 1].slice(0, 2) as [number, number]).sub(p).setLength(r));
    const b = p.clone().add(new THREE.Vector2(...pts[i + 1].slice(0, 2) as [number, number]).sub(p).setLength(r));
    out.push(...new THREE.QuadraticBezierCurve(a, p, b).getPoints(8));
  });
  return mesh(new THREE.LatheGeometry(out, 96), mat);
};
/** Tube of changing radius along a path; the ends close when the radius reaches zero. */
const sweep = (path: [number, number, number][], radii: [number, number][], mat: Mat) => {
  const curve = new THREE.CatmullRomCurve3(path.map((p) => new THREE.Vector3(...p))), n = 140, m = 48;
  const f = curve.computeFrenetFrames(n), pos: number[] = [], idx: number[] = [], v = new THREE.Vector3();
  const at = (t: number) => { let i = 0; while (i < radii.length - 2 && t > radii[i + 1][0]) i++; const [a, ra] = radii[i], [b, rb] = radii[i + 1]; return ra + (rb - ra) * THREE.MathUtils.smoothstep(t, a, b); };
  for (let i = 0; i <= n; i++) {
    const c = curve.getPointAt(i / n), r = at(i / n);
    for (let j = 0; j < m; j++) {
      const a = (j / m) * Math.PI * 2;
      v.copy(c).addScaledVector(f.normals[i], Math.cos(a) * r).addScaledVector(f.binormals[i], Math.sin(a) * r); pos.push(v.x, v.y, v.z);
      if (i < n) { const p = i * m + j, q = i * m + ((j + 1) % m); idx.push(p, q, p + m, q, q + m, p + m); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return mesh(g, mat);
};

/** Smart plug (socket forward, pins behind) with the Type 2 charging lead it controls. */
export default () => {
  // Built standing on Y with the socket up, then laid down to face +z.
  const plug = group(
    turn([[0, 0], [0.82, 0, 0.12], [0.86, 1.3, 0.07], [0.72, 1.3, 0.02], [0.72, 1.1]], M.navy),
    turn([[0.725, 1.1], [0.725, 1.275, 0.03], [0.62, 1.275, 0.03], [0.6, 0.94, 0.05], [0, 0.94]], M.white),
    ring(0.79, 0.016, M.glow, [0, 1.3, 0]),
    turn([[0, -0.34], [0.56, -0.34, 0.06], [0.6, 0.02]], M.white),
  );
  for (const s of [-1, 1]) plug.add(
    puck(0.1, 0.012, M.deep, [s * 0.29, 0.948, 0], 0.004), ring(0.1, 0.012, M.metal, [s * 0.29, 0.95, 0]),
    puck(0.085, 0.62, M.metal, [s * 0.29, -0.6, 0], 0.05),
    box(0.16, 0.36, 0.05, 0.02, M.metal, [0, 1.06, s * 0.585]),   // earth clips
    box(0.07, 0.32, 0.2, 0.02, M.white, [s * 0.565, 1.06, 0]),  // keys
  );
  const button = group(puck(0.15, 0.06, M.white, [0, 0, 0], 0.02), ring(0.165, 0.012, M.metal, [0, 0.012, 0]));
  button.position.set(0, 0.95, -0.845); button.rotation.x = -Math.PI / 2;
  plug.add(button);
  plug.rotation.x = Math.PI / 2;
  const smart = group(plug); smart.position.set(-0.85, 0.86, -0.35); smart.rotation.y = 0.3;

  // Charging connector: grip bends away, lead sweeps round behind the plug.
  const x = 1.15, back = -0.55;
  const grip = sweep([[x, 0.47, 0.12], [x, 0.47, -0.3], [x + 0.06, 0.43, -0.75], [x + 0.28, 0.33, -1.25], [x + 0.55, 0.24, -1.7]],
    [[0, 0.46], [0.12, 0.47], [0.36, 0.4], [0.55, 0.27], [0.9, 0.25], [0.97, 0.2], [1, 0]], M.white);
  const nose = group(
    turn([[0, 0], [0.5, 0, 0.04], [0.5, 0.16, 0.05], [0.42, 0.16]], M.navy),
    turn([[0.42, 0.1], [0.42, 0.56, 0.03], [0.36, 0.56, 0.02], [0.36, 0.3]], M.navy),
    puck(0.345, 0.36, M.deep, [0, 0.3, 0], 0.02),
  );
  const pins: [number, number, number][] = [[-0.09, 0.2, 0.045], [0.09, 0.2, 0.045], [-0.2, 0.02, 0.062], [0, 0.02, 0.062], [0.2, 0.02, 0.062], [-0.11, -0.17, 0.062], [0.11, -0.17, 0.062]];
  for (const [a, b, r] of pins) nose.add(ring(r + 0.012, 0.012, M.navy, [a, 0.482, -b]), puck(r * 0.72, 0.02, M.metal, [a, 0.487, -b], 0.006));
  nose.rotation.x = Math.PI / 2; nose.position.set(x, 0.5, 0.1);
  const way: [number, number, number][] = [[x + 0.45, 0.26, -1.52], [x + 0.62, 0.2, -1.83], [x + 0.6, 0.13, -2.25], [x + 0.1, 0.12, -2.5], [-0.3, 0.12, -2.05], [-1.2, 0.22, -1.45], [-1.66, 0.285, -1.26]];
  const lead = cable(way, 0.115, M.deep);
  // Ribbed strain relief where the lead leaves the grip
  const path = new THREE.CatmullRomCurve3(way.map((p) => new THREE.Vector3(...p)));
  const relief = [0, 1, 2, 3, 4].map((i) => {
    const t = 0.05 + i * 0.016, rib = puck(0.18 - i * 0.01, 0.05, M.deep, path.getPointAt(t).toArray(), 0.02);
    rib.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), path.getTangentAt(t));
    return rib;
  });
  // The far end of the lead: an ordinary mains plug
  const mains = group(turn([[0, 0], [0.13, 0, 0.03], [0.2, 0.3, 0.1], [0.3, 0.42, 0.06], [0.3, 0.62, 0.03], [0, 0.62]], M.navy), ...[-1, 1].map((s) => puck(0.04, 0.34, M.metal, [0, 0.76, s * 0.14], 0.02)));
  mains.rotation.set(0, 0.35, Math.PI / 2 + 0.08, 'YXZ'); mains.position.set(-1.6, 0.28, -1.28); mains.scale.setScalar(0.8);
  const ev = group(grip, nose, lead, ...relief, mains); ev.position.z = back;
  return group(smart, ev);
};
