import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { BOOKS } from '../src/books';
import { paginate, proseOf } from '../src/books/paginate';
import type { Block, Book, ListItem } from '../src/books/types';
import { markdownText } from './md-text';

/** Books built from a published Markdown source (books-src/<id>.source.md). Ethereum has its own, longer test. */
const IDS = ['eip-4844'];
const root = join(__dirname, '..');

function texts(block: Block): string[] {
  if (block.type === 'p' || block.type === 'note') return [block.text];
  if (block.type === 'ol' || block.type === 'ul') {
    const walk = (items: ListItem[]): string[] => items.flatMap((i) => [i.text, ...(i.sub ? walk(i.sub.items) : [])]);
    return walk(block.items);
  }
  if (block.type === 'table') return [...(block.head ?? []), ...block.rows.flat()].filter(Boolean);
  return [];
}

describe.each(IDS)('%s illustrated edition', (id) => {
  const book = BOOKS[id] as Book;
  const source = readFileSync(join(root, 'books-src', `${id}.source.md`), 'utf8');

  it('matches a fresh build from the pinned source and spec', () => {
    const script = `import('./scripts/build-book-md.mjs').then(async (m) => { const fs = await import('node:fs'); const spec = JSON.parse(fs.readFileSync('books-src/${id}.spec.json','utf8')); const src = fs.readFileSync('books-src/${id}.source.md','utf8'); process.stdout.write(JSON.stringify(m.buildMdBook(spec, src))); })`;
    expect(JSON.parse(execFileSync('node', ['-e', script], { cwd: root, encoding: 'utf8' }))).toEqual(book);
  });

  it('keeps every sentence of prose, lists and tables word for word', () => {
    const src = markdownText(source);
    let checked = 0;
    for (const block of book.chapters.flatMap((c) => c.blocks)) {
      for (const t of texts(block)) {
        for (const sentence of t.split(/(?<=[.;:?!])\s/)) {
          expect(src).toContain(sentence);
          checked++;
        }
      }
    }
    expect(checked).toBeGreaterThan(100);
  });

  it('keeps every code sample exactly', () => {
    const codes = book.chapters.flatMap((c) => c.blocks).filter((b): b is Extract<Block, { type: 'code' }> => b.type === 'code');
    expect(codes.length).toBe((source.match(/^```/gm) ?? []).length / 2);
    for (const c of codes) expect(source).toContain(c.text);
  });

  it.each([
    { width: 340, height: 560, fontSize: 17, lineHeight: 28 },
    { width: 640, height: 820, fontSize: 19, lineHeight: 31 },
  ])('paginates without dropping or changing a paragraph (%o)', (m) => {
    const original = book.chapters.flatMap((c) => c.blocks).filter((b) => b.type === 'p').map((b) => (b as { text: string }).text);
    expect(proseOf(paginate(book, m))).toEqual(original);
  });
});
