import type { ReactNode } from 'react';
import { Image, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { GOLD } from './BookSpine';

const PLANK = require('../../../assets/wood/plank.png');

/** One compartment of the bookcase: a brass plaque, the books, and the wooden plank they stand on. */
export function ShelfRow({ title, meta, height, children }: { title: string; meta?: string; height: number; children: ReactNode }) {
  return (
    <View style={styles.row}>
      <View style={styles.plaqueRow}>
        <LinearGradient colors={['#E9CC8A', '#B98D45', '#8E6A30']} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }} style={styles.plaque}>
          <Text style={styles.plaqueText} numberOfLines={1}>{title}</Text>
        </LinearGradient>
        {meta ? <Text style={styles.meta}>{meta}</Text> : null}
      </View>
      <View style={{ height }}>
        <LinearGradient pointerEvents="none" colors={['rgba(0,0,0,0.55)', 'rgba(0,0,0,0)']} style={styles.topShade} />
        <LinearGradient pointerEvents="none" colors={['rgba(255,196,120,0)', 'rgba(255,190,110,0.10)']} style={StyleSheet.absoluteFill} />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.books}>
          {children}
        </ScrollView>
      </View>
      <View style={styles.plankWrap}>
        <Image source={PLANK} style={styles.plank} resizeMode="stretch" />
        <View style={styles.lip} />
      </View>
      <LinearGradient pointerEvents="none" colors={['rgba(0,0,0,0.6)', 'rgba(0,0,0,0)']} style={styles.underShade} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { marginTop: 4 },
  plaqueRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 18, marginBottom: 8, marginTop: 10 },
  plaque: { borderRadius: 4, paddingHorizontal: 12, paddingVertical: 4, borderWidth: 1, borderColor: '#6E4F1F', shadowColor: '#000', shadowOpacity: 0.5, shadowRadius: 2, shadowOffset: { width: 0, height: 1 } },
  plaqueText: { color: '#3B2709', fontFamily: 'Literata_700Bold', fontSize: 13, letterSpacing: 0.6, textShadowColor: 'rgba(255,240,200,0.6)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 0 },
  meta: { color: 'rgba(247,233,207,0.72)', fontSize: 12, fontWeight: '600' },
  topShade: { position: 'absolute', left: 0, right: 0, top: 0, height: 22 },
  books: { alignItems: 'flex-end', paddingHorizontal: 18, gap: 3, paddingTop: 12, minHeight: '100%' },
  plankWrap: { height: 20, marginHorizontal: 0, shadowColor: '#000', shadowOpacity: 0.6, shadowRadius: 4, shadowOffset: { width: 0, height: 4 }, elevation: 6 },
  plank: { width: '100%', height: 14 },
  lip: { height: 6, backgroundColor: '#5A3418', borderBottomWidth: 1, borderBottomColor: GOLD + '55' },
  underShade: { height: 16 },
});
