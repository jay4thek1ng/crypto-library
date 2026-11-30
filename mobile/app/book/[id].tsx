import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Image,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getBook } from '../../src/books';
import { useReducedMotion } from '../../src/lib/reduced-motion';
import { chapterStarts, paginate } from '../../src/books/paginate';
import type { Book, Page } from '../../src/books/types';
import { BOOK_THEMES, type BookTheme } from '../../src/components/book/book-theme';
import { BlockView, BOOK_FONTS, ChapterHeading } from '../../src/components/book/BlockView';
import { COVERS } from '../../src/data/covers';
import { useLibrary } from '../../src/lib/library-context';
import type { ReaderThemeMode } from '../../src/lib/storage';

const FONT_SIZES = [15, 17, 19, 21];
const TOP_BAR = 50;
const BOTTOM_BAR = 54;

export default function BookReader() {
  const params = useLocalSearchParams<{ id: string; page?: string; theme?: string; contents?: string }>();
  const id = typeof params.id === 'string' ? params.id : '';
  const book = getBook(id);
  const router = useRouter();
  if (!book) {
    return (
      <View style={styles.missing}>
        <Text style={styles.missingText}>This book has no illustrated edition yet.</Text>
        <Text style={styles.missingLink} onPress={() => router.replace({ pathname: '/paper/[id]', params: { id } })}>Open the PDF instead</Text>
      </View>
    );
  }
  return <Reader book={book} params={params} />;
}

