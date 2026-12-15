import { CONFIG, THEMES, resolveCharset } from './config.js';
import { createSimulation } from './simulation.js';
import { createRenderer } from './renderer.js';
import { createPointerController } from './pointer.js';
import { createPowerManager } from './power.js';
import { captureOgPreview } from './snapshot.js';

export function createDigitalRain(canvas, options = {}) {
  if (!(canvas instanceof HTMLCanvasElement)) {
    throw new TypeError('createDigitalRain requires a valid HTMLCanvasElement.');
  }

  const transparent = Boolean(options.transparent);
  const ctx = canvas.getContext('2d', { alpha: transparent });
  if (!ctx) {
    throw new Error('2D canvas context unavailable.');
  }

  const controller = new AbortController();
  const { signal } = controller;

  let speed = options.speed ?? 5.4;
  let density = options.density ?? 14;
  let manualPaused = Boolean(options.paused);
  let isIntersecting = true;
  let theme = resolveTheme(options.theme);

  const interactive = options.interactive ?? true;
  const pointerTarget = options.pointerTarget ?? canvas;
  const pauseOffscreen = options.pauseOffscreen ?? true;
  const respectReducedMotion = options.respectReducedMotion ?? true;

  const container = canvas.parentElement || document.documentElement;
  const instanceConfig = { ...CONFIG, ...options.config };
  instanceConfig.chars = resolveCharset(options.config?.chars);
  const backgroundColor = options.backgroundColor ?? '#000000';

  const sim = createSimulation(container, canvas, ctx, density, instanceConfig);
  const draw = createRenderer(ctx, instanceConfig, backgroundColor, transparent);

  const handleResize = (force = false) => {
    const dpr = power.getEffectiveDpr();
    sim.resize(dpr, force);
  };

  const power = createPowerManager(() => handleResize(false), signal);

  if (respectReducedMotion && power.prefersReducedMotion && options.paused === undefined) {
    manualPaused = true;
  }

  const pointerCtrl = interactive
    ? createPointerController(
        canvas,
        () => sim.getViewportSize(),
        undefined,
        signal,
        pointerTarget,
        instanceConfig
      )
    : null;

  handleResize(true);
  sim.init();

  const resizeObserver = new ResizeObserver(() => handleResize(false));
  resizeObserver.observe(container);
  signal.addEventListener('abort', () => resizeObserver.disconnect(), { once: true });

  let rafId = 0;
  let lastFrameTime = performance.now();
  let lastRenderTime = lastFrameTime;
  let statsAccumTime = 0;
  let statsFrameCount = 0;

  const resetClock = () => {
    lastFrameTime = performance.now();
    lastRenderTime = lastFrameTime;
  };

  if (pauseOffscreen && typeof IntersectionObserver === 'function') {
    const intersectionObserver = new IntersectionObserver(
      (entries) => {
        const visible = entries.some((entry) => entry.isIntersecting);
        if (visible && !isIntersecting) resetClock();
        isIntersecting = visible;
      },
      { threshold: 0 }
    );
    intersectionObserver.observe(canvas);
    signal.addEventListener('abort', () => intersectionObserver.disconnect(), { once: true });
  }

  document.addEventListener(
    'visibilitychange',
    () => {
      if (!document.hidden) resetClock();
    },
    { signal }
  );

  const idlePointer = { x: -9999, y: -9999, isDown: false, isActive: false };
  const emptyRipples = [];

  function tick(now) {
    if (signal.aborted) return;
    rafId = window.requestAnimationFrame(tick);

    if (manualPaused || document.hidden || (pauseOffscreen && !isIntersecting)) {
      lastFrameTime = now;
      return;
    }

    const pointer = pointerCtrl ? pointerCtrl.pointer : idlePointer;
    const ripples = pointerCtrl ? pointerCtrl.ripples : emptyRipples;
    const isInteracting = pointer.isActive || pointer.isDown || ripples.length > 0;

    const minInterval = power.getMinFrameInterval(isInteracting);
    if (minInterval > 0 && now - lastRenderTime < minInterval) {
      return;
    }

    const rawDt = (now - lastFrameTime) / 1000;
    lastFrameTime = now;
    lastRenderTime = now;

    const dt = Math.min(rawDt, 0.1);
    const boost = pointer.isDown ? 2 : 1;

    pointerCtrl?.updateRipples(dt);
    sim.update(dt, speed * boost);
    draw({
      ...sim.getRenderProps(),
      theme,
      pointer,
      ripples
    });

    if (typeof options.onStats === 'function') {
      statsAccumTime += rawDt;
      statsFrameCount += 1;
      if (statsAccumTime >= 0.5) {
        options.onStats({
          fps: Math.round(statsFrameCount / statsAccumTime),
          frameTimeMs: Number(((statsAccumTime / statsFrameCount) * 1000).toFixed(1)),
          cellCount: sim.cellCount
        });
        statsAccumTime = 0;
        statsFrameCount = 0;
      }
    }
  }

  rafId = window.requestAnimationFrame(tick);
  signal.addEventListener('abort', () => window.cancelAnimationFrame(rafId), { once: true });

  return {
    setTheme(nextTheme) {
      const resolved = resolveTheme(nextTheme);
      if (resolved !== theme) {
        theme = resolved;
        options.onThemeChange?.(theme);
      }
    },
    setSpeed(nextSpeed) {
      if (Number.isFinite(nextSpeed) && nextSpeed >= 0) {
        speed = nextSpeed;
      }
    },
    setDensity(nextDensity) {
      if (Number.isFinite(nextDensity) && nextDensity > 0 && nextDensity !== density) {
        density = nextDensity;
        sim.setFontSize(density);
        handleResize(true);
      }
    },
    setChars(nextChars) {
      const resolved = resolveCharset(nextChars);
      if (resolved && resolved !== instanceConfig.chars) {
        instanceConfig.chars = resolved;
        sim.remapChars();
      }
    },
    triggerRipple(x, y) {
      pointerCtrl?.triggerRipple(x, y);
    },
    setBackgroundColor(nextColor) {
      draw.setBackgroundColor(nextColor);
    },
    setPaused(nextPaused) {
      const value = Boolean(nextPaused);
      if (manualPaused !== value) {
        manualPaused = value;
        resetClock();
        options.onPauseChange?.(manualPaused);
      }
    },
    togglePause() {
      this.setPaused(!manualPaused);
      return manualPaused;
    },
    reset() {
      this.setPaused(false);
      pointerCtrl?.reset();
      sim.init();
    },
    snapshot() {
      return captureOgPreview(canvas, () => {
        draw({
          ...sim.getRenderProps(),
          theme,
          pointer: pointerCtrl ? pointerCtrl.pointer : idlePointer,
          ripples: pointerCtrl ? pointerCtrl.ripples : emptyRipples
        });
      });
    },
    getState() {
      return {
        theme: theme.name,
        speed,
        density,
        chars: instanceConfig.chars,
        transparent,
        paused: manualPaused,
        visible: isIntersecting && !document.hidden,
        cellCount: sim.cellCount
      };
    },
    destroy() {
      controller.abort();
    }
  };
}

function resolveTheme(themeInput) {
  if (themeInput && typeof themeInput === 'object' && Array.isArray(themeInput.trail)) {
    return themeInput;
  }
  if (Array.isArray(THEMES)) {
    return (
      THEMES.find((t) => t.name.toLowerCase() === String(themeInput).toLowerCase()) || THEMES[0]
    );
  }
  return THEMES?.[themeInput] || Object.values(THEMES)[0];
}
