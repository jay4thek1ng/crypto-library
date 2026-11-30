import { useEffect, useMemo, useState } from 'react';
import { ImageBackground, Pressable, ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { useRouter } from 'expo-router';
import { getDocumentAsync } from 'expo-document-picker';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';
import { hasBook } from '../src/books';
import { BookSpine, GOLD } from '../src/components/shelf/BookSpine';
import { FaceOutBook } from '../src/components/shelf/FaceOutBook';
import { ShelfRow } from '../src/components/shelf/ShelfRow';
import { SHELF_ORDER } from '../src/data/shelves';
import { asyncKv } from '../src/lib/async-kv';
import { useLibrary } from '../src/lib/library-context';
import { setPendingUpload } from '../src/lib/pending-upload';
import { papersOnShelf, searchPapers } from '../src/lib/search';
import type { LibraryItem } from '../src/types';

const BACK = require('../assets/wood/back.jpg');
const POST = require('../assets/wood/post.png');
const FEATURED = ['bitcoin', 'ethereum-white', 'solana', 'uniswap-v3', 'chainlink-v2', 'cosmos', 'polkadot', 'filecoin'];

type View_ = 'spines' | 'covers';
const SHELF_VIEW_KEY = 'shelf.view.v1';

export default function Bookshelf() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const library = useLibrary();
  const { width } = useWindowDimensions();
  const [query, setQuery] = useState('');
  const [mode, setModeState] = useState<View_>('covers');
  useEffect(() => {
    void asyncKv.getItem(SHELF_VIEW_KEY).then((v) => { if (v === 'spines' || v === 'covers') setModeState(v); }).catch(() => undefined);
  }, []);
  const setMode = (m: View_) => {
    setModeState(m);
    void asyncKv.setItem(SHELF_VIEW_KEY, m).catch(() => undefined);
  };

  const searched = useMemo(() => searchPapers(library.items, query), [library.items, query]);
  const hasQuery = query.trim().length > 0;
  const shelves = useMemo(
    () => SHELF_ORDER.map((shelf) => ({ shelf, papers: papersOnShelf(searched, shelf.key, 'year') })).filter((row) => row.papers.length > 0),
    [searched],
  );
  const featured = useMemo(() => {
    const reading = library.state.readingNow.map((id) => library.find(id)).filter((x): x is LibraryItem => x != null);
    const picks = FEATURED.map((id) => library.find(id)).filter((x): x is LibraryItem => x != null);
    const seen = new Set<string>();
    return [...picks.slice(0, 1), ...reading, ...picks.slice(1)].filter((x) => (seen.has(x.id) ? false : (seen.add(x.id), true)));
  }, [library]);
  const illustratedCount = library.items.filter((i) => hasBook(i.id)).length;

  const wide = width >= 760;
  const spineH = wide ? 210 : 172;
  const faceW = wide ? 128 : 104;
  const rowH = mode === 'covers' ? Math.round(faceW * 1.5) + 18 : spineH + 14;

  const open = (item: LibraryItem) => {
    if (hasBook(item.id)) router.push({ pathname: '/book/[id]', params: { id: item.id } });
    else router.push({ pathname: '/paper/[id]', params: { id: item.id } });
  };
  const details = (item: LibraryItem) => router.push({ pathname: '/paper/[id]', params: { id: item.id } });

  async function choosePdf() {
    const result = await getDocumentAsync({ type: 'application/pdf', copyToCacheDirectory: true, base64: false });
    if (result.canceled || !result.assets[0]) return;
    const asset = result.assets[0];
    setPendingUpload({ uri: asset.uri, name: asset.name, size: asset.size ?? asset.file?.size ?? 0, mimeType: asset.mimeType, webFile: asset.file });
    router.push('/upload');
  }

  const renderBook = (item: LibraryItem, forceFace = false) =>
    mode === 'covers' || forceFace ? (
      <FaceOutBook key={item.id} item={item} width={faceW} illustrated={hasBook(item.id)} onPress={() => open(item)} onLongPress={() => details(item)} />
    ) : (
      <BookSpine key={item.id} item={item} maxH={spineH} illustrated={hasBook(item.id)} onPress={() => open(item)} onLongPress={() => details(item)} />
    );

  return (
    <ImageBackground source={BACK} style={styles.screen} resizeMode="cover" imageStyle={styles.backImg}>
      <StatusBar style="light" />
      <ScrollView contentContainerStyle={{ paddingTop: insets.top, paddingBottom: insets.bottom + 36 }} keyboardShouldPersistTaps="handled">
        <View pointerEvents="none" style={StyleSheet.absoluteFill}>
          <Svg width="100%" height={520}>
            <Defs>
              <RadialGradient id="lamp" cx="50%" cy="0%" rx="75%" ry="100%">
                <Stop offset="0" stopColor="#FFD08A" stopOpacity="0.42" />
                <Stop offset="0.45" stopColor="#FFB45E" stopOpacity="0.12" />
                <Stop offset="1" stopColor="#FFB45E" stopOpacity="0" />
              </RadialGradient>
            </Defs>
            <Rect x="0" y="0" width="100%" height="520" fill="url(#lamp)" />
          </Svg>
        </View>
        <View style={styles.header}>
          <View style={styles.headTop}>
            <Text style={styles.kicker}>JESSE&apos;S</Text>
            <View style={styles.headActions}>
              <Pressable accessibilityRole="button" onPress={() => router.push('/classic')} hitSlop={8}><Text style={styles.headLink}>List</Text></Pressable>
              <Pressable accessibilityRole="button" onPress={() => router.push('/settings')} hitSlop={8}><Text style={styles.headLink}>Settings</Text></Pressable>
              <Pressable accessibilityRole="button" onPress={() => void choosePdf()} style={styles.uploadBtn}><Text style={styles.uploadText}>+ Upload</Text></Pressable>
            </View>
          </View>
          <Text style={styles.title}>Crypto White Paper Library</Text>
          <Text style={styles.sub}>{library.items.length} white papers · {illustratedCount} illustrated {illustratedCount === 1 ? 'edition' : 'editions'} ✦</Text>
          <View style={styles.searchRow}>
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="Find a book by title, project, author"
              placeholderTextColor="#8C7A5E"
              style={styles.search}
              autoCapitalize="none"
              autoCorrect={false}
              clearButtonMode="while-editing"
              accessibilityLabel="Search"
            />
            <View style={styles.toggle}>
              {(['covers', 'spines'] as View_[]).map((m) => (
                <Pressable key={m} accessibilityRole="button" accessibilityState={{ selected: mode === m }} onPress={() => setMode(m)} style={[styles.toggleBtn, mode === m && styles.toggleOn]}>
                  <Text style={[styles.toggleText, mode === m && styles.toggleTextOn]}>{m === 'spines' ? 'Spines' : 'Covers'}</Text>
                </Pressable>
              ))}
            </View>
          </View>
        </View>

        <View style={styles.case}>
          <ImageBackground source={POST} style={[styles.post, { left: 0 }]} imageStyle={styles.backImg} resizeMode="stretch" />
          <ImageBackground source={POST} style={[styles.post, { right: 0 }]} imageStyle={styles.backImg} resizeMode="stretch" />
          <LinearGradient pointerEvents="none" colors={['rgba(0,0,0,0.35)', 'rgba(0,0,0,0)', 'rgba(0,0,0,0)', 'rgba(0,0,0,0.35)']} locations={[0, 0.06, 0.94, 1]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={StyleSheet.absoluteFill} />
          {!hasQuery ? (
            <ShelfRow title="Start Here" meta="Tap a book to open it" height={Math.round(faceW * 1.5) + 18}>
              {featured.map((item) => renderBook(item, true))}
            </ShelfRow>
          ) : null}
          {shelves.map(({ shelf, papers }) => (
            <ShelfRow key={shelf.key} title={shelf.label} meta={`${papers.length}`} height={rowH}>
              {papers.map((item) => renderBook(item))}
            </ShelfRow>
          ))}
          {hasQuery && shelves.length === 0 ? <Text style={styles.empty}>No books match “{query.trim()}”.</Text> : null}
        </View>
        <Text style={styles.footer}>✦ marks an illustrated edition. Long-press any book for details. Other papers open as their original PDF.</Text>
      </ScrollView>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#3B2414' },
  backImg: { width: '100%', height: '100%' },
  header: { paddingHorizontal: 20, paddingTop: 14, paddingBottom: 12 },
  headTop: { flexDirection: 'row', alignItems: 'center' },
  kicker: { color: GOLD, fontSize: 11, letterSpacing: 3, fontWeight: '800' },
  headActions: { marginLeft: 'auto', flexDirection: 'row', alignItems: 'center', gap: 14 },
  headLink: { color: '#F2DDB4', fontSize: 14, fontWeight: '600' },
  uploadBtn: { backgroundColor: 'rgba(216,180,106,0.18)', borderColor: GOLD, borderWidth: 1, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 },
  uploadText: { color: '#F7E6C4', fontSize: 13, fontWeight: '700' },
  title: { color: '#FBEBCB', fontFamily: 'Literata_700Bold', fontSize: 28, lineHeight: 34, marginTop: 6, textShadowColor: 'rgba(0,0,0,0.6)', textShadowRadius: 6, textShadowOffset: { width: 0, height: 2 } },
  sub: { color: 'rgba(247,230,196,0.78)', fontSize: 13.5, marginTop: 4 },
  searchRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 14 },
  search: { flex: 1, backgroundColor: '#F6EBD3', borderRadius: 10, paddingHorizontal: 14, paddingVertical: 10, fontSize: 15, color: '#3A2A14', borderWidth: 1, borderColor: '#C9A869' },
  toggle: { flexDirection: 'row', backgroundColor: 'rgba(0,0,0,0.35)', borderRadius: 10, padding: 3, borderWidth: 1, borderColor: 'rgba(216,180,106,0.5)' },
  toggleBtn: { paddingHorizontal: 10, paddingVertical: 7, borderRadius: 8 },
  toggleOn: { backgroundColor: '#D8B46A' },
  toggleText: { color: '#F2DDB4', fontSize: 13, fontWeight: '600' },
  toggleTextOn: { color: '#3B2709', fontWeight: '800' },
  case: { marginHorizontal: 6, paddingHorizontal: 10, paddingBottom: 8, backgroundColor: 'rgba(20,10,4,0.28)', borderRadius: 6, overflow: 'hidden' },
  post: { position: 'absolute', top: 0, bottom: 0, width: 10, overflow: 'hidden' },
  empty: { color: '#F2DDB4', fontSize: 15, padding: 24, textAlign: 'center' },
  footer: { color: 'rgba(247,230,196,0.6)', fontSize: 12, lineHeight: 17, paddingHorizontal: 22, marginTop: 18 },
});
