// 3D-мормышка на Three.js: тело из вольфрама (PBR-металл), бисер, крючок, подвеска.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { SHAPE_GEOMETRY, sampleProfile, bendPoint } from './shapes.js';

const WORLD = 0.42; // мм → единицы сцены

// ---------- материалы ----------
const matCache = new Map();
function cached(key, make) {
  if (!matCache.has(key)) matCache.set(key, make());
  return matCache.get(key);
}

function bodyMaterial(coating) {
  const hex = coating?.hex || '#3b3e43';
  const rough = Number(coating?.roughness ?? 0.3);
  return cached('body' + hex + rough, () => new THREE.MeshPhysicalMaterial({
    color: hex, metalness: 1, roughness: rough,
    clearcoat: 0.55, clearcoatRoughness: 0.12, envMapIntensity: 1.15,
  }));
}

const solderMat = () => cached('solder', () => new THREE.MeshPhysicalMaterial({ color: '#8b9096', metalness: 0.75, roughness: 0.55 }));
const hookMat = () => cached('hook', () => new THREE.MeshPhysicalMaterial({ color: '#d4d8dc', metalness: 1, roughness: 0.22, envMapIntensity: 1.3 }));
const holeMat = () => cached('hole', () => new THREE.MeshBasicMaterial({ color: '#050607' }));
const coreMat = () => cached('core', () => new THREE.MeshPhysicalMaterial({ color: '#0b0b0c', roughness: 0.35, metalness: 0.1 }));

function beadMaterials(bead) {
  const hex = bead?.hex || '#d0142c';
  const type = bead?.type || 'glass';
  const c = new THREE.Color(hex);
  const key = 'bead' + hex + type;
  return cached(key, () => {
    switch (type) {
      case 'opaque':
        return { outer: new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.05 }) };
      case 'catseye':
        return {
          outer: new THREE.MeshPhysicalMaterial({
            color: c, roughness: 0.1, clearcoat: 1, clearcoatRoughness: 0.04,
            iridescence: 1, iridescenceIOR: 1.9, iridescenceThicknessRange: [180, 820],
            sheen: 1, sheenColor: new THREE.Color('#ffffff'), sheenRoughness: 0.25,
            transparent: true, opacity: 0.94,
          }),
        };
      case 'fluo':
        return { outer: new THREE.MeshPhysicalMaterial({ color: c, emissive: c, emissiveIntensity: 0.55, roughness: 0.3, clearcoat: 0.7 }) };
      case 'tungsten':
        return { outer: new THREE.MeshPhysicalMaterial({ color: c, metalness: 1, roughness: 0.24, clearcoat: 0.5, envMapIntensity: 1.2 }) };
      case 'core':
      case 'glass':
      default:
        return {
          outer: new THREE.MeshPhysicalMaterial({
            color: c, roughness: 0.04, metalness: 0, transparent: true, opacity: 0.7,
            clearcoat: 1, clearcoatRoughness: 0.02, ior: 1.52, specularIntensity: 1,
            emissive: c, emissiveIntensity: 0.22, depthWrite: false,
          }),
          inner: new THREE.MeshPhysicalMaterial({ color: c, emissive: c, emissiveIntensity: 0.5, roughness: 0.4, transparent: true, opacity: 0.55, depthWrite: false }),
          core: type === 'core',
        };
    }
  });
}

