import type { CafePalette } from "@/lib/cafes/theme";

/**
 * Light illustration of the hero (SVG + CSS, no JavaScript): a cup in the café's colours with
 * rising steam and a few beans, floating gently. Shown at once; the live 3D scene replaces it on
 * capable devices.
 */
export function CoffeeFallback({ c }: { c: CafePalette }) {
  return (
    <svg
      viewBox="0 0 400 400"
      className="h-full w-full motion-safe:animate-float"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id="glow" cx="50%" cy="55%" r="50%">
          <stop offset="0%" stopColor={c.container} stopOpacity="0.9" />
          <stop offset="100%" stopColor={c.container} stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="200" cy="220" r="190" fill="url(#glow)" />
      {/* steam */}
      {[150, 200, 250].map((x, i) => (
        <path
          key={x}
          d={`M${x} 160 q-18 -30 0 -60 q18 -30 0 -60`}
          fill="none"
          stroke={c.variant}
          strokeWidth="10"
          strokeLinecap="round"
          className="motion-safe:animate-steam"
          style={{
            animationDelay: `${i * 0.9}s`,
            transformBox: "fill-box",
            transformOrigin: "bottom",
          }}
        />
      ))}
      {/* saucer */}
      <ellipse cx="200" cy="318" rx="150" ry="28" fill={c.variant} />
      <ellipse cx="200" cy="310" rx="120" ry="20" fill={c.surface} />
      {/* cup */}
      <path
        d="M95 175 h210 l-22 118 q-6 26 -34 26 h-98 q-28 0 -34 -26 z"
        fill={c.surface}
        stroke={c.primary}
        strokeWidth="6"
      />
      <path
        d="M305 200 q52 0 48 44 q-4 40 -58 40"
        fill="none"
        stroke={c.primary}
        strokeWidth="14"
        strokeLinecap="round"
      />
      <ellipse cx="200" cy="178" rx="104" ry="18" fill={c.primary} />
      <ellipse cx="200" cy="176" rx="70" ry="9" fill={c.onPrimary} opacity="0.18" />
      {/* beans */}
      {[
        [62, 330, -30],
        [338, 120, 25],
        [70, 120, 60],
      ].map(([x, y, r]) => (
        <g key={`${x}-${y}`} transform={`translate(${x} ${y}) rotate(${r})`}>
          <ellipse rx="20" ry="13" fill={c.primary} />
          <path
            d="M-14 0 q14 -6 28 0"
            fill="none"
            stroke={c.onPrimary}
            strokeWidth="2.5"
            opacity="0.6"
          />
        </g>
      ))}
    </svg>
  );
}
