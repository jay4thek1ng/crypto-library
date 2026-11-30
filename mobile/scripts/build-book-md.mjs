#!/usr/bin/env node
// Converts a white paper published as Markdown (or MDX) into structured book JSON.
//
//   1. Save the source file, pinned to a commit, as books-src/<id>.source.md
//   2. Write books-src/<id>.spec.json: metadata, license notice, and which images map to
//      which redrawn figure.
//   3. node scripts/build-book-md.mjs <id>   ->  src/data/books/<id>.json
//
// "## " starts a chapter, "###"/"####" become sub-headings. Paragraph text, lists, tables
// and code are copied exactly; inline emphasis, code, links and <sup> are kept as spans.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { marked } from 'marked';
import { normalizeSpans, plain, richOrNull } from './book-inline.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

const decode = (s) => s.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');

function inline(tokens, style = {}, state = { sup: false }) {
  const out = [];
  for (const tok of tokens ?? []) {
    switch (tok.type) {
      case 'text':
      case 'escape':
        if (tok.tokens && tok.tokens.length) out.push(...inline(tok.tokens, style, state));
        else out.push({ t: decode(tok.text), ...style, ...(state.sup ? { sup: 1 } : {}) });
        break;
      case 'strong': out.push(...inline(tok.tokens, { ...style, b: 1 }, state)); break;
      case 'em': out.push(...inline(tok.tokens, { ...style, i: 1 }, state)); break;
      case 'codespan': out.push({ t: decode(tok.text), ...style, code: 1, ...(state.sup ? { sup: 1 } : {}) }); break;
      case 'link': {
        const href = /^https?:\/\//.test(tok.href) ? tok.href : tok.href.startsWith('/') ? `https://ethereum.org${tok.href}` : undefined;
        out.push(...inline(tok.tokens, href ? { ...style, href } : style, state));
        break;
      }
      case 'html':
        if (/^<sup>$/i.test(tok.raw.trim())) state.sup = true;
        else if (/^<\/sup>$/i.test(tok.raw.trim())) state.sup = false;
        else throw new Error(`Unhandled inline html: ${tok.raw}`);
        break;
      case 'br': out.push({ t: ' ', ...style }); break;
      default:
        throw new Error(`Unhandled inline token ${tok.type}: ${tok.raw}`);
    }
  }
  return out;
}

function para(spans) {
  const s = normalizeSpans(spans);
  const rich = richOrNull(s);
  return rich ? { text: plain(s), rich } : { text: plain(s) };
}

function list(tok) {
  return {
    type: tok.ordered ? 'ol' : 'ul',
    items: tok.items.map((item) => {
      const spans = [];
      let sub;
      for (const t of item.tokens) {
        if (t.type === 'list') sub = list(t);
        else if (t.type === 'text' || t.type === 'paragraph') spans.push(...inline(t.tokens ?? [{ type: 'text', text: t.text }]), { t: ' ' });
        else if (t.type !== 'space') throw new Error(`Unhandled list child ${t.type}`);
      }
      return sub ? { ...para(spans), sub } : para(spans);
    }),
  };
}

/** Tiny parser for the one HTML list in the source (<ol>/<ul>/<li>/<code>). */
function htmlList(raw) {
  const tokens = raw.match(/<\/?(?:ol|ul|li|code)>|[^<]+/g);
  let i = 0;
  function parseList() {
    const type = tokens[i] === '<ol>' ? 'ol' : 'ul';
    i++;
    const items = [];
    while (i < tokens.length && tokens[i] !== `</${type}>`) {
      if (tokens[i] === '<li>') { i++; items.push(parseItem()); } else i++;
    }
    i++;
    return { type, items };
  }
  function parseItem() {
    const spans = [];
    let sub;
    let code = false;
    while (i < tokens.length && tokens[i] !== '</li>') {
      const t = tokens[i];
      if (t === '<ol>' || t === '<ul>') { sub = parseList(); continue; }
      if (t === '<code>') code = true;
      else if (t === '</code>') code = false;
      else spans.push(code ? { t: decode(t), code: 1 } : { t: decode(t) });
      i++;
    }
    i++;
    return sub ? { ...para(spans), sub } : para(spans);
  }
  return parseList();
}

