import { useState, useRef } from 'react';
import { View, Text, Pressable, TextInput, ScrollView, StyleSheet } from 'react-native';
import { Audio } from 'expo-av';
import { router } from 'expo-router';
import { Colors, Spacing, FontSize, BorderRadius } from '@/constants/theme';
import { useUserStore } from '@/store/useUserStore';
import { generateToneDataUri } from '@/engine/ToneGenerator';

/**
 * Soltar a Alguien — Duelo
 *
 * Ultra simple. No clinical. Warm.
 *
 * Three gentle options:
 * 1. "Escuchar" — A warm ambient soundscape to just sit with the feeling
 * 2. "Escribir" — A letter to who you lost, with soft background sound
 * 3. "Recordar" — Record a voice memo (what you'd tell them today)
 *
 * No stages of grief labels. No progress bars.
 * Grief isn't linear. This is just a safe space.
 */

type Mode = 'home' | 'listen' | 'write' | 'record';

// Warm ambient tone: very low frequency, gentle
const AMBIENT_FREQ = 174; // 174 Hz — "healing frequency", warm and grounding

export default function GriefScreen() {
  const [mode, setMode] = useState<Mode>('home');
  const [isPlaying, setIsPlaying] = useState(false);
  const [letter, setLetter] = useState('');
  const { griefLetters, addGriefLetter } = useUserStore();
  const soundRef = useRef<Audio.Sound | null>(null);

  const startAmbient = async () => {
    await Audio.setAudioModeAsync({
      playsInSilentModeIOS: true,
      staysActiveInBackground: true,
    });

    // Generate a long, very soft tone as ambient bed
    const dataUri = generateToneDataUri(AMBIENT_FREQ, 20000, 0.15);
    try {
      const { sound } = await Audio.Sound.createAsync(
        { uri: dataUri },
        { shouldPlay: true, isLooping: true, volume: 0.4 }
      );
      soundRef.current = sound;
      setIsPlaying(true);
    } catch (e) {
      console.warn('Audio error:', e);
    }
  };

  const stopAmbient = async () => {
    if (soundRef.current) {
      await soundRef.current.stopAsync();
      await soundRef.current.unloadAsync();
      soundRef.current = null;
    }
    setIsPlaying(false);
  };

  const handleBack = async () => {
    await stopAmbient();
    if (mode === 'home') {
      router.back();
    } else {
      setMode('home');
    }
  };

  const handleSaveLetter = () => {
    if (letter.trim()) {
      addGriefLetter(letter.trim());
      setLetter('');
    }
  };

  // --- Home: Three gentle choices ---
  if (mode === 'home') {
    return (
      <View style={styles.container}>
        <Pressable onPress={handleBack} style={styles.backButton}>
          <Text style={styles.backText}>←</Text>
        </Pressable>

        <View style={styles.center}>
          <Text style={styles.title}>Soltar a Alguien</Text>
          <Text style={styles.subtitle}>
            No hay prisa. No hay forma correcta.{'\n'}Estás aquí, y eso es suficiente.
          </Text>

          <View style={styles.options}>
            <Pressable
              style={styles.optionCard}
              onPress={() => { setMode('listen'); startAmbient(); }}
              accessibilityRole="button"
              accessibilityLabel="Escuchar: sonido cálido para acompañarte"
            >
              <Text style={styles.optionEmoji}>🕯️</Text>
              <Text style={styles.optionTitle}>Escuchar</Text>
              <Text style={styles.optionDesc}>Sonido cálido que te acompaña</Text>
            </Pressable>

            <Pressable
              style={styles.optionCard}
              onPress={() => { setMode('write'); startAmbient(); }}
              accessibilityRole="button"
              accessibilityLabel="Escribir: una carta para quien ya no está"
            >
              <Text style={styles.optionEmoji}>✉️</Text>
              <Text style={styles.optionTitle}>Escribir</Text>
              <Text style={styles.optionDesc}>Una carta que no necesita respuesta</Text>
            </Pressable>

            <Pressable
              style={styles.optionCard}
              onPress={() => setMode('record')}
              accessibilityRole="button"
              accessibilityLabel="Recordar: di lo que quieras en voz alta"
            >
              <Text style={styles.optionEmoji}>🎙️</Text>
              <Text style={styles.optionTitle}>Recordar</Text>
              <Text style={styles.optionDesc}>Di lo que quieras, en voz alta</Text>
            </Pressable>
          </View>
        </View>
      </View>
    );
  }

  // --- Listen: Just ambient sound + a gentle message ---
  if (mode === 'listen') {
    return (
      <View style={styles.container}>
        <Pressable onPress={handleBack} style={styles.backButton}>
          <Text style={styles.backText}>←</Text>
        </Pressable>

        <View style={styles.center}>
          <Text style={styles.listenEmoji}>🕯️</Text>
          <Text style={styles.listenText}>
            Cierra los ojos si quieres.{'\n'}
            No tienes que hacer nada.{'\n'}
            Solo estar aquí está bien.
          </Text>

          <Pressable
            style={styles.stopButton}
            onPress={handleBack}
          >
            <Text style={styles.stopText}>Estoy listo</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  // --- Write: A letter to the person ---
  if (mode === 'write') {
    return (
      <View style={styles.containerScroll}>
        <Pressable onPress={handleBack} style={styles.backButton}>
          <Text style={styles.backText}>←</Text>
        </Pressable>

        <ScrollView
          style={styles.writeScroll}
          contentContainerStyle={styles.writeContent}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={styles.writePrompt}>
            Escribe lo que quieras decir.{'\n'}
            Nadie más lo va a leer.
          </Text>

          <TextInput
            style={styles.letterInput}
            placeholder="Querido/a..."
            placeholderTextColor={Colors.textMuted}
            value={letter}
            onChangeText={setLetter}
            multiline
            textAlignVertical="top"
            autoFocus
          />

          {letter.trim().length > 0 && (
            <Pressable style={styles.saveLetterButton} onPress={handleSaveLetter}>
              <Text style={styles.saveLetterText}>Guardar en mi corazón 💛</Text>
            </Pressable>
          )}

          {griefLetters.length > 0 && (
            <View style={styles.savedSection}>
              <Text style={styles.savedTitle}>Cartas anteriores</Text>
              {griefLetters.map((l) => (
                <View key={l.id} style={styles.savedCard}>
                  <Text style={styles.savedText} numberOfLines={3}>{l.text}</Text>
                </View>
              ))}
            </View>
          )}
        </ScrollView>
      </View>
    );
  }

  // --- Record: Voice memo (placeholder — needs mic permissions in future) ---
  return (
    <View style={styles.container}>
      <Pressable onPress={handleBack} style={styles.backButton}>
        <Text style={styles.backText}>←</Text>
      </Pressable>

      <View style={styles.center}>
        <Text style={styles.listenEmoji}>🎙️</Text>
        <Text style={styles.listenText}>
          Habla en voz alta.{'\n'}
          Lo que sea que necesites decir.{'\n'}
          No se graba a menos que tú lo decidas.
        </Text>

        <Text style={styles.comingSoon}>
          Grabación de voz disponible pronto
        </Text>

        <Pressable style={styles.stopButton} onPress={handleBack}>
          <Text style={styles.stopText}>Volver</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  containerScroll: {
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
    marginBottom: Spacing.sm,
    letterSpacing: 1,
  },
  subtitle: {
    fontSize: FontSize.md,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: Spacing.xxl,
  },
  options: {
    width: '100%',
    gap: Spacing.md,
  },
  optionCard: {
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    borderLeftWidth: 3,
    borderLeftColor: Colors.grief,
  },
  optionEmoji: {
    fontSize: 28,
  },
  optionTitle: {
    fontSize: FontSize.lg,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  optionDesc: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    flex: 1,
  },
  // Listen mode
  listenEmoji: {
    fontSize: 64,
    marginBottom: Spacing.xl,
  },
  listenText: {
    fontSize: FontSize.lg,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 32,
    fontWeight: '300',
    marginBottom: Spacing.xxl,
  },
  stopButton: {
    backgroundColor: Colors.surface,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.xl,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
    borderColor: Colors.grief,
  },
  stopText: {
    fontSize: FontSize.md,
    color: Colors.grief,
    fontWeight: '500',
  },
  // Write mode
  writeScroll: {
    flex: 1,
    paddingTop: 100,
  },
  writeContent: {
    padding: Spacing.lg,
    paddingBottom: 100,
  },
  writePrompt: {
    fontSize: FontSize.md,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: Spacing.lg,
  },
  letterInput: {
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
    fontSize: FontSize.md,
    color: Colors.textPrimary,
    minHeight: 200,
    lineHeight: 24,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  saveLetterButton: {
    backgroundColor: Colors.grief,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.full,
    alignItems: 'center',
    marginTop: Spacing.lg,
  },
  saveLetterText: {
    fontSize: FontSize.md,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  savedSection: {
    marginTop: Spacing.xl,
  },
  savedTitle: {
    fontSize: FontSize.sm,
    color: Colors.textMuted,
    marginBottom: Spacing.sm,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  savedCard: {
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    marginBottom: Spacing.sm,
    borderLeftWidth: 2,
    borderLeftColor: Colors.grief,
  },
  savedText: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    lineHeight: 20,
  },
  comingSoon: {
    fontSize: FontSize.sm,
    color: Colors.textMuted,
    marginBottom: Spacing.xl,
    fontStyle: 'italic',
  },
});
