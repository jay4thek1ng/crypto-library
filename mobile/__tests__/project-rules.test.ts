// Release and safety rules that were written down in README.md and in routine notes.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const mobile = path.join(__dirname, '..');
const repo = path.join(mobile, '..');
const read = (p: string) => fs.readFileSync(p, 'utf8');
const json = (p: string) => JSON.parse(read(p));
const app = json(path.join(mobile, 'app.json')).expo;
const pkg = json(path.join(mobile, 'package.json'));
const eas = json(path.join(mobile, 'eas.json'));
const tracked = execFileSync('git', ['-C', repo, 'ls-files', '-co', '--exclude-standard'], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }).split('\n').filter(Boolean);

/** Android versionCode only ever goes up (2.0.0 shipped 3, 4 fixed the startup hang, 5 the Community shelf, 6 current). */
const MIN_VERSION_CODE = 6;

describe('app identity', () => {
  it('keeps the package id, so a build replaces the installed app in place', () => {
    expect(app.android.package).toBe('io.github.jay4thek1ng.cryptolibrary');
    expect(app.ios.bundleIdentifier).toBe(app.android.package);
    expect(app.name).toBe('Crypto White Paper Digital Book');
    expect(app.scheme).toBe('cryptolibrary');
  });

  it('never lowers the version code and keeps app and package versions in step', () => {
    expect(Number.isInteger(app.android.versionCode)).toBe(true);
    expect(app.android.versionCode).toBeGreaterThanOrEqual(MIN_VERSION_CODE);
    expect(app.version).toMatch(/^\d+\.\d+\.\d+$/);
    expect(pkg.version).toBe(app.version);
  });

  it('points at icons and splash art that exist', () => {
    const files = [app.icon, app.web.favicon, app.android.adaptiveIcon.foregroundImage, app.android.adaptiveIcon.backgroundImage, app.android.adaptiveIcon.monochromeImage, ...app.plugins.flatMap((p: unknown) => (Array.isArray(p) && p[1]?.image ? [p[1].image] : []))];
    expect(files.length).toBeGreaterThanOrEqual(6);
    expect(files.filter((f: string) => !fs.existsSync(path.join(mobile, f)))).toEqual([]);
  });
});

describe('EAS build profiles', () => {
  it('has development and preview APKs, a production app bundle, and local versioning', () => {
    expect(eas.build.development).toMatchObject({ developmentClient: true, distribution: 'internal', android: { buildType: 'apk' } });
    expect(eas.build.preview).toMatchObject({ distribution: 'internal', android: { buildType: 'apk' } });
    expect(eas.build.production.android.buildType).toBe('app-bundle');
    expect(eas.cli.appVersionSource).toBe('local');
  });

  it('declares the scripts the README tells people to run', () => {
    expect(['start', 'android', 'ios', 'web', 'catalog', 'export:web', 'typecheck', 'lint', 'test'].filter((s) => !pkg.scripts[s])).toEqual([]);
    expect(pkg.main).toBe('expo-router/entry');
  });
});

describe('dependencies and shipped files', () => {
  it('does not take react-native-pdf (custom native module: no Expo Go)', () => {
    const all = { ...pkg.dependencies, ...pkg.devDependencies };
    expect(Object.keys(all).filter((d) => /react-native-pdf/.test(d))).toEqual([]);
    expect(pkg.dependencies['react-native-webview']).toBeTruthy();
  });

  it('does not bundle PDFs in the app (the catalog points at the hosted copies)', () => {
    expect(tracked.filter((f) => f.startsWith('mobile/') && /\.pdf$/i.test(f))).toEqual([]);
  });
});

describe('nothing secret is committed (GitHub Pages publishes the whole repo)', () => {
  it('tracks no keystore, signing key, env file or store credential', () => {
    const bad = tracked.filter((f) => /\.(jks|keystore|p12|p8|pem|key|mobileprovision)$/i.test(f) || /(^|\/)(\.env(\..*)?|credentials\.json|google-services\.json|GoogleService-Info\.plist|eas-secrets.*)$/i.test(f));
    expect(bad).toEqual([]);
    const ignore = read(path.join(mobile, '.gitignore'));
    for (const pattern of ['*.jks', '*.keystore', '*.key', '.env*.local']) expect(ignore).toContain(pattern);
  });

  it('embeds only Supabase anon keys, and no service-role key or CI token, anywhere', () => {
    const textual = tracked.filter((f) => /\.(js|mjs|ts|tsx|json|md|txt|html|ya?ml|xml|plist|gradle|properties)$/i.test(f) && f !== 'mobile/package-lock.json');
    const jwt = /\beyJ[A-Za-z0-9_-]{10,}\.([A-Za-z0-9_-]{10,})\.[A-Za-z0-9_-]{5,}/g;
    const problems: string[] = [];
    let jwts = 0;
    for (const f of textual) {
      const text = read(path.join(repo, f));
      for (const m of text.matchAll(jwt)) {
        jwts++;
        let role = '?';
        try {
          role = JSON.parse(Buffer.from(m[1], 'base64url').toString('utf8')).role;
        } catch {
          /* not a JWT */
        }
        if (role !== 'anon') problems.push(`${f}: JWT with role ${role}`);
      }
      if (/service_role\s*["']?\s*[:=]\s*["']eyJ|EXPO_TOKEN\s*=\s*\S{10,}|sb_secret_[A-Za-z0-9_]{10,}|-----BEGIN [A-Z ]*PRIVATE KEY-----/.test(text)) problems.push(`${f}: secret-looking value`);
    }
    expect(jwts).toBeGreaterThan(0); // the public anon key is really being scanned
    expect(problems).toEqual([]);
  });
});
