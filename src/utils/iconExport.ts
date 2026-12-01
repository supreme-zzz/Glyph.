import { getContrastingTextHex } from '../data/themes';
import { IconFilter, IconShape, IconStyleConfig } from '../types';
import { matchImageToPlateBackground } from './plateMatch';

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  size: number,
  radius: number,
  inset = 0
) {
  const s = size - inset * 2;
  const r = Math.max(0, radius - inset);
  ctx.beginPath();
  ctx.moveTo(inset + r, inset);
  ctx.lineTo(inset + s - r, inset);
  ctx.quadraticCurveTo(inset + s, inset, inset + s, inset + r);
  ctx.lineTo(inset + s, inset + s - r);
  ctx.quadraticCurveTo(inset + s, inset + s, inset + s - r, inset + s);
  ctx.lineTo(inset + r, inset + s);
  ctx.quadraticCurveTo(inset, inset + s, inset, inset + s - r);
  ctx.lineTo(inset, inset + r);
  ctx.quadraticCurveTo(inset, inset, inset + r, inset);
  ctx.closePath();
}

function clipShapePath(
  ctx: CanvasRenderingContext2D,
  size: number,
  shape: IconShape,
  inset = 0
) {
  if (shape === 'circle') {
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, size / 2 - inset, 0, Math.PI * 2);
    ctx.closePath();
  } else if (shape === 'squircle') {
    drawRoundedRectPath(ctx, size, size * 0.24, inset);
  } else {
    drawRoundedRectPath(ctx, size, size * 0.09, inset);
  }
}

export function getCssFilterString(filter: IconFilter): string {
  switch (filter) {
    case 'bw':
      return 'grayscale(100%) contrast(1.06)';
    case 'contrast':
      return 'grayscale(100%) contrast(1.42) brightness(1.02)';
    case 'invert':
      return 'grayscale(100%) invert(1) contrast(1.08)';
    case 'original':
    default:
      return 'none';
  }
}

export async function renderCustomizedIconDataUrl(
  imageSrc: string | null,
  style: IconStyleConfig,
  fallbackInitial = 'G'
): Promise<string> {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  ctx.clearRect(0, 0, size, size);

  ctx.save();
  clipShapePath(ctx, size, style.shape);
  ctx.clip();

  // Fill plate background
  ctx.fillStyle = style.plateColor;
  ctx.fillRect(0, 0, size, size);

  const paddingPx = Math.round((style.padding / 100) * size);
  const innerSize = size - paddingPx * 2;
  const resolvedImageSrc = imageSrc
    ? await matchImageToPlateBackground(imageSrc, style.plateColor)
    : null;

  if (resolvedImageSrc && innerSize > 0) {
    await new Promise<void>((resolve) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        ctx.save();
        ctx.filter = getCssFilterString(style.filter);

        // If padded inside plate, give inner photo subtle rounding if square plate
        if (paddingPx > 0) {
          const innerRadius =
            style.shape === 'circle'
              ? innerSize / 2
              : Math.min(36, innerSize * 0.16);
          ctx.beginPath();
          ctx.moveTo(paddingPx + innerRadius, paddingPx);
          ctx.lineTo(paddingPx + innerSize - innerRadius, paddingPx);
          ctx.quadraticCurveTo(
            paddingPx + innerSize,
            paddingPx,
            paddingPx + innerSize,
            paddingPx + innerRadius
          );
          ctx.lineTo(paddingPx + innerSize, paddingPx + innerSize - innerRadius);
          ctx.quadraticCurveTo(
            paddingPx + innerSize,
            paddingPx + innerSize,
            paddingPx + innerSize - innerRadius,
            paddingPx + innerSize
          );
          ctx.lineTo(paddingPx + innerRadius, paddingPx + innerSize);
          ctx.quadraticCurveTo(
            paddingPx,
            paddingPx + innerSize,
            paddingPx,
            paddingPx + innerSize - innerRadius
          );
          ctx.lineTo(paddingPx, paddingPx + innerRadius);
          ctx.quadraticCurveTo(paddingPx, paddingPx, paddingPx + innerRadius, paddingPx);
          ctx.closePath();
          ctx.clip();
        }

        const scale = Math.max(innerSize / img.width, innerSize / img.height);
        const drawW = img.width * scale;
        const drawH = img.height * scale;
        const offsetX = paddingPx + (innerSize - drawW) / 2;
        const offsetY = paddingPx + (innerSize - drawH) / 2;
        ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
        ctx.restore();
        resolve();
      };
      img.onerror = () => resolve();
      img.src = resolvedImageSrc;
    });
  } else {
    ctx.fillStyle = getContrastingTextHex(style.plateColor);
    ctx.font = '700 180px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(fallbackInitial.toUpperCase(), size / 2, size / 2 + 8);
  }

  ctx.restore();

  // Optional crisp rim border
  if (style.rimBorder) {
    ctx.save();
    clipShapePath(ctx, size, style.shape, 3);
    ctx.lineWidth = 6;
    ctx.strokeStyle =
      getContrastingTextHex(style.plateColor) === '#0b0b0c'
        ? 'rgba(11,11,12,0.28)'
        : 'rgba(255,255,255,0.42)';
    ctx.stroke();
    ctx.restore();
  }

  return canvas.toDataURL('image/png');
}

/**
 * Fallback helper when pinning watermark-free 1x1 widget icons on an APK
 * without native live widget scaling: applies scalePercent (50..115) into the PNG canvas.
 */
