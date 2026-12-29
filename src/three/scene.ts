import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { bake } from './bake';
import { buildDevice } from './device';
import luminaire from './models/matter-over-thread-smart-lighting';
import board from './models/ezlopi-iot-platform';
import thermostat from './models/tablet-based-smart-thermostat';
import pos from './models/mini-pos';
import sensor from './models/rental-space-intelligence-sensor';
import remote from './models/esp-now-remote';

/** Homepage scene: the products NDS builds, on a navy studio floor around one opened device. */
export async function startScene(canvas: HTMLCanvasElement, { still = false } = {}) {
  await (document as any).fonts?.load('560 40px "Mona Sans Variable"').catch(() => {});
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.VSMShadowMap;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#1d3059');
  scene.fog = new THREE.Fog('#1d3059', 13, 26);
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.03).texture;
  scene.environmentIntensity = 0.55;

  const key = new THREE.SpotLight('#ffffff', 420, 30, 0.62, 0.9, 1.9);
  key.position.set(1.5, 11, 6); key.target.position.set(1.4, 0, 0);
  key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 7; key.shadow.blurSamples = 16; key.shadow.bias = -0.0003; key.shadow.normalBias = 0.03;
  key.shadow.camera.near = 4; key.shadow.camera.far = 20;
  const rim = new THREE.DirectionalLight('#9cc3ff', 1.7); rim.position.set(-4, 5, -8);
  const lamp = new THREE.PointLight('#cfe2ff', 16, 12, 1.4);
  const hand = new THREE.PointLight('#dbe8ff', 0, 7, 1.6);          // follows the cursor
  scene.add(key, key.target, rim, lamp, hand);

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(80, 60), new THREE.MeshStandardMaterial({ color: '#253b68', roughness: 0.62, envMapIntensity: 0.55 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true;
  scene.add(floor);

  const world = new THREE.Group(); scene.add(world);
  /** Stand a product on the floor: size is its longest side. */
  const place = (make: () => THREE.Object3D, x: number, z: number, size: number, turn: number) => {
    const m = bake(make()), b = new THREE.Box3().setFromObject(m), s = b.getSize(new THREE.Vector3()), c = b.getCenter(new THREE.Vector3());
    m.position.set(-c.x, -b.min.y, -c.z);
    const h = new THREE.Group(); h.add(m); h.scale.setScalar(size / Math.max(s.x, s.y, s.z));
    h.position.set(x, 0.002, z); h.rotation.y = turn; world.add(h);
    return h;
  };
  place(luminaire, -3.9, -5.6, 3.7, -0.2);
  place(thermostat, 5.6, -2.2, 2.2, -0.8);
  place(pos, -0.75, -5.0, 2.5, -0.3);
  place(sensor, 3.6, -3.6, 1.7, -0.55);
  place(board, 4.95, 1.0, 2.2, -0.65);
  const handset = place(remote, 3.0, 2.5, 1.7, 0.75);
  lamp.position.set(-3.7, 2.4, -4.4);

  const device = buildDevice();
  device.parts.forEach((p) => {
    const keep = p.children.filter((c) => (device.waves as THREE.Object3D[]).includes(c)), rest = p.children.filter((c) => !keep.includes(c));
    const flat = bake(new THREE.Group().add(...rest)); p.clear(); p.add(flat, ...keep);
  });
  device.root.scale.setScalar(0.92);
  world.add(device.root);

  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 80);
  let wide = 1;
  const fit = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    wide = THREE.MathUtils.clamp((camera.aspect - 0.6) / 1.0, 0, 1);  // 0 phone, 1 desktop
    camera.fov = THREE.MathUtils.lerp(44, 30, wide);
    handset.visible = wide > 0.35;
    camera.updateProjectionMatrix(); draw();
  };

  let mx = 0, my = 0, tx = 0, ty = 0, seen = false, glow = 0;
  let openAt = still ? -10 : Infinity, visible = true, queued = false, last = 0, progress = 0;
  const ease = (x: number) => 1 - Math.pow(1 - x, 4);
  const ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.9), hit = new THREE.Vector3(), v2 = new THREE.Vector2();
  const look = new THREE.Vector3();
  const frame = (now: number) => {
    queued = false;
    if (!visible) return;
    const t = now / 1000, dt = Math.min(t - last, 0.05); last = t;
    const k = 1 - Math.exp(-dt * 4);
    mx += (tx - mx) * k; my += (ty - my) * k; glow += ((seen ? 1 : 0) - glow) * k;
    const o = ease(THREE.MathUtils.clamp((t - openAt) / 1.7, 0, 1));
    device.setOpen(o);
    const bob = still ? 0 : Math.sin(t * 0.8) * 0.05;
    device.root.position.set(THREE.MathUtils.lerp(1.55, 2.2, wide), 0.72 + 1.2 * o + bob, 0.1);
    device.root.rotation.y = 0.72 - (1 - o) * 1.1 + (still ? 0 : Math.sin(t * 0.32) * 0.16) + mx * 0.12;
    // Framing: desktop leaves the lower left clear for the headline, phones put the device up top
    look.set(THREE.MathUtils.lerp(1.55, 0.75, wide), THREE.MathUtils.lerp(-0.7, 1.25, wide), 0);
    camera.position.set(look.x + mx * 0.55, look.y + THREE.MathUtils.lerp(6.4, 4.7, wide) - my * 0.3, 12.2 - progress * 1.6);
    camera.lookAt(look);
    camera.updateMatrixWorld();
    ray.setFromCamera(v2.set(mx, -my), camera);
    if (ray.ray.intersectPlane(plane, hit)) hand.position.set(hit.x, 1.9, Math.max(hit.z, -3) + 0.6);
    hand.intensity = glow * 22;
    renderer.render(scene, camera);
    if (!still) draw();
  };
  const draw = () => { if (!queued) { queued = true; requestAnimationFrame(frame); } };
  new ResizeObserver(fit).observe(canvas);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) draw(); }).observe(canvas);
  if (!still && matchMedia('(pointer: fine)').matches) addEventListener('pointermove', (e) => {
    tx = (e.clientX / innerWidth) * 2 - 1; ty = (e.clientY / innerHeight) * 2 - 1; seen = true;
  }, { passive: true });
  fit();
  return {
    renderer,
    open: () => { if (openAt === Infinity) openAt = performance.now() / 1000; draw(); },
    /** Scroll progress of the hand-over to the work grid. Rendering stops once the scene is covered. */
    progress: (p: number) => { progress = p; const on = p < 0.98; if (on !== visible) { visible = on; if (on) draw(); } },
  };
}
