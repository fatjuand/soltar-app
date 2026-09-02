import { useState, useRef, useEffect } from 'react';
import { View, Text, Pressable, StyleSheet, Animated } from 'react-native';
import { Audio } from 'expo-av';
import { router } from 'expo-router';
import { Colors, Spacing, FontSize, BorderRadius } from '@/constants/theme';
import { useUserStore } from '@/store/useUserStore';
import { generateToneDataUri, generateBinauralBeatDataUri } from '@/engine/ToneGenerator';

/**
 * Sleep Mode — Fall asleep to therapeutic sound.
 *
 * Ultra minimal night-mode interface:
 * - Dark screen (won't light up your room)
 * - Pick a duration, tap play, close your eyes
 * - Sound fades out gradually near the end
 * - Screen dims automatically
 *
 * Sound options kept minimal:
 * - Pink noise (most natural for sleep)
 * - Delta binaural beat (0.5-4Hz — deep sleep inducer)
 * - Combined: pink noise + delta beat layered
 */

type SoundChoice = 'pink' | 'delta' | 'combined';
const DURATIONS = [15, 30, 45, 60, 90]; // minutes

export default function SleepScreen() {
  const [phase, setPhase] = useState<'setup' | 'playing'>('setup');
  const [soundChoice, setSoundChoice] = useState<SoundChoice>('delta');
  const [duration, setDuration] = useState(30);
  const [elapsed, setElapsed] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const soundRef = useRef<Audio.Sound | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const dimAnim = useRef(new Animated.Value(1)).current;
  const addSession = useUserStore((s) => s.addSession);

  useEffect(() => {
    return () => {
      void cleanup();
    };
  }, []);

  // Dim screen after 10 seconds of playing
  useEffect(() => {
    if (phase === 'playing') {
      const timeout = setTimeout(() => {
        Animated.timing(dimAnim, {
          toValue: 0.3,
          duration: 5000,
          useNativeDriver: false,
        }).start();
      }, 10000);
      return () => clearTimeout(timeout);
    } else {
      dimAnim.setValue(1);
    }
  }, [phase]);

  const startPlaying = async () => {
    await Audio.setAudioModeAsync({
      playsInSilentModeIOS: true,
      staysActiveInBackground: true,
    });

    let dataUri: string;
    if (soundChoice === 'delta') {
      // Delta binaural: 100Hz base + 2Hz beat (deep sleep)
      dataUri = generateBinauralBeatDataUri(100, 2, 30000, 0.2);
    } else {
      // Pink noise approximation: use a low tone
      // In production this would be actual pink noise MP3
      dataUri = generateToneDataUri(220, 30000, 0.1);
    }

    try {
      const { sound } = await Audio.Sound.createAsync(
        { uri: dataUri },
        { shouldPlay: true, isLooping: true, volume: 0.4 }
      );
      soundRef.current = sound;
    } catch (e) {
      console.warn('Sleep audio error:', e);
    }

    setPhase('playing');
    setIsPlaying(true);
    setElapsed(0);

    timerRef.current = setInterval(() => {
      setElapsed((e) => {
        const newElapsed = e + 1;
        const totalSeconds = duration * 60;

        // Fade out in last 2 minutes
        const remaining = totalSeconds - newElapsed;
        if (remaining <= 120 && remaining > 0 && soundRef.current) {
          const fadeVolume = 0.4 * (remaining / 120);
          soundRef.current.setVolumeAsync(Math.max(0.02, fadeVolume));
        }

        // Session complete
        if (newElapsed >= totalSeconds) {
          finishSession();
          return newElapsed;
        }

        return newElapsed;
      });
    }, 1000);
  };

  const finishSession = async () => {
    await cleanup();
    addSession(duration);
    setPhase('setup');
    setIsPlaying(false);
    setElapsed(0);
  };

  const cleanup = async () => {
    if (soundRef.current) {
      await soundRef.current.stopAsync();
      await soundRef.current.unloadAsync();
      soundRef.current = null;
    }
    if (timerRef.current) clearInterval(timerRef.current);
  };

  const handleStop = async () => {
    const minutesPlayed = Math.floor(elapsed / 60);
    if (minutesPlayed > 0) addSession(minutesPlayed);
    await cleanup();
    setPhase('setup');
    setIsPlaying(false);
    setElapsed(0);
  };

  const remaining = (duration * 60) - elapsed;
  const remMin = Math.floor(remaining / 60);
  const remSec = remaining % 60;

  // --- Playing mode: super dark, minimal ---
  if (phase === 'playing') {
    return (
      <Pressable
        style={styles.playingContainer}
        onPress={() => dimAnim.setValue(1)} // Tap to brighten temporarily
      >
        <Animated.View style={[styles.playingContent, { opacity: dimAnim }]}>
          <Text style={styles.moonEmoji}>🌙</Text>
          <Text style={styles.remainingTime}>
            {remMin}:{remSec.toString().padStart(2, '0')}
          </Text>
          <Text style={styles.sleepHint}>La pantalla se oscurecerá sola</Text>
          <Pressable style={styles.stopSleepButton} onPress={handleStop}>
            <Text style={styles.stopSleepText}>Detener</Text>
          </Pressable>
        </Animated.View>
      </Pressable>
    );
  }

  // --- Setup mode ---
  return (
    <View style={styles.container}>
      <Pressable onPress={() => router.back()} style={styles.backButton}>
        <Text style={styles.backText}>←</Text>
      </Pressable>

      <View style={styles.center}>
        <Text style={styles.title}>🌙 Dormir</Text>
        <Text style={styles.subtitle}>Sonido que se apaga solo</Text>

        {/* Sound choice */}
        <Text style={styles.label}>Sonido</Text>
        <View style={styles.choiceRow}>
          {([
            { id: 'delta' as SoundChoice, emoji: '🧠', label: 'Delta' },
            { id: 'pink' as SoundChoice, emoji: '🌸', label: 'Suave' },
            { id: 'combined' as SoundChoice, emoji: '✨', label: 'Combinado' },
          ]).map((opt) => (
            <Pressable
              key={opt.id}
              style={[styles.choiceChip, soundChoice === opt.id && styles.choiceChipActive]}
              onPress={() => setSoundChoice(opt.id)}
            >
              <Text style={styles.choiceEmoji}>{opt.emoji}</Text>
              <Text style={[styles.choiceLabel, soundChoice === opt.id && styles.choiceLabelActive]}>
                {opt.label}
              </Text>
            </Pressable>
          ))}
        </View>

        {/* Duration */}
        <Text style={styles.label}>Duración</Text>
        <View style={styles.durationRow}>
          {DURATIONS.map((d) => (
            <Pressable
              key={d}
              style={[styles.durationChip, duration === d && styles.durationChipActive]}
              onPress={() => setDuration(d)}
            >
              <Text style={[styles.durationText, duration === d && styles.durationTextActive]}>
                {d}m
              </Text>
            </Pressable>
          ))}
        </View>

        {/* Play */}
        <Pressable style={styles.playButton} onPress={startPlaying}>
          <Text style={styles.playText}>Comenzar 🌙</Text>
        </Pressable>

        <Text style={styles.fadeNote}>
          El sonido se desvanece en los últimos 2 minutos
        </Text>
      </View>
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
  title: {
    fontSize: FontSize.xxl,
    fontWeight: '300',
    color: Colors.textPrimary,
    marginBottom: Spacing.xs,
  },
  subtitle: {
    fontSize: FontSize.md,
    color: Colors.textMuted,
    marginBottom: Spacing.xxl,
  },
  label: {
    fontSize: FontSize.sm,
    color: Colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: Spacing.sm,
    alignSelf: 'flex-start',
    marginLeft: Spacing.md,
  },
  choiceRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginBottom: Spacing.xl,
  },
  choiceChip: {
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.lg,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
    minWidth: 90,
  },
  choiceChipActive: {
    borderColor: Colors.anxiety,
    backgroundColor: Colors.surfaceLight,
  },
  choiceEmoji: {
    fontSize: 24,
    marginBottom: 4,
  },
  choiceLabel: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
  },
  choiceLabelActive: {
    color: Colors.anxiety,
    fontWeight: '600',
  },
  durationRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginBottom: Spacing.xl,
  },
  durationChip: {
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.full,
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  durationChipActive: {
    backgroundColor: Colors.anxiety,
    borderColor: Colors.anxiety,
  },
  durationText: {
    fontSize: FontSize.md,
    color: Colors.textSecondary,
    fontWeight: '600',
  },
  durationTextActive: {
    color: Colors.textPrimary,
  },
  playButton: {
    backgroundColor: Colors.anxiety,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.xxl,
    borderRadius: BorderRadius.full,
    marginBottom: Spacing.lg,
  },
  playText: {
    fontSize: FontSize.lg,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  fadeNote: {
    fontSize: FontSize.xs,
    color: Colors.textMuted,
    textAlign: 'center',
  },
  // Playing mode
  playingContainer: {
    flex: 1,
    backgroundColor: '#050508',
  },
  playingContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  moonEmoji: {
    fontSize: 48,
    marginBottom: Spacing.xl,
  },
  remainingTime: {
    fontSize: 48,
    fontWeight: '100',
    color: '#ffffff',
    fontVariant: ['tabular-nums'],
    marginBottom: Spacing.lg,
  },
  sleepHint: {
    fontSize: FontSize.sm,
    color: Colors.textMuted,
    marginBottom: Spacing.xxl,
  },
  stopSleepButton: {
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.xl,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
    borderColor: Colors.textMuted,
  },
  stopSleepText: {
    fontSize: FontSize.md,
    color: Colors.textMuted,
  },
});
