import { useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import LocalVideoPlayer from '@/components/local-video-player';
import { useMediaLibrary } from '@/features/media/use-media-library';
import type { MediaRecord, PlaybackRecord } from '@/features/media/types';

type HistoryEntry = { record: PlaybackRecord; media: MediaRecord };

const C = { background: '#0D1726', raised: '#122238', primary: '#28C7F2', text: '#F3F8FC', muted: '#8FA5B8', border: '#1C3042', danger: '#FF8585' };

function formatTime(milliseconds: number): string {
  const totalSeconds = Math.max(0, Math.floor(milliseconds / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return hours > 0
    ? `${hours}h ${String(minutes).padStart(2, '0')}m`
    : `${minutes}m ${String(seconds).padStart(2, '0')}s`;
}

export default function HistoryPanel() {
  const { media, history, loading, error, clearHistory } = useMediaLibrary();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [clearing, setClearing] = useState(false);
  const [message, setMessage] = useState('');

  const entries = useMemo(() => history
    .map((record) => ({ record, media: media.find((item) => item.id === record.mediaId) }))
    .filter((entry): entry is HistoryEntry => Boolean(entry.media)),
  [history, media]);

  const selected = entries.find((entry) => entry.media.id === selectedId)?.media ?? null;

  async function handleClear() {
    setClearing(true);
    setMessage('');
    try {
      await clearHistory();
      setSelectedId(null);
      setMessage('Viewing progress cleared. Your original video files are untouched.');
    } catch (cause) {
      setMessage(cause instanceof Error ? cause.message : 'Unable to clear viewing progress.');
    } finally {
      setClearing(false);
    }
  }

  if (loading) {
    return <View style={styles.empty}><ActivityIndicator color={C.primary} /><Text style={styles.copy}>Loading viewing history…</Text></View>;
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerCopy}>
          <Text style={styles.eyebrow}>PICK UP WHERE YOU LEFT OFF</Text>
          <Text style={styles.heading}>Continue watching</Text>
          <Text style={styles.copy}>Your saved playback positions on this device.</Text>
        </View>
        {entries.length > 0 ? (
          <Pressable accessibilityRole="button" disabled={clearing} onPress={() => void handleClear()} style={styles.clearButton}>
            <Text style={styles.clearText}>{clearing ? 'Clearing…' : 'Clear progress'}</Text>
          </Pressable>
        ) : null}
      </View>

      {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
      {message ? <Text accessibilityLiveRegion="polite" style={styles.message}>{message}</Text> : null}

      {selected ? <LocalVideoPlayer media={selected} onClose={() => setSelectedId(null)} /> : null}

      {entries.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyTitle}>Nothing to resume yet</Text>
          <Text style={styles.copy}>Import a video from your Library and start watching. HOMEBOOK will save your position automatically.</Text>
        </View>
      ) : entries.map(({ record, media: item }) => {
        const progress = record.durationMs && record.durationMs > 0
          ? Math.min(100, record.positionMs / record.durationMs * 100)
          : 0;
        return (
          <View key={item.id} style={styles.card}>
            <View style={styles.row}>
              <View style={styles.copyBlock}>
                <Text style={styles.title} numberOfLines={1}>{item.title}</Text>
                <Text style={styles.meta} numberOfLines={1}>{item.fileName}</Text>
              </View>
              <Text style={styles.percent}>{record.durationMs ? `${Math.round(progress)}%` : formatTime(record.positionMs)}</Text>
            </View>
            <View style={styles.track}><View style={[styles.fill, { width: `${progress}%` }]} /></View>
            <View style={styles.row}>
              <Text style={styles.meta}>{formatTime(record.positionMs)}{record.durationMs ? ` / ${formatTime(record.durationMs)}` : ''}</Text>
              <Pressable accessibilityRole="button" onPress={() => setSelectedId(item.id)} style={styles.resumeButton}>
                <Text style={styles.resumeText}>Resume ▶</Text>
              </Pressable>
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 13, paddingBottom: 24 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' },
  headerCopy: { flex: 1, gap: 5, minWidth: 190 },
  eyebrow: { color: C.primary, fontSize: 9, fontWeight: '900', letterSpacing: 1.4 },
  heading: { color: C.text, fontSize: 20, fontWeight: '900' },
  copy: { color: C.muted, fontSize: 11, lineHeight: 18 },
  clearButton: { borderWidth: 1, borderColor: C.border, borderRadius: 9, paddingHorizontal: 12, paddingVertical: 9 },
  clearText: { color: C.danger, fontSize: 10, fontWeight: '800' },
  card: { backgroundColor: C.background, borderWidth: 1, borderColor: C.border, borderRadius: 13, padding: 14, gap: 10 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  copyBlock: { flex: 1, gap: 4 },
  title: { color: C.text, fontSize: 13, fontWeight: '800' },
  meta: { color: C.muted, fontSize: 10 },
  percent: { color: C.primary, fontSize: 11, fontWeight: '900' },
  track: { height: 5, backgroundColor: '#203247', borderRadius: 5, overflow: 'hidden' },
  fill: { height: 5, backgroundColor: C.primary, borderRadius: 5 },
  resumeButton: { backgroundColor: C.primary, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 8 },
  resumeText: { color: '#03111A', fontSize: 10, fontWeight: '900' },
  empty: { minHeight: 180, alignItems: 'center', justifyContent: 'center', gap: 10, padding: 24, backgroundColor: C.background, borderWidth: 1, borderColor: C.border, borderRadius: 15 },
  emptyTitle: { color: C.text, fontSize: 16, fontWeight: '800', textAlign: 'center' },
  error: { color: C.danger, fontSize: 11 },
  message: { color: C.primary, fontSize: 11 },
});
