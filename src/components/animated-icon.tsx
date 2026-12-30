import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  ImageBackground,
  StyleSheet,
  Text,
  View,
} from 'react-native';

export function AnimatedSplashOverlay() {
  const [visible, setVisible] = useState(true);
  const opacity = useRef(new Animated.Value(1)).current;
  const scale = useRef(new Animated.Value(0.96)).current;
  const progress = useRef(new Animated.Value(0)).current;
  const dots = useRef([
    new Animated.Value(0.35),
    new Animated.Value(0.35),
    new Animated.Value(0.35),
  ]).current;

  useEffect(() => {
    // This is a branded transition, not the native splash-screen lifecycle.
    // The root layout dismisses the OS splash as soon as React has laid out.
    void SplashScreen.hideAsync().catch(() => undefined);

    const shimmer = Animated.loop(
      Animated.sequence([
        Animated.timing(progress, {
          toValue: 1,
          duration: 1050,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(progress, {
          toValue: 0,
          duration: 0,
          useNativeDriver: true,
        }),
      ]),
      { iterations: 3 },
    );

    const dotAnimations = dots.map((dot, index) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(index * 170),
          Animated.timing(dot, {
            toValue: 1,
            duration: 300,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
          Animated.timing(dot, {
            toValue: 0.35,
            duration: 420,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.delay((2 - index) * 170),
        ]),
        { iterations: 4 },
      ),
    );

    shimmer.start();
    dotAnimations.forEach((animation) => animation.start());

    Animated.parallel([
      Animated.timing(scale, {
        toValue: 1,
        duration: 900,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.sequence([
        Animated.delay(2350),
        Animated.timing(opacity, {
          toValue: 0,
          duration: 500,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ]),
    ]).start(({ finished }) => {
      if (finished) setVisible(false);
    });

    return () => {
      shimmer.stop();
      dotAnimations.forEach((animation) => animation.stop());
      opacity.stopAnimation();
      scale.stopAnimation();
      progress.stopAnimation();
      dots.forEach((dot) => dot.stopAnimation());
    };
  }, [dots, opacity, progress, scale]);

  if (!visible) return null;

  const progressTranslate = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [-76, 76],
  });

  return (
    <Animated.View
      pointerEvents="none"
      style={[styles.overlay, { opacity }]}
      accessibilityLabel="Homebook is starting"
      accessibilityRole="progressbar"
    >
      <ImageBackground
        source={require('@/assets/images/homebook-splash.png')}
        resizeMode="cover"
        style={StyleSheet.absoluteFill}
      />
      <View style={styles.scrim} />

      <Animated.View style={[styles.content, { transform: [{ scale }] }]}>
        <Text style={styles.brand}>HOMEBOOK</Text>
        <Text style={styles.tagline}>YOUR MEDIA. YOUR SPACE.</Text>

        <View style={styles.loadingTrack}>
          <Animated.View
            style={[
              styles.loadingBeam,
              { transform: [{ translateX: progressTranslate }] },
            ]}
          />
        </View>

        <View style={styles.loadingStatus}>
          <Text style={styles.loadingText}>PREPARING YOUR MEDIA SPACE</Text>
          <View style={styles.dots}>
            {dots.map((dot, index) => (
              <Animated.View
                key={index}
                style={[styles.dot, { opacity: dot }]}
              />
            ))}
          </View>
        </View>

        <View style={styles.companyMark}>
          <View style={styles.rule} />
          <Text style={styles.companyText}>X BY EXILE</Text>
        </View>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#050B14',
    zIndex: 10000,
    elevation: 10000,
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingHorizontal: 24,
    paddingBottom: 76,
    overflow: 'hidden',
  },
  scrim: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(3, 9, 19, 0.48)',
  },
  content: {
    alignItems: 'center',
    width: '100%',
  },
  brand: {
    color: '#F3F8FC',
    fontSize: 30,
    fontWeight: '900',
    letterSpacing: 7,
    textShadowColor: '#001B38',
    textShadowRadius: 18,
  },
  tagline: {
    color: '#B7D7E8',
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 2.2,
    marginTop: 10,
  },
  loadingTrack: {
    width: 152,
    height: 3,
    backgroundColor: 'rgba(255,255,255,0.22)',
    overflow: 'hidden',
    marginTop: 34,
    borderRadius: 4,
  },
  loadingBeam: {
    width: 46,
    height: 3,
    backgroundColor: '#28C7F2',
    borderRadius: 4,
  },
  loadingStatus: {
    minHeight: 25,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    marginTop: 12,
  },
  loadingText: {
    color: '#D1E2EE',
    fontSize: 8,
    fontWeight: '700',
    letterSpacing: 1.5,
  },
  dots: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  dot: {
    width: 3,
    height: 3,
    borderRadius: 2,
    backgroundColor: '#28C7F2',
  },
  companyMark: {
    alignItems: 'center',
    marginTop: 30,
    gap: 11,
  },
  rule: {
    width: 64,
    height: 1,
    backgroundColor: 'rgba(40,199,242,0.7)',
  },
  companyText: {
    color: '#B7D7E8',
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 4,
  },
});
