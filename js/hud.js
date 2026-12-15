import { SPEED_PRESETS, DENSITY_PRESETS, THEMES } from './config.js';
import { syncSocialMetaUrls } from './snapshot.js';

const HUD_STORAGE_KEY = 'digital-rain-canvas-hud-settings';

function getDefaultPrefs() {
  return {
    speedIndex: 0,
    densityIndex: window.innerWidth <= 600 ? 1 : 0,
    themeIndex: 0,
    showStats: false
  };
}

function loadHudPrefs() {
  const defaults = getDefaultPrefs();
  try {
    const raw = localStorage.getItem(HUD_STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw);
    return {
      speedIndex: Number.isInteger(parsed.speedIndex) ? parsed.speedIndex : defaults.speedIndex,
      densityIndex: Number.isInteger(parsed.densityIndex) ? parsed.densityIndex : defaults.densityIndex,
      themeIndex: Number.isInteger(parsed.themeIndex) ? parsed.themeIndex : defaults.themeIndex,
      showStats: Boolean(parsed.showStats)
    };
  } catch {
    return defaults;
  }
}

function saveHudPrefs(prefs) {
  try {
    localStorage.setItem(HUD_STORAGE_KEY, JSON.stringify(prefs));
  } catch {}
}

function clearHudPrefs() {
  try {
    localStorage.removeItem(HUD_STORAGE_KEY);
  } catch {}
}

