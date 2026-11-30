import bitcoin from '../data/books/bitcoin.json';
import type { Book } from './types';

export const BOOKS: Record<string, Book> = {
  bitcoin: bitcoin as Book,
};

export function getBook(id: string | undefined | null): Book | undefined {
  return id ? BOOKS[id] : undefined;
}

export function hasBook(id: string): boolean {
  return Object.prototype.hasOwnProperty.call(BOOKS, id);
}
