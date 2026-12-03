/**
 * Headline words, one in the café's accent colour (Kiln-style). The owner can choose the word by
 * writing it between stars ("Slow coffee for *fast* mornings"); otherwise the last word. With
 * `rise`, words rise one after another (transform only: the text is there from the first paint).
 */

/** Words of a title and which are accented (stars removed). */
export function accentWords(text: string): { word: string; accent: boolean }[] {
  const raw = text.split(/\s+/).filter(Boolean);
  const marked = raw.some((w) => /^\*.+\*[.,!?:;…]*$/.test(w));
  return raw.map((w, i) => {
    const m = /^\*(.+)\*([.,!?:;…]*)$/.exec(w);
    if (m) return { word: m[1] + m[2], accent: true };
    return {
      word: w.replace(/\*/g, ""),
      accent: !marked && i === raw.length - 1 && raw.length > 1,
    };
  });
}

export function AccentWords({
  text,
  accent,
  rise = false,
  start = 0,
}: {
  text: string;
  /** Colour of the accented word. */
  accent: string;
  rise?: boolean;
  start?: number;
}) {
  const words = accentWords(text);
  return (
    <>
      {words.map((w, i) => (
        // The space sits between the clipping boxes: inside one, the browser would drop it.
        <span key={i}>
          <span className={rise ? "-mb-xs inline-block overflow-hidden pb-xs align-bottom" : ""}>
            <span
              className={rise ? "inline-block motion-safe:animate-word" : ""}
              style={{
                ...(w.accent ? { color: accent } : {}),
                ...(rise
                  ? { animationDelay: `calc(var(--intro-wait) + ${start + i * 70}ms)` }
                  : {}),
              }}
            >
              {w.word}
            </span>
          </span>
          {i < words.length - 1 ? " " : null}
        </span>
      ))}
    </>
  );
}

/** An eyebrow is hidden when the owner's title already says the same. */
export const sameText = (a: string, b: string) =>
  a.trim().toLocaleLowerCase() === b.trim().toLocaleLowerCase();