// ---------- геометрия ----------
function bodyGeometry(shapeId, d) {
  const g = SHAPE_GEOMETRY[shapeId] || SHAPE_GEOMETRY.kaplya;
  const L = g.len * d;
  const prof = sampleProfile(shapeId, 72);
  const pts = [new THREE.Vector2(0.0001, 0)];
  for (const [t, r] of prof) pts.push(new THREE.Vector2(Math.max(0.0001, r * d / 2), t * L));
  const geo = new THREE.LatheGeometry(pts, 72);
  geo.rotateZ(-Math.PI / 2); // ось Y → ось X (узкий конец в 0, толстый в +L)
  if (g.bend) {
    const pos = geo.attributes.position, nor = geo.attributes.normal;
    for (let i = 0; i < pos.count; i++) {
      const [x, y, th] = bendPoint(pos.getX(i), pos.getY(i), L, g.bend);
      pos.setXY(i, x, y);
      const nx = nor.getX(i), ny = nor.getY(i);
      nor.setXY(i, nx * Math.cos(th) - ny * Math.sin(th), nx * Math.sin(th) + ny * Math.cos(th));
    }
    pos.needsUpdate = true; nor.needsUpdate = true;
  }
  const tip = bendPoint(L, 0, L, g.bend);
  return { geo, L, tip, tipAngle: tip[2] || 0, r0: prof[0][1] * d / 2 };
}

function seedBeadGeometry(R, faceted) {
  const hw = R * 0.78, rh = R * 0.24;
  const pts = [];
  const n = faceted ? 4 : 22;
  for (let i = 0; i <= n; i++) {
    const a = -Math.PI / 2 + Math.PI * i / n;
    const ca = Math.cos(a);
    const x = rh + (R - rh) * Math.sign(ca) * Math.pow(Math.abs(ca), faceted ? 0.9 : 0.55);
    pts.push(new THREE.Vector2(Math.max(rh, x), hw * Math.sin(a)));
  }
  pts.push(new THREE.Vector2(rh, -hw));
  const geo = new THREE.LatheGeometry(pts, faceted ? 10 : 48);
  geo.rotateZ(-Math.PI / 2);
  if (faceted) return geo.toNonIndexed();
  return geo;
}

function beadMesh(beadShape, R, mats) {
  const group = new THREE.Group();
  let geo;
  if (beadShape === 'cube') geo = new RoundedBoxGeometry(R * 1.62, R * 1.62, R * 1.62, 3, R * 0.22);
  else geo = seedBeadGeometry(R, beadShape === 'faceted');
  if (beadShape === 'faceted') {
    mats.outer = mats.outer.clone();
    mats.outer.flatShading = true;
  }
  const outer = new THREE.Mesh(geo, mats.outer);
  outer.renderOrder = 3;
  group.add(outer);
  if (mats.inner) {
    const inner = new THREE.Mesh(geo, mats.inner);
    inner.scale.setScalar(0.62);
    inner.renderOrder = 2;
    group.add(inner);
  }
  if (mats.core) {
    const core = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.6, R * 0.6, R * 1.25, 32), coreMat());
    core.rotation.z = Math.PI / 2;
    core.renderOrder = 1;
    group.add(core);
  }
  return group;
}

function hookCurve(k) {
  const P = [
    [1.2, 0], [0, 0], [-1.2, 0.14], [-2.4, 0.42], [-3.6, 0.66], [-4.6, 0.52],
    [-5.3, -0.12], [-5.45, -1.0], [-5.1, -1.82], [-4.4, -2.22], [-3.6, -2.16], [-3.0, -1.86],
  ];
  return new THREE.CatmullRomCurve3(P.map(([x, y]) => new THREE.Vector3(x * k, y * k, 0)), false, 'centripetal');
}

function uAtX(curve, x, from = 0, to = 0.6) {
  let best = from, bd = Infinity;
  for (let i = 0; i <= 200; i++) {
    const u = from + (to - from) * i / 200;
    const dd = Math.abs(curve.getPointAt(u).x - x);
    if (dd < bd) { bd = dd; best = u; }
  }
  return best;
}

function orientAlong(obj, curve, u) {
  const p = curve.getPointAt(u), t = curve.getTangentAt(u);
  obj.position.copy(p);
  obj.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), t.normalize());
}

