import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import bitcoin from '../src/data/books/bitcoin.json';
import { FIGURE_ASPECT } from '../src/books/figure-sizes';
import { chapterStarts, paginate, proseOf, splitParagraph, textLines } from '../src/books/paginate';
import type { Book } from '../src/books/types';
import { spineSize } from '../src/components/shelf/spine-layout';

const book = bitcoin as Book;
const root = join(__dirname, '..');

describe('Bitcoin illustrated edition', () => {
  it('matches a fresh build from the PDF text and spec', () => {
    const script = "import('./scripts/build-book.mjs').then(async (m) => { const fs = await import('node:fs'); const spec = JSON.parse(fs.readFileSync('books-src/bitcoin.spec.json','utf8')); const txt = fs.readFileSync('books-src/bitcoin.layout.txt','utf8'); process.stdout.write(JSON.stringify(m.buildBook(spec, txt))); })";
    const out = execFileSync('node', ['-e', script], { cwd: root, encoding: 'utf8' });
    expect(JSON.parse(out)).toEqual(book);
  });

  it('has every section of the paper in order', () => {
    expect(book.chapters.map((c) => c.title)).toEqual([
      'Abstract', 'Introduction', 'Transactions', 'Timestamp Server', 'Proof-of-Work', 'Network', 'Incentive',
      'Reclaiming Disk Space', 'Simplified Payment Verification', 'Combining and Splitting Value', 'Privacy',
      'Calculations', 'Conclusion', 'References',
    ]);
  });

  it('keeps prose word for word from the PDF text', () => {
    const layout = readFileSync(join(root, 'books-src/bitcoin.layout.txt'), 'utf8');
    const flat = layout.replace(/-\n\s*/g, '-').replace(/\s+/g, ' ');
    for (const chapter of book.chapters) {
      for (const block of chapter.blocks) {
        if (block.type !== 'p') continue;
        for (const sentence of block.text.split(/(?<=\.)\s/)) expect(flat).toContain(sentence);
      }
    }
  });

  it('uses a known figure for every diagram and no figure labels leak into prose', () => {
    const blocks = book.chapters.flatMap((c) => c.blocks);
    const figures = blocks.filter((b) => b.type === 'figure');
    expect(figures).toHaveLength(7);
    for (const f of figures) expect(FIGURE_ASPECT[(f as { figure: string }).figure]).toBeGreaterThan(0);
    const prose = blocks.filter((b) => b.type === 'p').map((b) => (b as { text: string }).text).join(' ');
    expect(prose).not.toMatch(/Owner \d's|Prev Hash|Hash01|Merkle Root/);
  });
});

describe('pagination', () => {
  const sizes = [
    { width: 340, height: 560, fontSize: 17, lineHeight: 28 },
    { width: 300, height: 420, fontSize: 21, lineHeight: 34 },
    { width: 640, height: 820, fontSize: 19, lineHeight: 31 },
  ];
  it.each(sizes)('never drops or changes a paragraph (%o)', (m) => {
    const pages = paginate(book, m);
    const original = book.chapters.flatMap((c) => c.blocks).filter((b) => b.type === 'p').map((b) => (b as { text: string }).text);
    expect(proseOf(pages)).toEqual(original);
    expect(pages[0].kind).toBe('cover');
    expect(pages[1].kind).toBe('title');
    const starts = chapterStarts(pages);
    expect(starts).toHaveLength(book.chapters.length);
    expect([...starts].sort((a, b) => a - b)).toEqual(starts);
  });

  it('splits a paragraph at a word boundary', () => {
    const text = 'one two three four five six seven eight nine ten';
    const [a, b] = splitParagraph(text, 2, 10);
    expect(`${a} ${b}`).toBe(text);
    expect(textLines(a, 10)).toBeLessThanOrEqual(2);
  });
});

describe('spines', () => {
  it('stay within the shelf height and a readable width', () => {
    const item = { id: 'bitcoin', pages: 9 } as never;
    const s = spineSize(item, 172);
    expect(s.height).toBeLessThanOrEqual(172);
    expect(s.height).toBeGreaterThan(140);
    expect(s.width).toBeGreaterThanOrEqual(30);
    expect(spineSize(item, 172)).toEqual(s);
  });
});
