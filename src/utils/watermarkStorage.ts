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
export const DEFAULT_WIDGET_ICON_SCALE = 100;

export function loadWidgetIconScale(): number {
  try {
    const raw = localStorage.getItem(WIDGET_ICON_SCALE_KEY);
    const parsed = raw ? Number(raw) : DEFAULT_WIDGET_ICON_SCALE;
    if (Number.isFinite(parsed)) {
      return Math.max(75, Math.min(100, Math.round(parsed)));
    }
  } catch {
    // Ignore storage errors
  }
  return DEFAULT_WIDGET_ICON_SCALE;
}

export function saveWidgetIconScale(scale: number): number {
  const clamped = Math.max(75, Math.min(100, Math.round(scale)));
  try {
    localStorage.setItem(WIDGET_ICON_SCALE_KEY, String(clamped));
  } catch {
    // Ignore storage errors
  }
  return clamped;
}
