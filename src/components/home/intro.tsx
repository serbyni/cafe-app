import type { CafePalette } from "@/lib/cafes/theme";

/*
 * Cinematic intro of the café home (about 1.2 s, CSS only): the café's initial draws itself, the
 * name rises letter by letter, then the layer lifts like a curtain onto the hero. It plays on the
 * first visit in this tab only, when motion is allowed and JavaScript runs (the inline script
 * below sets html[data-intro="play"] before the layer paints); otherwise the layer never shows.
 */

/** Runs while the HTML is parsed, before the intro layer paints. */
const PLAY = `(function(){try{var d=document.documentElement,k="serbi:intro";if(sessionStorage.getItem(k)||matchMedia("(prefers-reduced-motion: reduce)").matches)return;sessionStorage.setItem(k,"1");d.setAttribute("data-intro","play");setTimeout(function(){d.removeAttribute("data-intro")},2200)}catch(e){}})();`;

export function Intro({ name, c }: { name: string; c: CafePalette }) {
  const initial = name.trim().charAt(0).toUpperCase();
  const letters = Array.from(name.trim());
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: PLAY }} />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-50 intro-layer flex-col items-center justify-center gap-lg"
        style={{ backgroundColor: c.primary, color: c.onPrimary }}
      >
        <svg viewBox="0 0 100 100" className="h-28 w-28">
          <circle
            cx="50"
            cy="50"
            r="44"
            pathLength={1}
            fill="none"
            stroke="currentColor"
            strokeWidth="3"
            className="intro-stroke"
          />
          <text
            x="50"
            y="50"
            dy="0.35em"
            textAnchor="middle"
            fontSize="46"
            fontWeight="800"
            fill="currentColor"
            className="intro-letter"
            style={{ animationDelay: "250ms" }}
          >
            {initial}
          </text>
        </svg>
        <p className="overflow-hidden text-center text-display-lg">
          {letters.map((ch, i) => (
            <span key={i} className="intro-letter" style={{ animationDelay: `${300 + i * 35}ms` }}>
              {ch === " " ? "\u00a0" : ch}
            </span>
          ))}
        </p>
      </div>
    </>
  );
}
