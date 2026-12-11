import * as THREE from 'three';
import { navigate } from '../lib/router';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

/** One layout of the instanced blocks. Arrays are flat: 3 floats per instance. */
export interface Formation {
  key: string;
  count: number;
  pos: Float32Array;
  scale: Float32Array;
  color: Float32Array;
  /** 0..1 per instance; how late it starts moving. */
  delay?: Float32Array;
  camera: { pos: [number, number, number]; target: [number, number, number] };
  /** Group spin, radians per second. */
  spin?: number;
  /** Idle bob amplitude in world units. */
  float?: number;
  floor?: boolean;
  /** Seconds for the whole move, stagger included. */
  duration?: number;
  /** World positions of HTML labels, in the order the overlay renders them. */
  labels?: [number, number, number][];
  /** Hover text for an instance (sandbox slides). */
  hover?: (i: number) => { title: string; sub?: string; href?: string } | null;
}

export interface HoverEvent {
  title: string;
  sub?: string;
  href?: string;
  x: number;
  y: number;
}

const MAX = 8200;
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);

export class UnitEngine {
  private renderer: THREE.WebGLRenderer;
  private composer: EffectComposer;
  private bloom: UnrealBloomPass;
  private scene = new THREE.Scene();
  private camera: THREE.PerspectiveCamera;
  private group = new THREE.Group();
  private mesh: THREE.InstancedMesh;
  private grid: THREE.GridHelper;
  private raf = 0;
  private clock = new THREE.Clock();
  private reduced: boolean;

  // per-instance state
  private cur = new Float32Array(MAX * 3);
  private from = new Float32Array(MAX * 3);
  private to = new Float32Array(MAX * 3);
  private sCur = new Float32Array(MAX * 3);
  private sFrom = new Float32Array(MAX * 3);
  private sTo = new Float32Array(MAX * 3);
  private cCur = new Float32Array(MAX * 3);
  private cFrom = new Float32Array(MAX * 3);
  private cTo = new Float32Array(MAX * 3);
  private delay = new Float32Array(MAX);
  private phase = new Float32Array(MAX);

  private count = 0;
  private drawCount = 0;
  private t = 1;
  private dur = 2.2;
  private formation: Formation | null = null;
  private spin = 0;
  private floatAmp = 0;
  private floatFrom = 0;
  private floatTo = 0;
  private rotFrom = 0;
  private camFrom = { pos: new THREE.Vector3(0, 8, 40), target: new THREE.Vector3() };
  private camTo = { pos: new THREE.Vector3(0, 8, 40), target: new THREE.Vector3() };
  private camT = 1;
  private camNow = { pos: new THREE.Vector3(0, 8, 40), target: new THREE.Vector3() };
  private pointer = new THREE.Vector2(0, 0);
  private pointerPx = { x: 0, y: 0, moved: false };
  private parallax = new THREE.Vector2(0, 0);
  private raycaster = new THREE.Raycaster();
  private labelEls: (HTMLElement | null)[] = [];
  private hoverId = -1;
  private gridOpacity = 0;
  private time = 0;
  private tmpV = new THREE.Vector3();
  private slow = 0;
  private lowPower = false;

  onHover: (e: HoverEvent | null) => void = () => {};

