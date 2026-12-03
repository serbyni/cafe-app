"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import type { SceneColors } from "./coffee-scene";

/*
 * Hero illustration. The still poster (children) shows at once. Capable devices — phones
 * included — load the live 3D scene on the visitor's first interaction (touch, scroll, mouse
 * move) and cross-fade to it: enough memory and cores, WebGL 2, no data saver, motion allowed.
 * three.js is only downloaded then. The camera follows the scroll progress of the hero section.
 */

const noop = () => () => {};
let liveCache: boolean | undefined;
function canRunLive(): boolean {
  if (liveCache !== undefined) return liveCache;
  const nav = navigator as Navigator & {
    deviceMemory?: number;
    connection?: { saveData?: boolean };
  };
  const cv = document.createElement("canvas");
  liveCache =
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches &&
    !nav.connection?.saveData &&
    // Unknown (Safari) counts as enough.
    (nav.deviceMemory ?? 8) >= 4 &&
    (nav.hardwareConcurrency ?? 4) >= 4 &&
    !!cv.getContext("webgl2");
  return liveCache;
}

/**
 * Start on the visitor's first interaction — a touch, scroll, key press or (computers) a mouse
 * move — the poster shows until then, so building the scene never competes with the page
 * becoming usable.
 */
function onFirstInteraction(cb: () => void): () => void {
  const events = [
    "pointerdown",
    "pointermove",
    "touchstart",
    "scroll",
    "keydown",
    "wheel",
  ] as const;
  let done = false;
  const go = () => {
    if (done) return;
    done = true;
    stop();
    cb();
  };
  const stop = () => events.forEach((e) => window.removeEventListener(e, go));
  events.forEach((e) => window.addEventListener(e, go, { passive: true, once: true }));
  return stop;
}

/** Scroll progress (0–1) through the element: 0 when its top reaches the top of the screen. */
function progressOf(el: HTMLElement | null): number {
  if (!el) return 0;
  const r = el.getBoundingClientRect();
  const span = r.height - window.innerHeight;
  return span > 0 ? Math.min(1, Math.max(0, -r.top / span)) : 0;
}

export function CoffeeVisual({
  colors,
  label,
  sectionId,
  className = "relative",
  children,
}: {
  colors: SceneColors;
  label: string;
  /** id of the pinned hero section whose scroll drives the camera. */
  sectionId: string;
  /** Size and position (must make it a positioned box: relative by default). */
  className?: string;
  /** Still poster shown until (or instead of) the live scene. */
  children: ReactNode;
}) {
  const live = useSyncExternalStore(noop, canRunLive, () => false);
  const host = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!live) return;
    let scene: { pause: () => void; resume: () => void; dispose: () => void } | null = null;
    let io: IntersectionObserver | null = null;
    let disposed = false;
    const section = document.getElementById(sectionId);
    const compact = window.innerWidth < 768;
    const cancel = onFirstInteraction(async () => {
      const { createCoffeeScene } = await import("./coffee-scene");
      if (disposed || !host.current) return;
      scene = createCoffeeScene(host.current, {
        colors,
        progress: () => progressOf(section),
        compact,
        onFirstFrame: () => setReady(true),
      });
      io = new IntersectionObserver(([e]) => (e.isIntersecting ? scene?.resume() : scene?.pause()));
      io.observe(host.current);
    });
    return () => {
      disposed = true;
      cancel();
      io?.disconnect();
      scene?.dispose();
    };
  }, [live, colors, sectionId]);

  return (
    <div role="img" aria-label={label} className={className}>
      <div
        className={`absolute inset-0 transition-opacity duration-700 ${ready ? "opacity-0" : "opacity-100"}`}
      >
        {children}
      </div>
      <div
        ref={host}
        aria-hidden="true"
        className={`absolute inset-0 transition-opacity duration-700 ${ready ? "opacity-100" : "opacity-0"}`}
      />
    </div>
  );
}
