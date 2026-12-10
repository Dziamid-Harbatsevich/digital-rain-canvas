export interface RainConfig {
  fadeSpeed: number;
  minColSpeed: number;
  speedRange: number;
  rippleSpeed: number;
  minVisibleAlpha: number;
  chars: string;
}

export interface RainTheme {
  name: string;
  trail: [number, number, number];
  head: [number, number, number];
  hover: [number, number, number];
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
  paused: boolean;
  visible: boolean;
  cellCount: number;
}

export interface DigitalRainOptions {
  theme?: string | RainTheme;
  speed?: number;
  density?: number;
  paused?: boolean;
  interactive?: boolean;
  pointerTarget?: EventTarget;
  pauseOffscreen?: boolean;
  respectReducedMotion?: boolean;
  backgroundColor?: string;
  config?: Partial<RainConfig>;
  onStats?: (stats: RainStats) => void;
  onPauseChange?: (isPaused: boolean) => void;
}

export interface DigitalRainEngine {
  setTheme(nextTheme: string | RainTheme): void;
  setSpeed(nextSpeed: number): void;
  setDensity(nextDensity: number): void;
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
