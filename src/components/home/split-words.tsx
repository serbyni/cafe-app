/**
 * Headline whose words rise one after another (transform only: the text is in the page from the
 * first paint, for search engines and the largest-paint metric). Waits for the intro curtain.
 */
export function SplitWords({ text, start = 0 }: { text: string; start?: number }) {
  const words = text.split(/\s+/).filter(Boolean);
  return (
    <>
      {words.map((w, i) => (
        // The space sits between the clipping boxes: inside one, the browser would drop it.
        <span key={i}>
          <span className="-mb-xs inline-block overflow-hidden pb-xs align-bottom">
            <span
              className="inline-block motion-safe:animate-word"
              style={{ animationDelay: `calc(var(--intro-wait) + ${start + i * 70}ms)` }}
            >
              {w}
            </span>
          </span>
          {i < words.length - 1 ? " " : null}
        </span>
      ))}
    </>
  );
}
