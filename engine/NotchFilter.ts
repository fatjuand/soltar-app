/**
 * Notch Filter Implementation
 *
 * This module implements the notched music therapy algorithm:
 * 1. Takes a frequency (the user's tinnitus frequency)
 * 2. Removes a narrow band (~4.5% bandwidth) around that frequency
 * 3. The brain's lateral inhibition mechanism then suppresses
 *    the hyperactive neurons responsible for the phantom sound.
 *
 * Reference: Okamoto et al. (2010) PNAS
 * "Listening to tailor-made notched music reduces tinnitus loudness
 *  and tinnitus-related auditory cortex activity"
 *
 * Note: In the MVP, this runs as offline processing.
 * For real-time processing on the user's music library,
 * we'll need react-native-audio-api (Web Audio API compatible)
 * which provides BiquadFilterNode with notch type.
 *
 * Future implementation with react-native-audio-api:
 * ```
 * const audioContext = new AudioContext();
 * const source = audioContext.createMediaElementSource(audioElement);
 * const notchFilter = audioContext.createBiquadFilter();
 * notchFilter.type = 'notch';
 * notchFilter.frequency.value = tinnitusFrequency;
 * notchFilter.Q.value = calculateQ(tinnitusFrequency);
 * source.connect(notchFilter).connect(audioContext.destination);
 * ```
 */

export interface NotchFilterConfig {
  centerFrequency: number;  // Hz — the tinnitus frequency
  bandwidth?: number;       // Hz — width of the notch (default: 4.5% of center)
  sampleRate?: number;      // Hz — audio sample rate (default: 44100)
}

export interface FilterCoefficients {
  b0: number;
  b1: number;
  b2: number;
  a0: number;
  a1: number;
  a2: number;
}

/**
 * Calculate the Q factor for a notch filter given center frequency and bandwidth.
 * Q = centerFrequency / bandwidth
 * For tinnitus therapy, bandwidth is typically ~4.5% of center frequency.
 */
export function calculateQ(centerFrequency: number, bandwidthPercent: number = 4.5): number {
  const bandwidth = centerFrequency * (bandwidthPercent / 100);
  return centerFrequency / bandwidth;
}

/**
 * Calculate IIR notch filter coefficients using the bilinear transform.
 * These coefficients can be used with any audio processing framework.
 *
 * Based on Audio EQ Cookbook by Robert Bristow-Johnson.
 */
export function calculateNotchCoefficients(config: NotchFilterConfig): FilterCoefficients {
  const { centerFrequency, bandwidth, sampleRate = 44100 } = config;

  const bw = bandwidth ?? centerFrequency * 0.045; // Default 4.5% bandwidth
  const Q = centerFrequency / bw;

  const w0 = (2 * Math.PI * centerFrequency) / sampleRate;
  const cosW0 = Math.cos(w0);
  const sinW0 = Math.sin(w0);
  const alpha = sinW0 / (2 * Q);

  // Notch filter coefficients (Audio EQ Cookbook)
  const b0 = 1;
  const b1 = -2 * cosW0;
  const b2 = 1;
  const a0 = 1 + alpha;
  const a1 = -2 * cosW0;
  const a2 = 1 - alpha;

  // Normalize by a0
  return {
    b0: b0 / a0,
    b1: b1 / a0,
    b2: b2 / a0,
    a0: 1,
    a1: a1 / a0,
    a2: a2 / a0,
  };
}

/**
 * Apply notch filter to a buffer of audio samples (offline processing).
 * Uses Direct Form II transposed implementation for numerical stability.
 */
export function applyNotchFilter(
  samples: Float32Array,
  config: NotchFilterConfig
): Float32Array {
  const coeffs = calculateNotchCoefficients(config);
  const output = new Float32Array(samples.length);

  // State variables for Direct Form II Transposed
  let z1 = 0;
  let z2 = 0;

  for (let i = 0; i < samples.length; i++) {
    const input = samples[i];
    const filtered = coeffs.b0 * input + z1;

    z1 = coeffs.b1 * input - coeffs.a1 * filtered + z2;
    z2 = coeffs.b2 * input - coeffs.a2 * filtered;

    output[i] = filtered;
  }

  return output;
}

/**
 * Generate a test tone at a specific frequency (for calibration).
 */
export function generateTone(
  frequency: number,
  durationSeconds: number,
  sampleRate: number = 44100,
  amplitude: number = 0.5
): Float32Array {
  const numSamples = Math.floor(sampleRate * durationSeconds);
  const samples = new Float32Array(numSamples);

  for (let i = 0; i < numSamples; i++) {
    samples[i] = amplitude * Math.sin(2 * Math.PI * frequency * i / sampleRate);
  }

  return samples;
}

/**
 * Generate binaural beats (two slightly different frequencies).
 * Returns stereo audio [left, right] channels.
 */
export function generateBinauralBeat(
  baseFrequency: number,
  beatFrequency: number,
  durationSeconds: number,
  sampleRate: number = 44100,
  amplitude: number = 0.3
): { left: Float32Array; right: Float32Array } {
  const numSamples = Math.floor(sampleRate * durationSeconds);
  const left = new Float32Array(numSamples);
  const right = new Float32Array(numSamples);

  const freqLeft = baseFrequency;
  const freqRight = baseFrequency + beatFrequency;

  for (let i = 0; i < numSamples; i++) {
    left[i] = amplitude * Math.sin(2 * Math.PI * freqLeft * i / sampleRate);
    right[i] = amplitude * Math.sin(2 * Math.PI * freqRight * i / sampleRate);
  }

  return { left, right };
}
