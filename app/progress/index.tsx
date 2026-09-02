import { View, Text, Pressable, ScrollView, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { Colors, Spacing, FontSize, BorderRadius } from '@/constants/theme';
import { useUserStore } from '@/store/useUserStore';

/**
 * Progress — Your healing journey at a glance.
 *
 * Simple stats. No graphs or complex visualizations.
 * Just warm numbers that show: you're doing something good.
 */

export default function ProgressScreen() {
  const {
    totalSessions,
    totalMinutes,
    currentStreak,
    gratitudeEntries,
    griefLetters,
    tinnitusFrequency,
  } = useUserStore();

  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backButton}>
          <Text style={styles.backText}>← Atrás</Text>
        </Pressable>
        <Text style={styles.title}>Tu camino</Text>
      </View>

      {/* Main stat */}
      <View style={styles.heroCard}>
        <Text style={styles.heroNumber}>{totalSessions}</Text>
        <Text style={styles.heroLabel}>sesiones de sanación</Text>
        <Text style={styles.heroSubtitle}>
          {hours > 0 ? `${hours}h ${mins}m` : `${mins} minutos`} dedicados a ti
        </Text>
      </View>

      {/* Stats grid */}
      <View style={styles.grid}>
        <View style={styles.statCard}>
          <Text style={styles.statEmoji}>🔥</Text>
          <Text style={styles.statNumber}>{currentStreak}</Text>
          <Text style={styles.statLabel}>Racha actual</Text>
        </View>

        <View style={styles.statCard}>
          <Text style={styles.statEmoji}>🙏</Text>
          <Text style={styles.statNumber}>{gratitudeEntries.length}</Text>
          <Text style={styles.statLabel}>Gratitudes</Text>
        </View>

        <View style={styles.statCard}>
          <Text style={styles.statEmoji}>✉️</Text>
          <Text style={styles.statNumber}>{griefLetters.length}</Text>
          <Text style={styles.statLabel}>Cartas escritas</Text>
        </View>

        {tinnitusFrequency && (
          <View style={styles.statCard}>
            <Text style={styles.statEmoji}>🎯</Text>
            <Text style={styles.statNumber}>{tinnitusFrequency}</Text>
            <Text style={styles.statLabel}>Hz calibrados</Text>
          </View>
        )}
      </View>

      {/* Encouragement */}
      <View style={styles.encouragementCard}>
        <Text style={styles.encouragementText}>
          {getEncouragement(totalSessions)}
        </Text>
      </View>

      {/* Milestones */}
      <Text style={styles.sectionTitle}>Hitos</Text>
      <View style={styles.milestones}>
        {MILESTONES.map((m) => {
          const achieved = totalSessions >= m.sessions;
          return (
            <View key={m.sessions} style={[styles.milestone, achieved && styles.milestoneAchieved]}>
              <Text style={styles.milestoneEmoji}>{achieved ? m.emoji : '🔒'}</Text>
              <View>
                <Text style={[styles.milestoneTitle, achieved && styles.milestoneTitleAchieved]}>
                  {m.title}
                </Text>
                <Text style={styles.milestoneDesc}>{m.sessions} sesiones</Text>
              </View>
            </View>
          );
        })}
      </View>
    </ScrollView>
  );
}

const MILESTONES = [
  { sessions: 1, emoji: '🌱', title: 'Primer paso' },
  { sessions: 7, emoji: '🌿', title: 'Una semana' },
  { sessions: 14, emoji: '🌳', title: 'Dos semanas' },
  { sessions: 30, emoji: '🌸', title: 'Un mes' },
  { sessions: 50, emoji: '🦋', title: 'Transformación' },
  { sessions: 100, emoji: '🌟', title: 'Centenario' },
  { sessions: 365, emoji: '💎', title: 'Un año de sanación' },
];

function getEncouragement(sessions: number): string {
  if (sessions === 0) return 'Tu viaje comienza hoy. Un paso a la vez. 🌱';
  if (sessions < 5) return 'Ya empezaste. Eso es lo más difícil. Sigue. 💪';
  if (sessions < 15) return 'Estás creando un hábito de sanación. Tu cuerpo lo nota. 🌿';
  if (sessions < 30) return 'Constancia. Esa es tu superpoder silencioso. 🌳';
  if (sessions < 50) return 'Más de un mes cuidándote. Eso es amor propio real. 🌸';
  if (sessions < 100) return 'Tu cerebro está cambiando. La neuroplasticidad está de tu lado. 🧠';
  return 'Eres un ejemplo de persistencia y autocompasión. 🌟';
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    padding: Spacing.lg,
    paddingTop: Spacing.xxl + Spacing.lg,
    paddingBottom: 100,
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
  },
  heroCard: {
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.xl,
    padding: Spacing.xl,
    alignItems: 'center',
    marginBottom: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.tinnitus,
  },
  heroNumber: {
    fontSize: 64,
    fontWeight: '200',
    color: Colors.tinnitus,
  },
  heroLabel: {
    fontSize: FontSize.lg,
    color: Colors.textPrimary,
    marginTop: Spacing.xs,
  },
  heroSubtitle: {
    fontSize: FontSize.sm,
    color: Colors.textMuted,
    marginTop: Spacing.xs,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
    marginBottom: Spacing.xl,
  },
  statCard: {
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    alignItems: 'center',
    flex: 1,
    minWidth: '45%',
  },
  statEmoji: {
    fontSize: 24,
    marginBottom: Spacing.xs,
  },
  statNumber: {
    fontSize: FontSize.xl,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  statLabel: {
    fontSize: FontSize.xs,
    color: Colors.textMuted,
    marginTop: 2,
  },
  encouragementCard: {
    backgroundColor: Colors.surfaceLight,
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
    marginBottom: Spacing.xl,
    borderLeftWidth: 3,
    borderLeftColor: Colors.gratitude,
  },
  encouragementText: {
    fontSize: FontSize.md,
    color: Colors.textSecondary,
    lineHeight: 24,
    fontStyle: 'italic',
  },
  sectionTitle: {
    fontSize: FontSize.sm,
    fontWeight: '600',
    color: Colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: Spacing.md,
  },
  milestones: {
    gap: Spacing.sm,
  },
  milestone: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    opacity: 0.5,
  },
  milestoneAchieved: {
    opacity: 1,
    borderLeftWidth: 3,
    borderLeftColor: Colors.success,
  },
  milestoneEmoji: {
    fontSize: 24,
  },
  milestoneTitle: {
    fontSize: FontSize.md,
    color: Colors.textMuted,
  },
  milestoneTitleAchieved: {
    color: Colors.textPrimary,
    fontWeight: '600',
  },
  milestoneDesc: {
    fontSize: FontSize.xs,
    color: Colors.textMuted,
  },
});
