# Soltar 🎵

App de bienestar basada en sonido y música que ayuda a soltar tinnitus, ansiedad, duelo y dolor.

## Setup

```bash
cd soltar-app
npm install
npm start
```

## Estructura del proyecto

```
soltar-app/
├── app/                    # Screens (Expo Router - file-based routing)
│   ├── _layout.tsx         # Root layout
│   ├── index.tsx           # Entry point (redirect)
│   ├── onboarding/         # Onboarding flow
│   ├── calibration/        # Tinnitus frequency calibration
│   ├── home/               # Home screen with modules
│   ├── player/             # Audio player screens
│   │   └── tinnitus.tsx    # Tinnitus therapy player
│   └── gratitude/          # Gratitude journal
├── engine/                 # Audio processing core
│   ├── AudioEngine.ts      # Playback engine (expo-av)
│   └── NotchFilter.ts      # DSP: notch filter, binaural beats, tone gen
├── store/                  # State management (Zustand)
│   └── useUserStore.ts     # User profile, calibration, sessions
├── constants/              # Design system
│   └── theme.ts            # Colors, spacing, typography
└── assets/
    └── sounds/             # Audio files (add your own MP3s here)
```

## Para correr

- **Web:** `npm run web`
- **Android:** `npm run android` (necesita emulador o dispositivo)
- **iOS:** `npm run ios` (solo macOS)

## Audio

No se necesitan archivos MP3. Los sonidos terapéuticos (white/pink/brown noise,
océano) se generan proceduralmente en `engine/SoundLibrary.ts` como WAV data URIs
y se reproducen en loop. Esto mantiene la app liviana y sin dependencias externas.

Mapeo actual de `SoundType` → generador:
- `white_noise` → white noise
- `pink_noise` → pink noise
- `rain` → brown noise (suena a lluvia/viento)
- `ocean` → pink noise modulado (olas)
- `forest` → pink noise
- `silence` → sin audio

Si más adelante se quieren sonidos reales (lluvia/bosque grabados), se pueden
agregar MP3 y ajustar `AudioEngine.getSoundSource()`.

## Stack

- React Native 0.86 + Expo SDK 57
- Expo Router (file-based navigation)
- Expo AV (audio playback)
- Zustand (state management)
- TypeScript
