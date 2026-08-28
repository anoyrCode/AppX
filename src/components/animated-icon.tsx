import { Image } from 'expo-image';
import * as SplashScreen from 'expo-splash-screen';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, Keyframe } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

const DURATION = 600;

export function AnimatedSplashOverlay() {
  const [animate, setAnimate] = useState(false);
  const [visible, setVisible] = useState(true);

  if (!visible) return null;

  const splashKeyframe = new Keyframe({
    0: {
      transform: [{ scale: 1 }],
      opacity: 1,
    },
    20: {
      opacity: 1,
    },
    70: {
      opacity: 0,
      easing: Easing.elastic(0.7),
    },
    100: {
      opacity: 0,
      transform: [{ scale: 1 }],
      easing: Easing.elastic(0.7),
    },
  });

  // Mark, wordmark and tagline stacked as in the mockup's splash screen —
  // the native splash can only show the image, so the lettering lives here.
  const image = (
    <View style={styles.brand}>
      <Image style={styles.image} source={require('@/assets/images/splash-icon.png')} />
      <Text style={styles.wordmark}>AppX</Text>
      <Text style={styles.tagline}>AI Finance Assistant{'\n'}That works for you</Text>
    </View>
  );

  return animate ? (
    <Animated.View
      entering={splashKeyframe.duration(DURATION).withCallback((finished) => {
        'worklet';
        if (finished) {
          scheduleOnRN(setVisible, false);
        }
      })}
      style={styles.splashOverlay}>
      {image}
    </Animated.View>
  ) : (
    <View
      onLayout={() => {
        SplashScreen.hideAsync().finally(() => {
          setAnimate(true);
        });
      }}
      style={styles.splashOverlay}>
      {image}
    </View>
  );
}

const styles = StyleSheet.create({
  brand: { alignItems: 'center' },
  image: {
    width: 96,
    height: 96,
  },
  wordmark: {
    fontSize: 34,
    fontWeight: '700',
    letterSpacing: -0.8,
    color: '#0B3D2E',
    marginTop: 12,
  },
  tagline: {
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
    color: '#6B7280',
    marginTop: 6,
  },
  splashOverlay: {
    ...StyleSheet.absoluteFill,
    // Must match app.json's splash backgroundColor, or the overlay flashes a
    // different colour as it fades in over the native splash.
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000,
  },
});
