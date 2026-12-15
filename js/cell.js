import { CONFIG } from './config.js';

export function randomCharIndex(cfg = CONFIG) {
  return Math.floor(Math.random() * cfg.chars.length);
}

export function randomColumnSpeed(cfg = CONFIG) {
  return cfg.minColSpeed + Math.random() * cfg.speedRange;
}

function rollMutationDelay() {
  return 0.36 + Math.pow(Math.random(), 3) * 16.5;
}

export function createGridState(cols, rows, prevState = null, cfg = CONFIG) {
  const size = cols * rows;
  const charIndices = new Uint16Array(size);
  const alphas = new Float32Array(size);
  const mutateTimers = new Float32Array(size);
  const isHead = new Uint8Array(size);

  for (let c = 0; c < cols; c++) {
    for (let r = 0; r < rows; r++) {
      const idx = c * rows + r;

      if (prevState && c < prevState.cols && r < prevState.rows) {
        const prevIdx = c * prevState.rows + r;
        charIndices[idx] = prevState.charIndices[prevIdx] % cfg.chars.length;
        alphas[idx] = prevState.alphas[prevIdx];
        mutateTimers[idx] = prevState.mutateTimers[prevIdx];
        isHead[idx] = prevState.isHead[prevIdx];
      } else {
        charIndices[idx] = randomCharIndex(cfg);
        alphas[idx] = 0;
        mutateTimers[idx] = rollMutationDelay();
        isHead[idx] = 0;
      }
    }
  }

  return {
    cols,
    rows,
    charIndices,
    alphas,
    mutateTimers,
    isHead,

    activate(col, row, asHead = false) {
      const idx = col * rows + row;
      if (alphas[idx] <= 0) {
        charIndices[idx] = randomCharIndex(cfg);
        mutateTimers[idx] = rollMutationDelay();
      }
      alphas[idx] = 1;
      isHead[idx] = asHead ? 1 : 0;
    },

    remapChars() {
      const charCount = cfg.chars.length;
      if (charCount <= 0) return;
      for (let i = 0; i < charIndices.length; i++) {
        charIndices[i] = charIndices[i] % charCount;
      }
    },

    updateColumn(col, dt, activeHeadRow) {
      const offset = col * rows;
      const fadeStep = cfg.fadeSpeed * dt;
      const charCount = cfg.chars.length;

      for (let r = 0; r < rows; r++) {
        const idx = offset + r;
        const a = alphas[idx];
        if (a <= 0) continue;

        const nextAlpha = a - fadeStep;
        if (nextAlpha <= 0) {
          alphas[idx] = 0;
          isHead[idx] = 0;
          continue;
        }

        alphas[idx] = nextAlpha;
        if (r !== activeHeadRow) isHead[idx] = 0;

        const nextTimer = mutateTimers[idx] - dt;
        if (nextTimer <= 0) {
          charIndices[idx] = Math.floor(Math.random() * charCount);
          mutateTimers[idx] = rollMutationDelay();
        } else {
          mutateTimers[idx] = nextTimer;
        }
      }
    }
  };
}
