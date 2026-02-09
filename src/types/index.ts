export interface AudioData {
  /** Array of frequency bin magnitudes (0-255), typically 64 or 128 bins */
  frequencyData: number[];
  /** Overall volume level normalized to 0-1 */
  volume: number;
  /** Bass energy (low frequencies) normalized to 0-1 */
  bass: number;
  /** Mid-range energy normalized to 0-1 */
  mid: number;
  /** Treble energy (high frequencies) normalized to 0-1 */
  treble: number;
  /** Whether a beat was detected this frame */
  isBeat: boolean;
  /** Smoothed beat intensity for visual transitions */
  beatIntensity: number;
}

export interface VisualizerPreset {
  id: string;
  name: string;
  description: string;
  /** Fragment shader GLSL source */
  fragmentShader: string;
  /** Uniforms specific to this preset beyond the standard set */
  customUniforms?: Record<string, number>;
  /** Color palette as [r, g, b] arrays, values 0-1 */
  palette?: [number, number, number][];
}

export interface VisualizerSettings {
  /** Active preset ID */
  presetId: string;
  /** Sensitivity multiplier for audio reactivity (0.1 - 3.0) */
  sensitivity: number;
  /** Color intensity / saturation boost (0.5 - 2.0) */
  colorIntensity: number;
  /** Speed multiplier for animations (0.1 - 3.0) */
  speed: number;
  /** Whether to mirror visuals */
  mirror: boolean;
  /** Background brightness (0 = pure black, 1 = full brightness) */
  backgroundBrightness: number;
}

export const DEFAULT_SETTINGS: VisualizerSettings = {
  presetId: 'nebula',
  sensitivity: 1.0,
  colorIntensity: 1.0,
  speed: 1.0,
  mirror: false,
  backgroundBrightness: 0.0,
};

export const EMPTY_AUDIO_DATA: AudioData = {
  frequencyData: new Array(64).fill(0),
  volume: 0,
  bass: 0,
  mid: 0,
  treble: 0,
  isBeat: false,
  beatIntensity: 0,
};
