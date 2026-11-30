// Shared by the Markdown book tests (not a test file itself).

/** Independent plain-text version of the Markdown source: no formatting marks, links as their text. */
export function markdownText(source: string): string {
  // Inline code is copied verbatim, so it is set aside before formatting marks are stripped.
  const code: string[] = [];
  const md = source
    .replace(/^---\n[\s\S]*?\n---\n/, '')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`([^`\n]+)`/g, (_, c: string) => `\u0000${code.push(c) - 1}\u0000`);
  return md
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
    .replace(/\u0000(\d+)\u0000/g, (_, n: string) => code[Number(n)])
    .replace(/\s+/g, ' ');
}
