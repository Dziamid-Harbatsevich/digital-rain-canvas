import { CONFIG, DEFAULT_FONT_FAMILY } from './config.js';

export function createRenderer(
  ctx,
  cfg = CONFIG,
  backgroundColor = '#000000',
  transparent = false
) {
  let atlasCanvas = null;
  let atlasCtx = null;
  let cachedKey = '';
  let cellStridePx = 0;
  let bgColor = backgroundColor;

  function ensureAtlas(fontSize, dpr, theme) {
    const fontFamily = cfg.fontFamily || DEFAULT_FONT_FAMILY;
    const key = `${fontSize}|${dpr}|${theme.name}|${cfg.chars}|${fontFamily}`;
    if (key === cachedKey && atlasCanvas) return;

    cachedKey = key;
    const charCount = cfg.chars.length;
    const logicalSlot = fontSize + 4;
    cellStridePx = Math.ceil(logicalSlot * dpr);

    if (!atlasCanvas) {
      atlasCanvas = document.createElement('canvas');
      atlasCtx = atlasCanvas.getContext('2d');
    }

    atlasCanvas.width = charCount * cellStridePx;
    atlasCanvas.height = 3 * cellStridePx;

    atlasCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    atlasCtx.clearRect(0, 0, charCount * logicalSlot, 3 * logicalSlot);
    atlasCtx.font = `bold ${fontSize}px ${fontFamily}`;
    atlasCtx.textBaseline = 'middle';
    atlasCtx.textAlign = 'center';

    const palette = [theme.trail, theme.head, theme.hover];

    for (let row = 0; row < 3; row++) {
      const [r, g, b] = palette[row];
      atlasCtx.fillStyle = `rgb(${r}, ${g}, ${b})`;
      const cy = row * logicalSlot + logicalSlot / 2;

      for (let i = 0; i < charCount; i++) {
        const cx = i * logicalSlot + logicalSlot / 2;
        atlasCtx.fillText(cfg.chars[i], cx, cy);
      }
    }
  }

  function draw({
    width,
    height,
    offsetX,
    fontSize,
    dpr,
    columns,
    rows,
    gridState,
    columnSpeeds,
    theme,
    pointer,
    ripples
  }) {
    ensureAtlas(fontSize, dpr, theme);

    const { charIndices, alphas, isHead } = gridState;
    const logicalSlot = fontSize + 4;
    const halfLogicalSlot = logicalSlot / 2;
    const halfFont = fontSize / 2;
    const hoverRadius = fontSize * 5.5;
    const maxRepel = fontSize * 0.85;
    const rippleBand = fontSize * 3.5;
    const hasRipples = ripples.length > 0;

    ctx.globalAlpha = 1;
    if (transparent) {
      ctx.clearRect(0, 0, width, height);
    } else {
      ctx.fillStyle = bgColor;
      ctx.fillRect(0, 0, width, height);
    }

    for (let c = 0; c < columns; c++) {
      const colOffset = c * rows;
      const baseX = offsetX + c * fontSize + halfFont;

      const speedFactor = (columnSpeeds[c] - cfg.minColSpeed) / cfg.speedRange;
      const depthBrightness = 0.45 + speedFactor * 0.55;

      const dx = pointer.isActive ? baseX - pointer.x : Infinity;
      const inPointerX = Math.abs(dx) < hoverRadius;

      for (let r = 0; r < rows; r++) {
        const idx = colOffset + r;
        const alpha = alphas[idx];
        if (alpha < cfg.minVisibleAlpha) continue;

        const baseY = r * fontSize;
        const centerY = baseY + halfFont;

        let offsetDrawX = 0;
        let offsetDrawY = 0;
        let energy = 0;

        if (inPointerX) {
          const dy = centerY - pointer.y;
          if (Math.abs(dy) < hoverRadius) {
            const dist = Math.hypot(dx, dy);
            if (dist < hoverRadius && dist > 0.001) {
              const t = 1 - dist / hoverRadius;
              const falloff = t * t;
              const push = falloff * maxRepel * (pointer.isDown ? 1.5 : 1);

              offsetDrawX += (dx / dist) * push;
              offsetDrawY += (dy / dist) * push;
              energy = Math.max(energy, falloff);
            }
          }
        }

        if (hasRipples) {
          for (let i = 0; i < ripples.length; i++) {
            const rip = ripples[i];
            const outerLimit = rip.radius + rippleBand;
            const rdx = baseX - rip.x;
            if (Math.abs(rdx) > outerLimit) continue;

            const rdy = centerY - rip.y;
            if (Math.abs(rdy) > outerLimit) continue;

            const rDist = Math.hypot(rdx, rdy);
            const bandDelta = Math.abs(rDist - rip.radius);

            if (bandDelta < rippleBand && rDist > 0.001) {
              const wave = (1 - bandDelta / rippleBand) * rip.strength;
              const wavePush = wave * fontSize * 0.7;

              offsetDrawX += (rdx / rDist) * wavePush;
              offsetDrawY += (rdy / rDist) * wavePush;
              energy = Math.max(energy, wave * 0.9);
            }
          }
        }

        const charIdx = charIndices[idx];
        const baseRow = isHead[idx] ? 1 : 0;
        const effectiveBrightness = depthBrightness + (1 - depthBrightness) * energy;
        const finalAlpha = alpha * effectiveBrightness;

        const drawX = baseX + offsetDrawX - halfLogicalSlot;
        const drawY = centerY + offsetDrawY - halfLogicalSlot;
        const sx = charIdx * cellStridePx;

        if (energy > 0.02) {
          const baseAlpha = finalAlpha * (1 - energy);
          if (baseAlpha > 0.01) {
            ctx.globalAlpha = baseAlpha;
            ctx.drawImage(
              atlasCanvas,
              sx, baseRow * cellStridePx, cellStridePx, cellStridePx,
              drawX, drawY, logicalSlot, logicalSlot
            );
          }
          ctx.globalAlpha = finalAlpha * energy;
          ctx.drawImage(
            atlasCanvas,
            sx, 2 * cellStridePx, cellStridePx, cellStridePx,
            drawX, drawY, logicalSlot, logicalSlot
          );
        } else {
          ctx.globalAlpha = finalAlpha;
          ctx.drawImage(
            atlasCanvas,
            sx, baseRow * cellStridePx, cellStridePx, cellStridePx,
            drawX, drawY, logicalSlot, logicalSlot
          );
        }
      }
    }

    ctx.globalAlpha = 1;
  }

  draw.setBackgroundColor = (nextColor) => {
    if (typeof nextColor === 'string' && nextColor.trim()) {
      bgColor = nextColor.trim();
    }
  };

  return draw;
}
