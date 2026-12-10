const DISABLED_KEY = 'digital-rain-canvas-disabled';

function isOptedOut() {
  try {
    return localStorage.getItem(DISABLED_KEY) === 'true';
  } catch {
    return false;
  }
}

function setOptedOut(disabled) {
  try {
    if (disabled) {
      localStorage.setItem(DISABLED_KEY, 'true');
    } else {
      localStorage.removeItem(DISABLED_KEY);
    }
  } catch {}
}

async function boot() {
  const main = document.querySelector('main');
  const fallback = document.getElementById('static-fallback');
  const enableBtn = document.getElementById('enable-rain-btn');
  const yearEl = document.getElementById('copyright-year');

  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }

  if (!main) return;

  const showFallback = () => {
    main.querySelector('canvas')?.remove();
    const statsHud = document.getElementById('stats-hud');
    if (statsHud) {
      statsHud.textContent = '';
      statsHud.hidden = true;
    }
    if (fallback) fallback.hidden = false;
  };

  const hideFallback = () => {
    if (fallback) fallback.hidden = true;
  };

  if (isOptedOut()) {
    showFallback();
    enableBtn?.addEventListener(
      'click',
      () => {
        setOptedOut(false);
        hideFallback();
        boot();
      },
      { once: true }
    );
    return;
  }

  hideFallback();

  let canvas = main.querySelector('canvas');
  if (!canvas) {
    canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    main.prepend(canvas);
  }

  const [{ createDigitalRain }, { initHud }] = await Promise.all([
    import('./engine.js'),
    import('./hud.js')
  ]);

  const appController = new AbortController();

  const engine = createDigitalRain(canvas, {
    theme: 'Classic',
    speed: 5.4,
    density: window.innerWidth <= 600 ? 12 : 14,
    onStats: (stats) => {
      const statsHud = document.getElementById('stats-hud');
      if (statsHud && !statsHud.hidden) {
        statsHud.textContent = `${stats.fps} FPS · ${stats.frameTimeMs} ms · ${stats.cellCount.toLocaleString()} cells`;
      }
    }
  });

  initHud({
    engine,
    signal: appController.signal,
    onDisable: () => {
      setOptedOut(true);
      engine.destroy();
      appController.abort();
      showFallback();

      enableBtn?.addEventListener(
        'click',
        () => {
          setOptedOut(false);
          hideFallback();
          boot();
        },
        { once: true }
      );
    }
  });
}

boot();
