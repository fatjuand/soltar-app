import { useState } from 'react';
import { View, Text, Pressable, Switch, ScrollView, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { Colors, Spacing, FontSize, BorderRadius } from '@/constants/theme';
import { useUserStore } from '@/store/useUserStore';
import { useNotificationStore } from '@/store/useNotifications';

/**
 * Settings — Simple and clear.
 *
 * - Recalibrate tinnitus
 * - Toggle notifications
 * - Change conditions
 * - About / Disclaimer
 */

export default function SettingsScreen() {
  const { name, tinnitusFrequency, conditions, resetOnboarding } = useUserStore();
  const { isEnabled, preferredHour, enable, disable } = useNotificationStore();

  const handleToggleNotifications = (value: boolean) => {
    if (value) {
      enable(21, 0); // Default 9 PM
    } else {
      disable();
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backButton}>
          <Text style={styles.backText}>← Atrás</Text>
        </Pressable>
        <Text style={styles.title}>Ajustes</Text>
      </View>

      {/* Profile */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Perfil</Text>
        <View style={styles.card}>
          <Text style={styles.cardLabel}>Nombre</Text>
          <Text style={styles.cardValue}>{name}</Text>
        </View>
        <View style={styles.card}>
          <Text style={styles.cardLabel}>Condiciones</Text>
          <Text style={styles.cardValue}>
            {conditions.map((c) => {
              switch (c) {
                case 'tinnitus': return '🔔 Tinnitus';
                case 'anxiety': return '🌊 Ansiedad';
                case 'grief': return '🕊️ Duelo';
                case 'pain': return '🩹 Dolor';
              }
            }).join(', ')}
          </Text>
        </View>
      </View>

      {/* Tinnitus */}
      {conditions.includes('tinnitus') && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Tinnitus</Text>
          <View style={styles.card}>
            <Text style={styles.cardLabel}>Frecuencia calibrada</Text>
            <Text style={styles.cardValue}>
              {tinnitusFrequency ? `${tinnitusFrequency} Hz` : 'No calibrado'}
            </Text>
          </View>
          <Pressable
            style={styles.actionButton}
            onPress={() => router.push('/calibration')}
          >
            <Text style={styles.actionText}>🎧 Recalibrar</Text>
          </Pressable>
        </View>
      )}

      {/* Notifications */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Recordatorios</Text>
        <View style={styles.switchRow}>
          <View>
            <Text style={styles.cardLabel}>Recordatorio diario</Text>
            <Text style={styles.cardSubtitle}>
              {isEnabled ? `A las ${preferredHour}:00` : 'Desactivado'}
            </Text>
          </View>
          <Switch
            value={isEnabled}
            onValueChange={handleToggleNotifications}
            trackColor={{ false: Colors.surface, true: Colors.tinnitus }}
            thumbColor={Colors.textPrimary}
          />
        </View>
        {isEnabled && (
          <Text style={styles.notifNote}>
            💡 Un mensaje gentil, una vez al día. Sin presión.
          </Text>
        )}
      </View>

      {/* About */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Acerca de</Text>
        <View style={styles.card}>
          <Text style={styles.disclaimerText}>
            Soltar es una herramienta de bienestar basada en sonido.{'\n\n'}
            No es un dispositivo médico ni sustituye tratamiento profesional.{'\n\n'}
            Si tu condición es severa, consulta a un profesional de salud.
          </Text>
        </View>
        <Text style={styles.version}>Soltar v1.0.0</Text>
      </View>

      {/* Danger zone */}
      <Pressable style={styles.resetButton} onPress={resetOnboarding}>
        <Text style={styles.resetText}>Reiniciar onboarding</Text>
      </Pressable>
    </ScrollView>
  );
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
  section: {
    marginBottom: Spacing.xl,
  },
  sectionTitle: {
    fontSize: FontSize.sm,
    fontWeight: '600',
    color: Colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: Spacing.sm,
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    marginBottom: Spacing.sm,
  },
  cardLabel: {
    fontSize: FontSize.sm,
    color: Colors.textMuted,
    marginBottom: 4,
  },
  cardValue: {
    fontSize: FontSize.md,
    color: Colors.textPrimary,
    fontWeight: '500',
  },
  cardSubtitle: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  switchRow: {
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  notifNote: {
    fontSize: FontSize.xs,
    color: Colors.textMuted,
    marginTop: Spacing.sm,
    paddingLeft: Spacing.sm,
  },
  actionButton: {
    backgroundColor: Colors.surfaceLight,
    borderRadius: BorderRadius.full,
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.lg,
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderColor: Colors.tinnitus,
  },
  actionText: {
    fontSize: FontSize.md,
    color: Colors.tinnitus,
    fontWeight: '500',
  },
  disclaimerText: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    lineHeight: 20,
  },
  version: {
    fontSize: FontSize.xs,
    color: Colors.textMuted,
    marginTop: Spacing.sm,
    textAlign: 'center',
  },
  resetButton: {
    padding: Spacing.md,
    alignItems: 'center',
    marginTop: Spacing.lg,
  },
  resetText: {
    fontSize: FontSize.sm,
    color: Colors.error,
  },
});
