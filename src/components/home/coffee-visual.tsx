"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import type { SceneCard, SceneColors } from "./coffee-scene";

/*
 * Hero illustration. The light SVG cup (children) shows at once. Capable devices (wide screen,
 * enough memory, no data saver, WebGL, motion allowed) then load the live 3D scene after the page
 * has loaded and the browser is idle, and cross-fade to it. three.js is only downloaded then.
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
    window.matchMedia("(min-width: 1024px)").matches &&
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches &&
    !nav.connection?.saveData &&
    (nav.deviceMemory ?? 8) >= 4 &&
    !!(cv.getContext("webgl2") || cv.getContext("webgl"));
  return liveCache;
}

function afterLoadAndIdle(cb: () => void): () => void {
  let cancelled = false;
  let id = 0;
  const hasIdle = typeof window.requestIdleCallback === "function";
  const run = () => {
    if (cancelled) return;
    id = hasIdle ? window.requestIdleCallback(cb, { timeout: 2500 }) : window.setTimeout(cb, 1200);
  };
  if (document.readyState === "complete") run();
  else window.addEventListener("load", run, { once: true });
  return () => {
    cancelled = true;
    window.removeEventListener("load", run);
    if (hasIdle) window.cancelIdleCallback(id);
    else window.clearTimeout(id);
  };
}

export function CoffeeVisual({
  colors,
  card,
  rtl,
  label,
  children,
}: {
  colors: SceneColors;
  card: SceneCard;
  rtl: boolean;
  label: string;
  /** Light illustration shown until (or instead of) the live scene. */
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
    const cancel = afterLoadAndIdle(async () => {
      const { createCoffeeScene } = await import("./coffee-scene");
      if (disposed || !host.current) return;
      scene = createCoffeeScene(host.current, {
        colors,
        card,
        rtl,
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
  }, [live, colors, card, rtl]);

  return (
    <div role="img" aria-label={label} className="relative aspect-square w-full">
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