export function buildMdBook(spec, source) {
  const body = source.replace(/^---\n[\s\S]*?\n---\n/, '');
  const tokens = marked.lexer(body);
  const chapters = [];
  let chapter = null;
  let pending = [];
  const add = (block) => {
    if (chapter) chapter.blocks.push(block);
    else pending.push(block);
  };
  const heading = (t) => t.replace(/\s*\{#[^}]+\}\s*$/, '').trim();

  for (const tok of tokens) {
    switch (tok.type) {
      case 'space':
        break;
      case 'heading': {
        const text = heading(tok.text);
        if (tok.depth === 2) {
          chapter = { id: tok.text.match(/\{#([^}]+)\}/)?.[1] ?? text.toLowerCase(), number: chapters.length + 1, title: text, blocks: [...pending] };
          pending = [];
          chapters.push(chapter);
        } else add({ type: 'h', level: tok.depth, text });
        break;
      }
      case 'paragraph': {
        const only = tok.tokens.filter((t) => !(t.type === 'text' && !t.text.trim()));
        if (only.length === 1 && only[0].type === 'image') {
          const file = only[0].href.replace(/^\.\//, '');
          const fig = spec.figures[file];
          if (!fig) throw new Error(`No figure mapped for ${file}`);
          add({ type: 'figure', figure: fig.figure, alt: fig.alt, source: file });
          break;
        }
        const p = para(inline(tok.tokens));
        // A paragraph that is entirely italic is an editor's note from the publisher.
        const allItalic = p.rich && p.rich.every((s) => s.i);
        add(allItalic ? { type: 'note', ...p } : { type: 'p', ...p });
        break;
      }
      case 'list':
        add(list(tok));
        break;
      case 'code':
        add({ type: 'code', lang: tok.lang || '', text: tok.text });
        break;
      case 'table':
        add({
          type: 'table',
          title: '',
          head: tok.header.map((c) => decode(c.text)),
          rows: tok.rows.map((r) => r.map((c) => decode(c.text))),
        });
        break;
      case 'html': {
        const raw = tok.raw.trim();
        if (spec.dropHtml?.includes(raw)) break;
        if (/^<ol>/.test(raw)) { add(htmlList(raw)); break; }
        throw new Error(`Unhandled html block: ${raw.slice(0, 80)}`);
      }
      default:
        throw new Error(`Unhandled block token ${tok.type}`);
    }
  }
  if (pending.length) throw new Error('Content after the last heading was not placed');
  for (const c of chapters) if (!c.blocks.length) throw new Error(`Empty chapter ${c.title}`);
  if (spec.dropChapters) for (const title of spec.dropChapters) {
    const i = chapters.findIndex((c) => c.title === title);
    if (i >= 0) chapters.splice(i, 1);
  }
  chapters.forEach((c, i) => { c.number = i + 1; c.kicker = spec.kicker ? spec.kicker.replace('{n}', String(i + 1)) : undefined; });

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
  for (const id of process.argv.slice(2)) {
    const spec = JSON.parse(readFileSync(join(root, 'books-src', `${id}.spec.json`), 'utf8'));
    const src = readFileSync(join(root, 'books-src', `${id}.source.md`), 'utf8');
    const book = buildMdBook(spec, src);
    writeFileSync(join(root, 'src/data/books', `${id}.json`), JSON.stringify(book, null, 2) + '\n');
    const words = book.chapters.flatMap((c) => c.blocks).filter((b) => b.type === 'p').reduce((n, b) => n + b.text.split(' ').length, 0);
    console.log(`${id}: ${book.chapters.length} chapters, ${words} prose words`);
  }
}
