import type { RainConfig, RainTheme } from './engine.js';

export interface SpeedPreset {
  label: string;
  value: number;
}

export interface DensityPreset {
  label: string;
  size: number;
}

export declare const CONFIG: RainConfig;
export declare const SPEED_PRESETS: SpeedPreset[];
export declare const DENSITY_PRESETS: DensityPreset[];
export declare const THEMES: RainTheme[];
