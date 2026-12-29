import * as THREE from 'three';
import { M, group, mesh, puck, ring } from '../kit';

const V = (x: number, y: number) => new THREE.Vector2(x, y);
const lathe = (pts: THREE.Vector2[], mat: THREE.Material) => mesh(new THREE.LatheGeometry(pts, 96), mat);
/** E27 cap: a lathe whose radius follows a real helix. */
function thread(r: number, y0: number, y1: number, turns: number) {
  const rows = 90, pts = Array.from({ length: rows + 1 }, (_, i) => V(r, y0 + ((y1 - y0) * i) / rows));
  const g = new THREE.LatheGeometry(pts, 96), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), u = (y - y0) / (y1 - y0);
    const fade = Math.min(1, u * 7, (1 - u) * 7);
    const k = 1 + (0.055 * fade * Math.sin(u * turns * Math.PI * 2 + Math.atan2(z, x))) / r * 0.8;
    p.setX(i, x * k); p.setZ(i, z * k);
  }
  g.computeVertexNormals();
  return mesh(g, M.metal);
}
const R = 0.62, DOME = 1.42, CAP = 0.27;                  // widest radius, height of the widest point, cap radius
/** A60 bulb standing on its contact at y = 0: cap, moulded collar, opal glass. */
function bulb(glass: THREE.Material) {
  const neck = 0.96, rn = 0.5;
  // Glass: leaves the collar at the neck, swells to the widest point, closes in a near sphere.
  const curve = new THREE.CubicBezierCurve(V(rn - 0.02, neck), V(rn + 0.07, neck + 0.14), V(R, DOME - 0.2), V(R, DOME));
  const pts = curve.getPoints(28);
  for (let i = 1; i <= 40; i++) { const a = (i / 40) * (Math.PI / 2); pts.push(V(Math.max(Math.cos(a) * R, 0), DOME + Math.sin(a) * R)); }
  const collar = new THREE.CubicBezierCurve(V(CAP + 0.045, 0.52), V(CAP + 0.06, 0.7), V(rn - 0.05, 0.78), V(rn, neck - 0.02)).getPoints(28);
  return group(
    lathe(pts, glass),
    lathe([V(0, 0.5), V(CAP + 0.02, 0.5), ...collar, V(rn - 0.008, neck), V(rn - 0.05, neck + 0.004)], M.navy),
    thread(CAP, 0.13, 0.53, 3.5),
    lathe([V(0, 0.05), V(0.11, 0.05), V(0.2, 0.075), V(CAP - 0.02, 0.135), V(CAP - 0.02, 0.16)], M.deep),
    puck(0.1, 0.07, M.metal, [0, 0.035, 0], 0.025),
  );
}
/** Lay a bulb down so that the glass and the cap both touch the floor. */
function lying(b: THREE.Group, x: number, z: number, heading: number) {
  const tilt = Math.asin((R - CAP - 0.03) / (DOME - 0.2));
  b.position.y = -DOME;                                    // pivot on the centre of the glass
  const t = group(b); t.rotation.z = -Math.PI / 2 + tilt;  // glass towards +x
  const g = group(t); g.position.set(x, R, z); g.rotation.y = heading;
  return g;
}

/** Three bulbs from one family and their gateway. The lit one stands in a socket. */
export default () => {
  const lit = M.glow.clone();
  const standing = bulb(lit); standing.position.y = 0.14;
  const lamp = group(standing, puck(0.62, 0.14, M.white, [0, 0.07, 0], 0.055), puck(0.36, 0.46, M.white, [0, 0.36, 0], 0.05), ring(0.365, 0.012, M.tint, [0, 0.2, 0]));
  const light = new THREE.PointLight('#9cc3ff', 1.1, 0, 2); light.position.y = 1.7; lamp.add(light);

  const gateway = group(
    puck(0.62, 0.05, M.deep, [0, 0.03, 0], 0.02),
    puck(0.7, 0.26, M.navy, [0, 0.18, 0], 0.09),
    ring(0.46, 0.013, M.glow, [0, 0.309, 0]),
    puck(0.34, 0.03, M.navy, [0, 0.312, 0], 0.012),
  );
  // Laid out in screen terms: s to the right, c towards the camera
  const at = (s: number, c: number): [number, number] => [(s + c) * Math.SQRT1_2, (c - s) * Math.SQRT1_2];
  const put = (o: THREE.Object3D, s: number, c: number) => { const [x, z] = at(s, c); o.position.x = x; o.position.z = z; return o; };
  const lay = (s: number, c: number, ds: number, dc: number) => { const [dx, dz] = at(ds, dc); return put(lying(bulb(M.white), 0, 0, Math.atan2(-dz, dx)), s, c); };

  const g = group(put(lamp, -0.1, -1), put(gateway, 0.5, 1.62), lay(1.32, -0.15, 0.8, -0.6), lay(-1.4, 0.1, -0.62, -0.78));
  g.userData.tick = (t: number) => { const v = 0.5 + 0.5 * Math.sin(t * 0.9); lit.emissiveIntensity = 0.5 + 0.45 * v; light.intensity = 0.4 + 0.8 * v; };
  return g;
};
