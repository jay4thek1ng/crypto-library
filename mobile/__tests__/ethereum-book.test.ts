import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import eth from '../src/data/books/ethereum-white.json';
import { FIGURE_ASPECT } from '../src/books/figure-sizes';
import { paginate, proseOf } from '../src/books/paginate';
import type { Block, Book, ListItem } from '../src/books/types';

const book = eth as Book;
const root = join(__dirname, '..');

/** Independent plain-text version of the Markdown source: no formatting marks, links as their text. */
function sourceText(): string {
  const md = readFileSync(join(root, 'books-src/ethereum-white.source.md'), 'utf8').replace(/^---\n[\s\S]*?\n---\n/, '');
  return md
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/^\s*(?:[-*]|\d+\.)\s+/gm, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/<\/?[a-z][^>]*>/gi, '')
    .replace(/\{#[^}]+\}/g, '')
    .replace(/\*\*/g, '')
    .replace(/`/g, '')
    .replace(/(^|[\s("])_(?=\S)/g, '$1')
    .replace(/(\S)_(?=$|[\s.,;:)"])/gm, '$1')
    .replace(/^#+\s+/gm, ' ')
    .replace(/&quot;/g, '"')
    .replace(/\\([*_\\[\]()#+\-.!`])/g, '$1')
    .replace(/\s+/g, ' ');
}

function texts(block: Block): string[] {
  if (block.type === 'p' || block.type === 'note') return [block.text];
  if (block.type === 'ol' || block.type === 'ul') {
    const walk = (items: ListItem[]): string[] => items.flatMap((i) => [i.text, ...(i.sub ? walk(i.sub.items) : [])]);
    return walk(block.items);
  }
  return [];
}

describe('Ethereum illustrated edition', () => {
  it('matches a fresh build from the pinned Markdown source and spec', () => {
    const script = "import('./scripts/build-book-md.mjs').then(async (m) => { const fs = await import('node:fs'); const spec = JSON.parse(fs.readFileSync('books-src/ethereum-white.spec.json','utf8')); const src = fs.readFileSync('books-src/ethereum-white.source.md','utf8'); process.stdout.write(JSON.stringify(m.buildMdBook(spec, src))); })";
    const out = execFileSync('node', ['-e', script], { cwd: root, encoding: 'utf8' });
    expect(JSON.parse(out)).toEqual(book);
  });

  it('has the paper\'s chapters in order', () => {
    expect(book.chapters.map((c) => c.title)).toEqual([
      'A Next-Generation Smart Contract and Decentralized Application Platform',
      'Introduction to Bitcoin and Existing Concepts',
      'Ethereum',
      'Applications',
      'Miscellanea And Concerns',
      'Conclusion',
      'Notes and Further Reading',
    ]);
  });

  it('keeps every sentence of prose and list text word for word', () => {
    const src = sourceText();
    let checked = 0;
    for (const chapter of book.chapters) {
      for (const block of chapter.blocks) {
        for (const t of texts(block)) {
          for (const sentence of t.split(/(?<=[.;:?!])\s/)) {
            expect(src).toContain(sentence);
            checked++;
          }
        }
      }
    }
    expect(checked).toBeGreaterThan(400);
  });

  it('keeps the code samples and the issuance table exactly', () => {
    const md = readFileSync(join(root, 'books-src/ethereum-white.source.md'), 'utf8');
    const blocks = book.chapters.flatMap((c) => c.blocks);
    const codes = blocks.filter((b): b is Extract<Block, { type: 'code' }> => b.type === 'code');
    expect(codes).toHaveLength(8);
    for (const c of codes) expect(md).toContain(c.text);
    const table = blocks.find((b): b is Extract<Block, { type: 'table' }> => b.type === 'table');
    expect(table?.head).toEqual(['Group', 'At launch', 'After 1 year', 'After 5 years']);
    expect(table?.rows[0]).toEqual(['Currency units', '1.198X', '1.458X', '2.498X']);
  });

  it('redraws all six diagrams', () => {
    const figs = book.chapters.flatMap((c) => c.blocks).filter((b): b is Extract<Block, { type: 'figure' }> => b.type === 'figure');
    expect(figs.map((f) => f.source)).toEqual([
      'ethereum-state-transition.png', 'ethereum-blocks.png', 'spv-bitcoin.png', 'ether-state-transition.png', 'ethereum-apply-block-diagram.png', 'ethereum-inflation.png',
    ]);
    for (const f of figs) expect(FIGURE_ASPECT[f.figure]).toBeGreaterThan(0);
  });

  it.each([
    { width: 340, height: 560, fontSize: 17, lineHeight: 28 },
    { width: 640, height: 820, fontSize: 19, lineHeight: 31 },
  ])('paginates without dropping or changing a paragraph (%o)', (m) => {
    const pages = paginate(book, m);
    const original = book.chapters.flatMap((c) => c.blocks).filter((b) => b.type === 'p').map((b) => (b as { text: string }).text);
    expect(proseOf(pages)).toEqual(original);
  });
});
