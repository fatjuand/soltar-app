import { useState, useEffect, useRef, useCallback } from 'react';
import { View, Text, Pressable, StyleSheet, Animated } from 'react-native';
import { Audio } from 'expo-av';
import { router } from 'expo-router';
import { Colors, Spacing, FontSize, BorderRadius } from '@/constants/theme';
import { useUserStore } from '@/store/useUserStore';
import { generateBinauralBeatDataUri } from '@/engine/ToneGenerator';

/**
 * Soltar la Ansiedad — Ultra Simple
 *
 * ONE big button to start. That's it.
 * The screen breathes with you. No decisions needed.
 *
 * What happens:
 * 1. Tap the circle → binaural beat starts + breathing guide appears
 * 2. The circle expands (inhale) and contracts (exhale)
 * 3. Tap again to stop. That's all.
 */

// Breathing pattern (in seconds)
const INHALE = 4;
const HOLD = 4;
const EXHALE = 6;
const CYCLE = INHALE + HOLD + EXHALE; // 14 seconds per breath

// Binaural beat config: 200Hz base + 10Hz alpha beat = calm focus
const BASE_FREQ = 200;
const BEAT_FREQ = 10; // Alpha waves — relaxation without drowsiness

export default function AnxietyScreen() {
  const [isActive, setIsActive] = useState(false);
  const [breathPhase, setBreathPhase] = useState<'ready' | 'inhale' | 'hold' | 'exhale'>('ready');
  const [elapsed, setElapsed] = useState(0);
  const soundRef = useRef<Audio.Sound | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const breathTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const breathAnim = useRef(new Animated.Value(0.6)).current;
  const addSession = useUserStore((s) => s.addSession);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopEverything();
    };
  }, []);

  const stopEverything = async () => {
    if (soundRef.current) {
      await soundRef.current.stopAsync();
      await soundRef.current.unloadAsync();
      soundRef.current = null;
    }
    if (timerRef.current) clearInterval(timerRef.current);
    if (breathTimerRef.current) clearInterval(breathTimerRef.current);
  };

  const startSession = useCallback(async () => {
    await Audio.setAudioModeAsync({
      playsInSilentModeIOS: true,
      staysActiveInBackground: true,
    });

    // Generate 30 seconds of binaural beat, will loop
    const dataUri = generateBinauralBeatDataUri(BASE_FREQ, BEAT_FREQ, 30000, 0.25);

    try {
      const { sound } = await Audio.Sound.createAsync(
        { uri: dataUri },
        { shouldPlay: true, isLooping: true, volume: 0.6 }
      );
      soundRef.current = sound;
    } catch (error) {
      console.warn('Audio error:', error);
    }

    setIsActive(true);
    setElapsed(0);

    // Start elapsed timer
    timerRef.current = setInterval(() => {
      setElapsed((e) => e + 1);
    }, 1000);

    // Start breathing cycle
    startBreathCycle();
  }, []);

  const startBreathCycle = () => {
    runBreathPhase('inhale');

    let cycleTime = 0;
    breathTimerRef.current = setInterval(() => {
      cycleTime += 1;
      const inCycle = cycleTime % CYCLE;

      if (inCycle === 0) {
        runBreathPhase('inhale');
      } else if (inCycle === INHALE) {
        runBreathPhase('hold');
      } else if (inCycle === INHALE + HOLD) {
        runBreathPhase('exhale');
      }
    }, 1000);
  };

  const runBreathPhase = (phase: 'inhale' | 'hold' | 'exhale') => {
    setBreathPhase(phase);

    if (phase === 'inhale') {
      Animated.timing(breathAnim, {
        toValue: 1,
        duration: INHALE * 1000,
        useNativeDriver: false,
      }).start();
    } else if (phase === 'exhale') {
      Animated.timing(breathAnim, {
        toValue: 0.6,
        duration: EXHALE * 1000,
        useNativeDriver: false,
      }).start();
    }
    // Hold: no animation, stays at current size
  };

  const stopSession = useCallback(async () => {
    const minutes = Math.max(1, Math.floor(elapsed / 60));
    addSession(minutes);

    await stopEverything();
    setIsActive(false);
    setBreathPhase('ready');
    setElapsed(0);
    breathAnim.setValue(0.6);
  }, [elapsed, addSession]);

  const handleTap = () => {
    if (isActive) {
      stopSession();
    } else {
      startSession();
    }
  };

  const formatTime = (s: number) => {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${m}:${sec.toString().padStart(2, '0')}`;
  };

  const getPhaseText = () => {
    switch (breathPhase) {
      case 'inhale': return 'Inhala...';
      case 'hold': return 'Sostén...';
      case 'exhale': return 'Exhala...';
      default: return '';
    }
  };

  const getPhaseEmoji = () => {
    switch (breathPhase) {
      case 'inhale': return '🌬️';
      case 'hold': return '✨';
      case 'exhale': return '🍃';
      default: return '';
    }
  };

  // Animated circle size
  const circleSize = breathAnim.interpolate({
    inputRange: [0.6, 1],
    outputRange: [200, 280],
  });

  const circleOpacity = breathAnim.interpolate({
    inputRange: [0.6, 1],
    outputRange: [0.6, 1],
  });

  return (
    <View style={styles.container}>
      {/* Minimal header — just a back button */}
      <Pressable onPress={() => router.back()} style={styles.backButton}>
        <Text style={styles.backText}>←</Text>
      </Pressable>

      {/* Center: The breathing circle */}
      <View style={styles.center}>
        {isActive && (
          <Text style={styles.phaseEmoji}>{getPhaseEmoji()}</Text>
        )}

        <Pressable onPress={handleTap} accessibilityRole="button" accessibilityLabel={isActive ? 'Detener sesión' : 'Comenzar sesión de relajación'}>
          <Animated.View
            style={[
              styles.breathCircle,
              {
                width: circleSize,
                height: circleSize,
                borderRadius: 999,
                opacity: circleOpacity,
              },
            ]}
          >
            {!isActive ? (
              <Text style={styles.startText}>Soltar</Text>
            ) : (
              <Text style={styles.phaseText}>{getPhaseText()}</Text>
            )}
          </Animated.View>
        </Pressable>

        {!isActive && (
          <Text style={styles.instruction}>Toca para comenzar</Text>
        )}

        {isActive && (
          <Text style={styles.timer}>{formatTime(elapsed)}</Text>
        )}
      </View>

      {/* Bottom: minimal info */}
      {isActive && (
        <Text style={styles.footer}>
          Toca el círculo para terminar
        </Text>
      )}

      {!isActive && (
        <Text style={styles.footer}>
          Respira con el círculo.{'\n'}Tu mente se va a calmar.
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
    justifyContent: 'center',
    alignItems: 'center',
  },
  backButton: {
    position: 'absolute',
    top: 60,
    left: 24,
    padding: 12,
    zIndex: 10,
  },
  backText: {
    fontSize: 24,
    color: Colors.textSecondary,
  },
  center: {
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
  },
  phaseEmoji: {
    fontSize: 32,
    marginBottom: Spacing.lg,
  },
  breathCircle: {
    backgroundColor: Colors.anxiety,
    justifyContent: 'center',
    alignItems: 'center',
    // Soft glow effect
    shadowColor: Colors.anxiety,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: 30,
    elevation: 10,
  },
  startText: {
    fontSize: FontSize.xxl,
    fontWeight: '300',
    color: Colors.textPrimary,
    letterSpacing: 2,
  },
  phaseText: {
    fontSize: FontSize.xl,
    fontWeight: '300',
    color: Colors.textPrimary,
  },
  instruction: {
    fontSize: FontSize.md,
    color: Colors.textMuted,
    marginTop: Spacing.xl,
  },
  timer: {
    fontSize: FontSize.lg,
    color: Colors.textSecondary,
    marginTop: Spacing.lg,
    fontVariant: ['tabular-nums'],
  },
  footer: {
    fontSize: FontSize.sm,
    color: Colors.textMuted,
    textAlign: 'center',
    paddingBottom: 60,
    lineHeight: 22,
  },
});