// Собирает группу мормышки по конфигурации
export function buildJig(cfg, catalog) {
  const find = (list, id) => (catalog?.[list] || []).find(x => x.id === id);
  const d = Number(cfg.size) || 3;
  const k = 0.75 + 0.25 * (d / 3);
  const group = new THREE.Group();

  // тело
  const body = bodyGeometry(cfg.shape, d);
  const bodyMesh = new THREE.Mesh(body.geo, bodyMaterial(find('coatings', cfg.coating)));
  group.add(bodyMesh);

  // отверстие у толстого конца
  const hole = new THREE.Mesh(new THREE.CylinderGeometry(d * 0.075, d * 0.075, d * 0.12, 20), holeMat());
  const dir = new THREE.Vector3(Math.cos(body.tipAngle), -Math.sin(body.tipAngle), 0);
  hole.position.set(body.tip[0], body.tip[1], 0).addScaledVector(dir, -d * 0.045);
  hole.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
  group.add(hole);

  // пайка (олово) между телом и крючком
  const wireR = 0.17 * k;
  const solder = new THREE.Mesh(new THREE.CylinderGeometry(body.r0 * 1.02, wireR * 1.6, 1.25 * k, 28, 1), solderMat());
  solder.rotation.z = Math.PI / 2;
  solder.position.x = -0.5 * k;
  group.add(solder);

  // крючок
  const curve = hookCurve(k);
  const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 160, wireR, 14, false), hookMat());
  group.add(tube);
  const end = curve.getPointAt(1), endT = curve.getTangentAt(1).normalize();
  const point = new THREE.Mesh(new THREE.ConeGeometry(wireR, 0.85 * k, 14), hookMat());
  point.position.copy(end).addScaledVector(endT, 0.42 * k);
  point.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), endT);
  group.add(point);
  const barb = new THREE.Mesh(new THREE.ConeGeometry(wireR * 0.6, 0.5 * k, 10), hookMat());
  const back = endT.clone().negate();
  const inward = new THREE.Vector3(-endT.y, endT.x, 0);
  barb.position.copy(end).addScaledVector(endT, 0.15 * k).addScaledVector(inward, -wireR * 1.2);
  barb.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), back.clone().multiplyScalar(0.55).addScaledVector(inward, -0.8).normalize());
  group.add(barb);
  const cap = new THREE.Mesh(new THREE.SphereGeometry(wireR, 12, 8), hookMat());
  cap.position.copy(curve.getPointAt(0));
  group.add(cap);

  // основная бусина
  const R = d * 0.48;
  const bead = find('beads', cfg.bead) || (catalog?.beads || [])[0];
  const mats = { ...beadMaterials(bead) };
  const beadObj = beadMesh(cfg.beadShape || 'round', R, mats);
  orientAlong(beadObj, curve, uAtX(curve, -3.25 * k));
  group.add(beadObj);

  // подвеска на изгибе
  const pend = find('pendants', cfg.pendant);
  if (pend && pend.hex) {
    const pm = { outer: cached('pend' + pend.hex, () => new THREE.MeshPhysicalMaterial({ color: pend.hex, roughness: 0.22, clearcoat: 1, sheen: 0.6, sheenColor: new THREE.Color('#ffffff') })) };
    const p = beadMesh('round', R * 0.5, pm);
    orientAlong(p, curve, uAtX(curve, -5.42 * k, 0.55, 0.8));
    group.add(p);
  }

  group.scale.setScalar(WORLD);
  return group;
}

// Эталонный габарит мормышки (уралка 3 мм с крючком) в единицах сцены
const REF_W = 17 * WORLD, REF_H = 8 * WORLD;
function fitDistance(cam, fill = 0.72) {
  const t = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
  const byH = (REF_H / 2) / (t * fill);
  const byW = (REF_W / 2) / (t * cam.aspect * fill);
  return Math.max(byH, byW);
}

// ---------- сцена ----------
let sharedEnv = null;
function makeEnv(renderer) {
  const pm = new THREE.PMREMGenerator(renderer);
  const tex = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  pm.dispose();
  return tex;
}

function shadowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 4, 64, 64, 64);
  gr.addColorStop(0, 'rgba(0,0,0,.55)');
  gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

