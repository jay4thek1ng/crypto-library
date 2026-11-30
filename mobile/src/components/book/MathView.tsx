import { Fragment } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { MathNode } from '../../books/types';

export const MATH_FONTS = {
  italic: 'Literata_400Regular_Italic',
  regular: 'Literata_400Regular',
};

interface Ctx { size: number; color: string }

function Atom({ node, ctx }: { node: Extract<MathNode, { v: string }>; ctx: Ctx }) {
  const italic = node.t === 'v';
  const pad = node.t === 'o' && !['/', '!', '(', ')'].includes(node.v) ? ctx.size * 0.22 : 0;
  return (
    <Text
      style={{
        fontFamily: italic ? MATH_FONTS.italic : MATH_FONTS.regular,
        fontStyle: italic ? 'italic' : 'normal',
        fontSize: ctx.size,
        lineHeight: ctx.size * 1.25,
        color: ctx.color,
        paddingHorizontal: pad,
      }}
    >
      {node.v}
    </Text>
  );
}

export function MathRow({ nodes, size, color }: { nodes: MathNode[]; size: number; color: string }) {
  const ctx = { size, color };
  return (
    <View style={styles.row}>
      {nodes.map((node, i) => <Fragment key={i}><MathPart node={node} ctx={ctx} /></Fragment>)}
    </View>
  );
}

function MathPart({ node, ctx }: { node: MathNode; ctx: Ctx }) {
  const small = { ...ctx, size: ctx.size * 0.68 };
  switch (node.t) {
    case 'v':
    case 'n':
    case 'o':
    case 'x':
      return <Atom node={node} ctx={ctx} />;
    case 'frac':
      return (
        <View style={[styles.frac, { marginHorizontal: ctx.size * 0.2 }]}>
          <MathRow nodes={node.n} size={ctx.size * 0.9} color={ctx.color} />
          <View style={[styles.bar, { backgroundColor: ctx.color }]} />
          <MathRow nodes={node.d} size={ctx.size * 0.9} color={ctx.color} />
        </View>
      );
    case 'sup':
      return (
        <View style={styles.rowTop}>
          <MathRow nodes={node.b} size={ctx.size} color={ctx.color} />
          <View style={{ marginTop: -ctx.size * 0.12, marginLeft: 1 }}>
            <MathRow nodes={node.s} size={small.size} color={ctx.color} />
          </View>
        </View>
      );
    case 'sub':
      return (
        <View style={styles.rowBottom}>
          <MathRow nodes={node.b} size={ctx.size} color={ctx.color} />
          <View style={{ marginBottom: -ctx.size * 0.18, marginLeft: 1 }}>
            <MathRow nodes={node.s} size={small.size} color={ctx.color} />
          </View>
        </View>
      );
    case 'sum':
      return (
        <View style={[styles.sum, { marginHorizontal: ctx.size * 0.15 }]}>
          <MathRow nodes={node.to} size={small.size} color={ctx.color} />
          <Text style={{ fontFamily: MATH_FONTS.regular, fontSize: ctx.size * 1.7, lineHeight: ctx.size * 1.85, color: ctx.color }}>∑</Text>
          <MathRow nodes={node.from} size={small.size} color={ctx.color} />
        </View>
      );
    case 'paren':
      return (
        <View style={styles.row}>
          <Atom node={{ t: 'o', v: '(' }} ctx={ctx} />
          <MathRow nodes={node.c} size={ctx.size} color={ctx.color} />
          <Atom node={{ t: 'o', v: ')' }} ctx={ctx} />
        </View>
      );
    case 'cases': {
      const h = node.rows.length * ctx.size * 1.6;
      return (
        <View style={styles.row}>
          <Text style={{ fontFamily: MATH_FONTS.regular, fontSize: h * 0.9, lineHeight: h, color: ctx.color, marginRight: 4, transform: [{ scaleX: 0.55 }] }}>{'{'}</Text>
          <View style={{ marginRight: ctx.size * 1.1 }}>
            {node.rows.map((row, i) => (
              <View key={i} style={[styles.row, { height: ctx.size * 1.6 }]}><MathRow nodes={row.expr} size={ctx.size} color={ctx.color} /></View>
            ))}
          </View>
          <View>
            {node.rows.map((row, i) => (
              <View key={i} style={[styles.row, { height: ctx.size * 1.6 }]}><MathRow nodes={row.cond} size={ctx.size} color={ctx.color} /></View>
            ))}
          </View>
        </View>
      );
    }
  }
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', flexWrap: 'nowrap' },
  rowTop: { flexDirection: 'row', alignItems: 'flex-start' },
  rowBottom: { flexDirection: 'row', alignItems: 'flex-end' },
  frac: { alignItems: 'center' },
  bar: { height: 1.2, alignSelf: 'stretch', marginVertical: 2 },
  sum: { alignItems: 'center' },
});
