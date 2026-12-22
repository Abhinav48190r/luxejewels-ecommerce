// One description per product or set. The one-line summary shown under the name, in search
// results and in link previews is taken from it, so there is nothing else to fill in.

export const SUMMARY_MAX = 160;

/** The first sentence of a description, cut at a word to at most `max` characters. */
export function summaryOf(text: unknown, max: number = SUMMARY_MAX): string | null {
  const s = String(text ?? "").replace(/\s+/g, " ").trim();
  if (!s) return null;
  const first = /^.+?[.!?](?=\s|$)/.exec(s)?.[0] ?? s;
  if (first.length <= max) return first;
  const cut = first.slice(0, max - 1).replace(/\s+\S*$/, "").replace(/[\s,;:–-]+$/, "");
  return `${cut}…`;
}
