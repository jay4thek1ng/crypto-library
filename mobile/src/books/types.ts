/** Structured "illustrated edition" of a white paper. Built by scripts/build-book.mjs. */

export type MathNode =
  | { t: 'v'; v: string } // variable, set in italic
  | { t: 'n'; v: string } // number
  | { t: 'o'; v: string } // operator or symbol
  | { t: 'x'; v: string } // plain words, e.g. "if "
  | { t: 'frac'; n: MathNode[]; d: MathNode[] }
  | { t: 'sup'; b: MathNode[]; s: MathNode[] }
  | { t: 'sub'; b: MathNode[]; s: MathNode[] }
  | { t: 'subsup'; b: MathNode[]; sub: MathNode[]; sup: MathNode[] }
  /** A big operator with limits: ∑ unless `op` says otherwise (∏). */
  | { t: 'sum'; from: MathNode[]; to: MathNode[]; op?: string }
  | { t: 'paren'; c: MathNode[] }
  | { t: 'sqrt'; c: MathNode[] }
  | { t: 'cases'; rows: { expr: MathNode[]; cond: MathNode[] }[] };

/** Inline run of text. Flags: bold, italic, inline code, superscript, subscript, link target. */
export interface Span {
  t: string; b?: 1; i?: 1; code?: 1; sup?: 1; sub?: 1; href?: string;
  /** Set from a math formula rather than prose (used by the word-for-word tests). */
  math?: 1;
  /** Footnote marker. */
  fnref?: 1;
}

export interface ListItem { text: string; rich?: Span[]; sub?: ListBlock }
export interface ListBlock { type: 'ol' | 'ul'; items: ListItem[]; /** Number of the first item when a list continues from the previous page. */ start?: number }

export type Block =
  | { type: 'p'; text: string; rich?: Span[] }
  | { type: 'note'; text: string; rich?: Span[] }
  | { type: 'h'; level: number; text: string }
  | ListBlock
  | { type: 'figure'; figure: string; alt: string; source?: string }
  | { type: 'math'; eq: MathNode[]; /** Further aligned lines of a multi-line equation. */ more?: MathNode[][]; /** Equation number, e.g. "3". */ tag?: string }
  | { type: 'fn'; n: number; text: string; rich?: Span[] }
  | { type: 'defs'; items: { term: MathNode[]; def: string }[] }
  | { type: 'code'; lang: string; text: string }
  | { type: 'table'; title: string; head?: string[]; rows: string[][] }
  /** Reference list; `n` is a number ([1]) or an author-year key ([Nak09]). */
  | { type: 'refs'; items: { n: number | string; text: string }[] };

export interface Chapter {
  id: string;
  number: number | null;
  /** Small label above the title, e.g. "Chapter 3". */
  kicker?: string;
  title: string;
  blocks: Block[];
}

export interface Book {
  id: string;
  title: string;
  author: string;
  titleLines: string[];
  year: number | null;
  source: { pdf: string; url: string; sha256: string; extractedWith: string; file?: string };
  license?: { name: string; notice: string };
  chapters: Chapter[];
}

/** One rendered piece on a page. A paragraph may be split across pages. */
export type PagePiece =
  | { kind: 'heading'; chapter: number }
  | { kind: 'block'; chapter: number; block: Block; cont?: boolean; /** Figure shrunk to this drawing height to fit the page. */ fitH?: number };

export type Page =
  | { kind: 'cover' }
  | { kind: 'title' }
  | { kind: 'content'; chapter: number; pieces: PagePiece[] };
