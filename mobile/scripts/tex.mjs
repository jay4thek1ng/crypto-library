// A small TeX subset for white-paper equations, turned into the reader's MathNode tree
// (display equations) or into styled spans (math inside a sentence).
//
// Supported: letters (italic variables), numbers, operators, ^ and _ with {groups},
// \frac{a}{b}, \sqrt{a}, \sum_{a}^{b}, \left( ... \right), \text{...}, \mathrm{...},
// Greek letters and a few symbols (\cdot \times \approx \geq \leq \neq \pm \infty \ldots \in).

const SYMBOLS = {
  cdot: '·', times: '×', approx: '≈', geq: '≥', leq: '≤', neq: '≠', pm: '±', infty: '∞', ldots: '…', cdots: '⋯',
  in: '∈', to: '→', rightarrow: '→', leftarrow: '←', gets: '←', mid: '|', ast: '∗', star: '⋆', circ: '∘', equiv: '≡',
  sum: '∑', prod: '∏', subseteq: '⊆', subset: '⊂', setminus: '∖', backslash: '∖', cup: '∪', cap: '∩', forall: '∀', exists: '∃', square: '□', emptyset: '∅', prime: '′', lbrack: '[', rbrack: ']', lvert: '|', rvert: '|', oplus: '⊕', otimes: '⊗', '{': '{', '}': '}',
  ',': ' ', ';': ' ', quad: '  ', '!': '', '%': '%', '$': '$', '#': '#', '&': '&', '_': '_',
};
const GREEK = {
  alpha: 'α', beta: 'β', gamma: 'γ', delta: 'δ', epsilon: 'ε', varepsilon: 'ε', zeta: 'ζ', eta: 'η', theta: 'θ', kappa: 'κ',
  lambda: 'λ', mu: 'μ', nu: 'ν', xi: 'ξ', pi: 'π', rho: 'ρ', sigma: 'σ', tau: 'τ', phi: 'φ', varphi: 'φ', chi: 'χ', psi: 'ψ', omega: 'ω',
  Gamma: 'Γ', Delta: 'Δ', Theta: 'Θ', Lambda: 'Λ', Pi: 'Π', Sigma: 'Σ', Phi: 'Φ', Psi: 'Ψ', Omega: 'Ω',
};
const WORDS = new Set(['log', 'ln', 'exp', 'min', 'max', 'mod', 'sin', 'cos', 'lim',
  // Algorithm and key names set upright in cryptography papers.
  'sk', 'pk', 'Commit', 'Open', 'Setup', 'Sign', 'Verify', 'GenParams', 'true', 'false']);
// \mathcal{A} and \mathbb{Z}: script and double-struck capitals.
const CAL = { A: '𝒜', B: 'ℬ', C: '𝒞', D: '𝒟', E: 'ℰ', F: 'ℱ', G: '𝒢', H: 'ℋ', L: 'ℒ', M: 'ℳ', P: '𝒫', R: 'ℛ', S: '𝒮', T: '𝒯' };
const BB = { F: '𝔽', G: '𝔾', N: 'ℕ', Q: 'ℚ', R: 'ℝ', Z: 'ℤ' };
const ACCENT = { hat: '\u0302', bar: '\u0304', tilde: '\u0303' };

function tokenize(src) {
  const out = [];
  const re = /\\([A-Za-z]+|.)|(\d+(?:\.\d+)?)|([A-Za-z])|(\s+)|(>=|<=|.)/gsu;
  let m;
  while ((m = re.exec(src))) {
    if (m[1] !== undefined) out.push({ k: 'cmd', v: m[1] });
    else if (m[2] !== undefined) out.push({ k: 'num', v: m[2] });
    else if (m[3] !== undefined) out.push({ k: 'let', v: m[3] });
    else if (m[4] !== undefined) out.push({ k: 'sp' });
    else out.push({ k: 'ch', v: m[5] });
  }
  return out;
}

