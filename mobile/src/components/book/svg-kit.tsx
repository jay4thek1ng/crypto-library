import type { ReactNode } from 'react';
import { G, Line, Polygon, Rect, Text as SvgText } from 'react-native-svg';

export interface FigureColors {
  ink: string;
  muted: string;
  box: string;
  box2: string;
  accent: string;
  page: string;
}

const FONT = 'Literata_400Regular';
export const MONO = 'monospace';

export function Label({ x, y, lines, c, size = 10.5, anchor = 'middle', weight, italic, color, mono }: {
  x: number; y: number; lines: string | string[]; c: FigureColors; size?: number; anchor?: 'start' | 'middle' | 'end'; weight?: '400' | '600' | '700'; italic?: boolean; color?: string; mono?: boolean;
}) {
  const list = Array.isArray(lines) ? lines : [lines];
  const lh = size * 1.22;
  const top = y - ((list.length - 1) * lh) / 2;
  return (
    <G>
      {list.map((line, i) => (
        <SvgText
          key={i}
          x={x}
          y={top + i * lh + size * 0.36}
          fontSize={size}
          fontFamily={mono ? MONO : FONT}
          fontWeight={weight}
          fontStyle={italic ? 'italic' : undefined}
          fill={color ?? c.ink}
          textAnchor={anchor}
        >
          {line}
        </SvgText>
      ))}
    </G>
  );
}

export function Box({ x, y, w, h, c, label, size, tone = 'box', r = 6, dashed, children, tint, mono, faint, labelColor }: {
  x: number; y: number; w: number; h: number; c: FigureColors; label?: string | string[]; size?: number; tone?: 'box' | 'box2' | 'none'; r?: number; dashed?: boolean; children?: ReactNode;
  /** Colour-coded box: translucent fill and solid outline in this colour. */
  tint?: string; mono?: boolean; faint?: boolean; labelColor?: string;
}) {
  return (
    <G>
      <Rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx={r}
        fill={tint ?? (tone === 'none' ? 'none' : c[tone])}
        fillOpacity={tint ? 0.2 : 1}
        stroke={tint ?? c.ink}
        strokeOpacity={faint ? 0.35 : tint ? 0.95 : 0.75}
        strokeWidth={tint ? 1.6 : 1.1}
        strokeDasharray={dashed ? '4 3' : undefined}
      />
      {label ? <Label x={x + w / 2} y={y + h / 2} lines={label} c={c} size={size} mono={mono} color={labelColor ?? (faint ? c.muted : undefined)} /> : null}
      {children}
    </G>
  );
}

/** Straight arrow with a solid head at (x2, y2). */
export function Arrow({ x1, y1, x2, y2, c, dashed, color, head = 7 }: {
  x1: number; y1: number; x2: number; y2: number; c: FigureColors; dashed?: boolean; color?: string; head?: number;
}) {
  const stroke = color ?? c.accent;
  const a = Math.atan2(y2 - y1, x2 - x1);
  const bx = x2 - Math.cos(a) * head;
  const by = y2 - Math.sin(a) * head;
  const px = Math.sin(a) * head * 0.5;
  const py = -Math.cos(a) * head * 0.5;
  return (
    <G>
      <Line x1={x1} y1={y1} x2={bx} y2={by} stroke={stroke} strokeWidth={1.5} strokeDasharray={dashed ? '4 3' : undefined} />
      <Polygon points={`${x2},${y2} ${bx + px},${by + py} ${bx - px},${by - py}`} fill={stroke} />
    </G>
  );
}

/** Polyline arrow through points; head on the last segment. */
export function PathArrow({ pts, c, dashed, color }: { pts: [number, number][]; c: FigureColors; dashed?: boolean; color?: string }) {
  const stroke = color ?? c.accent;
  const segs = pts.slice(0, -2).map((p, i) => (
    <Line key={i} x1={p[0]} y1={p[1]} x2={pts[i + 1][0]} y2={pts[i + 1][1]} stroke={stroke} strokeWidth={1.5} strokeDasharray={dashed ? '4 3' : undefined} />
  ));
  const [a, b] = pts.slice(-2);
  return (
    <G>
      {segs}
      <Arrow x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} c={c} dashed={dashed} color={color} />
    </G>
  );
}

export function Wall({ x, y, h, c }: { x: number; y: number; h: number; c: FigureColors }) {
  return <Rect x={x} y={y} width={5} height={h} rx={1.5} fill={c.ink} opacity={0.85} />;
}
