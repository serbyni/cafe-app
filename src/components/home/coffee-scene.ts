import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

/*
 * Café home hero, live 3D (three.js, no React): a glazed ceramic cup and saucer in the café's
 * colours, a latte-art surface (drawn in code), coffee beans drifting down around it and a soft
 * contact shadow. The camera follows the page: from a ¾ side view it turns to a top view of the
 * latte art while the visitor scrolls through the hero, then back. Gentle float + pointer
 * parallax. `pause()` / `resume()` when it leaves / enters the screen. No downloaded models.
 */

export type SceneColors = {
  primary: string;
  onPrimary: string;
  container: string;
  surface: string;
  variant: string;
  deep: string;
};

export type CoffeeScene = { pause: () => void; resume: () => void; dispose: () => void };

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (t: number) => t * t * (3 - 2 * t);

/**
 * Camera elevation (radians) for a hero scroll progress 0–1: ¾ view at the start, top view in
 * the middle of the story, back to ¾ at the end.
 */
export function elevationFor(progress: number): number {
  const p = clamp(progress);
  const up = smooth(clamp(p / 0.4));
  const down = smooth(clamp((p - 0.7) / 0.3));
  const side = 0.42;
  const top = 1.45;
  return side + (top - side) * (up - down * up);
}

/** Latte art: crema with a milk rosetta, drawn on a canvas. */
function latteTexture(): THREE.CanvasTexture {
  const S = 512;
  const cv = document.createElement("canvas");
  cv.width = cv.height = S;
  const g = cv.getContext("2d")!;
  const c = S / 2;
  const crema = g.createRadialGradient(c, c, 20, c, c, c);
  crema.addColorStop(0, "#c89a6a");
  crema.addColorStop(0.75, "#a8703f");
  crema.addColorStop(1, "#6b3f1d");
  g.fillStyle = crema;
  g.fillRect(0, 0, S, S);
  // Rosetta: stacked milk hearts shrinking towards the top, then the stem.
  g.fillStyle = "rgba(250,244,234,0.95)";
  for (let i = 0; i < 6; i++) {
    const y = c + 120 - i * 42;
    const w = 150 - i * 20;
    g.beginPath();
    g.moveTo(c, y + w * 0.55);
    g.bezierCurveTo(c - w * 1.05, y + w * 0.1, c - w * 0.7, y - w * 0.75, c, y - w * 0.25);
    g.bezierCurveTo(c + w * 0.7, y - w * 0.75, c + w * 1.05, y + w * 0.1, c, y + w * 0.55);
    g.fill();
    g.globalCompositeOperation = "source-atop";
    g.fillStyle = "rgba(200,154,106,0.35)";
    g.beginPath();
    g.ellipse(c, y + w * 0.05, w * 0.55, w * 0.18, 0, 0, Math.PI * 2);
    g.fill();
    g.globalCompositeOperation = "source-over";
    g.fillStyle = "rgba(250,244,234,0.95)";
  }
  g.strokeStyle = "rgba(250,244,234,0.9)";
  g.lineWidth = 7;
  g.beginPath();
  g.moveTo(c, c + 190);
  g.quadraticCurveTo(c + 6, c, c, c - 175);
  g.stroke();
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** Soft round shadow under the saucer. */
function shadowTexture(): THREE.CanvasTexture {
  const cv = document.createElement("canvas");
  cv.width = cv.height = 256;
  const g = cv.getContext("2d")!;
  const grd = g.createRadialGradient(128, 128, 10, 128, 128, 128);
  grd.addColorStop(0, "rgba(40,24,12,0.45)");
  grd.addColorStop(0.6, "rgba(40,24,12,0.15)");
  grd.addColorStop(1, "rgba(40,24,12,0)");
  g.fillStyle = grd;
  g.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(cv);
}

export function createCoffeeScene(
  host: HTMLElement,
  opts: {
    colors: SceneColors;
    /** Hero scroll progress 0–1 (read every frame). */
    progress: () => number;
    /** Phones: fewer beans and a lower pixel ratio. */
    compact: boolean;
    onFirstFrame?: () => void;
  },
): CoffeeScene {
  const { colors: c, compact } = opts;
  const renderer = new THREE.WebGLRenderer({
    antialias: !compact,
    alpha: true,
    powerPreference: "high-performance",
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, compact ? 1.5 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  host.appendChild(renderer.domElement);
  renderer.domElement.style.width = "100%";
  renderer.domElement.style.height = "100%";

  const disposables: { dispose: () => void }[] = [];
  const keep = <T extends { dispose: () => void }>(x: T) => {
    disposables.push(x);
    return x;
  };

  const scene = new THREE.Scene();
  // Soft studio reflections on wider screens; phones use plain lights (cheaper to build).
  if (!compact) {
    const pmrem = keep(new THREE.PMREMGenerator(renderer));
    scene.environment = keep(pmrem.fromScene(new RoomEnvironment(), 0.04).texture);
  } else {
    scene.add(new THREE.HemisphereLight(0xfff7ee, 0x8a6a55, 1.6));
  }
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 60);

  const key = new THREE.DirectionalLight(0xffffff, 1.4);
  key.position.set(3, 6, 4);
  scene.add(key);
  scene.add(new THREE.AmbientLight(0xffffff, 0.35));

  const root = new THREE.Group();
  scene.add(root);

  // Cup: a turned profile with a wall thickness (outer down, then inner back up).
  const cream = new THREE.Color(c.surface).lerp(new THREE.Color("#ffffff"), 0.55);
  const glaze = (color: THREE.Color | string, roughness = 0.22) =>
    keep(
      compact
        ? new THREE.MeshStandardMaterial({
            color: new THREE.Color(color),
            roughness: roughness + 0.1,
            side: THREE.DoubleSide,
          })
        : new THREE.MeshPhysicalMaterial({
            color: new THREE.Color(color),
            roughness,
            clearcoat: 0.8,
            clearcoatRoughness: 0.12,
            side: THREE.DoubleSide,
          }),
    );
  const segments = compact ? 48 : 96;
  const outer = [
    [0.0, 0.0],
    [0.46, 0.0],
    [0.52, 0.05],
    [0.7, 0.9],
    [0.74, 0.96],
    [0.71, 0.98],
    [0.66, 0.93],
    [0.49, 0.12],
    [0.0, 0.12],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  const cup = new THREE.Group();
  root.add(cup);
  cup.add(new THREE.Mesh(keep(new THREE.LatheGeometry(outer, segments)), glaze(cream)));
  // Brand-colour base band, like a dipped glaze: follows the cup's outline (radius 0.52 at
  // y 0.05 → 0.70 at y 0.90), just outside it, from the foot to about 40 % of the height.
  const wall = (y: number) => 0.52 + ((y - 0.05) * 0.18) / 0.85;
  const band = new THREE.Mesh(
    keep(
      new THREE.CylinderGeometry(wall(0.44) + 0.012, wall(0.05) + 0.012, 0.39, segments, 1, true),
    ),
    glaze(c.primary, 0.3),
  );
  band.position.y = 0.245;
  cup.add(band);
  const handle = new THREE.Mesh(
    keep(new THREE.TorusGeometry(0.2, 0.055, 24, 48, Math.PI * 1.25)),
    glaze(cream),
  );
  handle.position.set(0.74, 0.5, 0);
  handle.rotation.z = -Math.PI * 0.62;
  cup.add(handle);
  const coffee = new THREE.Mesh(
    keep(new THREE.CircleGeometry(0.665, segments)),
    keep(
      new THREE.MeshPhysicalMaterial({
        map: keep(latteTexture()),
        roughness: 0.35,
        clearcoat: 0.4,
      }),
    ),
  );
  coffee.rotation.x = -Math.PI / 2;
  coffee.rotation.z = Math.PI;
  coffee.position.y = 0.86;
  cup.add(coffee);
  const saucerProfile = [
    [0.0, 0.0],
    [0.62, 0.0],
    [1.02, 0.05],
    [1.25, 0.13],
    [1.27, 0.16],
    [1.2, 0.15],
    [0.95, 0.09],
    [0.6, 0.06],
    [0.0, 0.06],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  const saucer = new THREE.Mesh(
    keep(new THREE.LatheGeometry(saucerProfile, segments)),
    glaze(cream),
  );
  saucer.position.y = -0.06;
  root.add(saucer);
  const shadow = new THREE.Mesh(
    keep(new THREE.PlaneGeometry(3.4, 3.4)),
    keep(
      new THREE.MeshBasicMaterial({
        map: keep(shadowTexture()),
        transparent: true,
        depthWrite: false,
      }),
    ),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = -0.07;
  root.add(shadow);

  // Beans drifting down around the cup (instanced).
  const beanCount = compact ? 12 : 22;
  const beanGeo = keep(new THREE.SphereGeometry(0.1, 24, 16));
  beanGeo.scale(0.72, 0.5, 1);
  const beans = new THREE.InstancedMesh(
    beanGeo,
    keep(
      new THREE.MeshPhysicalMaterial({
        color: new THREE.Color("#3a1d0e"),
        roughness: 0.35,
        clearcoat: 0.6,
      }),
    ),
    beanCount,
  );
  root.add(beans);
  const seeds = Array.from({ length: beanCount }, (_, i) => {
    const a = (i / beanCount) * Math.PI * 2 + (i % 3) * 0.4;
    const r = 1.4 + ((i * 37) % 10) / 10;
    return {
      x: Math.cos(a) * r,
      z: Math.sin(a) * r * 0.8 - 0.3,
      y0: ((i * 53) % 100) / 100,
      speed: 0.05 + ((i * 17) % 10) / 160,
      spin: 0.4 + ((i * 29) % 10) / 12,
      size: 0.8 + ((i * 11) % 10) / 14,
    };
  });
  const dummy = new THREE.Object3D();

  // Size, pointer.
  const resize = () => {
    const w = host.clientWidth || 1;
    const h = host.clientHeight || 1;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  resize();
  const ro = new ResizeObserver(resize);
  ro.observe(host);
  const pointer = { x: 0, y: 0 };
  const onPointer = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
    pointer.y = (e.clientY / window.innerHeight) * 2 - 1;
  };
  window.addEventListener("pointermove", onPointer, { passive: true });

  const clock = new THREE.Clock();
  const target = new THREE.Vector3(0, 0.45, 0);
  let elev = elevationFor(opts.progress());
  let yaw = 0;
  let first = true;
  const frame = () => {
    const t = clock.getElapsedTime();
    // Camera: eased towards the scroll-driven elevation, slight pointer yaw.
    elev += (elevationFor(opts.progress()) - elev) * 0.08;
    yaw += (pointer.x * 0.35 - yaw) * 0.05;
    // Further away on narrow (portrait) screens so the whole saucer fits.
    const dist = camera.aspect < 0.8 ? 7.4 : 5.6;
    camera.position.set(
      Math.sin(yaw) * Math.cos(elev) * dist,
      target.y + Math.sin(elev) * dist,
      Math.cos(yaw) * Math.cos(elev) * dist,
    );
    camera.lookAt(target);
    root.position.y = Math.sin(t * 0.9) * 0.05;
    cup.rotation.y = Math.sin(t * 0.35) * 0.12 + pointer.y * 0.05;
    for (let i = 0; i < beanCount; i++) {
      const s = seeds[i];
      const y = 2.6 - ((s.y0 + t * s.speed) % 1) * 4.2;
      dummy.position.set(s.x + Math.sin(t * 0.5 + i) * 0.08, y, s.z);
      dummy.rotation.set(t * s.spin + i, t * s.spin * 0.7, i);
      dummy.scale.setScalar(s.size);
      dummy.updateMatrix();
      beans.setMatrixAt(i, dummy.matrix);
    }
    beans.instanceMatrix.needsUpdate = true;
    renderer.render(scene, camera);
    if (first) {
      first = false;
      requestAnimationFrame(() => opts.onFirstFrame?.());
    }
  };
  renderer.setAnimationLoop(frame);

  return {
    pause: () => renderer.setAnimationLoop(null),
    resume: () => renderer.setAnimationLoop(frame),
    dispose: () => {
      renderer.setAnimationLoop(null);
      ro.disconnect();
      window.removeEventListener("pointermove", onPointer);
      disposables.forEach((d) => d.dispose());
      beans.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
