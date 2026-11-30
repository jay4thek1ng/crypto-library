import { Linking, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { Block, Book, ListBlock, Span } from '../../books/types';
import type { BookTheme } from './book-theme';
import { Figure } from './Figure';
import { MathRow, mathWidth } from './MathView';

export const BOOK_FONTS = {
  body: 'Literata_400Regular',
  italic: 'Literata_400Regular_Italic',
  semibold: 'Literata_600SemiBold',
  bold: 'Literata_700Bold',
  boldItalic: 'Literata_700Bold_Italic',
  mono: 'monospace',
};

/** Lets very long unbroken tokens (hashes, 77-digit constants) wrap inside narrow table cells. Display only. */
const breakable = (cell: string) => cell.replace(/[^\s]{22,}/g, (tok) => tok.replace(/(.{16})/g, '$1\u200B'));

/** Renders inline spans (bold, italic, code, superscript, links) inside one Text. */
export function RichText({ text, rich, theme, fontSize, lineHeight }: { text: string; rich?: Span[]; theme: BookTheme; fontSize: number; lineHeight: number }) {
  if (!rich) return <>{text}</>;
  return (
    <>
      {rich.map((s, i) => {
        const style = [
          s.b ? { fontFamily: s.i ? BOOK_FONTS.boldItalic : BOOK_FONTS.bold } : s.i ? { fontFamily: BOOK_FONTS.italic, fontStyle: 'italic' as const } : null,
          s.code ? { fontFamily: BOOK_FONTS.mono, fontSize: fontSize * 0.86, backgroundColor: theme.codeBg } : null,
          s.sup || s.sub ? { fontSize: fontSize * 0.68, lineHeight } : null,
          s.href ? { color: theme.accent, textDecorationLine: 'underline' as const, textDecorationColor: theme.rule } : null,
        ];
        const content = s.t;
        return (
          <Text key={i} style={style} onPress={s.href ? () => void Linking.openURL(s.href!) : undefined} suppressHighlighting>
            {s.sup ? <Text style={styles.supLift}>{content}</Text> : s.sub ? <Text style={styles.subDrop}>{content}</Text> : content}
          </Text>
        );
      })}
    </>
  );
}

function ListView({ list, theme, fontSize, lineHeight, depth }: { list: ListBlock; theme: BookTheme; fontSize: number; lineHeight: number; depth: number }) {
  const gap = Math.round(fontSize * 0.85);
  const body = { fontFamily: BOOK_FONTS.body, fontSize, lineHeight, color: theme.ink };
  const start = list.start ?? 1;
  return (
    <View style={{ gap: gap * 0.5, marginTop: depth ? gap * 0.5 : 0 }}>
      {list.items.map((item, i) => (
        <View key={i} style={styles.li}>
          <Text style={[body, { width: list.type === 'ol' ? 30 : 20, color: theme.accent, fontFamily: BOOK_FONTS.semibold }]}>
            {list.type === 'ol' ? (depth ? `${String.fromCharCode(97 + i)}.` : `${start + i}.`) : depth ? '◦' : '•'}
          </Text>
          <View style={styles.liText}>
            <Text style={body}><RichText text={item.text} rich={item.rich} theme={theme} fontSize={fontSize} lineHeight={lineHeight} /></Text>
            {item.sub ? <ListView list={item.sub} theme={theme} fontSize={fontSize} lineHeight={lineHeight} depth={depth + 1} /> : null}
          </View>
        </View>
      ))}
    </View>
  );
}

interface Props { block: Block; theme: BookTheme; fontSize: number; lineHeight: number; width: number; cont?: boolean; first?: boolean; fitH?: number }

export function BlockView({ block, theme, fontSize, lineHeight, width, cont, first, fitH }: Props) {
  const gap = Math.round(fontSize * 0.85);
  const body = { fontFamily: BOOK_FONTS.body, fontSize, lineHeight, color: theme.ink };
  switch (block.type) {
    case 'p':
      return (
        <Text style={[body, { marginBottom: gap }]}>
          {!cont && !first ? '\u2003' : ''}
          <RichText text={block.text} rich={block.rich} theme={theme} fontSize={fontSize} lineHeight={lineHeight} />
        </Text>
      );
    case 'note':
      return (
        <Text style={[body, { fontFamily: BOOK_FONTS.italic, fontStyle: 'italic', fontSize: fontSize * 0.92, lineHeight: lineHeight * 0.92, color: theme.ink2, marginBottom: gap, textAlign: 'center', paddingHorizontal: 6 }]}>
          <RichText text={block.text} rich={block.rich} theme={theme} fontSize={fontSize * 0.92} lineHeight={lineHeight * 0.92} />
        </Text>
      );
    case 'h': {
      const size = fontSize * (block.level <= 3 ? 1.18 : 1.05);
      return (
        <Text style={{ fontFamily: block.level <= 3 ? BOOK_FONTS.bold : BOOK_FONTS.semibold, fontSize: size, lineHeight: Math.round(size * 1.35), color: block.level <= 3 ? theme.ink : theme.accent, marginTop: gap * 0.9, marginBottom: gap * 0.8 }}>
          {block.text}
        </Text>
      );
    }
    case 'ol':
    case 'ul':
      return (
        <View style={{ marginBottom: gap }}>
          <ListView list={block} theme={theme} fontSize={fontSize} lineHeight={lineHeight} depth={0} />
        </View>
      );
    case 'figure':
      return (
        <View style={[styles.figure, { marginVertical: gap, borderColor: theme.rule }]}>
          <Figure id={block.figure} alt={block.alt} width={width - 8} maxHeight={fitH} colors={theme.figure} />
        </View>
      );
    case 'math': {
      const lines = [block.eq, ...(block.more ?? [])];
      const base = fontSize * (block.more ? 1.05 : 1.2);
      const room = width - (block.tag ? 34 : 0) - 8;
      const widest = Math.max(...lines.map((line) => mathWidth(line, base)));
      // Shrink an equation that would not fit the page, down to 70%; beyond that it scrolls sideways.
      const size = widest > room ? Math.max(base * 0.7, base * (room / widest)) : base;
      return (
        <View style={styles.mathWrap}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.mathScroll} contentContainerStyle={[styles.math, { minWidth: width - (block.tag ? 34 : 0), paddingVertical: gap * 0.8 }]}>
            <View style={{ gap: gap * 0.6 }}>
              {lines.map((line, i) => <MathRow key={i} nodes={line} size={size} color={theme.ink} />)}
            </View>
          </ScrollView>
          {block.tag ? <Text style={[styles.tag, { color: theme.ink2, fontSize: fontSize * 0.86 }]}>({block.tag})</Text> : null}
        </View>
      );
    }
    case 'fn':
      return (
        <Text style={[body, { fontSize: fontSize * 0.8, lineHeight: lineHeight * 0.8, color: theme.ink2, marginBottom: gap * 0.8, borderLeftWidth: 2, borderLeftColor: theme.rule, paddingLeft: 10 }]}>
          <Text style={{ color: theme.accent, fontFamily: BOOK_FONTS.semibold }}>{block.n}  </Text>
          <RichText text={block.text} rich={block.rich} theme={theme} fontSize={fontSize * 0.8} lineHeight={lineHeight * 0.8} />
        </Text>
      );
    case 'defs':
      return (
        <View style={[styles.defs, { borderLeftColor: theme.accent, marginVertical: gap * 0.6, marginBottom: gap }]}>
          {block.items.map((item, i) => (
            <View key={i} style={styles.defRow}>
              <View style={styles.defTerm}><MathRow nodes={item.term} size={fontSize} color={theme.ink} /></View>
              <Text style={[body, styles.defText]}>= {item.def}</Text>
            </View>
          ))}
        </View>
      );
    case 'code':
      return (
        <ScrollView horizontal style={[styles.code, { backgroundColor: theme.codeBg, borderColor: theme.rule, marginBottom: gap }]} contentContainerStyle={styles.codeIn}>
          <Text style={{ fontFamily: BOOK_FONTS.mono, fontSize: 12.5, lineHeight: 19, color: theme.ink }}>{block.text}</Text>
        </ScrollView>
      );
    case 'table':
      if (block.head) {
        // Columns of figures line up on the right; columns of words read better left-aligned.
        const numeric = block.head.map((_, j) => j > 0 && block.rows.every((r) => /^[\s\d.,%×*+−-]*X?$/.test(r[j] ?? '')));
        const align = (j: number) => (j === 0 ? styles.tdFirst : numeric[j] ? null : styles.tdLeft);
        return (
          <View style={[styles.table, styles.tableWide, { borderColor: theme.rule, marginBottom: gap }]}>
            <View style={[styles.trFlex, styles.trHead, { backgroundColor: theme.codeBg }]}>
              {block.head.map((cell, j) => <Text key={j} style={[styles.tdFlex, align(j), { color: theme.accent, fontFamily: BOOK_FONTS.semibold }]}>{breakable(cell)}</Text>)}
            </View>
            {block.rows.map((row, i) => (
              <View key={i} style={[styles.trFlex, { borderTopColor: theme.rule }]}>
                {row.map((cell, j) => <Text key={j} style={[styles.tdFlex, align(j), { color: theme.ink, fontFamily: j === 0 ? BOOK_FONTS.body : BOOK_FONTS.mono }]}>{breakable(cell)}</Text>)}
              </View>
            ))}
          </View>
        );
      }
      return (
        <View style={[styles.table, { borderColor: theme.rule, marginBottom: gap }]}>
          <Text style={[styles.tableTitle, { color: theme.accent, fontFamily: BOOK_FONTS.semibold }]}>{block.title}</Text>
          {block.rows.map((row, i) => (
            <View key={i} style={[styles.tr, { borderTopColor: theme.rule }, i % 2 === 1 && { backgroundColor: theme.codeBg }]}>
              {row.map((cell, j) => (
                <Text key={j} style={[styles.td, { color: theme.ink, fontFamily: BOOK_FONTS.mono }]}>{cell}</Text>
              ))}
            </View>
          ))}
        </View>
      );
    case 'refs': {
      // Author-year keys ([Max13a]) need a wider label column than numbers ([1]).
      const labelW = Math.max(30, ...block.items.map((r) => String(r.n).length * fontSize * 0.86 * 0.55 + 14));
      return (
        <View style={{ gap: gap * 0.6 }}>
          {block.items.map((ref) => (
            <View key={ref.n} style={styles.li}>
              <Text style={[body, { fontSize: fontSize * 0.86, lineHeight: lineHeight * 0.86, color: theme.accent, width: labelW }]}>[{ref.n}]</Text>
              <Text style={[body, styles.liText, { fontSize: fontSize * 0.86, lineHeight: lineHeight * 0.86, color: theme.ink2 }]}>{ref.text}</Text>
            </View>
          ))}
        </View>
      );
    }
  }
}

