import { FIGURE_ASPECT } from './figure-sizes';
import type { Block, Book, Page, PagePiece } from './types';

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

export function blockHeight(block: Block, m: PageMetrics): number {
  const gap = paraGap(m);
  switch (block.type) {
    case 'p':
      return textLines(block.text, charsPerLine(m)) * m.lineHeight + gap;
    case 'ol':
      return block.items.reduce((h, item) => h + textLines(item, charsPerLine(m) - 4) * m.lineHeight + gap * 0.5, gap);
    case 'figure':
      return Math.min(m.width, 560) * (FIGURE_ASPECT[block.figure] ?? 0.6) + gap * 2.5;
    case 'math':
      return m.fontSize * 5 + gap;
    case 'defs':
      return block.items.reduce((h, item) => h + textLines(item.def, charsPerLine(m) - 6) * m.lineHeight, gap * 2);
    case 'code':
      return block.text.split('\n').length * 19 + 28 + gap;
    case 'table':
      return (block.rows.length + 1) * 25 + 24 + gap;
    case 'refs': {
      const small = m.fontSize * 0.86;
      const lh = m.lineHeight * 0.86;
      return block.items.reduce((h, item) => h + textLines(item.text, charsPerLine(m, small) - 5) * lh + gap * 0.6, 0);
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
    let used = headingHeight(m);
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
      if (used + h <= budget) {
        pieces.push({ kind: 'block', chapter: ci, block, cont });
        used += h;
        continue;
      }
      if (block.type === 'figure') {
        const room = budget - used - paraGap(m) * 2.5;
        const full = h - paraGap(m) * 2.5;
        if (room >= full * 0.75) {
          pieces.push({ kind: 'block', chapter: ci, block, cont, fitH: Math.floor(room) });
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
      if (block.type === 'p') {
        const fit = Math.floor((budget - used - paraGap(m)) / m.lineHeight);
        if (fit >= 2) {
          const [head, tail] = splitParagraph(block.text, fit, charsPerLine(m));
          if (head && tail) {
            pieces.push({ kind: 'block', chapter: ci, block: { type: 'p', text: head }, cont });
            push();
            queue.unshift({ block: { type: 'p', text: tail }, cont: true });
            continue;
          }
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
