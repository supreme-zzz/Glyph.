import JSZip from 'jszip';
import { renderWallpaperBlob, WallpaperPreset } from '../data/wallpapers';
import { WIDGET_SIZES } from '../data/widgets';
import { SavedShortcut, ThemeAccent, WidgetConfig, WidgetFontStyle } from '../types';

function getFontFamily(font: WidgetFontStyle): string {
  if (font === 'serif') return 'Georgia, serif';
  if (font === 'mono') return 'ui-monospace, SFMono-Regular, monospace';
  return '"SF Pro Rounded", "Nunito", system-ui, sans-serif';
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function loadImg(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Image load failed'));
    img.src = src;
  });
}

function computeCountdownDays(dateStr: string, mode: 'until' | 'since'): number {
  const target = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(target.getTime())) return 0;
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diffDays = Math.round((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  if (mode === 'since') return Math.max(0, -diffDays);
  return Math.max(0, diffDays);
}

export async function renderWidgetCanvas(
  widget: WidgetConfig,
  themeAccent: ThemeAccent,
  wallpaper: WallpaperPreset,
  batteryLevel = 84,
  isCharging = false
): Promise<HTMLCanvasElement> {
  const sizeSpec = WIDGET_SIZES.find((s) => s.id === widget.size) || WIDGET_SIZES[1];
  const w = sizeSpec.width;
  const h = sizeSpec.height;

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const minSide = Math.min(w, h);
  const cornerRatio =
    widget.corners === 'pill' ? 0.24 : widget.corners === 'square' ? 0.06 : 0.16;
  const radius = minSide * cornerRatio;

  ctx.save();
  drawRoundedRect(ctx, 0, 0, w, h, radius);
  ctx.clip();

  // Surface background
  const isLight =
    widget.surface === 'chalk' ||
    (widget.surface === 'accent' && themeAccent.onAccentHex !== '#ffffff');

  if (widget.surface === 'oled') {
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, w, h);
  } else if (widget.surface === 'chalk') {
    ctx.fillStyle = '#f4f4f6';
    ctx.fillRect(0, 0, w, h);
  } else if (widget.surface === 'accent') {
    ctx.fillStyle = themeAccent.hex;
    ctx.fillRect(0, 0, w, h);
  } else if (widget.surface === 'wallpaper') {
    const cfg = wallpaper.customConfig;
    ctx.fillStyle = cfg?.baseHex || '#0b0b0e';
    ctx.fillRect(0, 0, w, h);
    if (cfg?.mode === 'photo' && cfg.photoDataUrl) {
      try {
        const bgImg = await loadImg(cfg.photoDataUrl);
        const imgRatio = bgImg.width / Math.max(1, bgImg.height);
        const boxRatio = w / h;
        const dw = imgRatio > boxRatio ? h * imgRatio : w;
        const dh = imgRatio > boxRatio ? h : w / imgRatio;
        ctx.drawImage(bgImg, (w - dw) / 2, (h - dh) / 2, dw, dh);
        ctx.fillStyle = 'rgba(0,0,0,0.34)';
        ctx.fillRect(0, 0, w, h);
      } catch {
        // Fallback to tint glow
      }
    } else if (cfg?.mode === 'mesh') {
      const g1 = ctx.createRadialGradient(w * 0.25, h * 0.25, 0, w * 0.5, h * 0.5, w * 0.9);
      g1.addColorStop(0, `${cfg.glow1Hex}88`);
      g1.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g1;
      ctx.fillRect(0, 0, w, h);
      const g2 = ctx.createRadialGradient(w * 0.78, h * 0.76, 0, w * 0.6, h * 0.6, w * 0.8);
      g2.addColorStop(0, `${cfg.glow2Hex}66`);
      g2.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g2;
      ctx.fillRect(0, 0, w, h);
    } else {
      const g = ctx.createRadialGradient(w * 0.25, h * 0.25, 0, w * 0.5, h * 0.5, w * 0.9);
      g.addColorStop(0, themeAccent.blobPrimary);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      if (wallpaper.id === 'blackhole') {
        ctx.beginPath();
        ctx.arc(w * 0.5, h * 0.5, minSide * 0.28, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(255,255,255,0.35)';
        ctx.lineWidth = 4;
        ctx.stroke();
      }
    }
  } else {
    ctx.fillStyle = '#151517';
    ctx.fillRect(0, 0, w, h);
  }

  const fgPrimary = isLight ? '#0b0b0c' : '#ffffff';
  const fgMuted = isLight ? 'rgba(11,11,12,0.62)' : 'rgba(255,255,255,0.62)';
  const accentFg =
    widget.surface === 'accent'
      ? themeAccent.onAccentHex
      : widget.useAccentText
      ? themeAccent.hex
      : fgPrimary;
  const fontFam = getFontFamily(widget.fontStyle);
  const pad = Math.round(minSide * 0.09 + (widget.padding / 100) * minSide);
  const now = new Date();

  if (widget.type === 'photo' && widget.photoSrc) {
    try {
      const img = await loadImg(widget.photoSrc);
      const innerW = w - (widget.padding / 100) * minSide * 2;
      const innerH = h - (widget.padding / 100) * minSide * 2;
      const inset = (w - innerW) / 2;
      const imgRatio = img.width / Math.max(1, img.height);
      const boxRatio = innerW / Math.max(1, innerH);
      let drawW = innerW;
      let drawH = innerH;
      if (imgRatio > boxRatio) {
        drawW = innerH * imgRatio;
      } else {
        drawH = innerW / imgRatio;
      }
      ctx.save();
      drawRoundedRect(ctx, inset, inset, innerW, innerH, Math.max(8, radius - inset * 0.4));
      ctx.clip();
      ctx.drawImage(img, inset + (innerW - drawW) / 2, inset + (innerH - drawH) / 2, drawW, drawH);
      if (widget.photoCaption.trim()) {
        const grad = ctx.createLinearGradient(0, h - minSide * 0.4, 0, h);
        grad.addColorStop(0, 'rgba(0,0,0,0)');
        grad.addColorStop(1, 'rgba(0,0,0,0.72)');
        ctx.fillStyle = grad;
        ctx.fillRect(inset, inset, innerW, innerH);
        ctx.fillStyle = '#ffffff';
        ctx.font = `700 ${Math.round(minSide * 0.085)}px ${fontFam}`;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'bottom';
        ctx.fillText(widget.photoCaption.trim(), inset + minSide * 0.08, h - inset - minSide * 0.07);
      }
      ctx.restore();
    } catch {
      // Fallback below if photo fails
    }
  } else if (widget.type === 'clock') {
    if (widget.clockMode === 'analog') {
      const cx = w / 2;
      const cy = h / 2;
      const r = (minSide - pad * 2) * 0.44;
      ctx.strokeStyle = isLight ? 'rgba(0,0,0,0.16)' : 'rgba(255,255,255,0.22)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();

      const hr = ((now.getHours() % 12) + now.getMinutes() / 60) * (Math.PI / 6) - Math.PI / 2;
      const mn = (now.getMinutes() + now.getSeconds() / 60) * (Math.PI / 30) - Math.PI / 2;

      ctx.strokeStyle = fgPrimary;
      ctx.lineCap = 'round';
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(hr) * r * 0.54, cy + Math.sin(hr) * r * 0.54);
      ctx.stroke();

      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(mn) * r * 0.78, cy + Math.sin(mn) * r * 0.78);
      ctx.stroke();

      ctx.fillStyle = widget.surface === 'accent' ? fgPrimary : themeAccent.hex;
      ctx.beginPath();
      ctx.arc(cx, cy, 8, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const hours = widget.use24Hour ? now.getHours() : now.getHours() % 12 || 12;
      const timeStr = `${String(hours).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      const dateStr = now
        .toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })
        .toUpperCase();

      ctx.fillStyle = accentFg;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `800 ${Math.round(minSide * (widget.size === '4x1' || widget.size === '2x1' ? 0.36 : 0.25))}px ${fontFam}`;
      ctx.fillText(timeStr, w / 2, widget.showDate ? h * 0.44 : h * 0.5);

      if (widget.showDate) {
        ctx.fillStyle = fgMuted;
        ctx.font = `700 ${Math.round(minSide * 0.08)}px ${fontFam}`;
        ctx.fillText(dateStr, w / 2, h * 0.72);
      }
    }
  } else if (widget.type === 'note') {
    ctx.fillStyle = widget.surface === 'accent' ? fgMuted : themeAccent.hex;
    ctx.font = `700 ${Math.round(minSide * 0.07)}px ${fontFam}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText((widget.noteTitle || 'NOTE').toUpperCase(), pad, pad);

    ctx.fillStyle = accentFg;
    const bodyFontSize = Math.round(minSide * 0.11);
    ctx.font = `700 ${bodyFontSize}px ${fontFam}`;
    const words = (widget.noteBody || '').split(/\s+/);
    let line = '';
    let y = pad + minSide * 0.16;
    const maxW = w - pad * 2;
    for (const word of words) {
      const test = line ? `${line} ${word}` : word;
      if (ctx.measureText(test).width > maxW && line) {
        ctx.fillText(line, pad, y);
        line = word;
        y += bodyFontSize * 1.28;
      } else {
        line = test;
      }
    }
    if (line) ctx.fillText(line, pad, y);
  } else if (widget.type === 'battery') {
    ctx.fillStyle = fgMuted;
    ctx.font = `700 ${Math.round(minSide * 0.075)}px ${fontFam}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(isCharging ? 'CHARGING' : 'BATTERY', pad, pad);

    ctx.fillStyle = accentFg;
    ctx.font = `800 ${Math.round(minSide * 0.24)}px ${fontFam}`;
    ctx.textBaseline = 'middle';
    ctx.fillText(`${batteryLevel}%`, pad, h * 0.52);

    const barY = h - pad - 18;
    const barW = w - pad * 2;
    drawRoundedRect(ctx, pad, barY, barW, 18, 9);
    ctx.fillStyle = isLight ? 'rgba(0,0,0,0.14)' : 'rgba(255,255,255,0.14)';
    ctx.fill();

    drawRoundedRect(ctx, pad, barY, Math.max(18, (barW * batteryLevel) / 100), 18, 9);
    ctx.fillStyle = widget.surface === 'accent' ? fgPrimary : themeAccent.hex;
    ctx.fill();
  } else if (widget.type === 'countdown') {
    const days = computeCountdownDays(widget.countdownDate, widget.countdownMode);
    ctx.fillStyle = fgMuted;
    ctx.font = `700 ${Math.round(minSide * 0.07)}px ${fontFam}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(
      (widget.countdownMode === 'since' ? 'STREAK' : 'COUNTDOWN').toUpperCase(),
      pad,
      pad
    );

    ctx.fillStyle = accentFg;
    ctx.font = `800 ${Math.round(minSide * 0.28)}px ${fontFam}`;
    ctx.textBaseline = 'middle';
    ctx.fillText(`${days}`, pad, h * 0.52);

    ctx.fillStyle = fgPrimary;
    ctx.font = `700 ${Math.round(minSide * 0.085)}px ${fontFam}`;
    ctx.textBaseline = 'bottom';
    ctx.fillText(
      `${widget.countdownTitle || 'Milestone'} · ${days === 1 ? '1 day' : `${days} days`}`,
      pad,
      h - pad
    );
  } else if (widget.type === 'calendar') {
    const monthStr = now.toLocaleDateString('en-US', { month: 'long' }).toUpperCase();
    const weekdayStr = now.toLocaleDateString('en-US', { weekday: 'long' });
    const dayNum = String(now.getDate());

    ctx.fillStyle = widget.surface === 'accent' ? fgMuted : themeAccent.hex;
    ctx.font = `700 ${Math.round(minSide * 0.08)}px ${fontFam}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(monthStr, pad, pad);

    ctx.fillStyle = accentFg;
    ctx.font = `800 ${Math.round(minSide * 0.28)}px ${fontFam}`;
    ctx.textBaseline = 'middle';
    ctx.fillText(dayNum, pad, h * 0.56);

    ctx.fillStyle = fgMuted;
    ctx.font = `600 ${Math.round(minSide * 0.085)}px ${fontFam}`;
    ctx.textBaseline = 'bottom';
    ctx.fillText(weekdayStr, pad, h - pad);
  }

  ctx.restore();

  if (widget.rimBorder) {
    ctx.save();
    drawRoundedRect(ctx, 2, 2, w - 4, h - 4, Math.max(6, radius - 2));
    ctx.lineWidth = 4;
    ctx.strokeStyle = isLight ? 'rgba(11,11,12,0.22)' : 'rgba(255,255,255,0.28)';
    ctx.stroke();
    ctx.restore();
  }

  return canvas;
}

export async function renderWidgetPngDataUrl(
  widget: WidgetConfig,
  themeAccent: ThemeAccent,
  wallpaper: WallpaperPreset,
  batteryLevel = 84,
  isCharging = false
): Promise<string> {
  const canvas = await renderWidgetCanvas(widget, themeAccent, wallpaper, batteryLevel, isCharging);
  return canvas.toDataURL('image/png');
}

export async function downloadWidgetPng(
  widget: WidgetConfig,
  themeAccent: ThemeAccent,
  wallpaper: WallpaperPreset,
  batteryLevel = 84,
  isCharging = false
): Promise<void> {
  const canvas = await renderWidgetCanvas(widget, themeAccent, wallpaper, batteryLevel, isCharging);
  await new Promise<void>((resolve) => {
    canvas.toBlob((blob) => {
      if (blob) {
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `glyph-widget-${widget.type}-${widget.size}.png`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.setTimeout(() => URL.revokeObjectURL(url), 4000);
      }
      resolve();
    }, 'image/png');
  });
}

export async function copyWidgetPngToClipboard(
  widget: WidgetConfig,
  themeAccent: ThemeAccent,
  wallpaper: WallpaperPreset,
  batteryLevel = 84,
  isCharging = false
): Promise<boolean> {
  if (
    typeof navigator === 'undefined' ||
    !navigator.clipboard ||
    typeof navigator.clipboard.write !== 'function' ||
    typeof ClipboardItem === 'undefined'
  ) {
    return false;
  }

  try {
    const canvas = await renderWidgetCanvas(widget, themeAccent, wallpaper, batteryLevel, isCharging);
    const blob = await new Promise<Blob | null>((res) => canvas.toBlob((b) => res(b), 'image/png'));
    if (!blob) return false;
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
    return true;
  } catch {
    return false;
  }
}

function dataUrlToBlob(dataUrl: string): Blob | null {
  try {
    const [header, b64] = dataUrl.split(',');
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

export async function exportFullThemeBundleZip(params: {
  widgets: WidgetConfig[];
  shortcuts: SavedShortcut[];
  wallpaper: WallpaperPreset;
  themeAccent: ThemeAccent;
  batteryLevel: number;
  isCharging: boolean;
}): Promise<void> {
  const zip = new JSZip();

  // Add active wallpaper (pass full preset so custom mesh/photo wallpapers export accurately)
  const wpBlob = await renderWallpaperBlob(params.wallpaper);
  if (wpBlob) {
    const slug = params.wallpaper.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    zip.file(`wallpaper-${slug}.png`, wpBlob);
  }

  // Add saved widgets
  for (let i = 0; i < params.widgets.length; i++) {
    const w = params.widgets[i];
    const canvas = await renderWidgetCanvas(
      w,
      params.themeAccent,
      params.wallpaper,
      params.batteryLevel,
      params.isCharging
    );
    const blob = await new Promise<Blob | null>((res) => canvas.toBlob((b) => res(b), 'image/png'));
    if (blob) {
      zip.file(`widgets/${w.type}-${w.size}-${i + 1}.png`, blob);
    }
  }

  // Add saved icons
  for (let i = 0; i < params.shortcuts.length; i++) {
    const s = params.shortcuts[i];
    const blob = dataUrlToBlob(s.exportedDataUrl || s.croppedImageSrc);
    if (blob) {
      const slug = s.name.toLowerCase().replace(/[^a-z0-9-_]+/g, '-') || `icon-${i + 1}`;
      zip.file(`icons/${slug}-${i + 1}.png`, blob);
    }
  }

  const archive = await zip.generateAsync({ type: 'blob' });
  const url = URL.createObjectURL(archive);
  const a = document.createElement('a');
  a.href = url;
  a.download = `glyph-theme-${params.themeAccent.id}.zip`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}
