import { memo } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { COVERS } from '../../data/covers';
import { SHELVES } from '../../data/shelves';
import type { LibraryItem } from '../../types';
import { spineLabel, spineSize } from './spine-layout';

export const GOLD = '#D8B46A';

interface Props { item: LibraryItem; maxH: number; illustrated: boolean; onPress: () => void; onLongPress: () => void }

function BookSpineBase({ item, maxH, illustrated, onPress, onLongPress }: Props) {
  const { width, height } = spineSize(item, maxH);
  const shelf = SHELVES[item.shelf];
  const source = item.coverUri ? { uri: item.coverUri } : item.cover ? COVERS[item.cover] : undefined;
  const label = spineLabel(item);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${item.title}${illustrated ? ', illustrated edition' : ''}`}
      accessibilityHint="Opens the book. Long press for details."
      onPress={onPress}
      onLongPress={onLongPress}
      style={({ pressed }) => [styles.spine, { width, height, backgroundColor: shelf.from, transform: [{ translateY: pressed ? -10 : 0 }] }]}
    >
      {source ? <Image source={source} style={{ position: 'absolute', top: -height * 0.08, left: -(height * 1.1 - width) / 2, width: height * 1.1, height: height * 1.65 }} resizeMode="cover" /> : null}
      <LinearGradient colors={[shelf.from, shelf.to]} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }} style={[StyleSheet.absoluteFill, { opacity: source ? 0.45 : 1 }]} />
      <LinearGradient
        colors={['rgba(0,0,0,0.55)', 'rgba(255,255,255,0.16)', 'rgba(0,0,0,0.04)', 'rgba(0,0,0,0.55)']}
        locations={[0, 0.3, 0.62, 1]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={StyleSheet.absoluteFill}
      />
      <View style={[styles.band, { top: 9 }]} />
      <View style={[styles.band, { top: 13, height: 1 }]} />
      <Text style={styles.ticker} numberOfLines={1}>{item.ticker || '•'}</Text>
      <View style={[styles.titleBox, { width: height - 64, height: width, left: (width - (height - 64)) / 2, top: 28 + (height - 64) / 2 - width / 2 }]}>
        <Text style={[styles.title, { fontSize: width >= 38 ? 12.5 : 11.5 }]} numberOfLines={1}>{label}</Text>
      </View>
      <View style={[styles.band, { bottom: 22, height: 1 }]} />
      <View style={[styles.band, { bottom: 18 }]} />
      {illustrated ? <Text style={styles.star}>✦</Text> : null}
    </Pressable>
  );
}

export const BookSpine = memo(BookSpineBase);

const styles = StyleSheet.create({
  spine: {
    borderTopLeftRadius: 3,
    borderTopRightRadius: 3,
    borderBottomLeftRadius: 1,
    borderBottomRightRadius: 1,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.5,
    shadowRadius: 3,
    shadowOffset: { width: 2, height: 0 },
    elevation: 3,
  },
  band: { position: 'absolute', left: 0, right: 0, height: 2, backgroundColor: GOLD, opacity: 0.85 },
  ticker: { position: 'absolute', top: 16, left: 0, right: 0, textAlign: 'center', color: '#F7E6C4', fontSize: 8.5, fontWeight: '800', letterSpacing: 0.6 },
  titleBox: { position: 'absolute', alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '-90deg' }] },
  title: { color: '#FBF0DA', fontFamily: 'Literata_600SemiBold', textShadowColor: 'rgba(0,0,0,0.75)', textShadowRadius: 3, textShadowOffset: { width: 0, height: 1 } },
  star: { position: 'absolute', bottom: 2, left: 0, right: 0, textAlign: 'center', color: GOLD, fontSize: 11 },
});
