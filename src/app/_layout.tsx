import { DarkTheme, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useCallback } from 'react';
import { View } from 'react-native';

import { AnimatedSplashOverlay } from '@/components/animated-icon';
import AppTabs from '@/components/app-tabs';

// Keep the native launch screen visible until the React root has actually laid out.
// The branded in-app splash is independent and must never be responsible for
// dismissing the operating-system splash screen.
void SplashScreen.preventAutoHideAsync().catch(() => undefined);

export default function RootLayout() {
  const handleRootLayout = useCallback(() => {
    void SplashScreen.hideAsync().catch(() => undefined);
  }, []);

  return (
    <View
      style={{ flex: 1, backgroundColor: '#050B14' }}
      onLayout={handleRootLayout}
    >
      <ThemeProvider value={DarkTheme}>
        <AppTabs />
        <AnimatedSplashOverlay />
      </ThemeProvider>
    </View>
  );
}
