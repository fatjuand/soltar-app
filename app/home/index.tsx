import { View, Text, Pressable, ScrollView, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { Colors, Spacing, FontSize, BorderRadius } from '@/constants/theme';
import { useUserStore } from '@/store/useUserStore';
import { getTodaysAffirmation } from '@/constants/affirmations';

const MODULES = [
  {
    id: 'tinnitus',
    emoji: '🔔',
    title: 'Soltar el Ruido',
    subtitle: 'Terapia de sonido personalizada',
    color: Colors.tinnitus,
    route: '/player/tinnitus',
    condition: 'tinnitus' as const,
  },
  {
    id: 'anxiety',
    emoji: '🌊',
    title: 'Soltar la Ansiedad',
    subtitle: 'Binaural beats y respiración',
    color: Colors.anxiety,
    route: '/player/anxiety',
    condition: 'anxiety' as const,
  },
  {
    id: 'grief',
    emoji: '🕊️',
    title: 'Soltar a Alguien',
    subtitle: 'Música para sanar el duelo',
    color: Colors.grief,
    route: '/player/grief',
    condition: 'grief' as const,
  },
  {
    id: 'pain',
    emoji: '🩹',
    title: 'Soltar el Dolor',
    subtitle: 'Neuromodulación auditiva',
    color: Colors.pain,
    route: '/player/pain',
    condition: 'pain' as const,
  },
  {
    id: 'sleep',
    emoji: '🌙',
    title: 'Dormir',
    subtitle: 'Sonido que se apaga solo',
    color: Colors.anxiety,
    route: '/sleep',
    condition: null, // Available to everyone
  },
  {
    id: 'gratitude',
    emoji: '🙏',
    title: 'Gratitud',
    subtitle: 'Tu diario sonoro',
    color: Colors.gratitude,
    route: '/gratitude',
    condition: null,
  },
];

export default function HomeScreen() {
  const { name, conditions, totalSessions, currentStreak, tinnitusFrequency } = useUserStore();
  const greeting = getGreeting();
  const affirmation = getTodaysAffirmation();

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>{greeting},</Text>
          <Text style={styles.name}>{name}</Text>
        </View>
        <Pressable
          onPress={() => router.push('/settings' as any)}
          style={styles.settingsButton}
          accessibilityLabel="Ajustes"
        >
          <Text style={styles.settingsIcon}>⚙️</Text>
        </Pressable>
      </View>

      {/* Stats */}
      <Pressable style={styles.statsRow} onPress={() => router.push('/progress' as any)}>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>{totalSessions}</Text>
          <Text style={styles.statLabel}>Sesiones</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>{currentStreak}</Text>
          <Text style={styles.statLabel}>Racha</Text>
        </View>
        {tinnitusFrequency && (
          <View style={styles.statCard}>
            <Text style={styles.statValue}>{tinnitusFrequency}</Text>
            <Text style={styles.statLabel}>Hz</Text>
          </View>
        )}
      </Pressable>

      {/* Daily affirmation */}
      <View style={styles.affirmationCard}>
        <Text style={styles.affirmationText}>"{affirmation}"</Text>
      </View>

      {/* Modules */}
      <Text style={styles.sectionTitle}>¿Qué quieres soltar hoy?</Text>
      <View style={styles.modulesGrid}>
        {MODULES.filter(
          (m) => m.condition === null || conditions.includes(m.condition)
        ).map((module) => (
          <Pressable
            key={module.id}
            style={[styles.moduleCard, { borderLeftColor: module.color }]}
            onPress={() => router.push(module.route as any)}
            accessibilityRole="button"
            accessibilityLabel={`${module.title}: ${module.subtitle}`}
          >
            <Text style={styles.moduleEmoji}>{module.emoji}</Text>
            <View style={styles.moduleText}>
              <Text style={styles.moduleTitle}>{module.title}</Text>
              <Text style={styles.moduleSubtitle}>{module.subtitle}</Text>
            </View>
          </Pressable>
        ))}
      </View>

      {/* Quick action */}
      <Pressable
        style={styles.quickAction}
        onPress={() => router.push('/player/tinnitus' as any)}
      >
        <Text style={styles.quickActionText}>▶️  Sesión rápida</Text>
      </Pressable>

      {/* SOS */}
      <Pressable
        style={styles.sosButton}
        onPress={() => router.push('/sos' as any)}
        accessibilityLabel="Modo SOS: calma inmediata en 3 minutos"
      >
        <Text style={styles.sosText}>🆘 Necesito calma ahora</Text>
      </Pressable>
    </ScrollView>
  );
}

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Buenos días';
  if (hour < 18) return 'Buenas tardes';
  return 'Buenas noches';
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    padding: Spacing.lg,
    paddingTop: Spacing.xxl + Spacing.lg,
  },
  header: {
    marginBottom: Spacing.lg,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  greeting: {
    fontSize: FontSize.lg,
    color: Colors.textSecondary,
  },
  name: {
    fontSize: FontSize.xxl,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  settingsButton: {
    padding: Spacing.sm,
  },
  settingsIcon: {
    fontSize: 22,
  },
  statsRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginBottom: Spacing.lg,
  },
  statCard: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    alignItems: 'center',
  },
  statValue: {
    fontSize: FontSize.xl,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  statLabel: {
    fontSize: FontSize.xs,
    color: Colors.textMuted,
    marginTop: Spacing.xs,
  },
  affirmationCard: {
    backgroundColor: Colors.surfaceLight,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    marginBottom: Spacing.xl,
    borderLeftWidth: 3,
    borderLeftColor: Colors.gratitude,
  },
  affirmationText: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    fontStyle: 'italic',
    lineHeight: 20,
  },
  sectionTitle: {
    fontSize: FontSize.lg,
    fontWeight: '600',
    color: Colors.textPrimary,
    marginBottom: Spacing.md,
  },
  modulesGrid: {
    gap: Spacing.md,
    marginBottom: Spacing.xl,
  },
  moduleCard: {
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    borderLeftWidth: 4,
  },
  moduleEmoji: {
    fontSize: 32,
  },
  moduleText: {
    flex: 1,
  },
  moduleTitle: {
    fontSize: FontSize.lg,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  moduleSubtitle: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  quickAction: {
    backgroundColor: Colors.tinnitus,
    borderRadius: BorderRadius.full,
    paddingVertical: Spacing.md,
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  quickActionText: {
    fontSize: FontSize.lg,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  sosButton: {
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.full,
    paddingVertical: Spacing.md,
    alignItems: 'center',
    marginBottom: Spacing.xxl,
    borderWidth: 1,
    borderColor: Colors.error,
  },
  sosText: {
    fontSize: FontSize.md,
    fontWeight: '500',
    color: Colors.error,
  },
});
