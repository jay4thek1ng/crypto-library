#!/usr/bin/env node
// Converts a white paper into structured book JSON for the in-app reader.
//
// Pipeline (same for every paper):
//   1. pdftotext -layout paper.pdf books-src/<id>.layout.txt
//   2. Write books-src/<id>.spec.json: metadata plus line ranges (1-indexed) that are
//      figures, equations, lists, code, tables or references. Everything else is prose
//      and is copied word for word from the PDF text.
//   3. node scripts/build-book.mjs <id>   ->  src/data/books/<id>.json
//
// Prose rules: a numbered heading at column 0 ("3.  Timestamp Server") starts a chapter,
// an indented line or a blank line starts a paragraph, page-number lines are dropped,
// and a line ending in "-" joins the next line with no space (the papers use real hyphens).
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

export function joinLines(lines) {
  let out = '';
  for (const raw of lines) {
    const line = raw.trim();
    if (!line) continue;
    if (!out) out = line;
    else if (out.endsWith('-')) out += line;
    else out += ' ' + line;
  }
  return out.replace(/\s+/g, ' ');
}

function parseList(lines) {
  const items = [];
  for (const raw of lines) {
    const m = raw.match(/^\s*\d+\)\s+(.*)$/);
    if (m) items.push([m[1]]);
    else if (raw.trim() && items.length) items[items.length - 1].push(raw);
  }
  return items.map((parts) => ({ text: joinLines(parts) }));
}

function parseRefs(lines) {
  const items = [];
  for (const raw of lines) {
    const m = raw.match(/^\s*\[(\d+)\]\s+(.*)$/);
    if (m) items.push({ n: Number(m[1]), parts: [m[2]] });
    else if (raw.trim() && items.length) items[items.length - 1].parts.push(raw);
  }
  return items.map(({ n, parts }) => ({ n, text: joinLines(parts) }));
}

function dedent(lines) {
  const body = lines.filter((l) => l.trim());
  const min = Math.min(...body.map((l) => l.match(/^ */)[0].length));
  const out = lines.map((l) => l.slice(min).replace(/\s+$/, ''));
  while (out.length && !out[out.length - 1]) out.pop();
  while (out.length && !out[0]) out.shift();
  return out;
}

export function buildBook(spec, layoutText) {
  const lines = layoutText.replace(/\f/g, '').split('\n');
  const rangeAt = new Map();
  for (const r of spec.ranges) rangeAt.set(r.from, r);

  const chapters = [];
  const abstractText = joinLines(lines.slice(spec.abstract[0] - 1, spec.abstract[1])).replace(/^Abstract\.\s*/, '');
  chapters.push({ id: 'abstract', number: null, title: 'Abstract', blocks: [{ type: 'p', text: abstractText }] });

  let chapter = null;
  let para = [];
  const flush = () => {
    if (para.length && chapter) chapter.blocks.push({ type: 'p', text: joinLines(para) });
    para = [];
  };

  for (let i = 1; i <= lines.length; i++) {
    const range = rangeAt.get(i);
    if (range) {
      flush();
      const slice = lines.slice(range.from - 1, range.to);
      if (!range.drop && !chapter) throw new Error(`Range at line ${i} is outside a chapter`);
      if (range.block) chapter.blocks.push(range.block);
      else if (range.list) chapter.blocks.push({ type: range.list, items: parseList(slice) });
      else if (range.code) chapter.blocks.push({ type: 'code', lang: range.code, text: dedent(slice).join('\n') });
      else if (range.table) {
        const rows = dedent(slice).filter(Boolean).map((l) => l.trim().split(/\s{2,}/));
        chapter.blocks.push({ type: 'table', title: rows[0].join(' '), rows: rows.slice(1) });
      } else if (range.refs) chapter.blocks.push({ type: 'refs', items: parseRefs(slice) });
      i = range.to;
      continue;
    }
    const line = lines[i - 1];
    if (/^\s*\d+\s*$/.test(line)) { flush(); continue; } // page number
    const heading = line.match(/^(\d+)\.\s+(\S.*)$/) || (line.trim() === 'References' ? [line, null, 'References'] : null);
    if (heading) {
      flush();
      const number = heading[1] ? Number(heading[1]) : null;
      chapter = { id: number ? `s${number}` : heading[2].toLowerCase(), number, title: heading[2].trim(), blocks: [] };
      chapters.push(chapter);
      continue;
    }
    if (!line.trim()) { flush(); continue; }
    if (/^\s{3,}\S/.test(line) && para.length) flush();
    para.push(line);
  }
  flush();
  for (const c of chapters) if (!c.blocks.length) throw new Error(`Empty chapter ${c.title}`);

  return {
    id: spec.id,
    title: spec.title,
    author: spec.author,
    titleLines: spec.titleLines ?? [],
    year: spec.year ?? null,
    source: spec.source,
    license: spec.license,
    chapters,
  };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const ids = process.argv.slice(2);
  if (!ids.length) { console.error('usage: build-book.mjs <id> [...]'); process.exit(1); }
  for (const id of ids) {
    const spec = JSON.parse(readFileSync(join(root, 'books-src', `${id}.spec.json`), 'utf8'));
    const text = readFileSync(join(root, 'books-src', `${id}.layout.txt`), 'utf8');
    const book = buildBook(spec, text);
    writeFileSync(join(root, 'src/data/books', `${id}.json`), JSON.stringify(book, null, 2) + '\n');
    const words = book.chapters.flatMap((c) => c.blocks).filter((b) => b.type === 'p').reduce((n, b) => n + b.text.split(' ').length, 0);
    console.log(`${id}: ${book.chapters.length} chapters, ${words} prose words`);
  }
}
