/** Structured "illustrated edition" of a white paper. Built by scripts/build-book.mjs. */

export type MathNode =
  | { t: 'v'; v: string } // variable, set in italic
  | { t: 'n'; v: string } // number
  | { t: 'o'; v: string } // operator or symbol
  | { t: 'x'; v: string } // plain words, e.g. "if "
  | { t: 'frac'; n: MathNode[]; d: MathNode[] }
  | { t: 'sup'; b: MathNode[]; s: MathNode[] }
  | { t: 'sub'; b: MathNode[]; s: MathNode[] }
  | { t: 'sum'; from: MathNode[]; to: MathNode[] }
  | { t: 'paren'; c: MathNode[] }
  | { t: 'cases'; rows: { expr: MathNode[]; cond: MathNode[] }[] };

export type Block =
  | { type: 'p'; text: string }
  | { type: 'ol'; items: string[] }
  | { type: 'figure'; figure: string; alt: string }
  | { type: 'math'; eq: MathNode[] }
  | { type: 'defs'; items: { term: MathNode[]; def: string }[] }
  | { type: 'code'; lang: string; text: string }
  | { type: 'table'; title: string; rows: string[][] }
  | { type: 'refs'; items: { n: number; text: string }[] };

export interface Chapter {
  id: string;
  number: number | null;
  title: string;
  blocks: Block[];
}

export interface Book {
  id: string;
  title: string;
  author: string;
  titleLines: string[];
  year: number | null;
  source: { pdf: string; url: string; sha256: string; extractedWith: string };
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
