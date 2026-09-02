/**
 * Soltar Audio Engine
 *
 * Core audio processing engine for therapeutic sound.
 * Handles:
 * - Notch filtering (remove tinnitus frequency from audio)
 * - Binaural beats generation
 * - Sound masking (white/pink/nature)
 * - Mixing multiple audio sources
 *
 * Note: This uses expo-av for playback in the MVP.
 * For real-time DSP (notch filter on user's music), we'll need
 * react-native-audio-api or a native module in a later phase.
 * The MVP uses pre-processed notched audio files as a starting point.
 */

import { Audio } from 'expo-av';
import {
  generateWhiteNoise,
  generatePinkNoise,
  generateBrownNoise,
  generateOceanSound,
} from '@/engine/SoundLibrary';

export type SoundType = 'white_noise' | 'pink_noise' | 'rain' | 'ocean' | 'forest' | 'silence';

export interface SessionConfig {
  type: 'masking' | 'binaural' | 'notched_music';
  soundType?: SoundType;
  durationMinutes: number;
  fadeOutSeconds?: number;
  // Binaural specific
  baseFrequency?: number;  // Hz (carrier)
  beatFrequency?: number;  // Hz (difference = perceived beat)
  // Notch specific
  notchFrequency?: number; // Hz (tinnitus frequency to remove)
  notchBandwidth?: number; // Hz (width of the notch, default ~4.5% of freq)
}

export interface EngineState {
  isPlaying: boolean;
  currentTime: number;     // seconds elapsed
  totalDuration: number;   // seconds total
  volume: number;          // 0-1
}

class AudioEngine {
  private sound: Audio.Sound | null = null;
  private isPlaying = false;
  private volume = 0.7;
  private timer: ReturnType<typeof setInterval> | null = null;
  private elapsedSeconds = 0;
  private config: SessionConfig | null = null;
  private onStateChange: ((state: EngineState) => void) | null = null;

  /**
   * Initialize the audio engine.
   * Must be called before any playback.
   */
  async initialize(): Promise<void> {
    await Audio.setAudioModeAsync({
      playsInSilentModeIOS: true,
      staysActiveInBackground: true,
      shouldDuckAndroid: true,
    });
  }

  /**
   * Start a therapeutic audio session.
   */
  async startSession(config: SessionConfig): Promise<void> {
    this.config = config;
    this.elapsedSeconds = 0;

    // For MVP, we use bundled sound files
    // In production, the notch filter will process audio in real-time
    const soundSource = this.getSoundSource(config);

    if (soundSource) {
      const { sound } = await Audio.Sound.createAsync(
        soundSource,
        {
          isLooping: true,
          volume: this.volume,
          shouldPlay: true,
        }
      );
      this.sound = sound;
    }

    this.isPlaying = true;
    this.startTimer();
    this.emitState();
  }

  /**
   * Pause the current session.
   */
  async pause(): Promise<void> {
    if (this.sound) {
      await this.sound.pauseAsync();
    }
    this.isPlaying = false;
    this.stopTimer();
    this.emitState();
  }

  /**
   * Resume a paused session.
   */
  async resume(): Promise<void> {
    if (this.sound) {
      await this.sound.playAsync();
    }
    this.isPlaying = true;
    this.startTimer();
    this.emitState();
  }

  /**
   * Stop and clean up the current session.
   */
  async stop(): Promise<void> {
    if (this.sound) {
      await this.sound.stopAsync();
      await this.sound.unloadAsync();
      this.sound = null;
    }
    this.isPlaying = false;
    this.stopTimer();
    this.elapsedSeconds = 0;
    this.emitState();
  }

  /**
   * Set playback volume.
   */
  async setVolume(volume: number): Promise<void> {
    this.volume = Math.max(0, Math.min(1, volume));
    if (this.sound) {
      await this.sound.setVolumeAsync(this.volume);
    }
    this.emitState();
  }

  /**
   * Subscribe to state changes.
   */
  onUpdate(callback: (state: EngineState) => void): void {
    this.onStateChange = callback;
  }

  /**
   * Get current engine state.
   */
  getState(): EngineState {
    return {
      isPlaying: this.isPlaying,
      currentTime: this.elapsedSeconds,
      totalDuration: (this.config?.durationMinutes ?? 0) * 60,
      volume: this.volume,
    };
  }

  // --- Private methods ---

  private getSoundSource(config: SessionConfig): { uri: string } | null {
    // Sounds are generated procedurally (see SoundLibrary) as WAV data URIs.
    // No bundled audio files needed — a 10s clip is looped seamlessly.
    const CLIP_MS = 10000;
    switch (config.soundType) {
      case 'white_noise':
        return { uri: generateWhiteNoise(CLIP_MS) };
      case 'pink_noise':
        // Pink noise is the most natural-sounding; also used for "forest".
        return { uri: generatePinkNoise(CLIP_MS) };
      case 'rain':
        // Brown noise resembles steady rain / distant thunder.
        return { uri: generateBrownNoise(CLIP_MS) };
      case 'ocean':
        return { uri: generateOceanSound(CLIP_MS) };
      case 'forest':
        return { uri: generatePinkNoise(CLIP_MS) };
      case 'silence':
      default:
        return null;
    }
  }

  private startTimer(): void {
    this.timer = setInterval(() => {
      this.elapsedSeconds += 1;

      // Check if session is complete
      if (this.config && this.elapsedSeconds >= this.config.durationMinutes * 60) {
        this.handleSessionComplete();
        return;
      }

      // Handle fade-out
      if (this.config?.fadeOutSeconds) {
        const remaining = (this.config.durationMinutes * 60) - this.elapsedSeconds;
        if (remaining <= this.config.fadeOutSeconds) {
          const fadeVolume = this.volume * (remaining / this.config.fadeOutSeconds);
          this.sound?.setVolumeAsync(fadeVolume);
        }
      }

      this.emitState();
    }, 1000);
  }

  private stopTimer(): void {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  private async handleSessionComplete(): Promise<void> {
    await this.stop();
    // Session complete — the UI layer will handle tracking
  }

  private emitState(): void {
    if (this.onStateChange) {
      this.onStateChange(this.getState());
    }
  }
}

// Singleton instance
export const audioEngine = new AudioEngine();
