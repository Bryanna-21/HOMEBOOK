import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { VideoView, useVideoPlayer } from 'expo-video';

import { resolveMediaUri } from '@/features/media/file-storage';
import { mediaRepository } from '@/features/media/repository';
import type { MediaRecord } from '@/features/media/types';

type Props = { media: MediaRecord; onClose: () => void };

const COLORS = {
  background: '#050812',
  surface: '#0D1726',
  text: '#F3F8FC',
  muted: '#8FA5B8',
  primary: '#28C7F2',
  border: '#1C3042',
  danger: '#FF8585',
};

export default function LocalVideoPlayer({ media, onClose }: Props) {
  const player = useVideoPlayer(null, (instance) => {
    instance.loop = false;
    instance.timeUpdateEventInterval = 5;
  });
  const lastSavedAt = useRef(0);
  const [state, setState] = useState({
    key: media.id,
    loading: true,
    error: null as string | null,
    resumeMessage: '',
  });

  useEffect(() => {
    let active = true;
    void resolveMediaUri(media.uri)
      .then(async (uri) => {
        if (!active) return;
        player.replace(uri);
        try {
          const history = await mediaRepository.listHistory();
          const previous = history.find((entry) => entry.mediaId === media.id);
          if (previous && previous.positionMs > 2000) {
            player.currentTime = previous.positionMs / 1000;
            if (active) {
              setState((current) => current.key === media.id
                ? { ...current, resumeMessage: 'Resumed from your last position' }
                : current);
            }
          }
        } catch {
          // History is optional; it must never block playback.
        }
        if (active) setState((current) => ({ ...current, loading: false }));
      })
      .catch((cause) => {
        if (active) setState((current) => ({
          ...current,
          loading: false,
          error: cause instanceof Error ? cause.message : 'Unable to open this video.',
        }));
      });

    return () => { active = false; };
  }, [media.id, media.uri, player]);

  useEffect(() => {
    const subscription = player.addListener('timeUpdate', (event) => {
      const now = Date.now();
      if (now - lastSavedAt.current < 5000 || event.currentTime <= 0) return;
      lastSavedAt.current = now;
      void mediaRepository.saveProgress(
        media.id,
        event.currentTime * 1000,
        player.duration > 0 ? player.duration * 1000 : undefined,
      ).catch(() => {});
    });

    const ended = player.addListener('playToEnd', () => {
      const duration = player.duration > 0 ? player.duration * 1000 : undefined;
      if (duration) {
        void mediaRepository.saveProgress(media.id, duration, duration).catch(() => {});
      }
    });

    return () => {
      subscription.remove();
      ended.remove();
    };
  }, [media.id, player]);

  async function closePlayer() {
    if (player.currentTime > 0) {
      await mediaRepository.saveProgress(
        media.id,
        player.currentTime * 1000,
        player.duration > 0 ? player.duration * 1000 : undefined,
      ).catch(() => {});
    }
    player.pause();
    onClose();
  }

  return (
    <View style={styles.panel}>
      <View style={styles.heading}>
        <View style={styles.headingCopy}>
          <Text style={styles.eyebrow}>NOW PLAYING</Text>
          <Text style={styles.title} numberOfLines={1}>{media.title}</Text>
          <Text style={styles.fileName} numberOfLines={1}>{media.fileName}</Text>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="Close player"
          onPress={() => void closePlayer()} style={styles.closeButton}>
          <Text style={styles.closeText}>✕</Text>
        </Pressable>
      </View>

      <View style={styles.videoFrame}>
        <VideoView
          player={player}
          style={styles.video}
          nativeControls
          contentFit="contain"
          allowsFullscreen
          allowsPictureInPicture
        />
        {state.loading && (
          <View style={styles.loading}>
            <ActivityIndicator color={COLORS.primary} size="large" />
            <Text style={styles.statusText}>Opening local video…</Text>
          </View>
        )}
        {state.error && (
          <View style={styles.loading}>
            <Text style={styles.error}>{state.error}</Text>
          </View>
        )}
      </View>
      <Text style={styles.hint}>
        {state.resumeMessage || 'Playback progress is saved automatically.'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { width: '100%', padding: 16, gap: 13, borderWidth: 1, borderColor: COLORS.border, borderRadius: 16, backgroundColor: COLORS.surface },
  heading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  headingCopy: { flex: 1, minWidth: 0, gap: 4 },
  eyebrow: { color: COLORS.primary, fontSize: 9, fontWeight: '900', letterSpacing: 1.5 },
  title: { color: COLORS.text, fontSize: 17, fontWeight: '900' },
  fileName: { color: COLORS.muted, fontSize: 10 },
  closeButton: { width: 38, height: 38, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: '#1A293A' },
  closeText: { color: COLORS.text, fontSize: 15, fontWeight: '800' },
  videoFrame: { width: '100%', aspectRatio: 16 / 9, minHeight: 180, maxHeight: 620, overflow: 'hidden', borderRadius: 10, backgroundColor: '#000000', justifyContent: 'center' },
  video: { width: '100%', height: '100%' },
  loading: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center', padding: 20, gap: 12, backgroundColor: '#000000A8' },
  statusText: { color: COLORS.muted, fontSize: 12 },
  error: { color: COLORS.danger, fontSize: 12, lineHeight: 19 },
  hint: { color: COLORS.muted, fontSize: 10 },
});