export function initHud({ engine, signal, onDisable }) {
  if (!engine) {
    throw new TypeError('initHud requires an engine instance.');
  }

  syncSocialMetaUrls?.();

  const canvas = document.querySelector('main > canvas');
  if (canvas && !canvas.hasAttribute('tabindex')) {
    canvas.tabIndex = -1;
  }

  const panels = Array.from(document.querySelectorAll('.hud-panel'));
  const panelTriggers = Array.from(document.querySelectorAll('[aria-controls]'));
  const statsHud = document.getElementById('stats-hud');

  const btnSpeed = document.getElementById('speed-btn');
  const btnDensity = document.getElementById('density-btn');
  const btnTheme = document.getElementById('theme-btn');
  const btnPause = document.getElementById('pause-btn');
  const btnScreenshot = document.getElementById('screenshot-btn');
  const btnStats = document.getElementById('stats-btn');
  const btnDefaults = document.getElementById('defaults-btn');
  const btnDisable = document.getElementById('disable-rain-btn');
  const btnReset = document.getElementById('reset-btn');

  let prefs = loadHudPrefs();

  const requiresGridReset = () => {
    const defaults = getDefaultPrefs();
    return (
      prefs.densityIndex % DENSITY_PRESETS.length !== defaults.densityIndex ||
      prefs.themeIndex % THEMES.length !== defaults.themeIndex
    );
  };

  const isDefaultState = () => {
    const defaults = getDefaultPrefs();
    return (
      !requiresGridReset() &&
      prefs.speedIndex % SPEED_PRESETS.length === defaults.speedIndex &&
      prefs.showStats === defaults.showStats &&
      !engine.getState().paused
    );
  };

  const syncDefaultsBtn = () => {
    if (btnDefaults) {
      btnDefaults.disabled = isDefaultState();
    }
  };

  const applyAllPrefs = () => {
    const speedPreset = SPEED_PRESETS[prefs.speedIndex % SPEED_PRESETS.length];
    const densityPreset = DENSITY_PRESETS[prefs.densityIndex % DENSITY_PRESETS.length];
    const themePreset = THEMES[prefs.themeIndex % THEMES.length];

    engine.setSpeed(speedPreset.value);
    engine.setDensity(densityPreset.size);
    engine.setTheme(themePreset);

    // Sync :root --accent-color with the active theme's primary trail RGB color
    if (Array.isArray(themePreset?.trail)) {
      document.documentElement.style.setProperty(
        '--accent-color',
        `rgb(${themePreset.trail.join(', ')})`
      );
    }

    if (btnSpeed) btnSpeed.textContent = speedPreset.label;
    if (btnDensity) btnDensity.textContent = densityPreset.label;
    if (btnTheme) btnTheme.textContent = themePreset.name;

    if (statsHud) statsHud.hidden = !prefs.showStats;
    if (btnStats) {
      btnStats.textContent = prefs.showStats ? 'On' : 'Off';
      btnStats.setAttribute('aria-pressed', String(prefs.showStats));
    }

    syncDefaultsBtn();
  };

  const syncPlaybackUi = (isPaused) => {
    if (btnPause) {
      btnPause.textContent = isPaused ? 'Resume' : 'Pause';
      btnPause.setAttribute('aria-pressed', String(isPaused));
    }
    syncDefaultsBtn();
  };

  applyAllPrefs();
  syncPlaybackUi(engine.getState().paused);

  // --- Panel Open / Close ---
  const closeAllPanels = ({ focusCanvas = false } = {}) => {
    let hadOpen = false;
    for (const panel of panels) {
      if (!panel.hidden) {
        panel.hidden = true;
        hadOpen = true;
      }
    }
    for (const trigger of panelTriggers) {
      trigger.setAttribute('aria-expanded', 'false');
    }
    if (focusCanvas && canvas) {
      canvas.focus({ preventScroll: true });
    }
    return hadOpen;
  };

  for (const trigger of panelTriggers) {
    trigger.addEventListener(
      'click',
      (e) => {
        e.stopPropagation();
        const targetId = trigger.getAttribute('aria-controls');
        const targetPanel = targetId ? document.getElementById(targetId) : null;
        if (!targetPanel) return;

        const willOpen = targetPanel.hidden;
        closeAllPanels();
        if (willOpen) {
          targetPanel.hidden = false;
          trigger.setAttribute('aria-expanded', 'true');
        }
      },
      { signal }
    );
  }

  for (const panel of panels) {
    panel.addEventListener('click', (e) => e.stopPropagation(), { signal });
    panel.querySelectorAll('[data-close-panel]').forEach((closeBtn) => {
      closeBtn.addEventListener('click', () => closeAllPanels({ focusCanvas: true }), { signal });
    });
  }

  canvas?.addEventListener('pointerdown', () => closeAllPanels(), { signal });

  // --- Controls ---
  btnSpeed?.addEventListener(
    'click',
    () => {
      prefs.speedIndex = (prefs.speedIndex + 1) % SPEED_PRESETS.length;
      applyAllPrefs();
      saveHudPrefs(prefs);
    },
    { signal }
  );

  btnDensity?.addEventListener(
    'click',
    () => {
      prefs.densityIndex = (prefs.densityIndex + 1) % DENSITY_PRESETS.length;
      applyAllPrefs();
      saveHudPrefs(prefs);
    },
    { signal }
  );

  btnTheme?.addEventListener(
    'click',
    () => {
      prefs.themeIndex = (prefs.themeIndex + 1) % THEMES.length;
      applyAllPrefs();
      saveHudPrefs(prefs);
    },
    { signal }
  );

  btnPause?.addEventListener(
    'click',
    () => {
      const isPaused = engine.togglePause();
      syncPlaybackUi(isPaused);
    },
    { signal }
  );

  btnScreenshot?.addEventListener(
    'click',
    () => {
      engine.snapshot();
    },
    { signal }
  );

  btnStats?.addEventListener(
    'click',
    () => {
      prefs.showStats = !prefs.showStats;
      applyAllPrefs();
      saveHudPrefs(prefs);
    },
    { signal }
  );

  btnReset?.addEventListener(
    'click',
    () => {
      engine.reset();
      syncPlaybackUi(false);
    },
    { signal }
  );

  btnDefaults?.addEventListener(
    'click',
    () => {
      if (isDefaultState()) return;

      const shouldResetRain = requiresGridReset();
      clearHudPrefs();
      prefs = getDefaultPrefs();
      applyAllPrefs();

      if (shouldResetRain) {
        engine.reset();
      } else {
        engine.setPaused(false);
      }

      syncPlaybackUi(false);
    },
    { signal }
  );

  btnDisable?.addEventListener(
    'click',
    () => {
      closeAllPanels();
      onDisable?.();
    },
    { signal }
  );

  window.addEventListener('resize', syncDefaultsBtn, { passive: true, signal });

  // --- Keyboard Shortcuts ---
  window.addEventListener(
    'keydown',
    (e) => {
      const activeTag = document.activeElement?.tagName;
      const isFormField = activeTag === 'INPUT' || activeTag === 'TEXTAREA' || activeTag === 'SELECT';

      if (e.key === 'Escape') {
        if (isFormField) {
          document.activeElement.blur();
          return;
        }
        if (closeAllPanels({ focusCanvas: true })) {
          e.preventDefault();
        }
        return;
      }

      if (isFormField || e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.code === 'Space') {
        if (activeTag === 'BUTTON') return;
        e.preventDefault();
        const isPaused = engine.togglePause();
        syncPlaybackUi(isPaused);
      }
    },
    { signal }
  );
}
