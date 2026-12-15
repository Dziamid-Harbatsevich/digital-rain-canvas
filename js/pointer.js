import { CONFIG } from './config.js';

export function createPointerController(
  canvas,
  getViewportSize,
  onCanvasInteract,
  signal,
  pointerTarget = canvas,
  cfg = CONFIG
) {
  const pointer = {
    x: -9999,
    y: -9999,
    isDown: false,
    isActive: false
  };

  let ripples = [];

  function toLocalCoords(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: clientX - rect.left,
      y: clientY - rect.top,
      inside:
        clientX >= rect.left &&
        clientX <= rect.right &&
        clientY >= rect.top &&
        clientY <= rect.bottom
    };
  }

  function triggerRipple(x, y) {
    const { width, height } = getViewportSize();
    const rx = Number.isFinite(x) ? x : width / 2;
    const ry = Number.isFinite(y) ? y : height / 2;

    ripples.push({
      x: rx,
      y: ry,
      radius: 0,
      maxRadius: Math.max(width, height) * 0.45,
      speed: cfg.rippleSpeed,
      strength: 1
    });
    if (ripples.length > 8) ripples.shift();
  }

  pointerTarget.addEventListener(
    'pointerdown',
    (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      const { x, y, inside } = toLocalCoords(e.clientX, e.clientY);
      if (!inside) return;

      if (pointerTarget === canvas && canvas.setPointerCapture) {
        try {
          canvas.setPointerCapture(e.pointerId);
        } catch {}
      }

      pointer.x = x;
      pointer.y = y;
      pointer.isDown = true;
      pointer.isActive = true;
      onCanvasInteract?.();
      triggerRipple(x, y);
    },
    { passive: true, signal }
  );

  pointerTarget.addEventListener(
    'pointermove',
    (e) => {
      const { x, y, inside } = toLocalCoords(e.clientX, e.clientY);
      if (!inside && pointerTarget !== canvas) {
        if (!pointer.isDown) pointer.isActive = false;
        return;
      }
      pointer.x = x;
      pointer.y = y;
      pointer.isActive = true;
    },
    { passive: true, signal }
  );

  window.addEventListener(
    'pointerup',
    (e) => {
      if (canvas.hasPointerCapture?.(e.pointerId)) {
        try {
          canvas.releasePointerCapture(e.pointerId);
        } catch {}
      }
      pointer.isDown = false;
    },
    { passive: true, signal }
  );

  window.addEventListener(
    'pointercancel',
    () => {
      pointer.isDown = false;
      pointer.isActive = false;
    },
    { passive: true, signal }
  );

  if (pointerTarget !== window) {
    pointerTarget.addEventListener(
      'pointerleave',
      () => {
        if (!pointer.isDown) pointer.isActive = false;
      },
      { passive: true, signal }
    );
  }

  window.addEventListener(
    'blur',
    () => {
      pointer.isDown = false;
      pointer.isActive = false;
    },
    { signal }
  );

  function updateRipples(dt) {
    for (let i = ripples.length - 1; i >= 0; i--) {
      const rip = ripples[i];
      rip.radius += rip.speed * dt;
      rip.strength = Math.max(0, 1 - rip.radius / rip.maxRadius);
      if (rip.strength <= 0) {
        ripples.splice(i, 1);
      }
    }
  }

  function reset() {
    const { width, height } = getViewportSize();
    pointer.x = width / 2;
    pointer.y = height / 2;
    pointer.isDown = false;
    pointer.isActive = false;
    ripples = [];
  }

  return {
    pointer,
    get ripples() {
      return ripples;
    },
    triggerRipple,
    updateRipples,
    reset
  };
}
