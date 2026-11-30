import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import type { LibraryItem } from '../../types';
import { Cover } from '../Cover';
import { GOLD } from './BookSpine';

interface Props { item: LibraryItem; width: number; illustrated: boolean; onPress: () => void; onLongPress: () => void }

function FaceOutBookBase({ item, width, illustrated, onPress, onLongPress }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${item.title}${illustrated ? ', illustrated edition' : ''}`}
      onPress={onPress}
      onLongPress={onLongPress}
      style={({ pressed }) => [styles.wrap, { width, transform: [{ translateY: pressed ? -8 : 0 }, { scale: pressed ? 1.03 : 1 }] }]}
    >
      <View style={styles.shadow}>
        <Cover item={item} width={width} />
        <LinearGradient
          pointerEvents="none"
          colors={['rgba(0,0,0,0.45)', 'rgba(255,255,255,0.12)', 'rgba(0,0,0,0)']}
          locations={[0, 0.05, 0.12]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={[StyleSheet.absoluteFill, styles.round]}
        />
        <LinearGradient pointerEvents="none" colors={['rgba(255,214,150,0.18)', 'rgba(0,0,0,0)']} start={{ x: 0.5, y: 0 }} end={{ x: 0.5, y: 0.5 }} style={[StyleSheet.absoluteFill, styles.round]} />
      </View>
      {illustrated ? (
        <View style={styles.ribbon}>
          <Text style={styles.ribbonText}>ILLUSTRATED</Text>
        </View>
      ) : null}
    </Pressable>
  );
}

export const FaceOutBook = memo(FaceOutBookBase);

const styles = StyleSheet.create({
  wrap: {},
  shadow: { shadowColor: '#000', shadowOpacity: 0.55, shadowRadius: 8, shadowOffset: { width: 3, height: 4 }, elevation: 6, borderRadius: 8 },
  round: { borderRadius: 6, borderTopRightRadius: 12, borderBottomRightRadius: 12 },
  ribbon: { position: 'absolute', top: 10, left: -4, backgroundColor: '#9E2B25', paddingHorizontal: 7, paddingVertical: 3, borderTopRightRadius: 3, borderBottomRightRadius: 3, borderWidth: 1, borderColor: GOLD },
  ribbonText: { color: '#FBEBCB', fontSize: 9, fontWeight: '800', letterSpacing: 1.2 },
});
