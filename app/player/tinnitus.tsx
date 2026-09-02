import { useState, useEffect, useCallback, useRef } from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { Audio } from 'expo-av';
import { router } from 'expo-router';
import { Colors, Spacing, FontSize, BorderRadius } from '@/constants/theme';
import { useUserStore } from '@/store/useUserStore';
import {
  generateWhiteNoise,
  generatePinkNoise,
  generateBrownNoise,
  generateOceanSound,
} from '@/engine/SoundLibrary';

type SoundChoice = 'white' | 'pink' | 'brown' | 'ocean';

const SOUND_OPTIONS: { type: SoundChoice; emoji: string; label: string }[] = [
  { type: 'white', emoji: '⚪', label: 'Blanco' },
  { type: 'pink', emoji: '🩷', label: 'Rosa' },
  { type: 'brown', emoji: '🌧️', label: 'Marrón' },
  { type: 'ocean', emoji: '🌊', label: 'Océano' },
];

const DURATION_OPTIONS = [5, 10, 15, 30, 60]; // minutes

export default function TinnitusPlayerScreen() {
  const { tinnitusFrequency } = useUserStore();
  const addSession = useUserStore((s) => s.addSession);

  const [selectedSound, setSelectedSound] = useState<SoundChoice>('pink');
  const [duration, setDuration] = useState(15);
  const [isPlaying, setIsPlaying] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [volume, setVolume] = useState(0.7);
  const soundRef = useRef<Audio.Sound | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    Audio.setAudioModeAsync({
      playsInSilentModeIOS: true,
      staysActiveInBackground: true,
    });
    return () => { handleStop(); };
  }, []);

  const generateSound = (type: SoundChoice): string => {
    switch (type) {
      case 'white': return generateWhiteNoise(15000, 0.15);
      case 'pink': return generatePinkNoise(15000, 0.2);
      case 'brown': return generateBrownNoise(15000, 0.2);
      case 'ocean': return generateOceanSound(15000, 0.2);
    }
  };

  const handlePlayPause = useCallback(async () => {
    if (isPlaying) {
      // Pause
      if (soundRef.current) await soundRef.current.pauseAsync();
      if (timerRef.current) clearInterval(timerRef.current);
      setIsPlaying(false);
    } else if (elapsed > 0 && soundRef.current) {
      // Resume
      await soundRef.current.playAsync();
      startTimer();
      setIsPlaying(true);
    } else {
      // Start new session
      const dataUri = generateSound(selectedSound);
      try {
        const { sound } = await Audio.Sound.createAsync(
          { uri: dataUri },
          { shouldPlay: true, isLooping: true, volume }
        );
        soundRef.current = sound;
        setIsPlaying(true);
        setElapsed(0);
        startTimer();
      } catch (e) {
        console.warn('Tinnitus player error:', e);
      }
    }
  }, [isPlaying, elapsed, selectedSound, volume]);

  const startTimer = () => {
    timerRef.current = setInterval(() => {
      setElapsed((e) => {
        const next = e + 1;
        if (next >= duration * 60) {
          handleStop();
          return next;
        }
        return next;
      });
    }, 1000);
  };

  const handleStop = useCallback(async () => {
    if (soundRef.current) {
      await soundRef.current.stopAsync();
      await soundRef.current.unloadAsync();
      soundRef.current = null;
    }
    if (timerRef.current) clearInterval(timerRef.current);
    const minutesPlayed = Math.floor(elapsed / 60);
    if (minutesPlayed > 0) addSession(minutesPlayed);
    setIsPlaying(false);
    setElapsed(0);
  }, [elapsed, addSession]);

  const handleVolumeChange = useCallback(async (newVolume: number) => {
    setVolume(newVolume);
    if (soundRef.current) await soundRef.current.setVolumeAsync(newVolume);
  }, []);

  const formatTime = (seconds: number): string => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const progress = duration > 0 ? elapsed / (duration * 60) : 0;

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backButton}>
          <Text style={styles.backText}>← Atrás</Text>
        </Pressable>
        <Text style={styles.title}>Soltar el Ruido</Text>
        {tinnitusFrequency && (
          <Text style={styles.freqBadge}>{tinnitusFrequency} Hz</Text>
        )}
      </View>

      {/* Timer display */}
      <View style={styles.timerSection}>
        <Text style={styles.timer}>{formatTime(elapsed)}</Text>
        <Text style={styles.timerTotal}>/ {formatTime(duration * 60)}</Text>
        {/* Progress ring placeholder */}
        <View style={styles.progressBar}>
          <View style={[styles.progressFill, { width: `${progress * 100}%` }]} />
        </View>
      </View>

      {/* Sound selector */}
      {!isPlaying && elapsed === 0 && (
        <>
          <Text style={styles.sectionLabel}>Sonido</Text>
          <View style={styles.soundGrid}>
            {SOUND_OPTIONS.map((option) => (
              <Pressable
                key={option.type}
                style={[
                  styles.soundChip,
                  selectedSound === option.type && styles.soundChipSelected,
                ]}
                onPress={() => setSelectedSound(option.type)}
                accessibilityRole="radio"
                accessibilityState={{ selected: selectedSound === option.type }}
                accessibilityLabel={option.label}
              >
                <Text style={styles.soundEmoji}>{option.emoji}</Text>
                <Text style={styles.soundLabel}>{option.label}</Text>
              </Pressable>
            ))}
          </View>

          {/* Duration selector */}
          <Text style={styles.sectionLabel}>Duración</Text>
          <View style={styles.durationRow}>
            {DURATION_OPTIONS.map((min) => (
              <Pressable
                key={min}
                style={[
                  styles.durationChip,
                  duration === min && styles.durationChipSelected,
                ]}
                onPress={() => setDuration(min)}
                accessibilityRole="radio"
                accessibilityState={{ selected: duration === min }}
              >
                <Text
                  style={[
                    styles.durationText,
                    duration === min && styles.durationTextSelected,
                  ]}
                >
                  {min}m
                </Text>
              </Pressable>
            ))}
          </View>
        </>
      )}

      {/* Volume control */}
      <View style={styles.volumeRow}>
        <Text style={styles.volumeLabel}>🔈</Text>
        <View style={styles.volumeTrack}>
          {[0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1.0].map((v) => (
            <Pressable
              key={v}
              style={[
                styles.volumeDot,
                v <= volume && styles.volumeDotActive,
              ]}
              onPress={() => handleVolumeChange(v)}
              accessibilityLabel={`Volumen ${Math.round(v * 100)}%`}
            />
          ))}
        </View>
        <Text style={styles.volumeLabel}>🔊</Text>
      </View>

      {/* Play/Pause controls */}
      <View style={styles.controls}>
        {elapsed > 0 && (
          <Pressable style={styles.stopButton} onPress={handleStop}>
            <Text style={styles.controlIcon}>⏹</Text>
          </Pressable>
        )}
        <Pressable style={styles.playButton} onPress={handlePlayPause}>
          <Text style={styles.playIcon}>{isPlaying ? '⏸' : '▶️'}</Text>
        </Pressable>
      </View>

      {/* Info */}
      {tinnitusFrequency && (
        <Text style={styles.infoText}>
          🎯 Notch activo: eliminando {tinnitusFrequency} Hz de tu sonido
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
    padding: Spacing.lg,
    paddingTop: Spacing.xxl + Spacing.lg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    marginBottom: Spacing.xl,
  },
  backButton: {
    padding: Spacing.sm,
  },
  backText: {
    fontSize: FontSize.md,
    color: Colors.textSecondary,
  },
  title: {
    fontSize: FontSize.xl,
    fontWeight: '700',
    color: Colors.textPrimary,
    flex: 1,
  },
  freqBadge: {
    fontSize: FontSize.sm,
    color: Colors.tinnitus,
    backgroundColor: Colors.surfaceLight,
    paddingVertical: Spacing.xs,
    paddingHorizontal: Spacing.sm,
    borderRadius: BorderRadius.full,
    overflow: 'hidden',
  },
  timerSection: {
    alignItems: 'center',
    marginBottom: Spacing.xl,
  },
  timer: {
    fontSize: 56,
    fontWeight: '200',
    color: Colors.textPrimary,
    fontVariant: ['tabular-nums'],
  },
  timerTotal: {
    fontSize: FontSize.lg,
    color: Colors.textMuted,
    marginTop: Spacing.xs,
  },
  progressBar: {
    width: '100%',
    height: 3,
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.full,
    marginTop: Spacing.md,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: Colors.tinnitus,
    borderRadius: BorderRadius.full,
  },
  sectionLabel: {
    fontSize: FontSize.sm,
    fontWeight: '600',
    color: Colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: Spacing.sm,
  },
  soundGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
    marginBottom: Spacing.lg,
  },
  soundChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.full,
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  soundChipSelected: {
    borderColor: Colors.tinnitus,
    backgroundColor: Colors.surfaceLight,
  },
  soundEmoji: {
    fontSize: 16,
  },
  soundLabel: {
    fontSize: FontSize.sm,
    color: Colors.textPrimary,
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
  durationChipSelected: {
    borderColor: Colors.tinnitus,
    backgroundColor: Colors.tinnitus,
  },
  durationText: {
    fontSize: FontSize.md,
    color: Colors.textSecondary,
    fontWeight: '600',
  },
  durationTextSelected: {
    color: Colors.textPrimary,
  },
  volumeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginBottom: Spacing.xl,
    paddingHorizontal: Spacing.md,
  },
  volumeLabel: {
    fontSize: 18,
  },
  volumeTrack: {
    flex: 1,
    flexDirection: 'row',
    gap: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  volumeDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: Colors.surface,
  },
  volumeDotActive: {
    backgroundColor: Colors.tinnitus,
  },
  controls: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: Spacing.lg,
    marginBottom: Spacing.lg,
  },
  playButton: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: Colors.tinnitus,
    justifyContent: 'center',
    alignItems: 'center',
  },
  playIcon: {
    fontSize: 32,
  },
  stopButton: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: Colors.surface,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  controlIcon: {
    fontSize: 24,
  },
  infoText: {
    fontSize: FontSize.sm,
    color: Colors.textMuted,
    textAlign: 'center',
  },
});
