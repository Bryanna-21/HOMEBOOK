import { useEffect, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

type DownloadProgress = { id: string; fileName: string; receivedBytes: number; totalBytes: number; state: string; savePath?: string };
type UpdateStatus = { status: string; message: string; version?: string };

declare global { interface Window { homebookDesktop?: { startDownload: (payload: { url: string; fileName?: string }) => Promise<{ cancelled?: boolean; id?: string; fileName?: string }>; cancelDownload: (id: string) => Promise<boolean>; onDownloadProgress: (callback: (progress: DownloadProgress) => void) => () => void; getUpdateStatus: () => Promise<UpdateStatus>; checkForUpdates: () => Promise<UpdateStatus>; installUpdate: () => Promise<boolean>; onUpdateStatus: (callback: (status: UpdateStatus) => void) => () => void } } }

const C = { background: '#0D1726', primary: '#28C7F2', text: '#F3F8FC', muted: '#8FA5B8', border: '#1C3042' };
function formatBytes(value: number) { if (!Number.isFinite(value) || value <= 0) return '0 B'; const units = ['B', 'KB', 'MB', 'GB']; const index = Math.min(Math.floor(Math.log(value) / Math.log(1024)), units.length - 1); return `${(value / 1024 ** index).toFixed(index ? 1 : 0)} ${units[index]}`; }

export default function DownloadsPanel() {
  const [url, setUrl] = useState('');
  const [fileName, setFileName] = useState('');
  const [downloads, setDownloads] = useState<DownloadProgress[]>([]);
  const [message, setMessage] = useState('');
  const [update, setUpdate] = useState<UpdateStatus>({ status: 'unknown', message: 'Checking update capability…' });
  const desktop = Platform.OS === 'web' && typeof window !== 'undefined' && Boolean(window.homebookDesktop);

  useEffect(() => {
    if (!desktop || !window.homebookDesktop) return;
    const stopDownloads = window.homebookDesktop.onDownloadProgress((progress) => setDownloads((current) => [progress, ...current.filter((item) => item.id !== progress.id)]));
    const stopUpdates = window.homebookDesktop.onUpdateStatus(setUpdate);
    void window.homebookDesktop.getUpdateStatus().then(setUpdate).catch(() => setUpdate({ status: 'error', message: 'Unable to read update status.' }));
    return () => { stopDownloads(); stopUpdates(); };
  }, [desktop]);

  async function startDownload() {
    if (!desktop || !window.homebookDesktop) { setMessage('Downloads are currently available in the installed desktop app.'); return; }
    if (!url.trim()) { setMessage('Enter a direct HTTPS download link.'); return; }
    setMessage('Choose where to save the file…');
    try {
      const result = await window.homebookDesktop.startDownload({ url: url.trim(), fileName: fileName.trim() || undefined });
      setMessage(result.cancelled ? 'Download cancelled.' : 'Download started. Progress will appear below.');
      if (!result.cancelled) { setUrl(''); setFileName(''); }
    } catch (error) { setMessage(error instanceof Error ? error.message : 'Unable to start download.'); }
  }

  async function checkUpdates() {
    if (!desktop || !window.homebookDesktop) { setUpdate({ status: 'unsupported', message: 'Automatic updates are available only in supported packaged desktop builds.' }); return; }
    setUpdate({ status: 'checking', message: 'Checking for updates…' });
    try { setUpdate(await window.homebookDesktop.checkForUpdates()); } catch (error) { setUpdate({ status: 'error', message: error instanceof Error ? error.message : 'Update check failed.' }); }
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.eyebrow}>OFFLINE ACCESS</Text>
      <Text style={styles.heading}>Downloads</Text>
      <Text style={styles.copy}>Save direct HTTPS files from providers that authorize downloading. Bilibili video and CDN links are deliberately excluded.</Text>
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Add a permitted download</Text>
        <TextInput value={url} onChangeText={setUrl} autoCapitalize="none" keyboardType="url" placeholder="https://provider.example/file.mp4" placeholderTextColor={C.muted} style={styles.input} />
        <TextInput value={fileName} onChangeText={setFileName} placeholder="File name (optional)" placeholderTextColor={C.muted} style={styles.input} />
        <Pressable onPress={startDownload} style={styles.button}><Text style={styles.buttonText}>Choose location & download</Text></Pressable>
        {message ? <Text accessibilityRole="status" style={styles.message}>{message}</Text> : null}
        {!desktop ? <Text style={styles.note}>The download manager requires the installed HOMEBOOK desktop application.</Text> : null}
      </View>
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Active and recent downloads</Text>
        {downloads.length ? downloads.map((item) => {
          const progress = item.totalBytes > 0 ? Math.min(100, item.receivedBytes / item.totalBytes * 100) : 0;
          return <View key={item.id} style={styles.downloadRow}><View style={styles.rowBetween}><Text numberOfLines={1} style={styles.fileName}>{item.fileName}</Text><Text style={styles.state}>{item.state}</Text></View><View style={styles.track}><View style={[styles.fill, { width: `${progress}%` }]} /></View><View style={styles.rowBetween}><Text style={styles.note}>{formatBytes(item.receivedBytes)} / {item.totalBytes ? formatBytes(item.totalBytes) : '—'}</Text>{item.state === 'progressing' || item.state === 'downloading' ? <Pressable onPress={() => window.homebookDesktop?.cancelDownload(item.id)}><Text style={styles.cancel}>Cancel</Text></Pressable> : null}</View></View>;
        }) : <Text style={styles.note}>No downloads yet.</Text>}
      </View>
      <View style={styles.card}>
        <Text style={styles.cardTitle}>HOMEBOOK updates</Text>
        <Text style={styles.copy}>{update.message}</Text>
        {update.version ? <Text style={styles.note}>Available version: {update.version}</Text> : null}
        <Pressable onPress={checkUpdates} style={styles.secondaryButton}><Text style={styles.secondaryButtonText}>Check for updates</Text></Pressable>
        {update.status === 'downloaded' ? <Pressable onPress={() => window.homebookDesktop?.installUpdate()} style={styles.button}><Text style={styles.buttonText}>Restart and install update</Text></Pressable> : null}
        <Text style={styles.note}>Updates require a packaged, correctly signed/installer-configured desktop release and a published GitHub release feed.</Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({ container: { gap: 14, paddingBottom: 30 }, eyebrow: { color: C.primary, fontSize: 10, fontWeight: '900', letterSpacing: 2 }, heading: { color: C.text, fontSize: 27, fontWeight: '900' }, copy: { color: C.muted, fontSize: 12, lineHeight: 19 }, card: { backgroundColor: C.background, borderWidth: 1, borderColor: C.border, borderRadius: 15, padding: 15, gap: 11 }, cardTitle: { color: C.text, fontSize: 15, fontWeight: '800' }, input: { minHeight: 48, backgroundColor: '#07111D', borderWidth: 1, borderColor: C.border, borderRadius: 10, paddingHorizontal: 12, color: C.text, fontSize: 13 }, button: { minHeight: 44, borderRadius: 10, backgroundColor: C.primary, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12 }, buttonText: { color: '#03111A', fontSize: 12, fontWeight: '900' }, secondaryButton: { minHeight: 42, borderRadius: 10, borderWidth: 1, borderColor: C.primary, alignItems: 'center', justifyContent: 'center' }, secondaryButtonText: { color: C.primary, fontSize: 12, fontWeight: '800' }, message: { color: C.primary, fontSize: 11 }, note: { color: '#71879A', fontSize: 10, lineHeight: 15 }, downloadRow: { gap: 7, paddingVertical: 8, borderTopWidth: 1, borderTopColor: C.border }, rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 }, fileName: { color: C.text, fontSize: 12, flex: 1 }, state: { color: C.primary, fontSize: 10 }, track: { height: 5, borderRadius: 3, backgroundColor: '#1A2B3B', overflow: 'hidden' }, fill: { height: 5, backgroundColor: C.primary }, cancel: { color: '#FF9B9B', fontSize: 10, fontWeight: '800' }, error: { color: '#FF9B9B' } });
