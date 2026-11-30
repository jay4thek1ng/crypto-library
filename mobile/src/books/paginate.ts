import { FIGURE_ASPECT } from './figure-sizes';
import type { Block, Book, ListBlock, ListItem, Page, PagePiece, Span } from './types';

export interface PageMetrics {
  /** Width of the text column in px. */
  width: number;
  /** Height available for content on one page in px. */
  height: number;
  fontSize: number;
  lineHeight: number;
}

/** Average glyph width of Literata as a share of the font size. Slightly generous so pages rarely overflow. */
const CHAR_W = 0.5;

export function charsPerLine(m: PageMetrics, fontSize = m.fontSize): number {
  return Math.max(12, Math.floor(m.width / (fontSize * CHAR_W)));
}

export function textLines(text: string, cpl: number): number {
  // Greedy word wrap, same as the renderer does.
  let lines = 1;
  let used = 0;
  for (const word of text.split(' ')) {
    const len = word.length;
    if (used === 0) used = len;
    else if (used + 1 + len <= cpl) used += 1 + len;
    else {
      lines += 1;
      used = len;
    }
  }
  return lines;
}

export const paraGap = (m: PageMetrics) => Math.round(m.fontSize * 0.85);
export const headingHeight = (m: PageMetrics) => Math.round(m.fontSize * 5.2);

function itemHeight(item: ListItem, m: PageMetrics, depth: number): number {
  const own = textLines(item.text, charsPerLine(m) - 4 - depth * 4) * m.lineHeight + paraGap(m) * 0.5;
  return own + (item.sub ? item.sub.items.reduce((h, s) => h + itemHeight(s, m, depth + 1), 0) : 0);
}

export const headingBlockHeight = (text: string, m: PageMetrics, level: number) => {
  const size = m.fontSize * (level <= 3 ? 1.18 : 1.05);
  // Semibold display type runs about 10% wider than body text.
  return textLines(text, charsPerLine(m, size * 1.1)) * Math.round(size * 1.35) + paraGap(m) * 1.7;
};

export function blockHeight(block: Block, m: PageMetrics): number {
  const gap = paraGap(m);
  switch (block.type) {
    case 'p':
      return textLines(block.text, charsPerLine(m)) * m.lineHeight + gap;
    case 'note':
      return textLines(block.text, charsPerLine(m, m.fontSize * 0.92) - 2) * m.lineHeight * 0.92 + gap;
    case 'h':
      return headingBlockHeight(block.text, m, block.level);
    case 'ol':
    case 'ul':
      return block.items.reduce((h, item) => h + itemHeight(item, m, 0), gap);
    case 'figure':
      return Math.min(m.width, 560) * (FIGURE_ASPECT[block.figure] ?? 0.6) + gap * 2.5;
    case 'math':
      return (1 + (block.more?.length ?? 0)) * m.fontSize * (block.more ? 3.4 : 4) + gap * 1.6;
    case 'fn':
      return textLines(block.text, charsPerLine(m, m.fontSize * 0.8) - 3) * m.lineHeight * 0.8 + gap * 0.8;
    case 'defs':
      return block.items.reduce((h, item) => h + textLines(item.def, charsPerLine(m) - 6) * m.lineHeight, gap * 2);
    case 'code':
      return block.text.split('\n').length * 19 + 28 + gap;
    case 'table': {
      if (!block.head) return (block.rows.length + 1) * 25 + 24 + gap;
      // Header tables use flexible columns (first one 1.7x wider); cells wrap, so count lines per row.
      const cols = block.head.length;
      const colW = (Math.min(m.width, 640) - 24) / (cols + 0.7);
      const lines = (row: string[]) => Math.max(...row.map((cell, j) => textLines(cell, Math.max(4, Math.floor((j === 0 ? colW * 1.7 : colW) / 6.6)))));
      return [block.head, ...block.rows].reduce((h, row) => h + Math.max(25, lines(row) * 16 + 8), 0) + gap + 6;
    }
    case 'refs': {
      const small = m.fontSize * 0.86;
      const lh = m.lineHeight * 0.86;
      const label = Math.max(5, ...block.items.map((r) => String(r.n).length + 3));
      return block.items.reduce((h, item) => h + textLines(item.text, charsPerLine(m, small) - label) * lh + gap * 0.6, 0);
    }
  }
}

/** Split a paragraph so the first part fits in `lines` lines. */
export function splitParagraph(text: string, lines: number, cpl: number): [string, string] {
  const words = text.split(' ');
  let line = 1;
  let used = 0;
  for (let i = 0; i < words.length; i++) {
    const len = words[i].length;
    if (used === 0) used = len;
    else if (used + 1 + len <= cpl) used += 1 + len;
    else {
      line += 1;
      used = len;
      if (line > lines) return [words.slice(0, i).join(' '), words.slice(i).join(' ')];
    }
  }
  return [text, ''];
}

/** Split rich spans at a character offset of their joined text (the space at the cut is dropped). */
export function splitSpans(spans: Span[], at: number): [Span[], Span[]] {
  const head: Span[] = [];
  const tail: Span[] = [];
  let pos = 0;
  for (const s of spans) {
    const end = pos + s.t.length;
    if (end <= at) head.push(s);
    else if (pos >= at) tail.push(s);
    else {
      head.push({ ...s, t: s.t.slice(0, at - pos) });
      tail.push({ ...s, t: s.t.slice(at - pos) });
    }
    pos = end;
  }
  if (tail.length) tail[0] = { ...tail[0], t: tail[0].t.replace(/^ /, '') };
  return [head.filter((s) => s.t), tail.filter((s) => s.t)];
}

