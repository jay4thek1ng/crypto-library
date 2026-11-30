import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { BOOKS } from '../src/books';
import { FIGURE_ASPECT } from '../src/books/figure-sizes';
import { paginate, proseOf } from '../src/books/paginate';
import type { Block, Book, ListItem, Span } from '../src/books/types';

/** Books transcribed from a PDF into Markdown + TeX (spec.check.pdfText). */
const IDS = ['uniswap-v2'];
const root = join(__dirname, '..');

interface Spec { check: { pdfText: string; footnoteLines?: [number, number][] }; figures: Record<string, { figure: string }> }
const specOf = (id: string): Spec => JSON.parse(readFileSync(join(root, 'books-src', `${id}.spec.json`), 'utf8'));

/** Letters and digits only: pdftotext's spacing, hyphenation and quote styles do not matter, the words do. */
const alnum = (s: string) => s.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');

/** Prose runs of a block, split wherever a formula or footnote marker sits (PDF text of math is not comparable). */
function runs(text: string, rich?: Span[]): string[] {
  if (!rich) return [text];
  const out: string[] = [''];
  for (const s of rich) {
    if (s.math || s.fnref) out.push('');
    else out[out.length - 1] += s.t;
  }
  return out;
}

function blockRuns(b: Block): { runs: string[]; footnote: boolean }[] {
  if (b.type === 'p' || b.type === 'note' || b.type === 'fn') return [{ runs: runs(b.text, b.rich), footnote: b.type === 'fn' }];
  if (b.type === 'ol' || b.type === 'ul') {
    const walk = (items: ListItem[]): { runs: string[]; footnote: boolean }[] => items.flatMap((i) => [{ runs: runs(i.text, i.rich), footnote: false }, ...(i.sub ? walk(i.sub.items) : [])]);
    return walk(b.items);
  }
  if (b.type === 'refs') return b.items.map((r) => ({ runs: [`[${r.n}] ${r.text}`], footnote: false }));
  return [];
}

describe.each(IDS)('%s illustrated edition', (id) => {
  const book = BOOKS[id] as Book;
  const spec = specOf(id);

  it('matches a fresh build from its source and spec', () => {
    const script = `import('./scripts/build-book-md.mjs').then(async (m) => { const fs = await import('node:fs'); const spec = JSON.parse(fs.readFileSync('books-src/${id}.spec.json','utf8')); const src = fs.readFileSync('books-src/${id}.source.md','utf8'); process.stdout.write(JSON.stringify(m.buildMdBook(spec, src))); })`;
    const out = execFileSync('node', ['-e', script], { cwd: root, encoding: 'utf8' });
    expect(JSON.parse(out)).toEqual(book);
  });

  it('keeps every word of prose, footnotes and references (body text in the PDF\'s order)', () => {
    const lines = readFileSync(join(root, spec.check.pdfText), 'utf8').split('\n');
    const inFootnote = (n: number) => (spec.check.footnoteLines ?? []).some(([a, b]) => n >= a && n <= b);
    // Lines holding only digits and brackets are page numbers, equation numbers or displaced sub/superscripts.
    const stray = (line: string) => /^[\d\s,()]*$/.test(line);
    const keep = (want: boolean) => lines.filter((l, i) => inFootnote(i + 1) === want && !stray(l)).join(' ');
    // Body text without footnotes (they sit at the foot of each page and interrupt paragraphs), and the footnotes alone.
    const body = alnum(keep(false));
    const notes = alnum(keep(true));
    let checkedWords = 0;
    let pos = 0;
    for (const chapter of book.chapters) {
      for (const block of chapter.blocks) {
        for (const unit of blockRuns(block)) {
          const hay = unit.footnote ? notes : body;
          let at = unit.footnote ? 0 : pos;
          for (const run of unit.runs) {
            const needle = alnum(run);
            if (!needle) continue;
            const found = hay.indexOf(needle, at);
            if (found < 0) throw new Error(`Not found in PDF text (in order): "${run}"`);
            // pdftotext scrambles the order of lines around formulas in footnotes, so footnote runs are only
            // required to exist; body text must also appear in order.
            at = unit.footnote ? 0 : found + needle.length;
            checkedWords += run.split(/\s+/).filter(Boolean).length;
          }
          if (!unit.footnote) pos = at;
        }
      }
    }
    expect(checkedWords).toBeGreaterThan(1000);
  });

  it('has a drawing for every mapped figure', () => {
    const figs = book.chapters.flatMap((c) => c.blocks).filter((b): b is Extract<Block, { type: 'figure' }> => b.type === 'figure');
    expect(figs.map((f) => f.figure).sort()).toEqual(Object.values(spec.figures).map((f) => f.figure).sort());
    for (const f of figs) expect(FIGURE_ASPECT[f.figure]).toBeGreaterThan(0);
  });

  it.each([
    { width: 340, height: 560, fontSize: 17, lineHeight: 28 },
    { width: 640, height: 820, fontSize: 19, lineHeight: 31 },
  ])('paginates without dropping or changing a paragraph (%o)', (m) => {
    const original = book.chapters.flatMap((c) => c.blocks).filter((b) => b.type === 'p').map((b) => (b as { text: string }).text);
    expect(proseOf(paginate(book, m))).toEqual(original);
  });
});

describe('Uniswap v2 equations', () => {
  const eqs = (BOOKS['uniswap-v2'] as Book).chapters.flatMap((c) => c.blocks).filter((b): b is Extract<Block, { type: 'math' }> => b.type === 'math');
  it('keeps all 14 numbered equations in order', () => {
    expect(eqs.map((e) => e.tag)).toEqual(Array.from({ length: 14 }, (_, i) => String(i + 1)));
  });
  it('sets the fee formula (7) as a fraction of square roots', () => {
    const seven = eqs[6].eq;
    const frac = seven.find((n) => n.t === 'frac');
    expect(frac && frac.t === 'frac' && frac.n.filter((n) => n.t === 'sqrt')).toHaveLength(2);
  });
});
