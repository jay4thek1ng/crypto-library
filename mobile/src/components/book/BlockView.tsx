import { ScrollView, StyleSheet, Text, View } from 'react-native';
import type { Block, Book } from '../../books/types';
import type { BookTheme } from './book-theme';
import { Figure } from './Figure';
import { MathRow } from './MathView';

export const BOOK_FONTS = {
  body: 'Literata_400Regular',
  italic: 'Literata_400Regular_Italic',
  semibold: 'Literata_600SemiBold',
  bold: 'Literata_700Bold',
  mono: 'monospace',
};

interface Props { block: Block; theme: BookTheme; fontSize: number; lineHeight: number; width: number; cont?: boolean; first?: boolean; fitH?: number }

export function BlockView({ block, theme, fontSize, lineHeight, width, cont, first, fitH }: Props) {
  const gap = Math.round(fontSize * 0.85);
  const body = { fontFamily: BOOK_FONTS.body, fontSize, lineHeight, color: theme.ink };
  switch (block.type) {
    case 'p':
      return (
        <Text style={[body, { marginBottom: gap }]}>
          {!cont && !first ? '\u2003' : ''}
          {block.text}
        </Text>
      );
    case 'ol':
      return (
        <View style={{ marginBottom: gap, gap: gap * 0.5 }}>
          {block.items.map((item, i) => (
            <View key={i} style={styles.li}>
              <Text style={[body, styles.liNum, { color: theme.accent, fontFamily: BOOK_FONTS.semibold }]}>{i + 1})</Text>
              <Text style={[body, styles.liText]}>{item}</Text>
            </View>
          ))}
        </View>
      );
    case 'figure':
      return (
        <View style={[styles.figure, { marginVertical: gap, borderColor: theme.rule }]}>
          <Figure id={block.figure} alt={block.alt} width={width - 8} maxHeight={fitH} colors={theme.figure} />
        </View>
      );
    case 'math':
      return (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={[styles.math, { minWidth: width, paddingVertical: gap * 0.8 }]}>
          <MathRow nodes={block.eq} size={fontSize * 1.2} color={theme.ink} />
        </ScrollView>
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
    case 'refs':
      return (
        <View style={{ gap: gap * 0.6 }}>
          {block.items.map((ref) => (
            <View key={ref.n} style={styles.li}>
              <Text style={[body, { fontSize: fontSize * 0.86, lineHeight: lineHeight * 0.86, color: theme.accent, width: 30 }]}>[{ref.n}]</Text>
              <Text style={[body, styles.liText, { fontSize: fontSize * 0.86, lineHeight: lineHeight * 0.86, color: theme.ink2 }]}>{ref.text}</Text>
            </View>
          ))}
        </View>
      );
  }
}

export function ChapterHeading({ book, index, theme, fontSize }: { book: Book; index: number; theme: BookTheme; fontSize: number }) {
  const chapter = book.chapters[index];
  return (
    <View style={{ height: Math.round(fontSize * 5.2), justifyContent: 'flex-end', paddingBottom: fontSize * 0.9 }}>
      <Text style={{ fontFamily: BOOK_FONTS.semibold, fontSize: 12, letterSpacing: 2.4, color: theme.accent, textTransform: 'uppercase' }}>
        {chapter.number != null ? `Section ${chapter.number}` : chapter.title === 'Abstract' ? 'Summary' : 'Sources'}
      </Text>
      <Text style={{ fontFamily: BOOK_FONTS.bold, fontSize: fontSize * 1.45, lineHeight: fontSize * 1.8, color: theme.ink, marginTop: 4 }} numberOfLines={2}>
        {chapter.title}
      </Text>
      <View style={{ height: 2, width: 44, backgroundColor: theme.accent, marginTop: 8, borderRadius: 1 }} />
    </View>
  );
}

const styles = StyleSheet.create({
  li: { flexDirection: 'row', alignItems: 'flex-start' },
  liNum: { width: 28 },
  liText: { flex: 1 },
  figure: { borderTopWidth: StyleSheet.hairlineWidth, borderBottomWidth: StyleSheet.hairlineWidth, paddingVertical: 10, alignItems: 'center' },
  math: { alignItems: 'center', justifyContent: 'center' },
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
