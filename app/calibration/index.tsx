import { useState, useCallback, useRef } from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { Audio } from 'expo-av';
import { router } from 'expo-router';
import { Colors, Spacing, FontSize, BorderRadius } from '@/constants/theme';
import { useUserStore } from '@/store/useUserStore';
import { generateToneDataUri } from '@/engine/ToneGenerator';

// Tinnitus frequency calibration screen
// Uses a simplified pitch-matching approach:
// 1. Start with common tinnitus range (2000-8000 Hz)
// 2. Binary search: play two tones, user picks which is closer
// 3. Narrow down until precision is ~100 Hz

const INITIAL_FREQUENCIES = [2000, 3000, 4000, 5000, 6000, 7000, 8000];

type CalibrationStep = 'intro' | 'ear' | 'coarse' | 'fine' | 'confirm';

export default function CalibrationScreen() {
  const [step, setStep] = useState<CalibrationStep>('intro');
  const [ear, setEar] = useState<'left' | 'right' | 'both'>('both');
  const [selectedFreq, setSelectedFreq] = useState<number>(4000);
  const [lowBound, setLowBound] = useState(2000);
  const [highBound, setHighBound] = useState(8000);
  const [refinementCount, setRefinementCount] = useState(0);
  const [playingFreq, setPlayingFreq] = useState<number | null>(null);
  const soundRef = useRef<Audio.Sound | null>(null);

  const setTinnitusCalibration = useUserStore((s) => s.setTinnitusCalibration);

  const midFreq = Math.round((lowBound + highBound) / 2);
  const lowerMid = Math.round((lowBound + midFreq) / 2);
  const upperMid = Math.round((midFreq + highBound) / 2);

  // Play a pure tone at the given frequency
  const playTone = useCallback(async (frequency: number) => {
    try {
      // Stop previous tone
      if (soundRef.current) {
        await soundRef.current.stopAsync();
        await soundRef.current.unloadAsync();
        soundRef.current = null;
      }

      setPlayingFreq(frequency);

      const dataUri = generateToneDataUri(frequency, 1500, 0.4);
      const { sound } = await Audio.Sound.createAsync(
        { uri: dataUri },
        { shouldPlay: true, volume: 0.7 }
      );
      soundRef.current = sound;

      // Auto-stop after playback
      sound.setOnPlaybackStatusUpdate((status) => {
        if (status.isLoaded && status.didJustFinish) {
          setPlayingFreq(null);
        }
      });
    } catch (error) {
      console.warn('Error playing tone:', error);
      setPlayingFreq(null);
    }
  }, []);

  const handleCoarseSelect = (freq: number) => {
    playTone(freq); // Play the tone so user hears it
    setSelectedFreq(freq);
    // Set bounds around selected frequency for fine-tuning
    const idx = INITIAL_FREQUENCIES.indexOf(freq);
    const low = idx > 0 ? INITIAL_FREQUENCIES[idx - 1] : freq - 500;
    const high = idx < INITIAL_FREQUENCIES.length - 1 ? INITIAL_FREQUENCIES[idx + 1] : freq + 500;
    setLowBound(low);
    setHighBound(high);
    // Give user time to hear, then advance
    setTimeout(() => setStep('fine'), 1600);
  };

  const handleFineSelect = useCallback((choice: 'lower' | 'higher') => {
    let newFreq: number;
    if (choice === 'lower') {
      setHighBound(midFreq);
      newFreq = lowerMid;
      setSelectedFreq(lowerMid);
    } else {
      setLowBound(midFreq);
      newFreq = upperMid;
      setSelectedFreq(upperMid);
    }

    playTone(newFreq); // Play the new frequency
    setRefinementCount((c) => c + 1);

    // After 4 refinements (~100Hz precision), we're done
    if (refinementCount >= 3) {
      setTimeout(() => setStep('confirm'), 1600);
    }
  }, [midFreq, lowerMid, upperMid, refinementCount, playTone]);

  const handleConfirm = () => {
    setTinnitusCalibration(selectedFreq, ear);
    router.replace('/home');
  };

  if (step === 'intro') {
    return (
      <View style={styles.container}>
        <Text style={styles.icon}>🎧</Text>
        <Text style={styles.title}>Calibración</Text>
        <Text style={styles.body}>
          Vamos a encontrar la frecuencia de tu tinnitus.{'\n\n'}
          Necesitas audífonos para este paso.{'\n'}
          Estarás en un lugar tranquilo.
        </Text>
        <Pressable
          style={styles.primaryButton}
          onPress={async () => {
            await Audio.setAudioModeAsync({
              playsInSilentModeIOS: true,
              staysActiveInBackground: false,
            });
            setStep('ear');
          }}
        >
          <Text style={styles.buttonText}>Tengo mis audífonos</Text>
        </Pressable>
        <Pressable style={styles.skipButton} onPress={() => router.replace('/home')}>
          <Text style={styles.skipText}>Saltar por ahora</Text>
        </Pressable>
      </View>
    );
  }

  if (step === 'ear') {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>¿Dónde escuchas el tinnitus?</Text>
        <View style={styles.earOptions}>
          {(['left', 'right', 'both'] as const).map((option) => (
            <Pressable
              key={option}
              style={[styles.earButton, ear === option && styles.earButtonSelected]}
              onPress={() => {
                setEar(option);
                setStep('coarse');
              }}
              accessibilityRole="radio"
              accessibilityState={{ selected: ear === option }}
            >
              <Text style={styles.earEmoji}>
                {option === 'left' ? '👈' : option === 'right' ? '👉' : '🙌'}
              </Text>
              <Text style={styles.earLabel}>
                {option === 'left' ? 'Oído izquierdo' : option === 'right' ? 'Oído derecho' : 'Ambos'}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>
    );
  }

  if (step === 'coarse') {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>Selección gruesa</Text>
        <Text style={styles.body}>
          Toca cada botón para escuchar el tono.{'\n'}Elige el que más se parece a tu tinnitus.
        </Text>
        <View style={styles.freqGrid}>
          {INITIAL_FREQUENCIES.map((freq) => (
            <Pressable
              key={freq}
              style={[
                styles.freqButton,
                playingFreq === freq && styles.freqButtonPlaying,
              ]}
              onPress={() => handleCoarseSelect(freq)}
              accessibilityLabel={`Tono de ${freq} hertz`}
            >
              <Text style={styles.freqLabel}>{freq >= 1000 ? `${freq / 1000}k` : freq} Hz</Text>
              {playingFreq === freq && <Text style={styles.playingIndicator}>🔊</Text>}
            </Pressable>
          ))}
        </View>
        <Text style={styles.hint}>
          💡 La mayoría del tinnitus está entre 3kHz y 6kHz
        </Text>
      </View>
    );
  }

  if (step === 'fine') {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>Ajuste fino</Text>
        <Text style={styles.body}>
          Escucha el tono actual. ¿Tu tinnitus suena más agudo o más grave?
        </Text>
        <Pressable onPress={() => playTone(selectedFreq)} style={styles.currentFreqButton}>
          <Text style={styles.currentFreq}>{selectedFreq} Hz</Text>
          <Text style={styles.tapToPlay}>toca para escuchar</Text>
        </Pressable>
        <View style={styles.fineButtons}>
          <Pressable
            style={[styles.fineButton, { backgroundColor: Colors.anxiety }]}
            onPress={() => handleFineSelect('lower')}
          >
            <Text style={styles.fineButtonText}>⬇️ Más grave</Text>
          </Pressable>
          <Pressable
            style={[styles.fineButton, { backgroundColor: Colors.tinnitus }]}
            onPress={() => handleFineSelect('higher')}
          >
            <Text style={styles.fineButtonText}>⬆️ Más agudo</Text>
          </Pressable>
        </View>
        <View style={styles.progressBar}>
          <View style={[styles.progressFill, { width: `${((refinementCount + 1) / 4) * 100}%` }]} />
        </View>
        <Text style={styles.hint}>Refinamiento {refinementCount + 1} de 4</Text>
      </View>
    );
  }

  // Confirm step
  return (
    <View style={styles.container}>
      <Text style={styles.icon}>✅</Text>
      <Text style={styles.title}>Calibración completa</Text>
      <Text style={styles.body}>
        Tu frecuencia de tinnitus estimada:
      </Text>
      <Text style={styles.resultFreq}>{selectedFreq} Hz</Text>
      <Text style={styles.hint}>
        Puedes recalibrar en cualquier momento desde Ajustes.
      </Text>
      <Pressable style={styles.primaryButton} onPress={handleConfirm}>
        <Text style={styles.buttonText}>Guardar y continuar</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
    padding: Spacing.lg,
    justifyContent: 'center',
    alignItems: 'center',
  },
  icon: {
    fontSize: 64,
    marginBottom: Spacing.lg,
  },
  title: {
    fontSize: FontSize.xxl,
    fontWeight: '700',
    color: Colors.textPrimary,
    marginBottom: Spacing.sm,
    textAlign: 'center',
  },
  body: {
    fontSize: FontSize.md,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginBottom: Spacing.lg,
    lineHeight: 24,
  },
  primaryButton: {
    backgroundColor: Colors.tinnitus,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.xl,
    borderRadius: BorderRadius.full,
    marginTop: Spacing.md,
    minWidth: 200,
    alignItems: 'center',
  },
  buttonText: {
    fontSize: FontSize.lg,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  skipButton: {
    marginTop: Spacing.lg,
    padding: Spacing.md,
  },
  skipText: {
    fontSize: FontSize.md,
    color: Colors.textMuted,
  },
  earOptions: {
    width: '100%',
    gap: Spacing.md,
  },
  earButton: {
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
    borderWidth: 1.5,
    borderColor: Colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  earButtonSelected: {
    borderColor: Colors.tinnitus,
    backgroundColor: Colors.surfaceLight,
  },
  earEmoji: {
    fontSize: 28,
  },
  earLabel: {
    fontSize: FontSize.lg,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  freqGrid: {
    width: '100%',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
    justifyContent: 'center',
    marginBottom: Spacing.lg,
  },
  freqButton: {
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.md,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
  },
  freqButtonPlaying: {
    borderColor: Colors.tinnitus,
    backgroundColor: Colors.surfaceLight,
  },
  playingIndicator: {
    fontSize: 12,
    marginTop: 4,
  },
  freqLabel: {
    fontSize: FontSize.md,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  hint: {
    fontSize: FontSize.sm,
    color: Colors.textMuted,
    textAlign: 'center',
    marginTop: Spacing.sm,
  },
  currentFreqButton: {
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.lg,
    paddingVertical: Spacing.lg,
    paddingHorizontal: Spacing.xl,
    marginBottom: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.tinnitus,
  },
  currentFreq: {
    fontSize: FontSize.hero,
    fontWeight: '700',
    color: Colors.tinnitus,
  },
  tapToPlay: {
    fontSize: FontSize.xs,
    color: Colors.textMuted,
    marginTop: Spacing.xs,
  },
  fineButtons: {
    flexDirection: 'row',
    gap: Spacing.md,
    marginBottom: Spacing.lg,
  },
  fineButton: {
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.xl,
    borderRadius: BorderRadius.full,
  },
  fineButtonText: {
    fontSize: FontSize.md,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  progressBar: {
    width: '80%',
    height: 4,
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
  resultFreq: {
    fontSize: FontSize.hero,
    fontWeight: '700',
    color: Colors.success,
    marginVertical: Spacing.lg,
  },
});
