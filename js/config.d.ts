import type { RainConfig, RainTheme } from './engine.js';

export type RgbTuple = readonly [number, number, number];
export type CharsetName = 'katakana' | 'binary' | 'hex' | 'symbols';
export type CharsetInput = CharsetName | (string & {});

export interface SpeedPreset {
  label: string;
  value: number;
}

export interface DensityPreset {
  label: string;
  size: number;
}

export declare const CHARSETS: Readonly<Record<CharsetName, string>>;
export declare const DEFAULT_FONT_FAMILY: string;
export declare const CONFIG: RainConfig;
export declare const SPEED_PRESETS: SpeedPreset[];
export declare const DENSITY_PRESETS: DensityPreset[];
export declare const THEMES: RainTheme[];
export declare function resolveCharset(charsetInput?: CharsetInput): string;