export function parseTex(src) {
  const toks = tokenize(src);
  let i = 0;
  const peek = () => toks[i];
  function group() {
    // A {group}, or a single atom.
    while (peek()?.k === 'sp') i++;
    if (peek()?.k === 'ch' && peek().v === '{') {
      i++;
      const nodes = seq('}');
      i++;
      return nodes;
    }
    const one = atom();
    return one ? [one] : [];
  }
  function rawGroup() {
    while (peek()?.k === 'sp') i++;
    if (!(peek()?.k === 'ch' && peek().v === '{')) throw new Error(`Expected { in ${src}`);
    i++;
    let depth = 1;
    let s = '';
    while (i < toks.length) {
      const t = toks[i++];
      if (t.k === 'ch' && t.v === '{') depth++;
      if (t.k === 'ch' && t.v === '}' && --depth === 0) break;
      s += t.k === 'sp' ? ' ' : t.k === 'cmd' ? (SYMBOLS[t.v] ?? '\\' + t.v) : t.v;
    }
    return s;
  }
  function atom() {
    const t = toks[i++];
    if (!t) return null;
    if (t.k === 'num') return { t: 'n', v: t.v };
    if (t.k === 'let') {
      // Consecutive letters form one italic name (e.g. "deposited"), unless it is a function word.
      let v = t.v;
      while (peek()?.k === 'let') v += toks[i++].v;
      return WORDS.has(v) ? { t: 'x', v } : { t: 'v', v };
    }
    if (t.k === 'ch') return { t: 'o', v: t.v === '-' ? '−' : t.v === "'" ? '′' : t.v };
    if (t.k === 'cmd') {
      const c = t.v;
      if (c === 'frac') { const n = group(); const d = group(); return { t: 'frac', n, d }; }
      if (c === 'sqrt') return { t: 'sqrt', c: group() };
      if (c === 'text' || c === 'mathrm' || c === 'textrm' || c === 'texttt' || c === 'mathtt' || c === 'operatorname') return { t: 'x', v: rawGroup() };
      if (c === 'mathcal' || c === 'mathbb') {
        const ch = rawGroup().trim();
        const v = (c === 'mathcal' ? CAL : BB)[ch];
        if (!v) throw new Error(`No \\${c} glyph for ${ch}`);
        return { t: c === 'mathcal' ? 'v' : 'x', v };
      }
      if (c in ACCENT) return { t: 'v', v: rawGroup().trim() + ACCENT[c] };
      if (c === 'overset') { const over = group(); const base = group(); return { t: 'sup', b: base, s: over }; }
      if (c === 'left' || c === 'right') {
        const d = toks[i++];
        return { t: 'o', v: d.k === 'cmd' ? (SYMBOLS[d.v] ?? d.v) : d.v === '.' ? '' : d.v };
      }
      if (c === 'sum' || c === 'prod') {
        let from = [];
        let to = [];
        for (let k = 0; k < 2; k++) {
          while (peek()?.k === 'sp') i++;
          if (peek()?.k === 'ch' && peek().v === '_') { i++; from = group(); } else if (peek()?.k === 'ch' && peek().v === '^') { i++; to = group(); }
        }
        return { t: 'sum', from, to, ...(c === 'prod' ? { op: '∏' } : {}) };
      }
      if (c in GREEK) return { t: 'v', v: GREEK[c] };
      if (WORDS.has(c)) return { t: 'x', v: c };
      if (c in SYMBOLS) return { t: 'o', v: SYMBOLS[c] };
      throw new Error(`Unknown TeX command \\${c} in ${src}`);
    }
    return null;
  }
  function seq(end) {
    const nodes = [];
    while (i < toks.length && !(end && peek().k === 'ch' && peek().v === end)) {
      const t = peek();
      if (t.k === 'sp') { i++; continue; }
      if (t.k === 'ch' && (t.v === '^' || t.v === '_')) {
        i++;
        const s = group();
        const b = nodes.pop() ?? { t: 'x', v: '' };
        // x_a^b (either order) sets both scripts on the same base.
        if (t.v === '^' && b.t === 'sub') nodes.push({ t: 'subsup', b: b.b, sub: b.s, sup: s });
        else if (t.v === '_' && b.t === 'sup') nodes.push({ t: 'subsup', b: b.b, sub: s, sup: b.s });
        else nodes.push(t.v === '^' ? { t: 'sup', b: [b], s } : { t: 'sub', b: [b], s });
        continue;
      }
      const a = atom();
      if (a && !(a.t === 'o' && a.v === '')) nodes.push(a);
    }
    return nodes;
  }
  return seq(null);
}

/** Inline math as spans: variables italic, sub/superscripts flagged, fractions as a/b. */
export function texSpans(src) {
  const spans = [];
  const walk = (nodes, flag) => {
    for (const n of nodes) {
      switch (n.t) {
        case 'v': spans.push({ t: n.v, i: 1, ...flag }); break;
        case 'n': case 'x': spans.push({ t: n.v, ...flag }); break;
        case 'o': spans.push({ t: ['=', '+', '−', '·', '×', '≈', '≥', '≤', '>=', '<'].includes(n.v) && !flag.sub && !flag.sup ? ` ${n.v} ` : n.v, ...flag }); break;
        case 'sup': walk(n.b, flag); walk(n.s, { ...flag, sup: 1 }); break;
        case 'sub': walk(n.b, flag); walk(n.s, { ...flag, sub: 1 }); break;
        case 'subsup': walk(n.b, flag); walk(n.sub, { ...flag, sub: 1 }); walk(n.sup, { ...flag, sup: 1 }); break;
        case 'frac': {
          const paren = (part) => part.length > 1;
          if (paren(n.n)) spans.push({ t: '(', ...flag });
          walk(n.n, flag);
          if (paren(n.n)) spans.push({ t: ')', ...flag });
          spans.push({ t: '/', ...flag });
          if (paren(n.d)) spans.push({ t: '(', ...flag });
          walk(n.d, flag);
          if (paren(n.d)) spans.push({ t: ')', ...flag });
          break;
        }
        case 'sqrt': {
          const simple = n.c.length === 1 && ['v', 'n', 'sub', 'sup'].includes(n.c[0].t);
          spans.push({ t: simple ? '√' : '√(', ...flag });
          walk(n.c, flag);
          if (!simple) spans.push({ t: ')', ...flag });
          break;
        }
        case 'paren': spans.push({ t: '(', ...flag }); walk(n.c, flag); spans.push({ t: ')', ...flag }); break;
        case 'sum': spans.push({ t: n.op ?? '∑', ...flag }); walk(n.from, { ...flag, sub: 1 }); walk(n.to, { ...flag, sup: 1 }); break;
      }
    }
  };
  walk(parseTex(src), {});
  // Collapse doubled spaces created around operators.
  return spans.map((s) => ({ ...s, t: s.t.replace(/ {2,}/g, ' ') }));
}

