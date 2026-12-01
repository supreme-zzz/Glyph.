const WATERMARK_STORAGE_KEY = 'glyph_remove_watermark_v1';

export function loadRemoveWatermark(): boolean {
  try {
    return localStorage.getItem(WATERMARK_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

export function saveRemoveWatermark(enabled: boolean): void {
  try {
    if (enabled) {
      localStorage.setItem(WATERMARK_STORAGE_KEY, '1');
    } else {
      localStorage.removeItem(WATERMARK_STORAGE_KEY);
    }
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('glyph-watermark-changed'));
    }
  } catch {
    // Ignore storage errors
  }
}

const WIDGET_ICON_SCALE_KEY = 'glyph_widget_icon_scale_v1';
export const MIN_WIDGET_ICON_SCALE = 50;
export const MAX_WIDGET_ICON_SCALE = 115;
export const DEFAULT_WIDGET_ICON_SCALE = 100;

export function clampWidgetIconScale(scale: number): number {
  if (!Number.isFinite(scale)) return DEFAULT_WIDGET_ICON_SCALE;
  return Math.max(MIN_WIDGET_ICON_SCALE, Math.min(MAX_WIDGET_ICON_SCALE, Math.round(scale)));
}

export function loadWidgetIconScale(): number {
  try {
    const raw = localStorage.getItem(WIDGET_ICON_SCALE_KEY);
    if (raw !== null) {
      return clampWidgetIconScale(Number(raw));
    }
  } catch {
    // Ignore storage errors
  }
  return DEFAULT_WIDGET_ICON_SCALE;
}

export function saveWidgetIconScale(scale: number): number {
  const clamped = clampWidgetIconScale(scale);
  try {
    localStorage.setItem(WIDGET_ICON_SCALE_KEY, String(clamped));
  } catch {
    // Ignore storage errors
  }
  return clamped;
}
