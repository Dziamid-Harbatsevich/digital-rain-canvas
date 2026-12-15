import type { CharsetInput, RgbTuple } from './config.js';

export type BuiltInThemeName = 'Classic' | 'Cyber' | 'Amber' | 'Crimson';
export type ThemeInput = BuiltInThemeName | (string & {}) | RainTheme;

export interface RainConfig {
  fadeSpeed: number;
  minColSpeed: number;
  speedRange: number;
  rippleSpeed: number;
  minVisibleAlpha: number;
  chars: string;
  fontFamily: string;
}

export interface RainTheme {
  name: string;
  trail: RgbTuple;
  head: RgbTuple;
  hover: RgbTuple;
}

export interface RainStats {
  fps: number;
  frameTimeMs: number;
  cellCount: number;
}

export interface RainState {
  theme: string;
  speed: number;
  density: number;
  chars: string;
  transparent: boolean;
  paused: boolean;
  visible: boolean;
  cellCount: number;
}

export interface DigitalRainOptions {
  theme?: ThemeInput;
  speed?: number;
  density?: number;
  paused?: boolean;
  interactive?: boolean;
  pointerTarget?: EventTarget;
  pauseOffscreen?: boolean;
  respectReducedMotion?: boolean;
  backgroundColor?: string;
  transparent?: boolean;
  config?: Partial<Omit<RainConfig, 'chars'>> & { chars?: CharsetInput };
  onStats?: (stats: RainStats) => void;
  onPauseChange?: (isPaused: boolean) => void;
  onThemeChange?: (theme: RainTheme) => void;
}

export interface DigitalRainEngine {
  setTheme(nextTheme: ThemeInput): void;
  setSpeed(nextSpeed: number): void;
  setDensity(nextDensity: number): void;
  setChars(nextChars: CharsetInput): void;
  triggerRipple(x?: number, y?: number): void;
  setBackgroundColor(nextColor: string): void;
  setPaused(nextPaused: boolean): void;
  togglePause(): boolean;
  reset(): void;
  snapshot(): void;
  getState(): RainState;
  destroy(): void;
}

export function createDigitalRain(
  canvas: HTMLCanvasElement,
  options?: DigitalRainOptions
): DigitalRainEngine;
