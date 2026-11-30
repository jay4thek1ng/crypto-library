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
//
// For papers transcribed from a PDF, the source may also use:
//   (with "math": true in the spec) $...$ inline math and $$...$$ display math (TeX subset, see tex.mjs; \tag{n} numbers it,
//   \\ splits lines), [^n] footnote markers with "[^n]: text" footnotes placed after the
//   paragraph, "[n] text" lines for references, and \$ for a literal dollar sign.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { marked } from 'marked';
import { normalizeSpans, plain, richOrNull } from './book-inline.mjs';
import { parseTex, texSpans } from './tex.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

const decode = (s) => s.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');

const PLACEHOLDER = /⟦([mRF])(\d+)⟧/;
// "[3] text" or an author-year key "[BCD+14] text".
const REF_LINE = /^\[(\d+|[A-Z][A-Za-z]*\+?\d+[a-z]?)\] (.*)$/;

/** Pull math, footnotes and footnote markers out before Markdown parsing, leaving placeholders. */
function extract(body) {
  const math = [];
  const keep = (tex) => { math.push(tex.trim()); return math.length - 1; };
  let out = body.replace(/^\$\$\s*\n?([\s\S]*?)\n?\s*\$\$[ \t]*$/gm, (_, tex) => `⟦M${keep(tex)}⟧`);
  out = out.replace(/^\[\^(\d+)\]:[ \t]+/gm, (_, n) => `⟦F${n}⟧ `);
  out = out.replace(/\[\^(\d+)\]/g, (_, n) => `⟦R${n}⟧`);
  out = out.replace(/(?<!\\)\$((?:\\\$|[^$\n])+?)\$/g, (_, tex) => `⟦m${keep(tex)}⟧`);
  return { body: out, math };
}

function displayMath(tex) {
  let tag;
  const body = tex.replace(/\\tag\{([^}]*)\}/, (_, t) => { tag = t; return ''; });
  const [eq, ...more] = body.split(/\\\\/).map((line) => parseTex(line));
  return { type: 'math', eq, ...(more.length ? { more } : {}), ...(tag ? { tag } : {}) };
}

// Base for relative links in the source being built (spec.linkBase); ethereum.org paths by default.
let linkBase = 'https://ethereum.org/';

function resolveHref(href) {
  if (/^https?:\/\//.test(href)) return href;
  if (href.startsWith('#')) return undefined;
  // Links between Markdown files ("./eip-1559.md") point at the published page.
  return new URL(href, linkBase).href.replace(/\.md(?=#|$)/, '');
}

function inline(tokens, style = {}, state = { sup: false }, math = []) {
  const out = [];
  for (const tok of tokens ?? []) {
    switch (tok.type) {
      case 'text':
      case 'escape':
        if (tok.tokens && tok.tokens.length) out.push(...inline(tok.tokens, style, state, math));
        else {
          const parts = decode(tok.text).split(new RegExp(PLACEHOLDER.source, 'g'));
          for (let k = 0; k < parts.length; k += 3) {
            if (parts[k]) out.push({ t: parts[k], ...style, ...(state.sup ? { sup: 1 } : {}) });
            if (k + 1 >= parts.length) break;
            const kind = parts[k + 1];
            const n = Number(parts[k + 2]);
            if (kind === 'm') out.push(...texSpans(math[n]).map((sp) => ({ ...(style.b ? { b: 1 } : {}), ...(style.href ? { href: style.href } : {}), ...sp, math: 1 })));
            else if (kind === 'R') out.push({ t: String(n), sup: 1, fnref: 1 });
            else if (kind === 'F') out.push({ t: '', fn: n });
          }
        }
        break;
      case 'strong': out.push(...inline(tok.tokens, { ...style, b: 1 }, state, math)); break;
      case 'em': out.push(...inline(tok.tokens, { ...style, i: 1 }, state, math)); break;
      case 'codespan': out.push({ t: decode(tok.text), ...style, code: 1, ...(state.sup ? { sup: 1 } : {}) }); break;
      case 'link': {
        const href = resolveHref(tok.href);
        out.push(...inline(tok.tokens, href ? { ...style, href } : style, state, math));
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

function list(tok, math) {
  return {
    type: tok.ordered ? 'ol' : 'ul',
    // A list resumed after a display equation keeps its numbering ("2. ...").
    ...(tok.ordered && typeof tok.start === 'number' && tok.start !== 1 ? { start: tok.start } : {}),
    items: tok.items.map((item) => {
      const spans = [];
      let sub;
      for (const t of item.tokens) {
        if (t.type === 'list') sub = list(t, math);
        else if (t.type === 'text' || t.type === 'paragraph') spans.push(...inline(t.tokens ?? [{ type: 'text', text: t.text }], {}, { sup: false }, math), { t: ' ' });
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
  linkBase = spec.linkBase ?? 'https://ethereum.org/';
  const stripped = source.replace(/^---\n[\s\S]*?\n---\n/, '');
  // Math, footnote and reference syntax is opt-in (spec.math), so "$" stays literal in other sources.
  const { body, math } = spec.math ? extract(stripped) : { body: stripped, math: [] };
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
        const display = tok.text.trim().match(/^⟦M(\d+)⟧$/);
        if (display) { add(displayMath(math[Number(display[1])])); break; }
        if (spec.math && REF_LINE.test(tok.text.split('\n')[0])) {
          add({ type: 'refs', items: tok.text.split('\n').map((line) => {
            const m = line.match(REF_LINE);
            if (!m) throw new Error(`Bad reference line: ${line}`);
            return { n: /^\d+$/.test(m[1]) ? Number(m[1]) : m[1], text: decode(m[2].replace(/\\([$_*\[\]])/g, '$1')) };
          }) });
          break;
        }
        const spans = inline(tok.tokens, {}, { sup: false }, math);
        const fnAt = spans.findIndex((sp) => sp.fn);
        if (fnAt === 0) {
          const n = spans[0].fn;
          add({ type: 'fn', n, ...para(spans.slice(1)) });
          break;
        }
        if (fnAt > 0) throw new Error('A footnote must start its own paragraph');
        const p = para(spans);
        // A paragraph that is entirely italic is an editor's note from the publisher.
        const allItalic = spec.italicNotes !== false && p.rich && p.rich.every((s) => s.i);
        add(allItalic ? { type: 'note', ...p } : { type: 'p', ...p });
        break;
      }
      case 'list':
        add(list(tok, math));
        break;
      case 'code':
        add({ type: 'code', lang: tok.lang || '', text: tok.text });
        break;
      case 'table':
        add({
          type: 'table',
          title: '',
          head: tok.header.map((c) => plain(normalizeSpans(inline(c.tokens, {}, { sup: false }, math)))),
          rows: tok.rows.map((r) => r.map((c) => plain(normalizeSpans(inline(c.tokens, {}, { sup: false }, math))))),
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
  chapters.forEach((c, i) => {
    c.kicker = spec.kickers ? spec.kickers[i] ?? undefined : spec.kicker ? spec.kicker.replace('{n}', String(i + 1)) : undefined;
    // With explicit kickers, the section number is the one printed in the paper ("Section 2"), if any.
    c.number = spec.kickers ? (Number(c.kicker?.match(/(\d+)$/)?.[1]) || null) : i + 1;
  });
  if (spec.kickers && spec.kickers.length !== chapters.length) throw new Error(`spec.kickers has ${spec.kickers.length} entries for ${chapters.length} chapters`);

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
