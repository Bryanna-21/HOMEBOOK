import { useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import LocalVideoPlayer from '@/components/local-video-player';
import { useMediaLibrary } from '@/features/media/use-media-library';
import type { MediaRecord } from '@/features/media/types';

type Category = 'For You' | 'Movies' | 'Series' | 'Favourites' | 'Recently Added';
const C = { background: '#0D1726', raised: '#122238', primary: '#28C7F2', text: '#F3F8FC', muted: '#8FA5B8', border: '#1C3042' };
function formatTime(ms: number): string { const seconds = Math.max(0, Math.floor(ms / 1000)); const minutes = Math.floor(seconds / 60); return minutes >= 60 ? `${Math.floor(minutes / 60)}h ${minutes % 60}m` : `${minutes}m`; }

export default function HomeLibraryDashboard() {
  const { media, history, loading, error } = useMediaLibrary();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<Category>('For You');
  const [selected, setSelected] = useState<MediaRecord | null>(null);
  const historyById = useMemo(() => new Map(history.map((item) => [item.mediaId, item])), [history]);
  const visible = useMemo(() => media.filter((item) => {
    const text = `${item.title} ${item.fileName} ${item.genres.join(' ')}`.toLowerCase();
    const matchesQuery = text.includes(query.trim().toLowerCase());
    const matchesCategory = category === 'For You' || (category === 'Movies' && item.type === 'movie') || (category === 'Series' && (item.type === 'series' || item.type === 'episode')) || (category === 'Favourites' && item.isFavorite) || (category === 'Recently Added' && Date.now() - item.addedAt < 30 * 24 * 60 * 60 * 1000);
    return matchesQuery && matchesCategory;
  }).sort((a, b) => b.addedAt - a.addedAt), [media, query, category]);
  const continueItems = useMemo(() => history.map((record) => ({ record, media: media.find((item) => item.id === record.mediaId) })).filter((entry): entry is { record: typeof history[number]; media: MediaRecord } => Boolean(entry.media)), [history, media]);

  const renderItem = (item: MediaRecord) => {
    const progress = historyById.get(item.id);
    const percent = progress?.durationMs ? Math.min(100, progress.positionMs / progress.durationMs * 100) : 0;
    return <Pressable key={item.id} accessibilityRole="button" onPress={() => setSelected(item)} style={styles.mediaCard}>
      <View style={styles.art}><Text style={styles.artMark}>{item.type === 'series' ? 'SERIES' : 'HOMEBOOK'}</Text><Text style={styles.artTitle} numberOfLines={3}>{item.title}</Text><Text style={styles.artMeta}>{item.year ?? 'LOCAL MEDIA'} · {item.type.toUpperCase()}</Text></View>
      <Text style={styles.cardTitle} numberOfLines={1}>{item.title}</Text><Text style={styles.cardMeta} numberOfLines={1}>{item.fileName}</Text>
      {progress ? <View style={styles.progressTrack}><View style={[styles.progressFill, { width: `${percent}%` }]} /></View> : null}
    </Pressable>;
  };

  return <View style={styles.container}>
    <View style={styles.hero}><Text style={styles.eyebrow}>YOUR PERSONAL CINEMA</Text><Text style={styles.heroTitle}>Your collection. Your experience.</Text><Text style={styles.copy}>A home for the media you have added to this device. Nothing here is a sample catalogue.</Text><Text style={styles.stat}>{media.length} {media.length === 1 ? 'TITLE' : 'TITLES'} IN YOUR LIBRARY</Text></View>
    <TextInput value={query} onChangeText={setQuery} placeholder="Search your library…" placeholderTextColor={C.muted} style={styles.search} accessibilityLabel="Search your local media library" />
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categories}>{(['For You', 'Movies', 'Series', 'Favourites', 'Recently Added'] as const).map((item) => <Pressable key={item} onPress={() => setCategory(item)} style={[styles.chip, category === item && styles.chipActive]}><Text style={[styles.chipText, category === item && styles.chipTextActive]}>{item}</Text></Pressable>)}</ScrollView>
    {loading ? <View style={styles.empty}><ActivityIndicator color={C.primary} /><Text style={styles.copy}>Loading your collection…</Text></View> : null}
    {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
    {!loading && !error && selected ? <LocalVideoPlayer media={selected} onClose={() => setSelected(null)} /> : null}
    {!loading && !error && !selected && continueItems.length > 0 ? <View style={styles.section}><Text style={styles.sectionTitle}>Continue watching</Text><Text style={styles.copy}>Resume from your saved position.</Text>{continueItems.slice(0, 4).map(({ record, media: item }) => <Pressable key={item.id} onPress={() => setSelected(item)} style={styles.resume}><View style={{ flex: 1 }}><Text style={styles.cardTitle}>{item.title}</Text><Text style={styles.cardMeta}>{formatTime(record.positionMs)} watched</Text></View><Text style={styles.resumeAction}>RESUME ▶</Text></Pressable>)}</View> : null}
    {!loading && !error && !selected ? <View style={styles.section}><View style={styles.sectionHeader}><Text style={styles.sectionTitle}>{category === 'For You' ? 'Recently added' : category}</Text><Text style={styles.count}>{visible.length}</Text></View>{visible.length ? <View style={styles.grid}>{visible.map(renderItem)}</View> : <View style={styles.empty}><Text style={styles.emptyTitle}>{media.length === 0 ? 'Your library is empty.' : 'No matching titles.'}</Text><Text style={styles.copy}>{media.length === 0 ? 'Import videos from the Library tab to see them here.' : 'Try a different category or search term.'}</Text></View>}</View> : null}
  </View>;
}

const styles = StyleSheet.create({
  container: { gap: 16, paddingBottom: 28 }, hero: { padding: 22, borderRadius: 18, backgroundColor: C.raised, borderWidth: 1, borderColor: C.border, gap: 9 }, eyebrow: { color: C.primary, fontSize: 9, fontWeight: '900', letterSpacing: 1.8 }, heroTitle: { color: C.text, fontSize: 25, fontWeight: '900' }, copy: { color: C.muted, fontSize: 12, lineHeight: 19 }, stat: { color: C.primary, fontSize: 9, fontWeight: '900', letterSpacing: 1.2, marginTop: 5 }, search: { minHeight: 48, borderRadius: 11, borderWidth: 1, borderColor: C.border, backgroundColor: C.background, paddingHorizontal: 14, color: C.text, fontSize: 13 }, categories: { gap: 8 }, chip: { borderRadius: 18, borderWidth: 1, borderColor: C.border, paddingHorizontal: 13, paddingVertical: 9 }, chipActive: { borderColor: C.primary, backgroundColor: C.raised }, chipText: { color: C.muted, fontSize: 10, fontWeight: '700' }, chipTextActive: { color: C.primary }, section: { gap: 10 }, sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }, sectionTitle: { color: C.text, fontSize: 17, fontWeight: '900' }, count: { color: C.primary, fontSize: 11, fontWeight: '800' }, grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 }, mediaCard: { width: 145, gap: 5, marginBottom: 5 }, art: { height: 172, borderRadius: 12, padding: 12, justifyContent: 'space-between', backgroundColor: '#142F45', borderWidth: 1, borderColor: C.border }, artMark: { color: C.primary, fontSize: 8, fontWeight: '900', letterSpacing: 1.5 }, artTitle: { color: C.text, fontSize: 17, fontWeight: '900' }, artMeta: { color: C.muted, fontSize: 8, fontWeight: '700' }, cardTitle: { color: C.text, fontSize: 12, fontWeight: '800' }, cardMeta: { color: C.muted, fontSize: 9 }, progressTrack: { height: 3, backgroundColor: '#24384B', borderRadius: 3, overflow: 'hidden' }, progressFill: { height: 3, backgroundColor: C.primary }, resume: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 13, backgroundColor: C.background, borderWidth: 1, borderColor: C.border, borderRadius: 11 }, resumeAction: { color: C.primary, fontSize: 9, fontWeight: '900' }, empty: { minHeight: 150, justifyContent: 'center', alignItems: 'center', gap: 9, padding: 22, borderWidth: 1, borderColor: C.border, borderRadius: 14, backgroundColor: C.background }, emptyTitle: { color: C.text, fontSize: 16, fontWeight: '900' }, error: { color: '#FF8585', fontSize: 12 },
});