function splitText(block: Extract<Block, { type: 'p' | 'note' }>, lines: number, cpl: number): [Block, Block] | null {
  const [a, b] = splitParagraph(block.text, lines, cpl);
  if (!a || !b) return null;
  if (!block.rich) return [{ ...block, text: a }, { ...block, text: b }];
  const [ra, rb] = splitSpans(block.rich, a.length);
  return [{ ...block, text: a, rich: ra }, { ...block, text: b, rich: rb }];
}

function splitList(block: ListBlock, room: number, m: PageMetrics): [ListBlock, ListBlock] | null {
  let used = paraGap(m);
  let n = 0;
  while (n < block.items.length && used + itemHeight(block.items[n], m, 0) <= room) used += itemHeight(block.items[n++], m, 0);
  if (n === 0 || n === block.items.length) return null;
  const start = block.start ?? 1;
  return [{ ...block, items: block.items.slice(0, n) }, { ...block, items: block.items.slice(n), start: start + n }];
}

/**
 * Lay a book out into pages: a cover, a title page, then each chapter starting on a new page.
 * Heights are estimated from the font metrics; the page view scrolls if an estimate runs short,
 * so no text is ever cut off.
 */
export function paginate(book: Book, m: PageMetrics): Page[] {
  const pages: Page[] = [{ kind: 'cover' }, { kind: 'title' }];
  const budget = m.height;
  book.chapters.forEach((chapter, ci) => {
    let pieces: PagePiece[] = [{ kind: 'heading', chapter: ci }];
    let used = headingHeight(m) + (chapter.title.length > 26 ? m.fontSize * 1.7 : 0);
    const push = () => {
      if (pieces.length) pages.push({ kind: 'content', chapter: ci, pieces });
      pieces = [];
      used = 0;
    };
    const queue: { block: Block; cont?: boolean }[] = chapter.blocks.map((block) => ({ block }));
    const deferred = new Set<Block>();
    while (queue.length) {
      const { block, cont } = queue.shift()!;
      const h = blockHeight(block, m);
      // Keep a sub-heading with at least three lines of what follows it.
      const keep = block.type === 'h' ? 3 * m.lineHeight : 0;
      if (used + h + keep <= budget) {
        pieces.push({ kind: 'block', chapter: ci, block, cont });
        used += h;
        continue;
      }
      if (block.type === 'figure') {
        const room = budget - used - paraGap(m) * 2.5;
        const full = h - paraGap(m) * 2.5;
        // A plate taller than a page is scaled to the page instead of overflowing it.
        const oversized = full > budget - paraGap(m) * 2.5;
        if (oversized && room < budget * 0.55) {
          push();
          queue.unshift({ block, cont });
          continue;
        }
        if (room >= full * 0.75 || oversized) {
          pieces.push({ kind: 'block', chapter: ci, block, cont, fitH: Math.floor(room * 0.95) });
          used = budget;
          continue;
        }
        // Let the next paragraph fill the rest of this page; the figure follows it, like a floated plate.
        const next = queue[0];
        if (!deferred.has(block) && next && next.block.type === 'p' && pieces.length > 0) {
          deferred.add(block);
          queue.splice(1, 0, { block, cont });
          continue;
        }
      }
      if (block.type === 'p' || block.type === 'note') {
        const lh = block.type === 'note' ? m.lineHeight * 0.92 : m.lineHeight;
        const cpl = block.type === 'note' ? charsPerLine(m, m.fontSize * 0.92) - 2 : charsPerLine(m);
        const fit = Math.floor((budget - used - paraGap(m)) / lh);
        const parts = fit >= 2 ? splitText(block, fit, cpl) : null;
        if (parts) {
          pieces.push({ kind: 'block', chapter: ci, block: parts[0], cont });
          push();
          queue.unshift({ block: parts[1], cont: true });
          continue;
        }
      }
      if (block.type === 'ol' || block.type === 'ul') {
        const parts = splitList(block, budget - used, m);
        if (parts) {
          pieces.push({ kind: 'block', chapter: ci, block: parts[0], cont });
          push();
          queue.unshift({ block: parts[1], cont: true });
          continue;
        }
      }
      if (pieces.length === 0 || (pieces.length === 1 && pieces[0].kind === 'heading' && h > budget)) {
        // Taller than a whole page (rare): give it its own page and let the page scroll.
        pieces.push({ kind: 'block', chapter: ci, block, cont });
        push();
        continue;
      }
      push();
      queue.unshift({ block, cont });
    }
    push();
  });
  return pages;
}

/** Index of the first page of each chapter. */
export function chapterStarts(pages: Page[]): number[] {
  const starts: number[] = [];
  pages.forEach((page, i) => {
    if (page.kind === 'content' && page.pieces[0]?.kind === 'heading') starts[page.chapter] = i;
  });
  return starts;
}

/** Rejoins every prose piece; used by tests to prove pagination never drops or alters text. */
export function proseOf(pages: Page[]): string[] {
  const out: string[] = [];
  for (const page of pages) {
    if (page.kind !== 'content') continue;
    for (const piece of page.pieces) {
      if (piece.kind !== 'block' || piece.block.type !== 'p') continue;
      if (piece.cont && out.length) out[out.length - 1] += ' ' + piece.block.text;
      else out.push(piece.block.text);
    }
  }
  return out;
}
