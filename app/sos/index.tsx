import { useEffect, useRef, useState } from 'react';
import { View, Text, Pressable, StyleSheet, Animated } from 'react-native';
import { Audio } from 'expo-av';
import { router } from 'expo-router';
import { Colors, Spacing, FontSize } from '@/constants/theme';
import { generateBinauralBeatDataUri } from '@/engine/ToneGenerator';

/**
 * SOS Mode — 3 minute emergency calm-down.
 *
 * No choices. No text to read. Just:
 * - Instant binaural beat (alpha, calming)
 * - A single word that changes slowly
 * - Breathing circle (bigger, slower)
 *
 * Exits automatically after 3 minutes.
 * Or tap anywhere to leave.
 */

const DURATION = 180; // 3 minutes in seconds
const WORDS = ['Respira', 'Estás bien', 'Suelta', 'Aquí estás', 'Seguro'];

export default function SOSScreen() {
  const [elapsed, setElapsed] = useState(0);
  const [wordIndex, setWordIndex] = useState(0);
  const breathAnim = useRef(new Animated.Value(0.5)).current;
  const fadeAnim = useRef(new Animated.Value(1)).current;
  const soundRef = useRef<Audio.Sound | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    startSOS();
    return () => {
      void cleanup();
    };
  }, []);

  // Breathing animation — slow 5-in, 7-out
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(breathAnim, { toValue: 1, duration: 5000, useNativeDriver: false }),
        Animated.timing(breathAnim, { toValue: 0.5, duration: 7000, useNativeDriver: false }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, []);

  // Rotate words every 8 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      Animated.timing(fadeAnim, { toValue: 0, duration: 400, useNativeDriver: false }).start(() => {
        setWordIndex((i) => (i + 1) % WORDS.length);
        Animated.timing(fadeAnim, { toValue: 1, duration: 400, useNativeDriver: false }).start();
      });
    }, 8000);
    return () => clearInterval(interval);
  }, []);

  const startSOS = async () => {
    await Audio.setAudioModeAsync({ playsInSilentModeIOS: true, staysActiveInBackground: true });

    const dataUri = generateBinauralBeatDataUri(180, 10, 30000, 0.2);
    try {
      const { sound } = await Audio.Sound.createAsync(
        { uri: dataUri },
        { shouldPlay: true, isLooping: true, volume: 0.5 }
      );
      soundRef.current = sound;
    } catch (e) {
      console.warn('SOS audio error:', e);
    }

    timerRef.current = setInterval(() => {
      setElapsed((e) => {
        if (e >= DURATION - 1) {
          cleanup();
          router.back();
          return e;
        }
        return e + 1;
      });
    }, 1000);
  };

  const cleanup = async () => {
    if (soundRef.current) {
      await soundRef.current.stopAsync();
      await soundRef.current.unloadAsync();
      soundRef.current = null;
    }
    if (timerRef.current) clearInterval(timerRef.current);
  };

  const handleExit = async () => {
    await cleanup();
    router.back();
  };

  const circleSize = breathAnim.interpolate({
    inputRange: [0.5, 1],
    outputRange: [220, 320],
  });

  const remaining = DURATION - elapsed;
  const minutes = Math.floor(remaining / 60);
  const seconds = remaining % 60;

  return (
    <Pressable style={styles.container} onPress={handleExit}>
      <View style={styles.center}>
        <Animated.View
          style={[
            styles.circle,
            { width: circleSize, height: circleSize, borderRadius: 999 },
          ]}
        >
          <Animated.Text style={[styles.word, { opacity: fadeAnim }]}>
            {WORDS[wordIndex]}
          </Animated.Text>
        </Animated.View>

        <Text style={styles.timer}>
          {minutes}:{seconds.toString().padStart(2, '0')}
        </Text>
      </View>

      <Text style={styles.exitHint}>Toca en cualquier lugar para salir</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0a0a14',
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  circle: {
    backgroundColor: '#1a3a5c',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#4a9eff',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.3,
    shadowRadius: 40,
    elevation: 10,
  },
  word: {
    fontSize: FontSize.xxl,
    fontWeight: '200',
    color: '#ffffff',
    letterSpacing: 3,
  },
  timer: {
    fontSize: FontSize.md,
    color: Colors.textMuted,
    marginTop: Spacing.xl,
    fontVariant: ['tabular-nums'],
  },
  exitHint: {
    fontSize: FontSize.sm,
    color: Colors.textMuted,
    textAlign: 'center',
    paddingBottom: 60,
    opacity: 0.5,
  },
});
