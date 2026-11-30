import type { ComponentType } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg from 'react-native-svg';
import { FIGURE_ASPECT } from '../../books/figure-sizes';
import * as BTC from './BitcoinFigures';
import type { FigureColors } from './svg-kit';

const FIGURES: Record<string, ComponentType<{ c: FigureColors }>> = {
  'bitcoin-transactions': BTC.Transactions,
  'bitcoin-timestamp': BTC.Timestamp,
  'bitcoin-pow': BTC.ProofOfWork,
  'bitcoin-merkle': BTC.Merkle,
  'bitcoin-spv': BTC.SimplifiedPaymentVerification,
  'bitcoin-combining': BTC.CombiningValue,
  'bitcoin-privacy': BTC.Privacy,
};

export function Figure({ id, alt, width, maxHeight, colors }: { id: string; alt: string; width: number; maxHeight?: number; colors: FigureColors }) {
  const Body = FIGURES[id];
  const aspect = FIGURE_ASPECT[id] ?? 0.6;
  const w = Math.min(width, 560, maxHeight ? maxHeight / aspect : Infinity);
  if (!Body) {
    return <Text style={{ color: colors.muted }}>[Figure {id} not available]</Text>;
  }
  return (
    <View style={[styles.wrap, { width: w }]} accessible accessibilityRole="image" accessibilityLabel={alt}>
      <Svg width={w} height={w * aspect} viewBox={`0 0 360 ${360 * aspect}`}>
        <Body c={colors} />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignSelf: 'center' },
});
