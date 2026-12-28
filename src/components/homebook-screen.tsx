import { Image } from 'expo-image';
import { useWindowDimensions, ScrollView, StyleSheet, Text, View } from 'react-native';
import AnimatedBackground from '@/components/animated-background';
import HomeLibraryDashboard from '@/components/home-library-dashboard';
import MediaLibraryPanel from '@/components/media-library-panel';
import SourceSearchPanel from '@/components/source-search-panel';
import DownloadsPanel from '@/components/downloads-panel';
import HistoryPanel from '@/components/history-panel';

type ScreenName = 'Home' | 'Library' | 'Search' | 'Downloads' | 'History';
type Props = { screen: ScreenName };

const descriptions: Record<ScreenName, string> = {
  Home: 'Your personal cinema. Your collection. Your space.',
  Library: 'Everything in your personal media collection.',
  Search: 'Find something worth watching.',
  Downloads: 'Your media, ready wherever you are.',
  History: 'Continue exactly where you left off.',
};

export default function HomebookScreen({ screen }: Props) {
  const { width } = useWindowDimensions();
  const compact = width < 600;
  const horizontalPadding = compact ? 20 : width < 1000 ? 30 : 48;

  return (
    <View style={styles.pageRoot}>
      <AnimatedBackground screen={screen} />
      <ScrollView style={styles.page} contentContainerStyle={[styles.content, { paddingHorizontal: horizontalPadding }]} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <View style={styles.brand}>
            <Image source={require('@/assets/images/homebook-logo.png')} style={styles.brandImage} contentFit="cover" />
            <View><Text style={styles.brandName}>HOMEBOOK</Text><Text style={styles.brandCaption}>BY X EXILE</Text></View>
          </View>
          <View style={styles.headerStatus}><View style={styles.statusDot} /><Text style={styles.statusText}>PERSONAL MEDIA</Text></View>
        </View>
        <View style={styles.heading}>
          <Text style={styles.eyebrow}>{screen === 'Home' ? 'YOUR WORLD OF ENTERTAINMENT' : 'HOMEBOOK LIBRARY'}</Text>
          <Text style={[styles.title, compact && styles.titleCompact]}>{screen === 'Home' ? 'Welcome home.' : screen}</Text>
          <Text style={styles.subtitle}>{descriptions[screen]}</Text>
        </View>
        {screen === 'Home' ? <HomeLibraryDashboard /> : null}
        {screen === 'Search' ? <SourceSearchPanel /> : null}
        {screen === 'Library' ? <MediaLibraryPanel /> : null}
        {screen === 'Downloads' ? <DownloadsPanel /> : null}
        {screen === 'History' ? <HistoryPanel /> : null}
        <View style={styles.footer}><Text style={styles.footerBrand}>HOMEBOOK</Text><Text style={styles.footerText}>YOUR MEDIA. YOUR CONTROL.</Text></View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  pageRoot: { flex: 1, backgroundColor: '#050812', overflow: 'hidden' },
  page: { flex: 1, backgroundColor: 'transparent' },
  content: { width: '100%', maxWidth: 1280, alignSelf: 'center', paddingTop: 22, paddingBottom: 48 },
  header: { minHeight: 54, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 34 },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  brandImage: { width: 43, height: 43, borderRadius: 12 },
  brandName: { color: '#F3F8FC', fontSize: 15, fontWeight: '900', letterSpacing: 1.6 },
  brandCaption: { color: '#28C7F2', fontSize: 8, fontWeight: '800', letterSpacing: 2.5, marginTop: 4 },
  headerStatus: { flexDirection: 'row', alignItems: 'center', gap: 7, backgroundColor: '#0D1726', borderColor: '#1C3042', borderWidth: 1, borderRadius: 20, paddingHorizontal: 11, paddingVertical: 8 },
  statusDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#28C7F2' },
  statusText: { color: '#8FA5B8', fontSize: 8, fontWeight: '800', letterSpacing: 1.2 },
  heading: { marginBottom: 22 },
  eyebrow: { color: '#28C7F2', fontSize: 9, fontWeight: '900', letterSpacing: 2, marginBottom: 10 },
  title: { color: '#F3F8FC', fontSize: 36, fontWeight: '900', letterSpacing: -1.2 },
  titleCompact: { fontSize: 31 },
  subtitle: { color: '#8FA5B8', fontSize: 13, lineHeight: 20, marginTop: 8 },
  footer: { borderTopWidth: 1, borderTopColor: '#1C3042', marginTop: 34, paddingTop: 18, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  footerBrand: { color: '#F3F8FC', fontSize: 10, fontWeight: '900', letterSpacing: 2 },
  footerText: { color: '#8FA5B8', fontSize: 8, fontWeight: '800', letterSpacing: 1.2 },
});
