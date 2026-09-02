/**
 * Gentle notification reminders.
 *
 * These are NOT pushy. They are warm, rotating messages
 * that remind the user they have a tool available.
 *
 * Frequency: Once per day, at the time THEY choose.
 * Tone: Like a friend gently tapping your shoulder.
 */

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { storage } from './storage';

interface NotificationState {
  isEnabled: boolean;
  preferredHour: number; // 0-23
  preferredMinute: number;

  // Actions
  enable: (hour: number, minute: number) => void;
  disable: () => void;
}

export const useNotificationStore = create<NotificationState>()(
  persist(
    (set) => ({
      isEnabled: false,
      preferredHour: 21, // Default: 9 PM (winding down time)
      preferredMinute: 0,

      enable: (hour, minute) =>
        set({ isEnabled: true, preferredHour: hour, preferredMinute: minute }),

      disable: () => set({ isEnabled: false }),
    }),
    {
      name: 'soltar-notifications',
      storage: createJSONStorage(() => storage),
    }
  )
);

/**
 * Gentle reminder messages — rotate daily.
 * Never guilt-tripping. Never "you missed a day!"
 */
export const GENTLE_REMINDERS = [
  '¿Unos minutos para ti hoy? 🎵',
  'Tu espacio de calma te espera.',
  'Hoy es un buen día para soltar algo.',
  'Un respiro. Eso es todo lo que necesitas.',
  'La música puede ayudar. ¿Probamos?',
  '¿Cómo estás? Soltar está aquí si lo necesitas.',
  'Unos minutos de sonido pueden cambiar tu noche.',
  'No hay prisa. Pero aquí estamos. 🕊️',
  'Tu cuerpo merece un momento de paz.',
  '¿Algo que agradecer hoy? 🙏',
];

export function getTodaysReminder(): string {
  const dayOfYear = Math.floor(
    (Date.now() - new Date(new Date().getFullYear(), 0, 0).getTime()) / 86400000
  );
  return GENTLE_REMINDERS[dayOfYear % GENTLE_REMINDERS.length];
}