function setupScene(scene, renderer) {
  scene.environment = makeEnv(renderer);
  const warm = new THREE.DirectionalLight('#ffd6a8', 1.6);
  warm.position.set(4, 6, 5);
  const cool = new THREE.DirectionalLight('#a8c8ff', 1.6);
  cool.position.set(-6, 2, -4);
  const front = new THREE.DirectionalLight('#ffffff', 0.5);
  front.position.set(0, 1, 8);
  scene.add(warm, cool, front);
}

function centerGroup(group) {
  const box = new THREE.Box3().setFromObject(group);
  const c = box.getCenter(new THREE.Vector3());
  group.position.sub(c);
  return box.getSize(new THREE.Vector3());
}

export class JigViewer {
  constructor(container, opts = {}) {
    this.container = container;
    this.opts = { controls: false, autoRotate: false, shadow: true, distance: 9, fill: 0.72, ...opts };
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.setClearColor(0x000000, 0);
    container.appendChild(this.renderer.domElement);
    this.renderer.domElement.setAttribute('aria-label', '3D-модель мормышки');
    this.renderer.domElement.setAttribute('role', 'img');

    this.scene = new THREE.Scene();
    setupScene(this.scene, this.renderer);
    this.camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
    this.camera.position.set(0, 0.06, 1).setLength(this.opts.distance);
    this.camera.lookAt(0, 0, 0);

    this.pivot = new THREE.Group();   // управляется скроллом / анимацией
    this.spin = new THREE.Group();    // «живое» покачивание
    this.pivot.add(this.spin);
    this.scene.add(this.pivot);

    if (this.opts.shadow) {
      this.shadow = new THREE.Mesh(new THREE.PlaneGeometry(6, 2.2), new THREE.MeshBasicMaterial({ map: shadowTexture(), transparent: true, depthWrite: false }));
      this.shadow.rotation.x = -Math.PI / 2;
      this.shadow.position.y = -1.9;
      this.scene.add(this.shadow);
    }

    if (this.opts.controls) {
      this.controls = new OrbitControls(this.camera, this.renderer.domElement);
      this.controls.enableDamping = true;
      this.controls.dampingFactor = 0.08;
      this.controls.enablePan = false;
      this.controls.minDistance = 3.5;
      this.controls.maxDistance = 14;
      this.controls.autoRotate = !!this.opts.autoRotate;
      this.controls.autoRotateSpeed = 1.4;
      let idle;
      this.renderer.domElement.addEventListener('pointerdown', () => {
        this.controls.autoRotate = false;
        clearTimeout(idle);
        idle = setTimeout(() => { this.controls.autoRotate = !!this.opts.autoRotate; }, 7000);
      });
    }

    this.idle = this.opts.idle ?? !this.opts.controls;
    this.pop = 1;
    this.clock = new THREE.Clock();
    this.visible = false;
    this.running = false;

    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(container);
    this.io = new IntersectionObserver(([e]) => { this.visible = e.isIntersecting; this.kick(); }, { rootMargin: '80px' });
    this.io.observe(container);
    document.addEventListener('visibilitychange', () => this.kick());
    this.resize();
  }

  setConfig(cfg, catalog, animate = true) {
    if (this.model) {
      this.spin.remove(this.model);
      this.model.traverse(o => o.geometry?.dispose());
    }
    this.model = buildJig(cfg, catalog);
    const wrap = new THREE.Group();
    wrap.add(this.model);
    centerGroup(this.model);
    this.model = wrap;
    this.spin.add(wrap);
    if (animate) this.pop = 0;
    this.kick();
    this.renderOnce();
  }

  resize() {
    const w = this.container.clientWidth || 1, h = this.container.clientHeight || 1;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.fitDistance = fitDistance(this.camera, this.opts.fill);
    if (!this.controls || !this.fitted) { this.camera.position.setLength(this.fitDistance); this.fitted = true; }
    if (this.controls) { this.controls.minDistance = this.fitDistance * 0.4; this.controls.maxDistance = this.fitDistance * 1.8; }
    this.camera.updateProjectionMatrix();
    this.renderOnce();
  }