export async function renderWidgetScaledIconDataUrl(
  iconDataUrl: string,
  scalePercent: number
): Promise<string> {
  const clamped = Math.max(50, Math.min(115, Math.round(scalePercent)));
  if (!iconDataUrl || clamped === 100) return iconDataUrl;

  const size = 512;
  const img = await new Promise<HTMLImageElement | null>((resolve) => {
    const i = new Image();
    i.crossOrigin = 'anonymous';
    i.onload = () => resolve(i);
    i.onerror = () => resolve(null);
    i.src = iconDataUrl;
  });
  if (!img) return iconDataUrl;

  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return iconDataUrl;

  ctx.clearRect(0, 0, size, size);
  const ratio = clamped / 100;
  const drawSize = size * ratio;
  const offset = (size - drawSize) / 2;
  ctx.drawImage(img, offset, offset, drawSize, drawSize);
  return canvas.toDataURL('image/png');
}

function dataUrlToBlob(dataUrl: string): Blob | null {
  try {
    const [header, b64] = dataUrl.split(',');
    if (!header || !b64) return null;
    const mimeMatch = header.match(/:(.*?);/);
    const mime = mimeMatch ? mimeMatch[1] : 'image/png';
    const binary = atob(b64);
    const len = binary.length;
    const arr = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
      arr[i] = binary.charCodeAt(i);
    }
    return new Blob([arr], { type: mime });
  } catch {
    return null;
  }
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.download = filename;
  link.href = url;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export function downloadDataUrl(dataUrl: string, filename: string): void {
  const blob = dataUrlToBlob(dataUrl);
  if (blob) {
    downloadBlob(blob, filename);
    return;
  }
  const link = document.createElement('a');
  link.download = filename;
  link.href = dataUrl;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export async function copyPngToClipboard(dataUrlOrSrc: string): Promise<boolean> {
  if (
    typeof navigator === 'undefined' ||
    !navigator.clipboard ||
    typeof navigator.clipboard.write !== 'function' ||
    typeof ClipboardItem === 'undefined'
  ) {
    return false;
  }

  try {
    let pngBlob: Blob | null = null;
    if (dataUrlOrSrc.startsWith('data:image/png')) {
      pngBlob = dataUrlToBlob(dataUrlOrSrc);
    }
    if (!pngBlob) {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const i = new Image();
        i.crossOrigin = 'anonymous';
        i.onload = () => resolve(i);
        i.onerror = () => reject(new Error('Image load failed'));
        i.src = dataUrlOrSrc;
      });
      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth || 512;
      canvas.height = img.naturalHeight || 512;
      const ctx = canvas.getContext('2d');
      if (!ctx) return false;
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      pngBlob = await new Promise<Blob | null>((res) => canvas.toBlob((b) => res(b), 'image/png'));
    }
    if (!pngBlob) return false;
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': pngBlob })]);
    return true;
  } catch {
    return false;
  }
}

export async function exportShortcutIconPng(
  imageSrc: string | null,
  style: IconStyleConfig,
  shortcutName: string
): Promise<string> {
  const initial = shortcutName.trim()[0] || 'G';
  const dataUrl = await renderCustomizedIconDataUrl(imageSrc, style, initial);
  const safeName = (shortcutName.trim() || 'glyph-icon')
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, '-');
  if (dataUrl) {
    downloadDataUrl(dataUrl, `${safeName}.png`);
  }
  return dataUrl;
}

export async function exportShortcutIconIco(
  exportedPngDataUrl: string | null,
  imageSrc: string | null,
  style: IconStyleConfig,
  shortcutName: string
): Promise<boolean> {
  const sourceUrl =
    exportedPngDataUrl ||
    (await renderCustomizedIconDataUrl(imageSrc, style, shortcutName.trim()[0] || 'G'));
  if (!sourceUrl) return false;

  // Resize cleanly to 256x256 PNG embedded in standard Windows ICO container
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const i = new Image();
    i.onload = () => resolve(i);
    i.onerror = () => reject(new Error('Failed to load PNG for ICO'));
    i.src = sourceUrl;
  });

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (!ctx) return false;
  ctx.drawImage(img, 0, 0, 256, 256);

  const pngBlob = await new Promise<Blob | null>((res) => canvas.toBlob((b) => res(b), 'image/png'));
  if (!pngBlob) return false;

  const pngBytes = new Uint8Array(await pngBlob.arrayBuffer());
  const icoSize = 22 + pngBytes.length;
  const buffer = new ArrayBuffer(icoSize);
  const view = new DataView(buffer);

  // ICONDIR header (6 bytes)
  view.setUint16(0, 0, true); // reserved
  view.setUint16(2, 1, true); // type = 1 (icon)
  view.setUint16(4, 1, true); // count = 1 image

  // ICONDIRENTRY (16 bytes) - 0 means 256px width/height
  view.setUint8(6, 0);
  view.setUint8(7, 0);
  view.setUint8(8, 0); // palette
  view.setUint8(9, 0); // reserved
  view.setUint16(10, 1, true); // color planes
  view.setUint16(12, 32, true); // bits per pixel
  view.setUint32(14, pngBytes.length, true); // image data size
  view.setUint32(18, 22, true); // offset of image data

  new Uint8Array(buffer, 22).set(pngBytes);

  const safeName = (shortcutName.trim() || 'glyph-icon')
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, '-');
  downloadBlob(new Blob([buffer], { type: 'image/x-icon' }), `${safeName}.ico`);
  return true;
}
