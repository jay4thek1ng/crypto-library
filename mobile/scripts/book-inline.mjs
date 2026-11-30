// Shared helpers for turning source text into the reader's rich spans.

/** Collapse whitespace across span boundaries, drop empty spans, trim the ends. */
export function normalizeSpans(spans) {
  const out = [];
  let prevSpace = true;
  for (const s of spans) {
    let t = s.t.replace(/\s+/g, ' ');
    if (prevSpace) t = t.replace(/^ /, '');
    if (!t) continue;
    prevSpace = t.endsWith(' ');
    const last = out[out.length - 1];
    const same = last && ['b', 'i', 'code', 'sup', 'sub', 'href', 'math', 'fnref'].every((k) => last[k] === s[k]);
    if (same) last.t += t;
    else out.push({ ...s, t });
  }
  if (out.length) out[out.length - 1].t = out[out.length - 1].t.replace(/ $/, '');
  return out.filter((s) => s.t);
}

export const plain = (spans) => spans.map((s) => s.t).join('');

/** Spans carry no styling at all: store plain text only. */
export function richOrNull(spans) {
  return spans.some((s) => s.b || s.i || s.code || s.sup || s.sub || s.href) ? spans : undefined;
}
