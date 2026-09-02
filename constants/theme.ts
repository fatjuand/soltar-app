// Soltar — Design System
// Dark-first palette inspired by calm night skies

export const Colors = {
  // Core palette
  background: '#0f0f1a',
  surface: '#1a1a2e',
  surfaceLight: '#252542',
  card: '#16213e',

  // Accent colors (one per module)
  tinnitus: '#6c63ff',    // Purple — Soltar el Ruido
  anxiety: '#00b4d8',     // Cyan — Soltar la Ansiedad
  grief: '#e07a5f',       // Warm coral — Soltar a Alguien
  pain: '#81b29a',        // Sage green — Soltar el Dolor
  gratitude: '#f4a261',   // Amber — Gratitud

  // Text
  textPrimary: '#ffffff',
  textSecondary: '#a0a0b8',
  textMuted: '#6b6b80',

  // UI
  border: '#2a2a45',
  success: '#4ecdc4',
  warning: '#f4a261',
  error: '#e07a5f',
} as const;

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
} as const;

export const FontSize = {
  xs: 12,
  sm: 14,
  md: 16,
  lg: 20,
  xl: 24,
  xxl: 32,
  hero: 40,
} as const;

export const BorderRadius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  full: 999,
} as const;
