import { useMemo, useState } from 'react';
import { Linking, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { MEDIA_SOURCES, buildSourceSearchUrl } from '@/features/sources/registry';

const C = { background: '#0D1726', raised: '#122238', primary: '#28C7F2', text: '#F3F8FC', muted: '#8FA5B8', border: '#1C3042' };

export default function SourceSearchPanel() {
  const [query, setQuery] = useState('');
  const [error, setError] = useState<string | null>(null);
  const enabledSources = useMemo(() => MEDIA_SOURCES.filter((source) => source.enabled), []);

  async function searchSource(source: (typeof MEDIA_SOURCES)[number]) {
    if (!query.trim()) { setError('Enter a title before searching.'); return; }
    setError(null);
    try { await Linking.openURL(buildSourceSearchUrl(source, query)); }
    catch { setError('Could not open the source. Check your connection and try again.'); }
  }

  return (
    <View style={styles.container}>
      <Text style={styles.eyebrow}>SOURCE-DRIVEN DISCOVERY</Text>
      <Text style={styles.heading}>Find something to watch.</Text>
      <Text style={styles.copy}>Search registered providers. Homebook keeps source links and connector settings; it does not maintain a copied catalogue.</Text>
      <TextInput value={query} onChangeText={(value) => { setQuery(value); setError(null); }} placeholder="Search a movie or series…" placeholderTextColor={C.muted} returnKeyType="search" onSubmitEditing={() => enabledSources[0] && searchSource(enabledSources[0])} style={styles.input} />
      {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
      {enabledSources.map((source) => (
        <View key={source.id} style={styles.sourceCard}>
          <View style={styles.sourceTop}>
            <View style={styles.sourceMark}><Text style={styles.sourceMarkText}>B</Text></View>
            <View style={styles.sourceCopy}><Text style={styles.sourceName}>{source.name}</Text><Text style={styles.sourceUrl}>{source.baseUrl.replace('https://', '')}</Text></View>
            <View style={styles.enabled}><View style={styles.dot} /><Text style={styles.enabledText}>ENABLED</Text></View>
          </View>
          <Text style={styles.description}>{source.description}</Text>
          <Pressable accessibilityRole="button" onPress={() => searchSource(source)} disabled={!query.trim()} style={({ pressed }) => [styles.button, (!query.trim() || pressed) && styles.buttonMuted]}>
            <Text style={styles.buttonText}>Search {source.name} ↗</Text>
          </Pressable>
          <Text style={styles.note}>Results open on the provider. Playback and downloads remain subject to its permissions and regional availability.</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 14, paddingBottom: 28 },
  eyebrow: { color: C.primary, fontSize: 10, fontWeight: '900', letterSpacing: 2 },
  heading: { color: C.text, fontSize: 24, fontWeight: '900' },
  copy: { color: C.muted, fontSize: 13, lineHeight: 20 },
  input: { minHeight: 52, borderWidth: 1, borderColor: C.border, borderRadius: 13, backgroundColor: C.background, color: C.text, paddingHorizontal: 15, fontSize: 15 },
  error: { color: '#FF9B9B', fontSize: 12 },
  sourceCard: { borderWidth: 1, borderColor: C.border, borderRadius: 16, backgroundColor: C.background, padding: 16, gap: 12 },
  sourceTop: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  sourceMark: { width: 38, height: 38, borderRadius: 11, backgroundColor: '#16A6D8', alignItems: 'center', justifyContent: 'center' },
  sourceMarkText: { color: '#FFFFFF', fontSize: 22, fontWeight: '900' },
  sourceCopy: { flex: 1, gap: 3 },
  sourceName: { color: C.text, fontSize: 15, fontWeight: '800' },
  sourceUrl: { color: C.muted, fontSize: 11 },
  enabled: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#40D99B' },
  enabledText: { color: '#40D99B', fontSize: 9, fontWeight: '900', letterSpacing: 1 },
  description: { color: C.muted, fontSize: 12, lineHeight: 18 },
  button: { minHeight: 45, borderRadius: 11, backgroundColor: C.primary, alignItems: 'center', justifyContent: 'center' },
  buttonMuted: { opacity: 0.45 },
  buttonText: { color: '#03111A', fontSize: 13, fontWeight: '900' },
  note: { color: '#71879A', fontSize: 10, lineHeight: 15 },
});
