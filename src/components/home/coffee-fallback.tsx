import type { CafePalette } from "@/lib/cafes/theme";

/**
 * Still poster of the hero cup (¾ view, latte art, brand-colour base, beans, steam), drawn in
 * SVG: shown at first paint and kept on devices without the live 3D scene. Floats and steams
 * when motion is allowed.
 */
export function CoffeeFallback({ c }: { c: CafePalette }) {
  return (
    <svg viewBox="0 0 400 400" className="h-full w-full" aria-hidden="true">
      <defs>
        <radialGradient id="cf-glow" cx="50%" cy="55%" r="50%">
          <stop offset="0%" stopColor={c.container} stopOpacity="0.9" />
          <stop offset="100%" stopColor={c.container} stopOpacity="0" />
        </radialGradient>
        <linearGradient id="cf-cup" x1="0" x2="1">
          <stop offset="0%" stopColor="#efe6dc" />
          <stop offset="45%" stopColor="#fffaf4" />
          <stop offset="100%" stopColor="#d9ccbe" />
        </linearGradient>
        <linearGradient id="cf-band" x1="0" x2="1">
          <stop offset="0%" stopColor={c.primary} stopOpacity="0.85" />
          <stop offset="45%" stopColor={c.primary} />
          <stop offset="100%" stopColor={c.deep} />
        </linearGradient>
        <radialGradient id="cf-crema" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#c89a6a" />
          <stop offset="80%" stopColor="#a8703f" />
          <stop offset="100%" stopColor="#6b3f1d" />
        </radialGradient>
      </defs>
      <circle cx="200" cy="220" r="190" fill="url(#cf-glow)" />
      <g className="motion-safe:animate-float">
        {/* Steam */}
        {[150, 200, 245].map((x, i) => (
          <path
            key={x}
            d={`M${x} 120 C ${x - 18} 95, ${x + 18} 80, ${x} 52`}
            fill="none"
            stroke={c.onVariant}
            strokeOpacity="0.25"
            strokeWidth="7"
            strokeLinecap="round"
            className="motion-safe:animate-steam"
            style={{ animationDelay: `${i * 0.6}s` }}
          />
        ))}
        {/* Saucer */}
        <ellipse cx="200" cy="318" rx="170" ry="44" fill="#000" opacity="0.08" />
        <ellipse cx="200" cy="306" rx="165" ry="42" fill="#e9dfd3" />
        <ellipse cx="200" cy="300" rx="120" ry="28" fill="#f7f1ea" />
        {/* Cup body */}
        <path d="M95 150 L120 290 Q200 318 280 290 L305 150 Z" fill="url(#cf-cup)" />
        <path
          d="M112 245 L120 290 Q200 318 280 290 L288 245 Q200 268 112 245 Z"
          fill="url(#cf-band)"
        />
        {/* Handle */}
        <path
          d="M300 175 C 360 170, 360 250, 288 248"
          fill="none"
          stroke="#efe6dc"
          strokeWidth="18"
          strokeLinecap="round"
        />
        {/* Rim + latte art */}
        <ellipse cx="200" cy="150" rx="105" ry="30" fill="#fffaf4" />
        <ellipse cx="200" cy="152" rx="94" ry="24" fill="url(#cf-crema)" />
        <path
          d="M200 170 C 170 160 165 145 185 140 C 192 138 198 142 200 146 C 202 142 208 138 215 140 C 235 145 230 160 200 170 Z"
          fill="#faf4ea"
          opacity="0.95"
        />
        <path d="M200 172 Q 203 152 200 134" stroke="#faf4ea" strokeWidth="2.5" fill="none" />
      </g>
      {/* Beans */}
      {[
        [62, 120, -30, 1],
        [345, 95, 25, 0.8],
        [40, 280, 15, 0.9],
        [360, 300, -20, 1.1],
        [300, 50, 50, 0.7],
      ].map(([x, y, r, s], i) => (
        <g
          key={i}
          transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`}
          className="motion-safe:animate-float"
          style={{ animationDelay: `${-i * 0.9}s` }}
        >
          <ellipse rx="15" ry="21" fill="#3a1d0e" />
          <path d="M0 -17 Q 6 0 0 17" stroke="#1d0d05" strokeWidth="3" fill="none" />
        </g>
      ))}
    </svg>
  );
}
