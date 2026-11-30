import type { ReaderThemeMode } from '../../lib/storage';
import type { FigureColors } from './svg-kit';

export interface BookTheme {
  key: ReaderThemeMode;
  label: string;
  barStyle: 'dark' | 'light';
  canvas: string;
  page: string;
  pageEdge: string;
  ink: string;
  ink2: string;
  accent: string;
  rule: string;
  codeBg: string;
  chromeBg: string;
  chromeBorder: string;
  figure: FigureColors;
}

export const BOOK_THEMES: Record<ReaderThemeMode, BookTheme> = {
  white: {
    key: 'white', label: 'Light', barStyle: 'dark',
    canvas: '#E8E3DA', page: '#FFFDF9', pageEdge: '#E9E2D6', ink: '#24211D', ink2: '#5E5850', accent: '#9C4F1C', rule: '#E2DACD', codeBg: '#F4F0E8',
    chromeBg: 'rgba(255,253,249,0.96)', chromeBorder: '#E2DACD',
    figure: { ink: '#2E2A25', muted: '#7A7266', box: '#F6F1E8', box2: '#FBF8F2', accent: '#B0601F', page: '#FFFDF9' },
  },
  sepia: {
    key: 'sepia', label: 'Sepia', barStyle: 'dark',
    canvas: '#DCCBA8', page: '#F8EFDC', pageEdge: '#E7D8B9', ink: '#3A2C1B', ink2: '#6B5840', accent: '#8A4510', rule: '#E2D2B0', codeBg: '#EFE3C8',
    chromeBg: 'rgba(248,239,220,0.96)', chromeBorder: '#DCCBA8',
    figure: { ink: '#3A2C1B', muted: '#7E6A4E', box: '#F1E4C6', box2: '#F6EBD4', accent: '#9A4E14', page: '#F8EFDC' },
  },
  dark: {
    key: 'dark', label: 'Dark', barStyle: 'light',
    canvas: '#0E0D0C', page: '#1B1A18', pageEdge: '#2A2825', ink: '#E7E1D6', ink2: '#A8A196', accent: '#E3A65A', rule: '#34312C', codeBg: '#24221F',
    chromeBg: 'rgba(27,26,24,0.96)', chromeBorder: '#34312C',
    figure: { ink: '#E2DCD0', muted: '#9C958A', box: '#26241F', box2: '#201F1B', accent: '#E3A65A', page: '#1B1A18' },
  },
};
