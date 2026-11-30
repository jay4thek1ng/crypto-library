import catalog from '../src/data/catalog.json';
import licenses from '../src/data/licenses.json';
import { BOOKS } from '../src/books';

const byId = new Map(licenses.papers.map((p) => [p.id, p]));

describe('license tracker', () => {
  it('has an entry for every paper in the catalog', () => {
    for (const paper of catalog) expect(byId.has(paper.id)).toBe(true);
    expect(licenses.papers).toHaveLength(catalog.length);
  });

  it('records the required fields for every paper', () => {
    for (const p of licenses.papers) {
      expect(typeof p.license).toBe('string');
      expect(typeof p.redistribution).toBe('string');
      expect(typeof p.adaptation).toBe('string');
      expect(typeof p.needsReview).toBe('boolean');
      expect(p.sourceUrl).toMatch(/^https?:\/\//);
      if (p.status === 'unknown') expect(p.needsReview).toBe(true);
    }
  });

  it('only converts papers that are cleared for redistribution and adaptation, with evidence', () => {
    for (const id of Object.keys(BOOKS)) {
      const entry = byId.get(id);
      expect(entry).toBeDefined();
      expect(entry!.needsReview).toBe(false);
      expect(entry!.redistribution).toBe('yes');
      expect(entry!.adaptation).toMatch(/^yes/);
      expect(entry!.evidence.length).toBeGreaterThan(0);
      expect(BOOKS[id].license?.notice).toBeTruthy();
    }
  });
});