export function ChapterHeading({ book, index, theme, fontSize }: { book: Book; index: number; theme: BookTheme; fontSize: number }) {
  const chapter = book.chapters[index];
  return (
    <View style={{ minHeight: Math.round(fontSize * 5.2), justifyContent: 'flex-end', paddingBottom: fontSize * 0.9 }}>
      <Text style={{ fontFamily: BOOK_FONTS.semibold, fontSize: 12, letterSpacing: 2.4, color: theme.accent, textTransform: 'uppercase' }}>
        {chapter.kicker ?? (chapter.number != null ? `Section ${chapter.number}` : chapter.title === 'Abstract' ? 'Summary' : 'Sources')}
      </Text>
      <Text style={{ fontFamily: BOOK_FONTS.bold, fontSize: chapter.title.length > 44 ? fontSize * 1.2 : fontSize * 1.45, lineHeight: chapter.title.length > 44 ? fontSize * 1.5 : fontSize * 1.8, color: theme.ink, marginTop: 4 }} numberOfLines={2}>
        {chapter.title}
      </Text>
      <View style={{ height: 2, width: 44, backgroundColor: theme.accent, marginTop: 8, borderRadius: 1 }} />
    </View>
  );
}

const styles = StyleSheet.create({
  li: { flexDirection: 'row', alignItems: 'flex-start' },
  supLift: { position: 'relative', top: -6 },
  subDrop: { position: 'relative', top: 3 },
  tableWide: { alignSelf: 'stretch' },
  trHead: { minHeight: 30, borderTopWidth: 0 },
  trFlex: { flexDirection: 'row', borderTopWidth: StyleSheet.hairlineWidth, paddingHorizontal: 12, minHeight: 25, paddingVertical: 4, alignItems: 'center' },
  tdFlex: { flex: 1, fontSize: 12, lineHeight: 16, textAlign: 'right' },
  tdFirst: { flex: 1.7, textAlign: 'left' },
  tdLeft: { textAlign: 'left', paddingLeft: 8 },
  liText: { flex: 1 },
  figure: { borderTopWidth: StyleSheet.hairlineWidth, borderBottomWidth: StyleSheet.hairlineWidth, paddingVertical: 10, alignItems: 'center' },
  math: { alignItems: 'center', justifyContent: 'center' },
  mathWrap: { flexDirection: 'row', alignItems: 'center' },
  mathScroll: { flex: 1 },
  tag: { width: 34, textAlign: 'right' },
  defs: { borderLeftWidth: 3, paddingLeft: 12, gap: 6 },
  defRow: { flexDirection: 'row', alignItems: 'flex-start' },
  defTerm: { width: 30, paddingTop: 2 },
  defText: { flex: 1 },
  code: { borderWidth: StyleSheet.hairlineWidth, borderRadius: 8 },
  codeIn: { padding: 14 },
  table: { borderWidth: StyleSheet.hairlineWidth, borderRadius: 8, overflow: 'hidden', alignSelf: 'flex-start', minWidth: 220 },
  tableTitle: { fontSize: 13, paddingHorizontal: 12, paddingVertical: 6 },
  tr: { flexDirection: 'row', borderTopWidth: StyleSheet.hairlineWidth, paddingHorizontal: 12, height: 25, alignItems: 'center' },
  td: { fontSize: 12.5, width: 104 },
});
