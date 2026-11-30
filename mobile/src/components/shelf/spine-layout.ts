import type { LibraryItem } from '../../types';

/** Small stable hash so every book keeps the same height and width between launches. */
export function hashId(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Spine size: thicker for longer papers, a little height variety like a real shelf. */
export function spineSize(item: LibraryItem, maxH: number): { width: number; height: number } {
  const h = hashId(item.id);
  const pages = item.pages || 20 + (h % 40);
  const width = Math.round(Math.max(30, Math.min(48, 26 + Math.sqrt(pages) * 2.2)));
  const height = Math.round(maxH * (0.84 + ((h >> 8) % 17) / 100));
  return { width, height };
}

/** Short label printed on the spine. */
export function spineLabel(item: LibraryItem): string {
  const title = item.title.replace(/\s*\((?:[^)]*)\)\s*$/, '');
  if (title.length <= 18) return title;
  const head = title.split(':')[0].trim();
  if (head.length <= 18) return head;
  return item.project || head;
}
