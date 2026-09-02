import { useState, useRef, useEffect } from 'react';
import { View, Text, TextInput, Pressable, StyleSheet, Animated } from 'react-native';
import { router } from 'expo-router';
import { Colors, Spacing, FontSize, BorderRadius } from '@/constants/theme';
import { Condition, useUserStore } from '@/store/useUserStore';

const CONDITIONS: { id: Condition; emoji: string; label: string; description: string }[] = [
  { id: 'tinnitus', emoji: '🔔', label: 'Tinnitus', description: 'Zumbido o pitido en los oídos' },
  { id: 'anxiety', emoji: '🌊', label: 'Ansiedad', description: 'Estrés, nervios, inquietud' },
  { id: 'grief', emoji: '🕊️', label: 'Duelo', description: 'Pérdida de alguien o algo importante' },
  { id: 'pain', emoji: '🩹', label: 'Dolor', description: 'Dolor crónico o fantasma' },
];

export default function OnboardingScreen() {
  const [step, setStep] = useState<'welcome' | 'name' | 'conditions'>('welcome');
  const [name, setName] = useState('');
  const [selected, setSelected] = useState<Condition[]>([]);
  const completeOnboarding = useUserStore((s) => s.completeOnboarding);

  // Animations
  const fadeIn = useRef(new Animated.Value(0)).current;
  const slideUp = useRef(new Animated.Value(30)).current;
  const breathe = useRef(new Animated.Value(0.8)).current;

  useEffect(() => {
    // Reset and play entry animation on each step change
    fadeIn.setValue(0);
    slideUp.setValue(30);
    Animated.parallel([
      Animated.timing(fadeIn, { toValue: 1, duration: 800, useNativeDriver: true }),
      Animated.timing(slideUp, { toValue: 0, duration: 800, useNativeDriver: true }),
    ]).start();
  }, [step]);

  // Breathing animation for welcome circle
  useEffect(() => {
    if (step !== 'welcome') return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(breathe, { toValue: 1, duration: 4000, useNativeDriver: true }),
        Animated.timing(breathe, { toValue: 0.8, duration: 4000, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [step]);

  const toggleCondition = (id: Condition) => {
    setSelected((prev) =>
      prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id]
    );
  };

  const handleFinish = () => {
    completeOnboarding(name, selected);
    if (selected.includes('tinnitus')) {
      router.replace('/calibration');
    } else {
      router.replace('/home');
    }
  };

  // --- Welcome ---
  if (step === 'welcome') {
    return (
      <View style={styles.container}>
        <Animated.View style={[styles.welcomeContent, { opacity: fadeIn, transform: [{ translateY: slideUp }] }]}>
          {/* Breathing circle behind the title */}
          <Animated.View style={[styles.welcomeCircle, { transform: [{ scale: breathe }] }]} />

          <Text style={styles.hero}>Soltar</Text>
          <Text style={styles.subtitle}>
            Libera lo que te atrapa.{'\n'}Abraza lo que te sana.
          </Text>

          <Pressable style={styles.primaryButton} onPress={() => setStep('name')}>
            <Text style={styles.buttonText}>Comenzar</Text>
          </Pressable>
        </Animated.View>
      </View>
    );
  }

  // --- Name ---
  if (step === 'name') {
    return (
      <View style={styles.container}>
        <Animated.View style={[styles.stepContent, { opacity: fadeIn, transform: [{ translateY: slideUp }] }]}>
          <Text style={styles.stepEmoji}>👋</Text>
          <Text style={styles.title}>¿Cómo te llamas?</Text>
          <Text style={styles.body}>
            Solo tu nombre. Para que esto sea personal.
          </Text>
          <TextInput
            style={styles.input}
            placeholder="Tu nombre"
            placeholderTextColor={Colors.textMuted}
            value={name}
            onChangeText={setName}
            autoFocus
            returnKeyType="next"
            onSubmitEditing={() => name && setStep('conditions')}
          />
          <Pressable
            style={[styles.primaryButton, !name && styles.buttonDisabled]}
            onPress={() => name && setStep('conditions')}
            disabled={!name}
          >
            <Text style={styles.buttonText}>Siguiente</Text>
          </Pressable>
        </Animated.View>
      </View>
    );
  }

  // --- Conditions ---
  return (
    <View style={styles.container}>
      <Animated.View style={[styles.stepContent, { opacity: fadeIn, transform: [{ translateY: slideUp }] }]}>
        <Text style={styles.title}>¿Qué quieres soltar, {name}?</Text>
        <Text style={styles.body}>
          Selecciona todo lo que aplique.
        </Text>
        <View style={styles.conditionsGrid}>
          {CONDITIONS.map((condition) => {
            const isSelected = selected.includes(condition.id);
            return (
              <Pressable
                key={condition.id}
                style={[styles.conditionCard, isSelected && styles.conditionCardSelected]}
                onPress={() => toggleCondition(condition.id)}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: isSelected }}
                accessibilityLabel={`${condition.label}: ${condition.description}`}
              >
                <Text style={styles.conditionEmoji}>{condition.emoji}</Text>
                <View style={styles.conditionTextWrap}>
                  <Text style={styles.conditionLabel}>{condition.label}</Text>
                  <Text style={styles.conditionDesc}>{condition.description}</Text>
                </View>
                {isSelected && <Text style={styles.checkmark}>✓</Text>}
              </Pressable>
            );
          })}
        </View>
        <Pressable
          style={[styles.primaryButton, selected.length === 0 && styles.buttonDisabled]}
          onPress={handleFinish}
          disabled={selected.length === 0}
        >
          <Text style={styles.buttonText}>Continuar</Text>
        </Pressable>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.lg,
  },
  // Welcome
  welcomeContent: {
    alignItems: 'center',
  },
  welcomeCircle: {
    position: 'absolute',
    top: -60,
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: Colors.tinnitus,
    opacity: 0.1,
  },
  hero: {
    fontSize: 56,
    fontWeight: '200',
    color: Colors.textPrimary,
    marginBottom: Spacing.md,
    letterSpacing: 6,
  },
  subtitle: {
    fontSize: FontSize.lg,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginBottom: Spacing.xxl,
    lineHeight: 28,
  },
  // Steps
  stepContent: {
    width: '100%',
    alignItems: 'center',
  },
  stepEmoji: {
    fontSize: 48,
    marginBottom: Spacing.lg,
  },
  title: {
    fontSize: FontSize.xxl,
    fontWeight: '600',
    color: Colors.textPrimary,
    marginBottom: Spacing.sm,
    textAlign: 'center',
  },
  body: {
    fontSize: FontSize.md,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginBottom: Spacing.lg,
  },
  input: {
    width: '100%',
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    fontSize: FontSize.xl,
    color: Colors.textPrimary,
    marginBottom: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    textAlign: 'center',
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
  buttonDisabled: {
    opacity: 0.4,
  },
  buttonText: {
    fontSize: FontSize.lg,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  // Conditions
  conditionsGrid: {
    width: '100%',
    gap: Spacing.sm,
    marginBottom: Spacing.lg,
  },
  conditionCard: {
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    borderWidth: 1.5,
    borderColor: Colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  conditionCardSelected: {
    borderColor: Colors.tinnitus,
    backgroundColor: Colors.surfaceLight,
  },
  conditionEmoji: {
    fontSize: 28,
  },
  conditionTextWrap: {
    flex: 1,
  },
  conditionLabel: {
    fontSize: FontSize.lg,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  conditionDesc: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  checkmark: {
    fontSize: 20,
    color: Colors.tinnitus,
    fontWeight: '700',
  },
});