  constructor(private canvas: HTMLCanvasElement) {
    this.reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;

    this.scene.background = new THREE.Color('#0a0908');
    this.scene.fog = new THREE.FogExp2('#0a0908', 0.0105);

    this.camera = new THREE.PerspectiveCamera(42, 1, 0.1, 600);
    this.camera.position.copy(this.camNow.pos);

    this.scene.add(new THREE.HemisphereLight('#fff3e0', '#140806', 1.1));
    const key = new THREE.DirectionalLight('#ffffff', 2.1);
    key.position.set(18, 34, 22);
    this.scene.add(key);
    const rim = new THREE.DirectionalLight('#ff3b2e', 1.15);
    rim.position.set(-30, 10, -26);
    this.scene.add(rim);
    const fill = new THREE.PointLight('#f2c230', 120, 90, 1.6);
    fill.position.set(0, 18, 26);
    this.scene.add(fill);

    const geo = new THREE.BoxGeometry(1, 1, 1);
    const mat = new THREE.MeshStandardMaterial({ roughness: 0.48, metalness: 0.18 });
    this.mesh = new THREE.InstancedMesh(geo, mat, MAX);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 3), 3);
    this.mesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
    this.mesh.count = 0;
    this.mesh.frustumCulled = false;
    this.group.add(this.mesh);
    this.scene.add(this.group);

    this.grid = new THREE.GridHelper(220, 110, '#3a2a24', '#231c18');
    (this.grid.material as THREE.Material).transparent = true;
    (this.grid.material as THREE.Material).opacity = 0;
    this.grid.position.y = -0.02;
    this.scene.add(this.grid);

    for (let i = 0; i < MAX; i++) this.phase[i] = Math.random() * Math.PI * 2;

    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.32, 0.4, 0.92);
    this.composer.addPass(this.bloom);
    this.composer.addPass(new OutputPass());

    this.resize();
    window.addEventListener('resize', this.resize);
    canvas.addEventListener('pointermove', this.onPointer);
    canvas.addEventListener('pointerleave', this.onLeave);
    canvas.addEventListener('click', this.onClick);
    this.loop();
  }

  private resize = () => {
    const w = this.canvas.clientWidth || window.innerWidth;
    const h = this.canvas.clientHeight || window.innerHeight;
    this.renderer.setSize(w, h, false);
    this.composer.setSize(w, h);
    this.bloom.resolution.set(w / 2, h / 2);
    this.camera.aspect = w / h;
    // Narrow screens: pull back so the layout still fits.
    this.camera.fov = w < h ? 58 : 42;
    this.camera.updateProjectionMatrix();
  };

  private onPointer = (e: PointerEvent) => {
    const r = this.canvas.getBoundingClientRect();
    this.pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    this.pointerPx = { x: e.clientX, y: e.clientY, moved: true };
  };

  private onLeave = () => {
    this.pointer.set(0, 0);
    this.setHover(-1);
  };

  private onClick = () => {
    if (this.hoverId < 0 || !this.formation?.hover) return;
    const h = this.formation.hover(this.hoverId);
    if (h?.href) navigate(h.href);
  };

  setLabelElements(els: (HTMLElement | null)[]) {
    this.labelEls = els;
  }

  setFormation(f: Formation) {
    const prevCount = this.count;
    // Freeze the current state as the start of the move.
    this.from.set(this.cur);
    this.sFrom.set(this.sCur);
    this.cFrom.set(this.cCur);
    for (let i = 0; i < MAX; i++) {
      const i3 = i * 3;
      if (i < f.count) {
        this.to[i3] = f.pos[i3];
        this.to[i3 + 1] = f.pos[i3 + 1];
        this.to[i3 + 2] = f.pos[i3 + 2];
        this.sTo[i3] = f.scale[i3];
        this.sTo[i3 + 1] = f.scale[i3 + 1];
        this.sTo[i3 + 2] = f.scale[i3 + 2];
        this.cTo[i3] = f.color[i3];
        this.cTo[i3 + 1] = f.color[i3 + 1];
        this.cTo[i3 + 2] = f.color[i3 + 2];
        // Newly born blocks split off an existing one, so the field "multiplies".
        if (i >= prevCount && prevCount > 0) {
          const src = (i % prevCount) * 3;
          this.from[i3] = this.cur[src];
          this.from[i3 + 1] = this.cur[src + 1];
          this.from[i3 + 2] = this.cur[src + 2];
          this.cFrom[i3] = this.cCur[src];
          this.cFrom[i3 + 1] = this.cCur[src + 1];
          this.cFrom[i3 + 2] = this.cCur[src + 2];
          this.sFrom[i3] = this.sFrom[i3 + 1] = this.sFrom[i3 + 2] = 0;
        } else if (prevCount === 0) {
          this.from[i3] = f.pos[i3] * 2.2 + (Math.random() - 0.5) * 30;
          this.from[i3 + 1] = f.pos[i3 + 1] + (Math.random() - 0.5) * 30;
          this.from[i3 + 2] = f.pos[i3 + 2] * 2.2 - 20;
          this.cFrom.set([f.color[i3], f.color[i3 + 1], f.color[i3 + 2]], i3);
          this.sFrom[i3] = this.sFrom[i3 + 1] = this.sFrom[i3 + 2] = 0;
        }
        this.delay[i] = f.delay ? f.delay[i] : Math.random();
      } else {
        // Dying blocks shrink where they stand.
        this.to[i3] = this.cur[i3];
        this.to[i3 + 1] = this.cur[i3 + 1];
        this.to[i3 + 2] = this.cur[i3 + 2];
        this.sTo[i3] = this.sTo[i3 + 1] = this.sTo[i3 + 2] = 0;
        this.cTo[i3] = this.cCur[i3];
        this.cTo[i3 + 1] = this.cCur[i3 + 1];
        this.cTo[i3 + 2] = this.cCur[i3 + 2];
        this.delay[i] = Math.random() * 0.4;
      }
    }
    this.drawCount = Math.max(prevCount, f.count);
    this.count = f.count;
    this.mesh.count = this.drawCount;
    this.formation = f;
    this.dur = this.reduced ? 0.01 : f.duration ?? 2.4;
    this.t = 0;

    // Unwind any spin to the nearest full turn so layouts face the camera.
    const r = this.group.rotation.y % (Math.PI * 2);
    this.group.rotation.y = r > Math.PI ? r - Math.PI * 2 : r < -Math.PI ? r + Math.PI * 2 : r;
    this.rotFrom = this.group.rotation.y;
    this.spin = this.reduced ? 0 : f.spin ?? 0;
    this.floatFrom = this.floatAmp;
    this.floatTo = this.reduced ? 0 : f.float ?? 0;

    this.camFrom.pos.copy(this.camNow.pos);
    this.camFrom.target.copy(this.camNow.target);
    this.camTo.pos.set(...f.camera.pos);
    this.camTo.target.set(...f.camera.target);
    this.camT = 0;
    this.setHover(-1);
  }

  private setHover(id: number) {
    if (id === this.hoverId) return;
    this.hoverId = id;
    this.canvas.style.cursor = id >= 0 ? 'pointer' : '';
    if (id < 0 || !this.formation?.hover) {
      this.onHover(null);
      return;
    }
    const h = this.formation.hover(id);
    this.onHover(h ? { ...h, x: this.pointerPx.x, y: this.pointerPx.y } : null);
  }

  private loop = () => {
    this.raf = requestAnimationFrame(this.loop);
    const raw = this.clock.getDelta();
    // Step by real time so moves take the same seconds on slow machines; cap long pauses.
    const dt = Math.min(raw, 0.12);
    this.time += dt;
    // Slow GPU: drop bloom and render at 1x so the story stays smooth.
    if (!this.lowPower) {
      this.slow = raw > 0.045 ? this.slow + 1 : Math.max(0, this.slow - 1);
      if (this.slow > 24) {
        this.lowPower = true;
        this.bloom.enabled = false;
        this.renderer.setPixelRatio(1);
        this.resize();
      }
    }

    // ---- blocks ----
    const animating = this.t < 1;
    if (animating) this.t = Math.min(1, this.t + dt / this.dur);
    const span = 0.45; // share of the move used for staggering
    const floatK = animating ? this.floatFrom + (this.floatTo - this.floatFrom) * ease(this.t) : this.floatTo;
    this.floatAmp = floatK;
    const m = this.mesh.instanceMatrix.array as Float32Array;
    const c = this.mesh.instanceColor!.array as Float32Array;
    const n = this.drawCount;
    const T = this.time;
    for (let i = 0; i < n; i++) {
      const i3 = i * 3;
      if (animating) {
        const local = Math.min(1, Math.max(0, (this.t - this.delay[i] * span) / (1 - span)));
        const e = ease(local);
        const lift = Math.sin(Math.PI * e) * 2.2;
        this.cur[i3] = this.from[i3] + (this.to[i3] - this.from[i3]) * e;
        this.cur[i3 + 1] = this.from[i3 + 1] + (this.to[i3 + 1] - this.from[i3 + 1]) * e + lift;
        this.cur[i3 + 2] = this.from[i3 + 2] + (this.to[i3 + 2] - this.from[i3 + 2]) * e;
        const es = easeOut(local);
        this.sCur[i3] = this.sFrom[i3] + (this.sTo[i3] - this.sFrom[i3]) * es;
        this.sCur[i3 + 1] = this.sFrom[i3 + 1] + (this.sTo[i3 + 1] - this.sFrom[i3 + 1]) * es;
        this.sCur[i3 + 2] = this.sFrom[i3 + 2] + (this.sTo[i3 + 2] - this.sFrom[i3 + 2]) * es;
        this.cCur[i3] = this.cFrom[i3] + (this.cTo[i3] - this.cFrom[i3]) * e;
        this.cCur[i3 + 1] = this.cFrom[i3 + 1] + (this.cTo[i3 + 1] - this.cFrom[i3 + 1]) * e;
        this.cCur[i3 + 2] = this.cFrom[i3 + 2] + (this.cTo[i3 + 2] - this.cFrom[i3 + 2]) * e;
        c[i3] = this.cCur[i3];
        c[i3 + 1] = this.cCur[i3 + 1];
        c[i3 + 2] = this.cCur[i3 + 2];
      }
      const bob = floatK ? Math.sin(T * 0.9 + this.phase[i]) * floatK : 0;
      const hov = i === this.hoverId ? 1.35 : 1;
      const o = i * 16;
      m[o] = this.sCur[i3] * hov;
      m[o + 5] = this.sCur[i3 + 1] * hov;
      m[o + 10] = this.sCur[i3 + 2] * hov;
      m[o + 12] = this.cur[i3];
      m[o + 13] = this.cur[i3 + 1] + bob;
      m[o + 14] = this.cur[i3 + 2];
      m[o + 15] = 1;
    }
    this.mesh.instanceMatrix.needsUpdate = true;
    if (animating) this.mesh.instanceColor!.needsUpdate = true;
    if (animating && this.t >= 1) {
      this.drawCount = this.count;
      this.mesh.count = this.count;
      this.mesh.boundingSphere = null;
    }

    // ---- group spin ----
    if (this.spin) this.group.rotation.y += this.spin * dt;
    else if (animating) this.group.rotation.y = this.rotFrom * (1 - ease(this.t));

    // ---- floor ----
    const wantGrid = this.formation?.floor ? 1 : 0;
    this.gridOpacity += (wantGrid - this.gridOpacity) * Math.min(1, dt * 3);
    (this.grid.material as THREE.Material).opacity = this.gridOpacity * 0.9;
    this.grid.visible = this.gridOpacity > 0.01;

    // ---- camera ----
    if (this.camT < 1) this.camT = Math.min(1, this.camT + dt / Math.max(0.01, this.dur * 0.9));
    const ce = ease(this.camT);
    this.camNow.pos.lerpVectors(this.camFrom.pos, this.camTo.pos, ce);
    this.camNow.target.lerpVectors(this.camFrom.target, this.camTo.target, ce);
    this.parallax.lerp(this.reduced ? new THREE.Vector2() : this.pointer, Math.min(1, dt * 2.5));
    const dist = this.camNow.pos.distanceTo(this.camNow.target);
    this.camera.position.set(
      this.camNow.pos.x + this.parallax.x * dist * 0.06,
      this.camNow.pos.y + this.parallax.y * dist * 0.04,
      this.camNow.pos.z,
    );
    this.camera.lookAt(this.camNow.target);

    // ---- hover ----
    if (this.formation?.hover && this.pointerPx.moved && this.t >= 1) {
      this.pointerPx.moved = false;
      this.raycaster.setFromCamera(this.pointer, this.camera);
      const hit = this.raycaster.intersectObject(this.mesh, false)[0];
      this.setHover(hit?.instanceId ?? -1);
      if (hit && this.hoverId >= 0) {
        const h = this.formation.hover(this.hoverId);
        if (h) this.onHover({ ...h, x: this.pointerPx.x, y: this.pointerPx.y });
      }
    }

    // ---- labels ----
    const labels = this.formation?.labels;
    if (labels && this.labelEls.length) {
      this.group.updateMatrixWorld();
      const w = this.canvas.clientWidth;
      const h = this.canvas.clientHeight;
      // Project every label, keep it on screen, then lift any label that would overlap one already placed.
      const placed: { x: number; y: number; bw: number; bh: number }[] = [];
      const items: { el: HTMLElement; x: number; y: number; ax: number; bw: number; bh: number; vis: boolean }[] = [];
      for (let k = 0; k < this.labelEls.length; k++) {
        const el = this.labelEls[k];
        const p = labels[k];
        if (!el || !p) continue;
        this.tmpV.set(p[0], p[1], p[2]).applyMatrix4(this.group.matrixWorld).project(this.camera);
        const vis = this.tmpV.z < 1 && Math.abs(this.tmpV.x) < 1.2 && Math.abs(this.tmpV.y) < 1.2;
        const box = el.firstElementChild as HTMLElement | null;
        const bw = box?.offsetWidth || 0;
        const bh = box?.offsetHeight || 0;
        const ax = ((this.tmpV.x + 1) / 2) * w;
        const x = Math.min(Math.max(ax, bw / 2 + 12), w - bw / 2 - 12);
        const y = Math.max(((1 - this.tmpV.y) / 2) * h, bh + 56);
        items.push({ el, x, y, ax, bw, bh, vis });
      }
      // Lowest labels first, so lifted ones stack upward like a callout column.
      items.sort((a, b) => b.y - a.y);
      for (const it of items) {
        let y = it.y;
        for (let pass = 0; pass < 4; pass++) {
          const hit = placed.find((q) => Math.abs(q.x - it.x) < (q.bw + it.bw) / 2 + 6 && y > q.y - q.bh - 4 && y - it.bh < q.y + 4);
          if (!hit) break;
          y = hit.y - hit.bh - 6;
        }
        placed.push({ x: it.x, y, bw: it.bw, bh: it.bh });
        it.el.style.transform = `translate3d(${it.x}px, ${y}px, 0)`;
        // The stem stretches back down to the anchor when a label had to move up.
        it.el.style.setProperty('--lift', `${Math.max(0, it.y - y)}px`);
        it.el.style.visibility = it.vis ? 'visible' : 'hidden';
      }
    }

    if (this.lowPower) this.renderer.render(this.scene, this.camera);
    else this.composer.render();
  };

  dispose() {
    cancelAnimationFrame(this.raf);
    window.removeEventListener('resize', this.resize);
    this.canvas.removeEventListener('pointermove', this.onPointer);
    this.canvas.removeEventListener('pointerleave', this.onLeave);
    this.canvas.removeEventListener('click', this.onClick);
    this.mesh.geometry.dispose();
    (this.mesh.material as THREE.Material).dispose();
    this.composer.dispose();
    this.renderer.dispose();
  }
}
