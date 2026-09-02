/**
 * Soltar Audio Engine — Public API
 */

export { audioEngine } from './AudioEngine';
export type { SessionConfig, EngineState, SoundType } from './AudioEngine';

export {
  calculateQ,
  calculateNotchCoefficients,
  applyNotchFilter,
  generateTone,
  generateBinauralBeat,
} from './NotchFilter';
export type { NotchFilterConfig, FilterCoefficients } from './NotchFilter';

export {
  generateToneDataUri,
  generateBinauralBeatDataUri,
} from './ToneGenerator';

export {
  generateWhiteNoise,
  generatePinkNoise,
  generateBrownNoise,
  generateOceanSound,
} from './SoundLibrary';
