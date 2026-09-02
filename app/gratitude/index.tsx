import { useState } from 'react';
import { View, Text, Pressable, TextInput, ScrollView, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { Colors, Spacing, FontSize, BorderRadius } from '@/constants/theme';
import { useUserStore } from '@/store/useUserStore';

// MVP: Persisted via Zustand store (survives app restarts)
export default function GratitudeScreen() {
  const { gratitudeEntries, addGratitude } = useUserStore();
  const [isWriting, setIsWriting] = useState(false);
  const [text, setText] = useState('');
  const [song, setSong] = useState('');

  const handleSave = () => {
    if (!text.trim()) return;
    addGratitude(text.trim(), song.trim() || undefined);
    setText('');
    setSong('');
    setIsWriting(false);
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backButton}>
          <Text style={styles.backText}>← Atrás</Text>
        </Pressable>
        <Text style={styles.title}>Gratitud</Text>
      </View>

      {/* Streak */}
      <View style={styles.streakCard}>
        <Text style={styles.streakEmoji}>🔥</Text>
        <Text style={styles.streakText}>{gratitudeEntries.length} días agradeciendo</Text>
      </View>

      {/* New entry form */}
      {isWriting ? (
        <View style={styles.formCard}>
          <Text style={styles.formLabel}>¿Por qué das gracias hoy?</Text>
          <TextInput
            style={styles.textArea}
            placeholder="Hoy agradezco..."
            placeholderTextColor={Colors.textMuted}
            value={text}
            onChangeText={setText}
            multiline
            numberOfLines={3}
            autoFocus
          />
          <Text style={styles.formLabel}>🎵 Canción del día (opcional)</Text>
          <TextInput
            style={styles.input}
            placeholder="Nombre de la canción"
            placeholderTextColor={Colors.textMuted}
            value={song}
            onChangeText={setSong}
          />
          <View style={styles.formActions}>
            <Pressable style={styles.cancelButton} onPress={() => setIsWriting(false)}>
              <Text style={styles.cancelText}>Cancelar</Text>
            </Pressable>
            <Pressable
              style={[styles.saveButton, !text.trim() && styles.buttonDisabled]}
              onPress={handleSave}
              disabled={!text.trim()}
            >
              <Text style={styles.saveText}>Guardar 🙏</Text>
            </Pressable>
          </View>
        </View>
      ) : (
        <Pressable style={styles.addButton} onPress={() => setIsWriting(true)}>
          <Text style={styles.addButtonText}>+ Agradecer hoy</Text>
        </Pressable>
      )}

      {/* Entries list */}
      <ScrollView style={styles.entriesList} showsVerticalScrollIndicator={false}>
        {gratitudeEntries.length === 0 && !isWriting && (
          <View style={styles.emptyState}>
            <Text style={styles.emptyEmoji}>🌱</Text>
            <Text style={styles.emptyText}>
              Tu timeline de gratitud está vacío.{'\n'}
              Empieza hoy — un "gracias" a la vez.
            </Text>
          </View>
        )}

        {gratitudeEntries.map((entry) => (
          <View key={entry.id} style={styles.entryCard}>
            <Text style={styles.entryDate}>{entry.date}</Text>
            <Text style={styles.entryText}>{entry.text}</Text>
            {entry.song && (
              <Text style={styles.entrySong}>🎵 {entry.song}</Text>
            )}
          </View>
        ))}
      </ScrollView>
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
    marginBottom: Spacing.lg,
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
  streakCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    marginBottom: Spacing.lg,
  },
  streakEmoji: {
    fontSize: 24,
  },
  streakText: {
    fontSize: FontSize.md,
    fontWeight: '600',
    color: Colors.gratitude,
  },
  addButton: {
    backgroundColor: Colors.gratitude,
    borderRadius: BorderRadius.full,
    paddingVertical: Spacing.md,
    alignItems: 'center',
    marginBottom: Spacing.lg,
  },
  addButtonText: {
    fontSize: FontSize.lg,
    fontWeight: '600',
    color: Colors.background,
  },
  formCard: {
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
    marginBottom: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.gratitude,
  },
  formLabel: {
    fontSize: FontSize.sm,
    fontWeight: '600',
    color: Colors.textSecondary,
    marginBottom: Spacing.sm,
  },
  textArea: {
    backgroundColor: Colors.surfaceLight,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    fontSize: FontSize.md,
    color: Colors.textPrimary,
    minHeight: 80,
    textAlignVertical: 'top',
    marginBottom: Spacing.md,
  },
  input: {
    backgroundColor: Colors.surfaceLight,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    fontSize: FontSize.md,
    color: Colors.textPrimary,
    marginBottom: Spacing.md,
  },
  formActions: {
    flexDirection: 'row',
    gap: Spacing.md,
    justifyContent: 'flex-end',
  },
  cancelButton: {
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
  },
  cancelText: {
    fontSize: FontSize.md,
    color: Colors.textMuted,
  },
  saveButton: {
    backgroundColor: Colors.gratitude,
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.lg,
    borderRadius: BorderRadius.full,
  },
  buttonDisabled: {
    opacity: 0.4,
  },
  saveText: {
    fontSize: FontSize.md,
    fontWeight: '600',
    color: Colors.background,
  },
  entriesList: {
    flex: 1,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: Spacing.xxl,
  },
  emptyEmoji: {
    fontSize: 48,
    marginBottom: Spacing.md,
  },
  emptyText: {
    fontSize: FontSize.md,
    color: Colors.textMuted,
    textAlign: 'center',
    lineHeight: 24,
  },
  entryCard: {
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    marginBottom: Spacing.sm,
    borderLeftWidth: 3,
    borderLeftColor: Colors.gratitude,
  },
  entryDate: {
    fontSize: FontSize.xs,
    color: Colors.textMuted,
    marginBottom: Spacing.xs,
  },
  entryText: {
    fontSize: FontSize.md,
    color: Colors.textPrimary,
    lineHeight: 22,
  },
  entrySong: {
    fontSize: FontSize.sm,
    color: Colors.gratitude,
    marginTop: Spacing.sm,
  },
});
