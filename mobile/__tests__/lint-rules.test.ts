// Proves the rules in eslint.config.js fire, so "npm run lint" really enforces them.
// ESLint runs in a child process: jest cannot load a flat config (dynamic import).
import { execFileSync } from 'node:child_process';
import path from 'node:path';

const CASES: Record<string, [code: string, filePath: string]> = {
  uploadCall: ['export const id = () => globalThis.crypto.randomUUID();\n', 'app/upload.tsx'],
  bareCrypto: ['export const a = crypto.randomUUID();\n', 'src/lib/x.ts'],
  windowCrypto: ['export const a = window.crypto;\n', 'src/lib/x.ts'],
  localStorage: ["export const a = localStorage.getItem('k');\n", 'src/lib/x.ts'],
  expoCrypto: ["import { randomUUID } from 'expo-crypto';\nexport const a = randomUUID();\n", 'src/lib/x.ts'],
  webOnly: ['export const a = globalThis.crypto;\n', 'src/components/PdfFrame.web.tsx'],
  inTest: ['export const a = globalThis.crypto;\n', '__tests__/x.test.ts'],
  pdfLib: ["import Pdf from 'react-native-pdf';\nexport default Pdf;\n", 'src/components/x.tsx'],
  nodeInApp: ["import fs from 'node:fs';\nexport default fs;\n", 'src/lib/x.ts'],
  nodeInTest: ["import fs from 'node:fs';\nexport default fs;\n", '__tests__/x.test.ts'],
};
const names = Object.keys(CASES);
const found: Record<string, string[]> = {};

beforeAll(() => {
  const out = execFileSync('node', [path.join(__dirname, 'helpers/lint-text.mjs')], {
    cwd: path.join(__dirname, '..'),
    input: JSON.stringify(names.map((n) => ({ code: CASES[n][0], filePath: CASES[n][1] }))),
    encoding: 'utf8',
  });
  (JSON.parse(out) as string[][]).forEach((ids, i) => (found[names[i]] = ids));
}, 60_000);

describe('Hermes has no Web Crypto or localStorage', () => {
  it('flags the exact call that crashed Android upload', () => {
    expect(found.uploadCall).toContain('no-restricted-properties');
  });
  it('flags a bare crypto global and window.crypto', () => {
    expect(found.bareCrypto).toContain('no-restricted-globals');
    expect(found.windowCrypto).toContain('no-restricted-properties');
  });
  it('flags localStorage in app code', () => {
    expect(found.localStorage).toContain('no-restricted-globals');
  });
  it('allows expo-crypto, web-only files and tests', () => {
    expect(found.expoCrypto).toEqual([]);
    expect(found.webOnly).toEqual([]);
    expect(found.inTest).toEqual([]);
  });
});

describe('dependencies the app must not take', () => {
  it('bans react-native-pdf (needs a custom native module, breaks Expo Go)', () => {
    expect(found.pdfLib).toContain('no-restricted-imports');
  });
  it('bans Node built-ins in app code but not in tests', () => {
    expect(found.nodeInApp).toContain('no-restricted-imports');
    expect(found.nodeInTest).not.toContain('no-restricted-imports');
  });
});
