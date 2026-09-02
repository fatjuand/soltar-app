import { useState, useRef, useEffect } from 'react';
import { View, Text, Pressable, StyleSheet, Animated } from 'react-native';
import { Audio } from 'expo-av';
import { router } from 'expo-router';
import { Colors, Spacing, FontSize, BorderRadius } from '@/constants/theme';
import { useUserStore } from '@/store/useUserStore';
import { generateBinauralBeatDataUri } from '@/engine/ToneGenerator';

/**
 * Soltar el Dolor — Pain relief through sound
 *
 * Simple body scan guided by sound.
 * A slow, pulsing tone that moves your attention
 * away from pain and toward the sound.
 *
 * Science: Auditory distraction + binaural beats (theta, 6Hz)
 * reduce pain perception by competing for neural attention.
 *
 * UX: One button. A pulsing light. Gentle words.
 */

// Theta binaural beat — deep relaxation, pain gate theory
const BASE_FREQ = 150;
const BEAT_FREQ = 6; // Theta (4-8Hz) — deep meditation, pain reduction

const PROMPTS = [
  'Lleva tu atención al sonido...',
  'Deja que el dolor sea solo un eco lejano...',
  'Tu cuerpo sabe sanar. Dale espacio...',
  'Cada respiración suelta un poco más...',
  'No luchas contra el dolor. Lo dejas pasar...',
  'El sonido te envuelve. Estás seguro aquí...',
  'Suelta la tensión... poco a poco...',
  'Estás haciendo algo bueno por ti...',
];

export default function PainScreen() {
  const [isActive, setIsActive] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [promptIndex, setPromptIndex] = useState(0);
  const soundRef = useRef<Audio.Sound | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const pulseAnim = useRef(new Animated.Value(0.7)).current;
  const fadeAnim = useRef(new Animated.Value(1)).current;
  const addSession = useUserStore((s) => s.addSession);

  useEffect(() => {
    return () => { stopSession(); };
  }, []);

  // Pulse animation loop
  useEffect(() => {
    if (!isActive) return;

    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 3000,
          useNativeDriver: false,
        }),
        Animated.timing(pulseAnim, {
          toValue: 0.7,
          duration: 3000,
          useNativeDriver: false,
        }),
      ])
    );
    pulse.start();
    return () => pulse.stop();
  }, [isActive]);

  // Rotate prompts every 12 seconds
  useEffect(() => {
    if (!isActive) return;

    const interval = setInterval(() => {
      // Fade out
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 500,
        useNativeDriver: false,
      }).start(() => {
        setPromptIndex((i) => (i + 1) % PROMPTS.length);
        // Fade in
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 500,
          useNativeDriver: false,
        }).start();
      });
    }, 12000);

    return () => clearInterval(interval);
  }, [isActive]);

  const startSession = async () => {
    await Audio.setAudioModeAsync({
      playsInSilentModeIOS: true,
      staysActiveInBackground: true,
    });

    const dataUri = generateBinauralBeatDataUri(BASE_FREQ, BEAT_FREQ, 30000, 0.2);
    try {
      const { sound } = await Audio.Sound.createAsync(
        { uri: dataUri },
        { shouldPlay: true, isLooping: true, volume: 0.5 }
      );
      soundRef.current = sound;
    } catch (e) {
      console.warn('Audio error:', e);
    }

    setIsActive(true);
    setElapsed(0);
    setPromptIndex(0);

    timerRef.current = setInterval(() => {
      setElapsed((e) => e + 1);
    }, 1000);
  };

  const stopSession = async () => {
    if (soundRef.current) {
      await soundRef.current.stopAsync();
      await soundRef.current.unloadAsync();
      soundRef.current = null;
    }
    if (timerRef.current) clearInterval(timerRef.current);

    if (elapsed > 30) {
      addSession(Math.max(1, Math.floor(elapsed / 60)));
    }

    setIsActive(false);
    setElapsed(0);
    pulseAnim.setValue(0.7);
  };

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

  const circleSize = pulseAnim.interpolate({
    inputRange: [0.7, 1],
    outputRange: [180, 240],
  });

  return (
    <View style={styles.container}>
      <Pressable onPress={() => { stopSession(); router.back(); }} style={styles.backButton}>
        <Text style={styles.backText}>←</Text>
      </Pressable>

      <View style={styles.center}>
        {/* Prompt text */}
        {isActive && (
          <Animated.Text style={[styles.prompt, { opacity: fadeAnim }]}>
            {PROMPTS[promptIndex]}
          </Animated.Text>
        )}

        {!isActive && (
          <Text style={styles.introText}>
            Un sonido suave para{'\n'}alejar el dolor
          </Text>
        )}

        {/* Pulsing circle */}
        <Pressable onPress={handleTap} accessibilityRole="button" accessibilityLabel={isActive ? 'Detener' : 'Comenzar alivio de dolor'}>
          <Animated.View
            style={[
              styles.circle,
              {
                width: circleSize,
                height: circleSize,
                borderRadius: 999,
              },
            ]}
          >
            <Text style={styles.circleText}>
              {isActive ? '🩹' : 'Soltar'}
            </Text>
          </Animated.View>
        </Pressable>

        {isActive && (
          <Text style={styles.timer}>{formatTime(elapsed)}</Text>
        )}

        {!isActive && (
          <Text style={styles.instruction}>Toca para comenzar</Text>
        )}
      </View>

      {isActive && (
        <Text style={styles.footer}>Toca el círculo para terminar</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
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
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.lg,
  },
  introText: {
    fontSize: FontSize.xl,
    fontWeight: '300',
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 32,
    marginBottom: Spacing.xl,
  },
  prompt: {
    fontSize: FontSize.lg,
    fontWeight: '300',
    color: Colors.pain,
    textAlign: 'center',
    lineHeight: 28,
    marginBottom: Spacing.xl,
    minHeight: 60,
    paddingHorizontal: Spacing.lg,
  },
  circle: {
    backgroundColor: Colors.pain,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: Colors.pain,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.4,
    shadowRadius: 25,
    elevation: 8,
  },
  circleText: {
    fontSize: 32,
    color: Colors.textPrimary,
    fontWeight: '300',
    letterSpacing: 2,
  },
  timer: {
    fontSize: FontSize.lg,
    color: Colors.textSecondary,
    marginTop: Spacing.xl,
    fontVariant: ['tabular-nums'],
  },
  instruction: {
    fontSize: FontSize.md,
    color: Colors.textMuted,
    marginTop: Spacing.xl,
  },
  footer: {
    fontSize: FontSize.sm,
    color: Colors.textMuted,
    textAlign: 'center',
    paddingBottom: 60,
  },
});
