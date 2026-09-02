/**
 * Tone Generator
 *
 * Generates pure sine wave tones as WAV audio buffers.
 * Used for tinnitus frequency calibration — the user needs to HEAR
 * real tones to match against their tinnitus.
 *
 * Outputs base64-encoded WAV data that can be played via expo-av.
 */

// WAV file format constants
const SAMPLE_RATE = 44100;
const BITS_PER_SAMPLE = 16;
const NUM_CHANNELS = 1; // Mono for calibration tones

/**
 * Generate a pure sine wave tone as a base64 WAV data URI.
 * Can be loaded directly by expo-av's Audio.Sound.
 */
export function generateToneDataUri(
  frequency: number,
  durationMs: number = 1000,
  volume: number = 0.4
): string {
  const wavBuffer = generateWavBuffer(frequency, durationMs, volume);
  const base64 = uint8ArrayToBase64(wavBuffer);
  return `data:audio/wav;base64,${base64}`;
}

/**
 * Generate a WAV file buffer containing a pure sine tone.
 */
function generateWavBuffer(
  frequency: number,
  durationMs: number,
  volume: number
): Uint8Array {
  const numSamples = Math.floor(SAMPLE_RATE * (durationMs / 1000));
  const dataSize = numSamples * NUM_CHANNELS * (BITS_PER_SAMPLE / 8);
  const fileSize = 44 + dataSize; // 44 bytes WAV header + data

  const buffer = new ArrayBuffer(fileSize);
  const view = new DataView(buffer);

  // --- WAV Header ---
  // "RIFF" chunk descriptor
  writeString(view, 0, 'RIFF');
  view.setUint32(4, fileSize - 8, true); // File size - 8
  writeString(view, 8, 'WAVE');

  // "fmt " sub-chunk
  writeString(view, 12, 'fmt ');
  view.setUint32(16, 16, true); // Sub-chunk size (16 for PCM)
  view.setUint16(20, 1, true);  // Audio format (1 = PCM)
  view.setUint16(22, NUM_CHANNELS, true);
  view.setUint32(24, SAMPLE_RATE, true);
  view.setUint32(28, SAMPLE_RATE * NUM_CHANNELS * (BITS_PER_SAMPLE / 8), true); // Byte rate
  view.setUint16(32, NUM_CHANNELS * (BITS_PER_SAMPLE / 8), true); // Block align
  view.setUint16(34, BITS_PER_SAMPLE, true);

  // "data" sub-chunk
  writeString(view, 36, 'data');
  view.setUint32(40, dataSize, true);

  // --- Audio samples ---
  const maxAmplitude = 32767 * volume; // 16-bit signed max * volume
  let offset = 44;

  // Apply fade-in/fade-out to avoid clicks (20ms each)
  const fadesamples = Math.floor(SAMPLE_RATE * 0.02);

  for (let i = 0; i < numSamples; i++) {
    let amplitude = maxAmplitude;

    // Fade in
    if (i < fadesamples) {
      amplitude *= i / fadesamples;
    }
    // Fade out
    if (i > numSamples - fadesamples) {
      amplitude *= (numSamples - i) / fadesamples;
    }

    const sample = Math.sin(2 * Math.PI * frequency * i / SAMPLE_RATE) * amplitude;
    view.setInt16(offset, sample, true);
    offset += 2;
  }

  return new Uint8Array(buffer);
}

/**
 * Generate a binaural beat as a stereo WAV data URI.
 * Left ear gets baseFrequency, right ear gets baseFrequency + beatFrequency.
 * The brain perceives the difference as a "beat" at beatFrequency Hz.
 *
 * Common beat frequencies:
 * - Delta (0.5-4 Hz): Deep sleep
 * - Theta (4-8 Hz): Meditation, relaxation
 * - Alpha (8-13 Hz): Calm focus, light relaxation
 * - Beta (13-30 Hz): Alertness, concentration
 */
export function generateBinauralBeatDataUri(
  baseFrequency: number,
  beatFrequency: number,
  durationMs: number = 5000,
  volume: number = 0.3
): string {
  const wavBuffer = generateStereoBinauralWav(baseFrequency, beatFrequency, durationMs, volume);
  const base64 = uint8ArrayToBase64(wavBuffer);
  return `data:audio/wav;base64,${base64}`;
}

/**
 * Generate a stereo WAV with different frequencies in each channel.
 */
function generateStereoBinauralWav(
  baseFrequency: number,
  beatFrequency: number,
  durationMs: number,
  volume: number
): Uint8Array {
  const numChannels = 2; // Stereo
  const numSamples = Math.floor(SAMPLE_RATE * (durationMs / 1000));
  const dataSize = numSamples * numChannels * (BITS_PER_SAMPLE / 8);
  const fileSize = 44 + dataSize;

  const buffer = new ArrayBuffer(fileSize);
  const view = new DataView(buffer);

  // WAV Header (same structure, but stereo)
  writeString(view, 0, 'RIFF');
  view.setUint32(4, fileSize - 8, true);
  writeString(view, 8, 'WAVE');
  writeString(view, 12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, SAMPLE_RATE, true);
  view.setUint32(28, SAMPLE_RATE * numChannels * (BITS_PER_SAMPLE / 8), true);
  view.setUint16(32, numChannels * (BITS_PER_SAMPLE / 8), true);
  view.setUint16(34, BITS_PER_SAMPLE, true);
  writeString(view, 36, 'data');
  view.setUint32(40, dataSize, true);

  const maxAmplitude = 32767 * volume;
  const fadesamples = Math.floor(SAMPLE_RATE * 0.05); // 50ms fade
  let offset = 44;

  const freqLeft = baseFrequency;
  const freqRight = baseFrequency + beatFrequency;

  for (let i = 0; i < numSamples; i++) {
    let amplitude = maxAmplitude;

    if (i < fadesamples) amplitude *= i / fadesamples;
    if (i > numSamples - fadesamples) amplitude *= (numSamples - i) / fadesamples;

    // Left channel
    const sampleL = Math.sin(2 * Math.PI * freqLeft * i / SAMPLE_RATE) * amplitude;
    view.setInt16(offset, sampleL, true);
    offset += 2;

    // Right channel
    const sampleR = Math.sin(2 * Math.PI * freqRight * i / SAMPLE_RATE) * amplitude;
    view.setInt16(offset, sampleR, true);
    offset += 2;
  }

  return new Uint8Array(buffer);
}

// --- Helpers ---

function writeString(view: DataView, offset: number, str: string): void {
  for (let i = 0; i < str.length; i++) {
    view.setUint8(offset + i, str.charCodeAt(i));
  }
}

function uint8ArrayToBase64(bytes: Uint8Array): string {
  let binary = '';
  const len = bytes.byteLength;
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}
