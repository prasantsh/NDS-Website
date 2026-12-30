import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

export interface Stage {
  scene: THREE.Scene; camera: THREE.PerspectiveCamera; renderer: THREE.WebGLRenderer;
  /** Rotates with drag. Put the subject in here. */
  root: THREE.Group;
  ground?: THREE.Mesh;
  /** Ease to an angle, optionally starting from another. */
  turn: (to: number, from?: number) => void;
  /** Called before each drawn frame. Return true to ask for another frame. */
  tick: (fn: (t: number, dt: number) => boolean | void) => void;
  draw: () => void;
}
/** One studio for every model on the site: same lens, light and shadow. Frames are drawn only when something moves. */
export function createStage(canvas: HTMLCanvasElement, opts: { drag?: boolean; distance?: number; target?: number; floor?: number; shadow?: boolean } = {}): Stage {
  const { drag = true, distance = 9.2, target = 0, floor = -1, shadow = true } = opts;
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = shadow;
  renderer.shadowMap.type = THREE.VSMShadowMap;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.03).texture;
  scene.environmentIntensity = 0.75;
  const key = new THREE.DirectionalLight('#ffffff', 2.1);
  key.position.set(-1.1, 9, 2.6);
  key.castShadow = shadow;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.radius = 9; key.shadow.blurSamples = 20; key.shadow.bias = -0.0004; key.shadow.normalBias = 0.03;
  Object.assign(key.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 18 });
  const rim = new THREE.DirectionalLight('#c9d8f5', 0.9);
  rim.position.set(5, 3, -4);
  scene.add(key, rim);

  const camera = new THREE.PerspectiveCamera(24, 1, 0.1, 60);
  const dir = new THREE.Vector3(1, 0.82, 1).normalize();
  camera.position.copy(dir.multiplyScalar(distance)).add(new THREE.Vector3(0, target, 0));
  camera.lookAt(0, target, 0);

  const root = new THREE.Group();
  scene.add(root);
  let ground: THREE.Mesh | undefined;
  if (shadow) {
    ground = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.ShadowMaterial({ color: '#182746', opacity: 0.16 }));
    ground.rotation.x = -Math.PI / 2; ground.position.y = floor; ground.receiveShadow = true;
    scene.add(ground);
  }

  const ticks: ((t: number, dt: number) => boolean | void)[] = [];
  let visible = true, queued = false, last = performance.now();
  let yaw = 0, pitch = 0, toYaw = 0, toPitch = 0, held = false;
  const frame = (now: number) => {
    queued = false;
    if (!visible) return;
    const dt = Math.min((now - last) / 1000, 0.05); last = now;
    let more = false;
    const k = 1 - Math.exp(-dt * 9);
    yaw += (toYaw - yaw) * k; pitch += (toPitch - pitch) * k;
    if (Math.abs(toYaw - yaw) + Math.abs(toPitch - pitch) > 0.0004) more = true;
    root.rotation.set(pitch, yaw, 0);
    for (const f of ticks) if (f(now / 1000, dt)) more = true;
    renderer.render(scene, camera);
    if (more) draw();
  };
  const draw = () => { if (!queued) { queued = true; requestAnimationFrame(frame); } };

  const fit = () => {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // Frames narrower than 4:3 widen the lens, so the product is never cropped at the sides
    camera.fov = 2 * Math.atan(Math.tan((12 * Math.PI) / 180) * Math.max(4 / 3 / camera.aspect, 1)) * (180 / Math.PI);
    camera.updateProjectionMatrix();
    draw();
  };
  new ResizeObserver(fit).observe(canvas);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) { last = performance.now(); draw(); } }).observe(canvas);
  fit();

  if (drag) {
    canvas.style.touchAction = 'pan-y'; canvas.style.cursor = 'grab';
    let px = 0, py = 0;
    canvas.addEventListener('pointerdown', (e) => { held = true; px = e.clientX; py = e.clientY; canvas.setPointerCapture(e.pointerId); canvas.style.cursor = 'grabbing'; });
    canvas.addEventListener('pointermove', (e) => {
      if (!held) return;
      toYaw += (e.clientX - px) * 0.009;
      if (e.pointerType === 'mouse') toPitch = Math.max(-0.35, Math.min(0.45, toPitch + (e.clientY - py) * 0.004));
      px = e.clientX; py = e.clientY; draw();
    });
    const end = () => { held = false; toPitch = 0; canvas.style.cursor = 'grab'; draw(); };
    canvas.addEventListener('pointerup', end); canvas.addEventListener('pointercancel', end);
  }
  const turn = (to: number, from?: number) => { toYaw = to; if (from !== undefined) yaw = from; draw(); };
  return { scene, camera, renderer, root, ground, turn, draw, tick: (f) => { ticks.push(f); } };
}
