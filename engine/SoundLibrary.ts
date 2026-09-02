/**
 * Sound Library — Procedurally generated ambient sounds.
 *
 * Instead of bundling large MP3 files, we generate therapeutic
 * soundscapes programmatically. This keeps the app tiny
 * and allows infinite customization.
 *
 * Sounds generated:
 * - White noise (flat spectrum)
 * - Pink noise (1/f — more natural, less harsh)
 * - Brown noise (1/f² — even deeper, like rain/wind)
 * - Ocean-like (pink noise + slow amplitude modulation)
 * - Rain-like (filtered noise + random droplet impulses)
 */

const SAMPLE_RATE = 44100;

/**
 * Generate white noise WAV as base64 data URI.
 */
export function generateWhiteNoise(durationMs: number = 10000, volume: number = 0.2): string {
  return generateNoiseWav('white', durationMs, volume);
}

/**
 * Generate pink noise WAV as base64 data URI.
 * Pink noise is perceived as more natural and is better for sleep.
 * Uses the Voss-McCartney algorithm.
 */
export function generatePinkNoise(durationMs: number = 10000, volume: number = 0.2): string {
  return generateNoiseWav('pink', durationMs, volume);
}

/**
 * Generate brown noise WAV as base64 data URI.
 * Deeper than pink, like distant thunder or heavy rain.
 */
export function generateBrownNoise(durationMs: number = 10000, volume: number = 0.2): string {
  return generateNoiseWav('brown', durationMs, volume);
}

/**
 * Generate ocean-like soundscape (modulated pink noise).
 */
export function generateOceanSound(durationMs: number = 10000, volume: number = 0.2): string {
  return generateNoiseWav('ocean', durationMs, volume);
}

function generateNoiseWav(type: 'white' | 'pink' | 'brown' | 'ocean', durationMs: number, volume: number): string {
  const numSamples = Math.floor(SAMPLE_RATE * (durationMs / 1000));
  const dataSize = numSamples * 2; // 16-bit mono
  const fileSize = 44 + dataSize;

  const buffer = new ArrayBuffer(fileSize);
  const view = new DataView(buffer);

  // WAV header
  writeString(view, 0, 'RIFF');
  view.setUint32(4, fileSize - 8, true);
  writeString(view, 8, 'WAVE');
  writeString(view, 12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true); // Mono
  view.setUint32(24, SAMPLE_RATE, true);
  view.setUint32(28, SAMPLE_RATE * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeString(view, 36, 'data');
  view.setUint32(40, dataSize, true);

  const maxAmp = 32767 * volume;
  let offset = 44;

  // Pink noise state (Voss-McCartney)
  let pinkRows = new Array(16).fill(0);
  let pinkRunningSum = 0;
  let pinkIndex = 0;

  // Brown noise state
  let brownLast = 0;

  // Ocean modulation
  const waveFreq = 0.08; // ~8 second waves

  for (let i = 0; i < numSamples; i++) {
    let sample: number;

    switch (type) {
      case 'white':
        sample = (Math.random() * 2 - 1) * maxAmp;
        break;

      case 'pink': {
        // Voss-McCartney algorithm
        pinkIndex++;
        let numZeros = 0;
        let n = pinkIndex;
        while ((n & 1) === 0) { numZeros++; n >>= 1; }
        if (numZeros < 16) {
          pinkRunningSum -= pinkRows[numZeros];
          const newRandom = Math.random() * 2 - 1;
          pinkRunningSum += newRandom;
          pinkRows[numZeros] = newRandom;
        }
        sample = (pinkRunningSum / 4) * maxAmp;
        break;
      }

      case 'brown': {
        brownLast += (Math.random() * 2 - 1) * 0.02;
        brownLast = Math.max(-1, Math.min(1, brownLast)); // Clamp
        sample = brownLast * maxAmp;
        break;
      }

      case 'ocean': {
        // Pink noise modulated by slow sine (wave rhythm)
        pinkIndex++;
        let z = 0;
        let idx = pinkIndex;
        while ((idx & 1) === 0) { z++; idx >>= 1; }
        if (z < 16) {
          pinkRunningSum -= pinkRows[z];
          const rnd = Math.random() * 2 - 1;
          pinkRunningSum += rnd;
          pinkRows[z] = rnd;
        }
        const noise = pinkRunningSum / 4;
        // Amplitude modulation: waves crashing
        const mod = 0.5 + 0.5 * Math.sin(2 * Math.PI * waveFreq * i / SAMPLE_RATE);
        sample = noise * mod * maxAmp;
        break;
      }
    }

    // Soft fade in/out (200ms)
    const fadeSamples = Math.floor(SAMPLE_RATE * 0.2);
    if (i < fadeSamples) sample *= i / fadeSamples;
    if (i > numSamples - fadeSamples) sample *= (numSamples - i) / fadeSamples;

    view.setInt16(offset, Math.max(-32768, Math.min(32767, sample)), true);
    offset += 2;
  }

  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return `data:audio/wav;base64,${btoa(binary)}`;
}

function writeString(view: DataView, offset: number, str: string): void {
  for (let i = 0; i < str.length; i++) {
    view.setUint8(offset + i, str.charCodeAt(i));
  }
}
