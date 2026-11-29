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
