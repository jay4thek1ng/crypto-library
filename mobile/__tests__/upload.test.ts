import { newStorageObjectName, storageObjectName } from '../src/lib/upload';

jest.mock('expo-crypto', () => {
  let n = 0;
  return { randomUUID: () => `00000000-0000-4000-8000-${String(++n).padStart(12, '0')}` };
});

describe('upload object names', () => {
  it('builds <uuid>.pdf without Web Crypto, as on Hermes (a bare globalThis.crypto.randomUUID() threw on Android)', () => {
    const original = globalThis.crypto;
    Object.defineProperty(globalThis, 'crypto', { value: undefined, configurable: true });
    try {
      const a = newStorageObjectName();
      const b = newStorageObjectName();
      expect(a).toMatch(/^[0-9a-f-]{36}\.pdf$/);
      expect(a).not.toBe(b);
    } finally {
      Object.defineProperty(globalThis, 'crypto', { value: original, configurable: true });
    }
  });

  it('keeps the .pdf suffix the storage policy expects', () => {
    expect(storageObjectName('abc')).toBe('abc.pdf');
  });
});