  kick() {
    if (this.running || !this.visible || document.hidden) return;
    this.running = true;
    this.clock.getDelta();
    const loop = () => {
      if (!this.visible || document.hidden) { this.running = false; return; }
      this.tick();
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }

  tick() {
    const dt = Math.min(this.clock.getDelta(), 0.05);
    const t = this.clock.elapsedTime;
    if (this.pop < 1) {
      this.pop = Math.min(1, this.pop + dt * 2.8);
      const e = 1 - Math.pow(1 - this.pop, 3);
      const s = 0.86 + 0.14 * e + Math.sin(e * Math.PI) * 0.04;
      this.spin.scale.setScalar(s);
    }
    if (this.idle) {
      this.spin.rotation.y = Math.sin(t * 0.45) * 0.35 + (this.idleSpin ? t * 0.35 : 0);
      this.spin.position.y = Math.sin(t * 0.9) * 0.06;
    }
    if (this.shadow) {
      this.shadow.position.x = this.pivot.position.x;
      this.shadow.material.opacity = 0.8 - Math.abs(this.spin.position.y) * 2;
    }
    this.controls?.update();
    this.onTick?.(t, dt);
    this.renderer.render(this.scene, this.camera);
  }

  renderOnce() { this.renderer.render(this.scene, this.camera); }

  zoom(f) {
    if (!this.controls) return;
    const v = this.camera.position.clone().sub(this.controls.target);
    v.setLength(THREE.MathUtils.clamp(v.length() * f, this.controls.minDistance, this.controls.maxDistance));
    this.camera.position.copy(this.controls.target).add(v);
  }

  resetView() {
    this.camera.position.set(0, 0.06, 1).setLength(this.fitDistance);
    this.controls?.target.set(0, 0, 0);
    this.spin.rotation.set(0, 0, 0);
  }

  snapshot(w = 900, h = 600) {
    const prevW = this.container.clientWidth, prevH = this.container.clientHeight;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
    this.renderer.render(this.scene, this.camera);
    const url = this.renderer.domElement.toDataURL('image/png');
    this.renderer.setSize(prevW, prevH, false);
    this.camera.aspect = prevW / prevH; this.camera.updateProjectionMatrix();
    this.renderOnce();
    return url;
  }
}

// ---------- миниатюры (один общий офскрин-рендерер) ----------
let thumbR = null, thumbScene = null, thumbCam = null;
const thumbCache = new Map();
let queue = Promise.resolve();

export function renderThumb(cfg, catalog, w = 480, h = 340) {
  const key = JSON.stringify(cfg) + w + 'x' + h;
  if (thumbCache.has(key)) return Promise.resolve(thumbCache.get(key));
  queue = queue.then(() => new Promise(res => {
    if (!thumbR) {
      thumbR = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
      thumbR.toneMapping = THREE.ACESFilmicToneMapping;
      thumbR.outputColorSpace = THREE.SRGBColorSpace;
      thumbR.setClearColor(0, 0);
      thumbScene = new THREE.Scene();
      setupScene(thumbScene, thumbR);
      thumbCam = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
    }
    thumbR.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    thumbR.setSize(w, h, false);
    thumbCam.aspect = w / h;
    thumbCam.position.set(0, 0.08, 1).setLength(fitDistance(thumbCam, 0.86));
    thumbCam.lookAt(0, 0, 0);
    thumbCam.updateProjectionMatrix();
    const g = buildJig(cfg, catalog);
    const wrap = new THREE.Group();
    wrap.add(g);
    centerGroup(g);
    wrap.rotation.set(0.08, -0.35, 0.05);
    thumbScene.add(wrap);
    thumbR.render(thumbScene, thumbCam);
    const url = thumbR.domElement.toDataURL('image/png');
    thumbScene.remove(wrap);
    g.traverse(o => o.geometry?.dispose());
    thumbCache.set(key, url);
    requestAnimationFrame(() => res(url));
  }));
  return queue;
}

export function webglAvailable() {
  try {
    const c = document.createElement('canvas');
    return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
  } catch { return false; }
}