function Reader({ book, params }: { book: Book; params: { page?: string; theme?: string; contents?: string } }) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const library = useLibrary();
  const { width, height } = useWindowDimensions();
  const paramTheme = params.theme === 'white' || params.theme === 'sepia' || params.theme === 'dark' ? (params.theme as ReaderThemeMode) : null;
  const theme = BOOK_THEMES[paramTheme ?? library.readerTheme];
  const [sizeIdx, setSizeIdx] = useState(width >= 700 ? 2 : 1);
  const fontSize = FONT_SIZES[sizeIdx];
  const lineHeight = Math.round(fontSize * 1.62);
  const [showContents, setShowContents] = useState(params.contents === '1');
  const [showType, setShowType] = useState(false);
  const reduceMotion = useReducedMotion();

  const pageW = width;
  const pageH = height - insets.top - insets.bottom - TOP_BAR - BOTTOM_BAR;
  const sheetMargin = width >= 700 ? 28 : 10;
  const padX = width >= 700 ? 48 : 22;
  const padY = width >= 700 ? 36 : 22;
  const sheetW = Math.min(pageW - sheetMargin * 2, 760);
  const columnW = sheetW - padX * 2;
  const contentH = pageH - 16 - padY * 2 - 22; // sheet inset, padding, folio line

  const pages = useMemo(
    () => paginate(book, { width: columnW, height: contentH, fontSize, lineHeight }),
    [book, columnW, contentH, fontSize, lineHeight],
  );
  const starts = useMemo(() => chapterStarts(pages), [pages]);
  const progressKey = `book:${book.id}`;
  const initial = useMemo(() => {
    const fromParam = params.page ? Number(params.page) : NaN;
    if (Number.isFinite(fromParam)) return Math.max(0, Math.min(pages.length - 1, fromParam));
    return 0;
    // Only on first layout.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [index, setIndex] = useState(initial);
  const [scrollX] = useState(() => new Animated.Value(initial * pageW));
  const listRef = useRef<{ scrollTo: (o: { x: number; y: number; animated?: boolean }) => void } | null>(null);

  useEffect(() => {
    library.touchReading(book.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [book.id]);

  const goTo = useCallback((i: number, animated = true) => {
    const next = Math.max(0, Math.min(pages.length - 1, i));
    listRef.current?.scrollTo({ x: next * pageW, y: 0, animated });
    setIndex(next);
  }, [pageW, pages.length]);

  // Keep the same page when the layout changes (rotation, font size).
  useEffect(() => {
    const t = setTimeout(() => goTo(Math.min(index, pages.length - 1), false), 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pageW, pages.length]);

  useEffect(() => {
    if (index > 1) library.setProgress(progressKey, index);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index]);

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === 'PageDown') goTo(index + 1);
      if (e.key === 'ArrowLeft' || e.key === 'PageUp') goTo(index - 1);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [goTo, index]);

  const onScroll = Animated.event([{ nativeEvent: { contentOffset: { x: scrollX } } }], {
    useNativeDriver: Platform.OS !== 'web',
    listener: (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      const i = Math.round(e.nativeEvent.contentOffset.x / pageW);
      if (i !== index) setIndex(i);
    },
  });

  const page = pages[index];
  const chapterIdx = page && page.kind === 'content' ? page.chapter : -1;
  const chapter = chapterIdx >= 0 ? book.chapters[chapterIdx] : null;
  const contentPages = pages.length - 2;
  const coverSrc = COVERS[book.id];

  return (
    <View style={[styles.screen, { backgroundColor: theme.canvas, paddingTop: insets.top }]}>
      <StatusBar style={theme.barStyle} />
      <View style={[styles.topBar, { backgroundColor: theme.chromeBg, borderBottomColor: theme.chromeBorder }]}>
        <Pressable accessibilityRole="button" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} hitSlop={10}>
          <Text style={[styles.barLink, { color: theme.accent }]}>‹ Shelf</Text>
        </Pressable>
        <Text style={[styles.barTitle, { color: theme.ink2 }]} numberOfLines={1}>{book.title.split(':')[0]}</Text>
        <View style={styles.barRight}>
          <Pressable accessibilityRole="button" accessibilityLabel="Contents" onPress={() => setShowContents(true)} hitSlop={8} style={[styles.barBtn, { borderColor: theme.chromeBorder }]}>
            <Text style={[styles.barBtnText, { color: theme.ink }]}>☰</Text>
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel="Text and theme" onPress={() => setShowType((v) => !v)} hitSlop={8} style={[styles.barBtn, { borderColor: theme.chromeBorder }]}>
            <Text style={[styles.barBtnText, { color: theme.ink, fontFamily: BOOK_FONTS.semibold }]}>Aa</Text>
          </Pressable>
        </View>
      </View>

      <Animated.ScrollView
        ref={listRef as never}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        scrollEventThrottle={16}
        onScroll={onScroll}
        contentOffset={{ x: initial * pageW, y: 0 }}
        style={{ height: pageH, flexGrow: 0 }}
        decelerationRate="fast"
      >
        {pages.map((p, i) => (
          <PageCell
            key={i}
            i={i}
            near={Math.abs(i - index) <= 2}
            scrollX={scrollX}
            pageW={pageW}
            pageH={pageH}
            sheetW={sheetW}
            padX={padX}
            padY={padY}
            theme={theme}
            reduceMotion={reduceMotion}
          >
            {p.kind === 'cover' ? (
              <CoverPage reduceMotion={reduceMotion} book={book} source={coverSrc} theme={theme} h={pageH - 16 - padY * 2} onOpen={() => goTo(1)} sections={book.chapters.length} />
            ) : p.kind === 'title' ? (
              <TitlePage book={book} theme={theme} fontSize={fontSize} />
            ) : (
              <ContentPage page={p} book={book} theme={theme} fontSize={fontSize} lineHeight={lineHeight} width={columnW} folio={i - 1} total={contentPages} />
            )}
          </PageCell>
        ))}
      </Animated.ScrollView>

      <View style={[styles.bottomBar, { backgroundColor: theme.chromeBg, borderTopColor: theme.chromeBorder, paddingBottom: insets.bottom }]}>
        <View style={[styles.track, { backgroundColor: theme.rule }]}>
          <View style={[styles.trackFill, { backgroundColor: theme.accent, width: `${(index / Math.max(1, pages.length - 1)) * 100}%` }]} />
        </View>
        <View style={styles.bottomRow}>
          <Pressable accessibilityRole="button" accessibilityLabel="Previous page" onPress={() => goTo(index - 1)} hitSlop={10} disabled={index === 0}>
            <Text style={[styles.turn, { color: index === 0 ? theme.rule : theme.accent }]}>‹</Text>
          </Pressable>
          <Text style={[styles.where, { color: theme.ink2 }]} numberOfLines={1}>
            {page?.kind === 'cover' ? 'Cover' : page?.kind === 'title' ? 'Title page' : `${chapter?.number != null ? `§${chapter.number} · ` : ''}${chapter?.title ?? ''}  ·  ${index - 1} of ${contentPages}`}
          </Text>
          <Pressable accessibilityRole="button" accessibilityLabel="Next page" onPress={() => goTo(index + 1)} hitSlop={10} disabled={index >= pages.length - 1}>
            <Text style={[styles.turn, { color: index >= pages.length - 1 ? theme.rule : theme.accent }]}>›</Text>
          </Pressable>
        </View>
      </View>

      {showType ? (
        <View style={[styles.typePanel, { top: insets.top + TOP_BAR + 6, backgroundColor: theme.page, borderColor: theme.chromeBorder }]}>
          <Text style={[styles.panelLabel, { color: theme.ink2 }]}>Page color</Text>
          <View style={styles.swatches}>
            {(Object.keys(BOOK_THEMES) as ReaderThemeMode[]).map((key) => {
              const t = BOOK_THEMES[key];
              const on = key === theme.key;
              return (
                <Pressable key={key} accessibilityRole="button" accessibilityLabel={`${t.label} pages`} onPress={() => library.setReaderTheme(key)} style={[styles.swatch, { backgroundColor: t.page, borderColor: on ? theme.accent : t.rule, borderWidth: on ? 2 : 1 }]}>
                  <Text style={{ color: t.ink, fontFamily: BOOK_FONTS.semibold, fontSize: 15 }}>Aa</Text>
                  <Text style={{ color: t.ink2, fontSize: 11 }}>{t.label}</Text>
                </Pressable>
              );
            })}
          </View>
          <Text style={[styles.panelLabel, { color: theme.ink2 }]}>Text size</Text>
          <View style={styles.sizes}>
            <Pressable accessibilityRole="button" accessibilityLabel="Smaller text" onPress={() => setSizeIdx((v) => Math.max(0, v - 1))} style={[styles.sizeBtn, { borderColor: theme.rule }]}>
              <Text style={{ color: theme.ink, fontFamily: BOOK_FONTS.body, fontSize: 14 }}>A−</Text>
            </Pressable>
            <Text style={{ color: theme.ink2, fontSize: 13 }}>{fontSize}px</Text>
            <Pressable accessibilityRole="button" accessibilityLabel="Larger text" onPress={() => setSizeIdx((v) => Math.min(FONT_SIZES.length - 1, v + 1))} style={[styles.sizeBtn, { borderColor: theme.rule }]}>
              <Text style={{ color: theme.ink, fontFamily: BOOK_FONTS.body, fontSize: 19 }}>A+</Text>
            </Pressable>
          </View>
        </View>
      ) : null}

      <Modal visible={showContents} transparent animationType="fade" onRequestClose={() => setShowContents(false)}>
        <Pressable style={styles.scrim} onPress={() => setShowContents(false)} accessibilityLabel="Close contents" />
        <View style={[styles.contents, { backgroundColor: theme.page, borderColor: theme.chromeBorder, paddingBottom: insets.bottom + 16, maxHeight: height * 0.78 }]}>
          <View style={styles.contentsHead}>
            <Text style={[styles.contentsTitle, { color: theme.ink, fontFamily: BOOK_FONTS.bold }]}>Contents</Text>
            <Text style={[styles.barLink, { color: theme.accent }]} onPress={() => setShowContents(false)}>Done</Text>
          </View>
          <ScrollView>
            {book.chapters.map((c, ci) => {
              const on = ci === chapterIdx;
              return (
                <Pressable
                  key={c.id}
                  accessibilityRole="button"
                  onPress={() => {
                    setShowContents(false);
                    goTo(starts[ci] ?? 2, false);
                  }}
                  style={[styles.tocRow, { borderTopColor: theme.rule }, on && { backgroundColor: theme.codeBg }]}
                >
                  <Text style={[styles.tocNum, { color: theme.accent, fontFamily: BOOK_FONTS.semibold }]}>{c.number ?? '·'}</Text>
                  <Text style={[styles.tocText, { color: theme.ink, fontFamily: on ? BOOK_FONTS.semibold : BOOK_FONTS.body }]} numberOfLines={2}>{c.title}</Text>
                  <Text style={[styles.tocPage, { color: theme.ink2 }]}>{(starts[ci] ?? 2) - 1}</Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}

function PageCell({ i, near, scrollX, pageW, pageH, sheetW, padX, padY, theme, reduceMotion, children }: {
  i: number; near: boolean; scrollX: Animated.Value; pageW: number; pageH: number; sheetW: number; padX: number; padY: number; theme: BookTheme; reduceMotion: boolean; children: React.ReactNode;
}) {
  const sheet = (
    <View style={[styles.sheet, { width: sheetW, backgroundColor: theme.page, borderColor: theme.pageEdge, paddingHorizontal: padX, paddingVertical: padY }]}>
      {near ? children : null}
      <View pointerEvents="none" style={styles.gutter}>
        <LinearGradient colors={['rgba(0,0,0,0)', theme.key === 'dark' ? 'rgba(0,0,0,0.35)' : 'rgba(80,50,20,0.10)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={StyleSheet.absoluteFill} />
      </View>
    </View>
  );
  if (reduceMotion) {
    // Reduced motion: a plain slide that follows the finger, no 3D, no shadows moving.
    return <View style={[styles.cell, { width: pageW, height: pageH }]}>{sheet}</View>;
  }
  // Page turn. The page under your finger follows the drag (paging scroll view) and snaps.
  // The page you leave stays put, sinks back and darkens; the next page swings in from the
  // right, hinged at its spine edge, with a deep fold shadow on its leading edge and a
  // shadow cast onto the page beneath. Only transform and opacity animate (native driver).
  const leave = { inputRange: [i * pageW, (i + 1) * pageW], extrapolate: 'clamp' as const };
  const enter = { inputRange: [(i - 1) * pageW, i * pageW], extrapolate: 'clamp' as const };
  const translateX = scrollX.interpolate({ ...leave, outputRange: [0, pageW] });
  const fade = scrollX.interpolate({ inputRange: [i * pageW, (i + 0.9) * pageW, (i + 1) * pageW], outputRange: [1, 0.85, 0], extrapolate: 'clamp' });
  const scale = scrollX.interpolate({ ...leave, outputRange: [1, 0.88] });
  const dim = scrollX.interpolate({ ...leave, outputRange: [0, 0.6] });
  const rotateY = scrollX.interpolate({ ...enter, outputRange: ['-42deg', '0deg'] });
  const lift = scrollX.interpolate({ ...enter, outputRange: [1.04, 1] });
  const fold = scrollX.interpolate({ inputRange: [(i - 1) * pageW, (i - 0.15) * pageW, i * pageW], outputRange: [1, 0.85, 0], extrapolate: 'clamp' });
  return (
    <View style={{ width: pageW, height: pageH, zIndex: i }}>
      <Animated.View style={[styles.cell, { opacity: fade, transformOrigin: 'left center', transform: [{ perspective: 900 }, { translateX }, { scale }, { rotateY }, { scaleY: lift }] }]}>
        <Animated.View pointerEvents="none" style={[styles.cast, { left: (pageW - sheetW) / 2 - 46, opacity: fold }]}>
          <LinearGradient colors={['rgba(0,0,0,0)', 'rgba(0,0,0,0.18)', 'rgba(0,0,0,0.5)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={StyleSheet.absoluteFill} />
        </Animated.View>
        {sheet}
        <Animated.View pointerEvents="none" style={[styles.foldShade, { left: (pageW - sheetW) / 2, opacity: fold }]}>
          <LinearGradient colors={['rgba(0,0,0,0.42)', 'rgba(255,255,255,0.28)', 'rgba(0,0,0,0.12)', 'rgba(0,0,0,0)']} locations={[0, 0.1, 0.35, 1]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={StyleSheet.absoluteFill} />
        </Animated.View>
        <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: '#000', opacity: dim }]} />
      </Animated.View>
    </View>
  );
}

function CoverPage({ book, source, theme, h, onOpen, sections, reduceMotion }: { reduceMotion: boolean; book: Book; source: unknown; theme: BookTheme; h: number; onOpen: () => void; sections: number }) {
  const [open] = useState(() => new Animated.Value(reduceMotion ? 1 : 0));
  useEffect(() => {
    if (reduceMotion) return;
    Animated.timing(open, { toValue: 1, duration: 650, easing: Easing.out(Easing.cubic), useNativeDriver: Platform.OS !== 'web' }).start();
  }, [open, reduceMotion]);
  const coverH = Math.min(h - 96, 560);
  const coverW = coverH / 1.5;
  return (
    <View style={styles.coverWrap}>
      <Animated.View
        style={{
          opacity: open,
          transform: [
            { perspective: 1200 },
            { scale: open.interpolate({ inputRange: [0, 1], outputRange: [0.86, 1] }) },
            { rotateY: open.interpolate({ inputRange: [0, 1], outputRange: ['-18deg', '0deg'] }) },
          ],
        }}
      >
        <Pressable accessibilityRole="button" accessibilityLabel={`Open ${book.title}`} onPress={onOpen} style={[styles.coverBook, { width: coverW, height: coverH }]}>
          {source ? <Image source={source as number} style={[StyleSheet.absoluteFill, styles.fill]} resizeMode="cover" /> : null}
          <LinearGradient colors={['rgba(0,0,0,0.55)', 'rgba(255,255,255,0.10)', 'rgba(0,0,0,0.10)', 'rgba(0,0,0,0)']} locations={[0, 0.035, 0.07, 0.12]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={StyleSheet.absoluteFill} />
          <LinearGradient colors={['rgba(255,226,170,0.16)', 'rgba(0,0,0,0)', 'rgba(0,0,0,0.25)']} start={{ x: 0.2, y: 0 }} end={{ x: 0.8, y: 1 }} style={StyleSheet.absoluteFill} />
        </Pressable>
      </Animated.View>
      <Text style={[styles.edition, { color: theme.accent, fontFamily: BOOK_FONTS.semibold }]}>ILLUSTRATED EDITION</Text>
      <Text style={[styles.coverMeta, { color: theme.ink2, fontFamily: BOOK_FONTS.body }]}>{book.author} · {book.year} · {sections} sections</Text>
      <Text style={[styles.coverHint, { color: theme.ink2 }]} onPress={onOpen}>Swipe or tap to open  ›</Text>
    </View>
  );
}

function TitlePage({ book, theme, fontSize }: { book: Book; theme: BookTheme; fontSize: number }) {
  return (
    <View style={styles.titleWrap}>
      <View style={[styles.ornament, { backgroundColor: theme.accent }]} />
      <Text style={{ fontFamily: BOOK_FONTS.bold, fontSize: fontSize * 1.75, lineHeight: fontSize * 2.2, color: theme.ink, textAlign: 'center' }}>{book.title}</Text>
      <Text style={{ fontFamily: BOOK_FONTS.italic, fontSize: fontSize * 1.1, color: theme.ink, marginTop: 26, textAlign: 'center' }}>{book.author}</Text>
      {book.titleLines.map((line) => (
        <Text key={line} style={{ fontFamily: BOOK_FONTS.body, fontSize: fontSize * 0.85, color: theme.ink2, marginTop: 4, textAlign: 'center' }}>{line}</Text>
      ))}
      <View style={[styles.ornament, { backgroundColor: theme.accent, marginTop: 30 }]} />
      <Text style={[styles.sourceNote, { color: theme.ink2 }]}>
        Text set word for word from {book.source.url}. Diagrams and equations redrawn for screens.
      </Text>
      {book.license ? <Text style={[styles.sourceNote, { color: theme.ink2, marginTop: 6 }]}>{book.license.notice}</Text> : null}
    </View>
  );
}

function ContentPage({ page, book, theme, fontSize, lineHeight, width, folio, total }: {
  page: Extract<Page, { kind: 'content' }>; book: Book; theme: BookTheme; fontSize: number; lineHeight: number; width: number; folio: number; total: number;
}) {
  return (
    <View style={styles.contentPage}>
      <ScrollView showsVerticalScrollIndicator={false} bounces={false} style={styles.flex}>
        {page.pieces.map((piece, k) => (
          piece.kind === 'heading' ? (
            <ChapterHeading key={k} book={book} index={piece.chapter} theme={theme} fontSize={fontSize} />
          ) : (
            <BlockView key={k} block={piece.block} theme={theme} fontSize={fontSize} lineHeight={lineHeight} width={width} cont={piece.cont} fitH={piece.fitH} first={k === 1 && page.pieces[0].kind === 'heading'} />
          )
        ))}
      </ScrollView>
      <Text style={[styles.folio, { color: theme.ink2 }]}>{folio} / {total}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  flex: { flex: 1 },
  fill: { width: '100%', height: '100%' },
  missing: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 12 },
  missingText: { fontSize: 16 },
  missingLink: { fontSize: 16, color: '#9C4F1C', fontWeight: '600' },
  topBar: { height: TOP_BAR, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, borderBottomWidth: StyleSheet.hairlineWidth, gap: 10 },
  barLink: { fontSize: 16, fontWeight: '600' },
  barTitle: { flex: 1, textAlign: 'center', fontSize: 14, fontWeight: '600' },
  barRight: { flexDirection: 'row', gap: 8 },
  barBtn: { minWidth: 38, height: 32, borderRadius: 8, borderWidth: StyleSheet.hairlineWidth, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8 },
  barBtnText: { fontSize: 16 },
  cell: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  sheet: {
    flex: 1,
    marginVertical: 8,
    borderRadius: 4,
    borderTopRightRadius: 10,
    borderBottomRightRadius: 10,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.18,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
    elevation: 4,
  },
  cast: { position: 'absolute', top: 14, bottom: 14, width: 46 },
  foldShade: { position: 'absolute', top: 8, bottom: 8, width: 90 },
  gutter: { position: 'absolute', right: 0, top: 0, bottom: 0, width: 14 },
  bottomBar: { borderTopWidth: StyleSheet.hairlineWidth, minHeight: BOTTOM_BAR },
  track: { height: 3 },
  trackFill: { height: 3 },
  bottomRow: { height: BOTTOM_BAR - 3, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 18, gap: 12 },
  turn: { fontSize: 30, lineHeight: 34, fontWeight: '300' },
  where: { flex: 1, textAlign: 'center', fontSize: 13 },
  typePanel: { position: 'absolute', right: 12, width: 270, borderRadius: 14, borderWidth: StyleSheet.hairlineWidth, padding: 14, gap: 10, shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 16, elevation: 8 },
  panelLabel: { fontSize: 12, fontWeight: '600', letterSpacing: 0.6, textTransform: 'uppercase' },
  swatches: { flexDirection: 'row', gap: 10 },
  swatch: { flex: 1, height: 58, borderRadius: 10, alignItems: 'center', justifyContent: 'center', gap: 2 },
  sizes: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sizeBtn: { width: 64, height: 38, borderRadius: 8, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  scrim: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(0,0,0,0.4)' },
  contents: { position: 'absolute', left: 0, right: 0, bottom: 0, borderTopLeftRadius: 18, borderTopRightRadius: 18, borderWidth: StyleSheet.hairlineWidth, paddingTop: 8, alignSelf: 'center', width: '100%', maxWidth: 640 },
  contentsHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 12 },
  contentsTitle: { fontSize: 22 },
  tocRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 13, borderTopWidth: StyleSheet.hairlineWidth, gap: 12 },
  tocNum: { width: 22, fontSize: 15, textAlign: 'right' },
  tocText: { flex: 1, fontSize: 16 },
  tocPage: { fontSize: 13 },
  coverWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10 },
  coverBook: { borderRadius: 4, borderTopRightRadius: 10, borderBottomRightRadius: 10, overflow: 'hidden', backgroundColor: '#222', shadowColor: '#000', shadowOpacity: 0.45, shadowRadius: 18, shadowOffset: { width: 6, height: 10 }, elevation: 10 },
  edition: { fontSize: 12, letterSpacing: 3, marginTop: 14 },
  coverMeta: { fontSize: 14 },
  coverHint: { fontSize: 13, marginTop: 4 },
  titleWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 },
  ornament: { width: 54, height: 2, marginBottom: 30, borderRadius: 1 },
  sourceNote: { fontSize: 12, lineHeight: 17, textAlign: 'center', marginTop: 8, maxWidth: 320 },
  contentPage: { flex: 1 },
  folio: { textAlign: 'center', fontSize: 11, marginTop: 6, height: 16, letterSpacing: 1 },
});
