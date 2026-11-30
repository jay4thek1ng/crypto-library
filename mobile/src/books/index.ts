import bitcoin from '../data/books/bitcoin.json';
import eip4844 from '../data/books/eip-4844.json';
import ethereumWhite from '../data/books/ethereum-white.json';
import mimblewimble from '../data/books/mimblewimble.json';
import uniswapV2 from '../data/books/uniswap-v2.json';
import type { Book } from './types';

export const BOOKS: Record<string, Book> = {
  bitcoin: bitcoin as Book,
  'ethereum-white': ethereumWhite as Book,
  'uniswap-v2': uniswapV2 as Book,
  'eip-4844': eip4844 as Book,
  mimblewimble: mimblewimble as Book,
};

export function getBook(id: string | undefined | null): Book | undefined {
  return id && hasBook(id) ? BOOKS[id] : undefined;
}

export function hasBook(id: string): boolean {
  return Object.prototype.hasOwnProperty.call(BOOKS, id);
}
