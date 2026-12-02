import * as THREE from "three";

/*
 * Café home hero, live 3D (three.js, no React): a cup and saucer in the café's colours with
 * steam, coffee beans orbiting, and a floating menu card (café name + featured items, in the
 * visitor's language). Gentle float, follows the pointer and the scroll. Built from code: no
 * downloaded models or fonts. `pause()` / `resume()` when it leaves / enters the screen.
 */

export type SceneColors = {
  primary: string;
  onPrimary: string;
  container: string;
  surface: string;
  variant: string;
};
export type SceneCard = { title: string; label: string; items: { name: string; price: string }[] };

export type CoffeeScene = { pause: () => void; resume: () => void; dispose: () => void };

function cardTexture(
  card: SceneCard,
  c: SceneColors,
  rtl: boolean,
  font: string,
): THREE.CanvasTexture {
  const W = 640;
  const H = 820;
  const cv = document.createElement("canvas");
  cv.width = W;
  cv.height = H;
  const g = cv.getContext("2d")!;
  g.direction = rtl ? "rtl" : "ltr";
  const x0 = rtl ? W - 56 : 56;
  g.textAlign = rtl ? "right" : "left";
  g.fillStyle = c.surface;
  g.beginPath();
  g.roundRect(0, 0, W, H, 48);
  g.fill();
  g.fillStyle = c.primary;
  g.beginPath();
  g.roundRect(0, 0, W, 210, [48, 48, 0, 0]);
  g.fill();
  g.fillStyle = c.onPrimary;
  g.font = `600 30px ${font}`;
  g.fillText(card.label.toUpperCase(), x0, 92);
  g.font = `800 54px ${font}`;
  g.fillText(card.title.slice(0, 18), x0, 160);
  card.items.slice(0, 4).forEach((it, i) => {
    const y = 300 + i * 128;
    g.fillStyle = c.container;
    g.beginPath();
    g.arc(rtl ? W - 86 : 86, y - 12, 30, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = c.primary;
    g.font = `700 36px ${font}`;
    g.fillText(it.name.slice(0, 20), rtl ? W - 136 : 136, y - 6);
    g.font = `600 30px ${font}`;
    g.globalAlpha = 0.75;
    g.fillText(it.price, rtl ? W - 136 : 136, y + 34);
    g.globalAlpha = 1;
  });
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function steamTexture(): THREE.CanvasTexture {
  const cv = document.createElement("canvas");
  cv.width = cv.height = 128;
  const g = cv.getContext("2d")!;
  const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grd.addColorStop(0, "rgba(255,255,255,0.9)");
  grd.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grd;
  g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(cv);
}

export function createCoffeeScene(
  host: HTMLElement,
  opts: { colors: SceneColors; card: SceneCard; rtl: boolean; onFirstFrame?: () => void },
): CoffeeScene {
  const { colors: c, card, rtl } = opts;
  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: true,
    powerPreference: "low-power",
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  host.appendChild(renderer.domElement);
  renderer.domElement.style.width = "100%";
  renderer.domElement.style.height = "100%";

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 50);
  camera.position.set(0, 0.35, 6.2);

  scene.add(new THREE.AmbientLight(0xffffff, 1.1));
  const key = new THREE.DirectionalLight(0xffffff, 1.6);
  key.position.set(3, 5, 4);
  scene.add(key);
  const rim = new THREE.DirectionalLight(new THREE.Color(c.container), 0.9);
  rim.position.set(-4, 1, -2);
  scene.add(rim);

  const root = new THREE.Group();
  scene.add(root);
  const disposables: { dispose: () => void }[] = [];
  const mat = (
    color: string,
    roughness = 0.35,
    extra: THREE.MeshStandardMaterialParameters = {},
  ) => {
    const m = new THREE.MeshStandardMaterial({
      color: new THREE.Color(color),
      roughness,
      ...extra,
    });
    disposables.push(m);
    return m;
  };
  const geo = <T extends THREE.BufferGeometry>(g: T) => {
    disposables.push(g);
    return g;
  };

  // Cup (turned profile), handle, coffee, saucer.
  const cup = new THREE.Group();
  cup.position.set(rtl ? 0.9 : -0.9, -0.55, 0);
  root.add(cup);
  const profile = [
    [0, 0],
    [0.5, 0],
    [0.56, 0.08],
    [0.72, 0.86],
    [0.68, 0.86],
    [0.53, 0.1],
    [0, 0.1],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  const body = new THREE.Mesh(
    geo(new THREE.LatheGeometry(profile, 64)),
    mat(c.surface, 0.18, { side: THREE.DoubleSide }),
  );
  cup.add(body);
  const band = new THREE.Mesh(
    geo(new THREE.CylinderGeometry(0.705, 0.66, 0.16, 64, 1, true)),
    mat(c.primary, 0.3),
  );
  band.position.y = 0.6;
  cup.add(band);
  const coffee = new THREE.Mesh(geo(new THREE.CircleGeometry(0.67, 48)), mat(c.primary, 0.25));
  coffee.rotation.x = -Math.PI / 2;
  coffee.position.y = 0.78;
  cup.add(coffee);
  const handle = new THREE.Mesh(
    geo(new THREE.TorusGeometry(0.22, 0.055, 16, 40, Math.PI * 1.3)),
    mat(c.surface, 0.18),
  );
  handle.position.set(0.74, 0.46, 0);
  handle.rotation.z = -Math.PI * 0.65;
  cup.add(handle);
  const saucer = new THREE.Mesh(
    geo(new THREE.CylinderGeometry(1.15, 0.95, 0.08, 64)),
    mat(c.variant, 0.3),
  );
  saucer.position.y = -0.04;
  cup.add(saucer);

  // Steam: soft sprites rising and fading.
  const steamTex = steamTexture();
  disposables.push(steamTex);
  const puffs = Array.from({ length: 7 }, (_, i) => {
    const m = new THREE.SpriteMaterial({
      map: steamTex,
      color: 0xffffff,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    disposables.push(m);
    const s = new THREE.Sprite(m);
    s.userData.phase = i / 7;
    cup.add(s);
    return s;
  });

  // Beans orbiting the cup.
  const beanGeo = geo(new THREE.SphereGeometry(0.11, 20, 14));
  beanGeo.scale(1, 0.62, 0.78);
  const beans = new THREE.InstancedMesh(beanGeo, mat(c.primary, 0.45), 14);
  cup.add(beans);
  const dummy = new THREE.Object3D();

  // Floating menu card.
  const font = getComputedStyle(document.body).fontFamily || "sans-serif";
  const cardTex = cardTexture(card, c, rtl, font);
  disposables.push(cardTex);
  const cardMesh = new THREE.Mesh(
    geo(new THREE.PlaneGeometry(1.6, 2.05)),
    new THREE.MeshBasicMaterial({ map: cardTex, transparent: true, toneMapped: false }),
  );
  disposables.push(cardMesh.material as THREE.Material);
  cardMesh.position.set(rtl ? -1.15 : 1.15, 0.35, -0.2);
  cardMesh.rotation.set(0, rtl ? 0.32 : -0.32, rtl ? -0.05 : 0.05);
  root.add(cardMesh);

  // Size, pointer, scroll.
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
    pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
    pointer.y = (e.clientY / window.innerHeight) * 2 - 1;
  };
  window.addEventListener("pointermove", onPointer, { passive: true });

  const clock = new THREE.Clock();
  let first = true;
  const frame = () => {
    const t = clock.getElapsedTime();
    const scroll = Math.min(1, window.scrollY / (window.innerHeight || 1));
    root.position.y = Math.sin(t * 0.9) * 0.08 - scroll * 0.6;
    root.rotation.y += ((rtl ? -1 : 1) * pointer.x * 0.35 + scroll * 0.6 - root.rotation.y) * 0.05;
    root.rotation.x += (pointer.y * 0.12 - root.rotation.x) * 0.05;
    cardMesh.position.y = 0.35 + Math.sin(t * 1.3 + 1) * 0.08;
    cup.rotation.y = Math.sin(t * 0.4) * 0.15;
    puffs.forEach((p) => {
      const k = (t * 0.22 + p.userData.phase) % 1;
      p.position.set(Math.sin((k + p.userData.phase) * 6) * 0.12, 0.95 + k * 1.3, 0);
      p.scale.setScalar(0.35 + k * 0.7);
      p.material.opacity = 0.45 * Math.sin(Math.PI * k);
    });
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2 + t * 0.35;
      const r = 1.45 + Math.sin(i * 1.7) * 0.15;
      dummy.position.set(Math.cos(a) * r, 0.25 + Math.sin(a * 2 + i) * 0.25, Math.sin(a) * r);
      dummy.rotation.set(t + i, t * 0.6 + i, 0);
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
