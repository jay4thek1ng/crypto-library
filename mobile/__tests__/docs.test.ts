// The notes that remain may not drift from the code they point at.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const mobile = path.join(__dirname, '..');
const repo = path.join(mobile, '..');
const tracked = execFileSync('git', ['-C', repo, 'ls-files', '-co', '--exclude-standard'], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }).split('\n').filter(Boolean);
const pkg = JSON.parse(fs.readFileSync(path.join(mobile, 'package.json'), 'utf8')) as { scripts: Record<string, string>; dependencies: Record<string, string> };
const docs = ['README.md', 'README.txt', 'mobile/README.md'];
const FILE_TOKEN = /^[\w./-]+\.(?:ts|tsx|js|mjs|json|md|txt|html|css|yml)$|^[\w-]+\/[\w./-]+$/;
const EXTERNAL = new Set(['expo-router/entry']);

describe.each(docs)('%s', (doc) => {
  const text = fs.readFileSync(path.join(repo, doc), 'utf8');
  const base = doc.startsWith('mobile/') ? 'mobile' : '';

  it('only names files that exist', () => {
    const missing: string[] = [];
    for (const m of text.matchAll(/`([^`\n]+)`/g)) {
      const t = m[1]!;
      if (!FILE_TOKEN.test(t) || /[<>{}*]/.test(t) || t.startsWith('http') || EXTERNAL.has(t)) continue;
      const rel = path.posix.normalize(path.posix.join(base, t.replace(/\/$/, '')));
      const found = tracked.some((f) => f === rel || f.startsWith(`${rel}/`)) || (!t.includes('/') && tracked.some((f) => f.endsWith(`/${t}`) || f === t));
      if (!found) missing.push(t);
    }
    expect(missing).toEqual([]);
  });

  it('only names npm scripts that exist', () => {
    const bad = [...text.matchAll(/npm run ([a-z][\w:-]*)/g)].map((m) => m[1]!).filter((n) => !(n in pkg.scripts));
    expect(bad).toEqual([]);
  });

  it('does not hard-code the app version or version code (app.json owns them)', () => {
    expect(text).not.toMatch(/versionCode|\bVersion:\s*\d/i);
  });
});

describe('dependencies named in notes', () => {
  it('names only packages the app really depends on, unless it is saying not to use them', () => {
    const text = fs.readFileSync(path.join(mobile, 'README.md'), 'utf8');
    for (const m of text.matchAll(/`((?:expo|react-native)[\w-]*)`/g)) {
      const name = m[1]!;
      if (name === 'expo-dev-client' || name === 'react-native-pdf') continue; // installed on demand / forbidden by lint
      expect(Object.keys(pkg.dependencies)).toContain(name);
    }
  });
});
