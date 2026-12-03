// Contracts that were bug-fix notes in commit messages or README lines. Each one is pinned to the code it protects.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import backend from '../src/data/backend.json';
import catalog from '../src/data/catalog.json';

const mobile = path.join(__dirname, '..');
const repo = path.join(mobile, '..');
const read = (...p: string[]) => fs.readFileSync(path.join(...p), 'utf8');
const windowOf = (file: string): Record<string, unknown> => {
  const ctx = { window: {} as Record<string, unknown> };
  vm.runInNewContext(read(repo, file), ctx);
  return ctx.window;
};

describe('first launch cannot hang on the splash screen (Android 2.0.0, versionCode 4 fix)', () => {
  const src = read(mobile, 'src/lib/library-context.tsx');
  const effect = src.slice(src.indexOf('let cancel = false;'));

  it('marks the library ready after the startup try/catch, so any failure still ends the splash', () => {
    const tryAt = effect.indexOf('try {');
    const catchAt = effect.indexOf('} catch (error) {');
    const readyAt = effect.indexOf('setReady(true)');
    expect(tryAt).toBeGreaterThan(-1);
    expect(catchAt).toBeGreaterThan(tryAt);
    expect(readyAt).toBeGreaterThan(catchAt);
    expect(effect.slice(catchAt, readyAt)).toContain("console.error('Library startup failed'");
  });

  it('creates the device id with expo-crypto, not Web Crypto', () => {
    expect(read(mobile, 'src/lib/device.ts')).toContain("from 'expo-crypto'");
  });
});

describe('reader (Community shelf and zoom fixes, versionCode 5)', () => {
  it('lets the PDF pan sideways at high zoom', () => {
    const html = read(mobile, 'assets/reader/index.html');
    expect(html).toMatch(/overflow-x:\s*auto/);
    expect(html).toMatch(/touch-action:\s*pan-x pan-y/);
  });

  it('has a Fit width button and says Bookmarked, not Saved, for the active bookmark', () => {
    const screen = read(mobile, 'app/read/[id].tsx');
    expect(screen).toContain('accessibilityLabel="Fit width"');
    expect(screen).toContain("bookmarked ? 'Bookmarked' : 'Bookmark'");
    expect(screen).not.toMatch(/bookmarked \? 'Saved'/);
  });
});

describe('generated files match what generates them', () => {
  it('has a catalog entry for every paper in data.js, in order', () => {
    const library = windowOf('data.js').LIBRARY as { id: string; title: string }[];
    expect(catalog.map((c) => c.id)).toEqual(library.map((b) => String(b.id)));
    expect(catalog.map((c) => c.title)).toEqual(library.map((b) => b.title));
  });

  it('has a cover file for every catalog cover', () => {
    const missing = catalog.filter((c) => c.cover && !fs.existsSync(path.join(mobile, 'assets/covers', `${c.cover}.webp`))).map((c) => c.id);
    expect(missing).toEqual([]);
  });

  it('embeds the same public Supabase config as the web app, anon role only', () => {
    const wp = windowOf('config.js').WP_CONFIG as { supabaseUrl: string; supabaseAnonKey: string };
    expect(backend.supabaseUrl).toBe(wp.supabaseUrl.replace(/\/+$/, ''));
    expect(backend.supabaseAnonKey).toBe(wp.supabaseAnonKey);
    const payload = JSON.parse(Buffer.from(backend.supabaseAnonKey.split('.')[1], 'base64url').toString('utf8'));
    expect(payload.role).toBe('anon');
  });

  it('keeps docs/LICENSES.md identical to what licenses-report.mjs writes', () => {
    const file = path.join(repo, 'docs/LICENSES.md');
    const before = fs.readFileSync(file);
    try {
      execFileSync('node', [path.join(mobile, 'scripts/licenses-report.mjs')], { stdio: 'pipe' });
      expect(fs.readFileSync(file).equals(before)).toBe(true);
    } finally {
      fs.writeFileSync(file, before);
    }
  });
});

describe('the web README promises what the library holds', () => {
  it('states the real paper, PDF and web-format counts', () => {
    const library = windowOf('data.js').LIBRARY as { local?: string; localKind?: string }[];
    const pdfs = library.filter((b) => b.localKind === 'pdf' || String(b.local).endsWith('.pdf')).length;
    const web = library.filter((b) => b.local && !String(b.local).endsWith('.pdf')).length;
    const m = /(\d+) crypto white papers.*?(\d+) PDFs and (\d+) web-format papers/s.exec(read(repo, 'README.txt'));
    expect(m).not.toBeNull();
    expect(m!.slice(1).map(Number)).toEqual([library.length, pdfs, web]);
  });
});
