export interface StudioFilter {
  id: string;
  label: string;
  css: string;
}

export const STUDIO_FILTERS: StudioFilter[] = [
  { id: 'original', label: 'Original', css: 'none' },
  { id: 'natural', label: 'Natural', css: 'saturate(1.08) brightness(1.03) contrast(1.02)' },
  { id: 'warm', label: 'Warm', css: 'saturate(1.18) sepia(0.16) contrast(1.05) brightness(1.02)' },
  { id: 'cool', label: 'Cool', css: 'saturate(1.1) hue-rotate(-14deg) brightness(1.04)' },
  { id: 'vintage', label: 'Vintage', css: 'sepia(0.35) saturate(0.85) contrast(0.95) brightness(1.05)' },
  { id: 'bw', label: 'B & W', css: 'grayscale(1) contrast(1.15)' },
  {
    id: 'cinematic',
    label: 'Cinematic',
    css: 'contrast(1.22) saturate(0.9) brightness(0.96) hue-rotate(-6deg)',
  },
  { id: 'portrait', label: 'Portrait', css: 'brightness(1.07) saturate(1.05) contrast(0.98)' },
  { id: 'vivid', label: 'Vivid', css: 'saturate(1.55) contrast(1.14) brightness(1.02)' },
  { id: 'soft', label: 'Soft', css: 'brightness(1.1) saturate(0.92) contrast(0.9)' },
];

export const BEAUTY_CSS = 'brightness(1.06) saturate(1.06) blur(0.4px)';

export function resolveFilterCss(id: string, beauty: boolean): string {
  const base = STUDIO_FILTERS.find((item) => item.id === id)?.css ?? 'none';
  if (!beauty) return base;
  return base === 'none' ? BEAUTY_CSS : `${base} ${BEAUTY_CSS}`;
}

export interface StudioEffect {
  id: string;
  label: string;
  hint: string;
}

export const STUDIO_EFFECTS: StudioEffect[] = [
  { id: 'none', label: 'None', hint: 'No effect' },
  { id: 'mirror', label: 'Mirror', hint: 'Kaleidoscope split' },
  { id: 'vignette', label: 'Vignette', hint: 'Darkened edges' },
  { id: 'glow', label: 'Glow', hint: 'Soft light bloom' },
  { id: 'grain', label: 'Grain', hint: 'Film texture' },
  { id: 'softfocus', label: 'Soft focus', hint: 'Dreamy blur' },
  { id: 'duotone', label: 'Duotone', hint: 'Blue tint' },
];

export interface FrameOptions {
  filterCss: string;
  effectId: string;
  mirror: boolean;
  width: number;
  height: number;
}

/**
 * Draws one camera/video frame into the capture canvas with the active filter
 * and effect baked in, so the recorded file matches the live preview.
 */
export function drawStudioFrame(
  ctx: CanvasRenderingContext2D,
  video: HTMLVideoElement,
  options: FrameOptions,
) {
  const { width, height } = options;
  const sourceWidth = video.videoWidth || 720;
  const sourceHeight = video.videoHeight || 1280;
  const scale = Math.max(width / sourceWidth, height / sourceHeight);
  const drawWidth = sourceWidth * scale;
  const drawHeight = sourceHeight * scale;
  const offsetX = (width - drawWidth) / 2;
  const offsetY = (height - drawHeight) / 2;

  ctx.save();
  ctx.filter = options.filterCss;
  if (options.mirror) {
    ctx.translate(width, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(video, offsetX, offsetY, drawWidth, drawHeight);
  ctx.restore();

  switch (options.effectId) {
    case 'mirror': {
      ctx.save();
      ctx.beginPath();
      ctx.rect(width / 2, 0, width / 2, height);
      ctx.clip();
      ctx.translate(width, 0);
      ctx.scale(-1, 1);
      ctx.filter = options.filterCss;
      ctx.drawImage(video, offsetX, offsetY, drawWidth, drawHeight);
      ctx.restore();
      break;
    }
    case 'vignette': {
      const gradient = ctx.createRadialGradient(
        width / 2,
        height / 2,
        Math.min(width, height) * 0.25,
        width / 2,
        height / 2,
        Math.max(width, height) * 0.72,
      );
      gradient.addColorStop(0, 'rgba(0,0,0,0)');
      gradient.addColorStop(1, 'rgba(0,0,0,0.62)');
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, width, height);
      break;
    }
    case 'glow': {
      const gradient = ctx.createRadialGradient(
        width / 2,
        height * 0.42,
        0,
        width / 2,
        height * 0.42,
        Math.max(width, height) * 0.55,
      );
      gradient.addColorStop(0, 'rgba(255,255,255,0.28)');
      gradient.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, width, height);
      break;
    }
    case 'grain': {
      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      for (let index = 0; index < 140; index += 1) {
        ctx.fillRect(Math.random() * width, Math.random() * height, 2, 2);
      }
      break;
    }
    case 'softfocus': {
      ctx.save();
      ctx.globalAlpha = 0.42;
      ctx.filter = options.filterCss === 'none' ? 'blur(12px)' : `${options.filterCss} blur(12px)`;
      ctx.drawImage(video, offsetX, offsetY, drawWidth, drawHeight);
      ctx.restore();
      break;
    }
    case 'duotone': {
      ctx.save();
      ctx.globalCompositeOperation = 'overlay';
      ctx.fillStyle = 'rgba(37, 99, 235, 0.38)';
      ctx.fillRect(0, 0, width, height);
      ctx.restore();
      break;
    }
    default:
      break;
  }
}
