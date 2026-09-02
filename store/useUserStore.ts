import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { storage } from './storage';

export type Condition = 'tinnitus' | 'anxiety' | 'grief' | 'pain';

interface GratitudeEntry {
  id: string;
  date: string;
  text: string;
  song?: string;
}

interface GriefLetter {
  id: string;
  date: string;
  text: string;
}

interface UserState {
  // Onboarding
  hasCompletedOnboarding: boolean;
  name: string;
  conditions: Condition[];

  // Tinnitus calibration
  tinnitusFrequency: number | null;
  tinnitusEar: 'left' | 'right' | 'both';

  // Sessions
  totalSessions: number;
  totalMinutes: number;
  currentStreak: number;
  lastSessionDate: string | null;

  // Gratitude
  gratitudeEntries: GratitudeEntry[];

  // Grief
  griefLetters: GriefLetter[];

  // Actions
  completeOnboarding: (name: string, conditions: Condition[]) => void;
  setTinnitusCalibration: (frequency: number, ear: 'left' | 'right' | 'both') => void;
  addSession: (minutes: number) => void;
  addGratitude: (text: string, song?: string) => void;
  addGriefLetter: (text: string) => void;
  resetOnboarding: () => void;
}

const today = () => new Date().toISOString().split('T')[0];

export const useUserStore = create<UserState>()(
  persist(
    (set) => ({
      // Initial state
      hasCompletedOnboarding: false,
      name: '',
      conditions: [],
      tinnitusFrequency: null,
      tinnitusEar: 'both',
      totalSessions: 0,
      totalMinutes: 0,
      currentStreak: 0,
      lastSessionDate: null,
      gratitudeEntries: [],
      griefLetters: [],

      // Actions
      completeOnboarding: (name, conditions) =>
        set({ hasCompletedOnboarding: true, name, conditions }),

      setTinnitusCalibration: (frequency, ear) =>
        set({ tinnitusFrequency: frequency, tinnitusEar: ear }),

      addSession: (minutes) =>
        set((state) => {
          const todayStr = today();
          const isConsecutive =
            state.lastSessionDate === todayStr || // Same day
            isYesterday(state.lastSessionDate);    // Previous day

          return {
            totalSessions: state.totalSessions + 1,
            totalMinutes: state.totalMinutes + minutes,
            currentStreak: isConsecutive ? state.currentStreak + 1 : 1,
            lastSessionDate: todayStr,
          };
        }),

      addGratitude: (text, song) =>
        set((state) => ({
          gratitudeEntries: [
            {
              id: Date.now().toString(),
              date: new Date().toLocaleDateString('es', {
                weekday: 'long',
                day: 'numeric',
                month: 'long',
              }),
              text,
              song,
            },
            ...state.gratitudeEntries,
          ],
        })),

      addGriefLetter: (text) =>
        set((state) => ({
          griefLetters: [
            {
              id: Date.now().toString(),
              date: new Date().toLocaleDateString('es', {
                weekday: 'long',
                day: 'numeric',
                month: 'long',
              }),
              text,
            },
            ...state.griefLetters,
          ],
        })),

      resetOnboarding: () =>
        set({
          hasCompletedOnboarding: false,
          name: '',
          conditions: [],
          tinnitusFrequency: null,
        }),
    }),
    {
      name: 'soltar-user-store',
      storage: createJSONStorage(() => storage),
    }
  )
);

// Helper: check if a date string is yesterday
function isYesterday(dateStr: string | null): boolean {
  if (!dateStr) return false;
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  return dateStr === yesterday.toISOString().split('T')[0];
}
