import { useEffect, useMemo, useRef, useState } from 'react';
import { Image } from 'expo-image';
import { Linking, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { buildSourceSearchUrl, MEDIA_SOURCES } from '@/features/sources/registry';
import { searchMedia } from '@/features/sources/search-client';
import type { MediaSearchResult, MediaSearchState } from '@/features/sources/search-types';

const C = { background: '#0D1726', raised: '#122238', primary: '#28C7F2', text: '#F3F8FC', muted: '#8FA5B8', border: '#1C3042' };

export default function SourceSearchPanel() {
  const [query, setQuery] = useState('');
  const [state, setState] = useState<MediaSearchState>({ status: 'idle' });
  const [openingId, setOpeningId] = useState<string | null>(null);
  const request = useRef<AbortController | null>(null);
  const enabledSources = useMemo(() => MEDIA_SOURCES.filter((source) => source.enabled), []);

  useEffect(() => () => request.current?.abort(), []);

  async function searchSource(sourceId: string) {
    const trimmed = query.trim();
    if (!trimmed) {
      setState({ status: 'error', message: 'Enter a title before searching.' });
      return;
    }

    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setState({ status: 'loading' });

    try {
      const data = await searchMedia(sourceId, trimmed, controller.signal);
      if (!controller.signal.aborted) setState({ status: 'success', data });
    } catch (error) {
      if (!controller.signal.aborted) {
        setState({
          status: 'error',
          message: error instanceof Error ? error.message : 'Search failed. Please try again.',
        });
      }
    }
  }

  async function openProviderSearch(sourceId: string) {
    const source = enabledSources.find((item) => item.id === sourceId);
    if (!source) return;

    const trimmed = query.trim();
    if (!trimmed) {
      setState({ status: 'error', message: 'Enter a title before opening provider search.' });
      return;
    }

    try {
      await Linking.openURL(buildSourceSearchUrl(source, trimmed));
    } catch {
      setState({ status: 'error', message: 'Could not open the provider search page.' });
    }
  }

  async function openResult(result: MediaSearchResult) {
    setOpeningId(result.id);
    try {
      await Linking.openURL(result.webUrl);
    } catch {
      setState({ status: 'error', message: 'Could not open this result on its source.' });
    } finally {
      setOpeningId(null);
    }
  }

  function renderResult(result: MediaSearchResult) {
    const metadata = [result.year, result.category, result.duration].filter(Boolean).join(' · ');
    return (
      <Pressable
        key={result.id}
        accessibilityRole="button"
        accessibilityLabel={`Open ${result.title} on ${result.sourceName}`}
        onPress={() => openResult(result)}
        style={({ pressed }) => [styles.resultCard, pressed && styles.pressed]}
      >
        {result.thumbnailUrl ? (
          <Image source={{ uri: result.thumbnailUrl }} style={styles.thumbnail} contentFit="cover" />
        ) : (
          <View style={[styles.thumbnail, styles.thumbnailFallback]}>
            <Text style={styles.thumbnailMark}>HB</Text>
          </View>
        )}
        <View style={styles.resultCopy}>
          <Text style={styles.resultTitle} numberOfLines={2}>{result.title}</Text>
          {metadata ? <Text style={styles.resultMeta}>{metadata}</Text> : null}
          {result.description ? <Text style={styles.resultDescription} numberOfLines={2}>{result.description}</Text> : null}
          {result.matchReason ? <Text style={styles.matchReason}>{result.matchReason}</Text> : null}
          <Text style={styles.resultSource}>{result.sourceName} · Open source ↗</Text>
        </View>
        {openingId === result.id ? <Text style={styles.opening}>Opening…</Text> : null}
      </Pressable>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.eyebrow}>HOMEBOOK DISCOVERY</Text>
      <Text style={styles.heading}>Find something to watch.</Text>
      <Text style={styles.copy}>Search a connected provider and browse its returned titles here. Results are supplied by the configured Homebook search service; Homebook does not scrape provider pages.</Text>
      <TextInput
        value={query}
        onChangeText={(value) => { setQuery(value); if (state.status !== 'idle') setState({ status: 'idle' }); }}
        placeholder="Search a movie or series…"
        placeholderTextColor={C.muted}
        returnKeyType="search"
        onSubmitEditing={() => enabledSources[0] && searchSource(enabledSources[0].id)}
        style={styles.input}
        accessibilityLabel="Movie or series title"
      />
      {enabledSources.map((source) => (
        <View key={source.id} style={styles.sourceCard}>
          <View style={styles.sourceTop}>
            <View style={styles.sourceMark}><Text style={styles.sourceMarkText}>B</Text></View>
            <View style={styles.sourceCopy}>
              <Text style={styles.sourceName}>{source.name}</Text>
              <Text style={styles.sourceUrl}>{source.baseUrl.replace('https://', '')}</Text>
            </View>
            <View style={styles.pending}><Text style={styles.pendingText}>API PENDING</Text></View>
          </View>
          <Text style={styles.description}>In-app catalogue search is not connected yet. It will activate when an authorized provider service is configured.</Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => searchSource(source.id)}
            disabled={!query.trim() || state.status === 'loading'}
            style={({ pressed }) => [styles.button, (!query.trim() || state.status === 'loading') && styles.buttonMuted, pressed && styles.pressed]}
          >
            <Text style={styles.buttonText}>{state.status === 'loading' ? 'Searching…' : `Search ${source.name}`}</Text>
          </Pressable>
          <Pressable
            accessibilityRole="link"
            onPress={() => openProviderSearch(source.id)}
            disabled={!query.trim()}
            style={({ pressed }) => [styles.secondaryButton, !query.trim() && styles.buttonMuted, pressed && styles.pressed]}
          >
            <Text style={styles.secondaryButtonText}>Browse {source.name} directly ↗</Text>
          </Pressable>
          <Text style={styles.note}>Direct browsing opens the provider website. In-app playback requires a separate authorized playback integration.</Text>
        </View>
      ))}

      {state.status === 'loading' ? (
        <View style={styles.statusCard}><Text style={styles.statusTitle}>Searching providers…</Text><Text style={styles.statusCopy}>Homebook is waiting for the search service.</Text></View>
      ) : null}
      {state.status === 'error' ? (
        <View style={styles.statusCard} accessibilityRole="alert"><Text style={styles.errorTitle}>Search unavailable</Text><Text style={styles.statusCopy}>{state.message}</Text></View>
      ) : null}
      {state.status === 'success' ? (
        <>
          <Text style={styles.sectionTitle}>Search results <Text style={styles.count}>({state.data.results.length})</Text></Text>
          {state.data.results.length ? state.data.results.map(renderResult) : <Text style={styles.empty}>No matching titles were returned.</Text>}
          {state.data.related.length ? (
            <>
              <Text style={styles.sectionTitle}>Similar matches <Text style={styles.count}>({state.data.related.length})</Text></Text>
              {state.data.related.map(renderResult)}
            </>
          ) : null}
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 14, paddingBottom: 28 },
  eyebrow: { color: C.primary, fontSize: 10, fontWeight: '900', letterSpacing: 2 },
  heading: { color: C.text, fontSize: 24, fontWeight: '900' },
  copy: { color: C.muted, fontSize: 13, lineHeight: 20 },
  input: { minHeight: 52, borderWidth: 1, borderColor: C.border, borderRadius: 13, backgroundColor: C.background, color: C.text, paddingHorizontal: 15, fontSize: 15 },
  sourceCard: { borderWidth: 1, borderColor: C.border, borderRadius: 16, backgroundColor: C.background, padding: 16, gap: 12 },
  sourceTop: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  sourceMark: { width: 38, height: 38, borderRadius: 11, backgroundColor: '#16A6D8', alignItems: 'center', justifyContent: 'center' },
  sourceMarkText: { color: '#FFFFFF', fontSize: 22, fontWeight: '900' },
  sourceCopy: { flex: 1, gap: 3 },
  sourceName: { color: C.text, fontSize: 15, fontWeight: '800' },
  sourceUrl: { color: C.muted, fontSize: 11 },
  pending: { borderWidth: 1, borderColor: '#806B3B', borderRadius: 7, paddingHorizontal: 7, paddingVertical: 4 },
  pendingText: { color: '#E4C47A', fontSize: 9, fontWeight: '900', letterSpacing: 0.7 },
  description: { color: C.muted, fontSize: 12, lineHeight: 18 },
  button: { minHeight: 45, borderRadius: 11, backgroundColor: C.primary, alignItems: 'center', justifyContent: 'center' },
  buttonMuted: { opacity: 0.45 },
  buttonText: { color: '#03111A', fontSize: 13, fontWeight: '900' },
  secondaryButton: { minHeight: 42, borderRadius: 11, borderWidth: 1, borderColor: C.primary, alignItems: 'center', justifyContent: 'center' },
  secondaryButtonText: { color: C.primary, fontSize: 12, fontWeight: '800' },
  note: { color: '#71879A', fontSize: 10, lineHeight: 15 },
  statusCard: { borderWidth: 1, borderColor: C.border, borderRadius: 14, backgroundColor: C.raised, padding: 15, gap: 6 },
  statusTitle: { color: C.text, fontSize: 13, fontWeight: '800' },
  statusCopy: { color: C.muted, fontSize: 12, lineHeight: 18 },
  errorTitle: { color: '#FF9B9B', fontSize: 13, fontWeight: '800' },
  sectionTitle: { color: C.text, fontSize: 17, fontWeight: '900', marginTop: 10 },
  count: { color: C.primary, fontSize: 12 },
  empty: { color: C.muted, fontSize: 12, paddingVertical: 12 },
  resultCard: { flexDirection: 'row', gap: 12, padding: 11, borderWidth: 1, borderColor: C.border, borderRadius: 13, backgroundColor: C.background },
  pressed: { opacity: 0.72 },
  thumbnail: { width: 88, height: 116, borderRadius: 9, backgroundColor: C.raised },
  thumbnailFallback: { alignItems: 'center', justifyContent: 'center' },
  thumbnailMark: { color: C.primary, fontSize: 17, fontWeight: '900', letterSpacing: 2 },
  resultCopy: { flex: 1, gap: 5, minWidth: 0 },
  resultTitle: { color: C.text, fontSize: 14, fontWeight: '800' },
  resultMeta: { color: C.primary, fontSize: 10 },
  resultDescription: { color: C.muted, fontSize: 11, lineHeight: 16 },
  matchReason: { color: '#9DDDC5', fontSize: 10 },
  resultSource: { color: C.primary, fontSize: 10, fontWeight: '700', marginTop: 3 },
  opening: { color: C.muted, fontSize: 9 },
});
