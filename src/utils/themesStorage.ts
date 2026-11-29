import { GlyphTheme } from '../types';

const SAVED_THEMES_KEY = 'glyph_saved_themes_v1';
const WALLPAPER_CUSTOM_KEY = 'glyph_custom_wallpaper_v1';

export function loadSavedThemes(): GlyphTheme[] {
  try {
    const raw = localStorage.getItem(SAVED_THEMES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveThemeToLibrary(theme: GlyphTheme): GlyphTheme[] {
  const existing = loadSavedThemes();
  const idx = existing.findIndex((t) => t.id === theme.id);
  const next =
    idx >= 0
      ? existing.map((t, i) => (i === idx ? theme : t))
      : [theme, ...existing];

  try {
    localStorage.setItem(SAVED_THEMES_KEY, JSON.stringify(next));
  } catch {
    // Ignore quota issues cleanly
  }
  return next;
}

export function deleteSavedTheme(id: string): GlyphTheme[] {
  const next = loadSavedThemes().filter((t) => t.id !== id);
  try {
    localStorage.setItem(SAVED_THEMES_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage issues
  }
  return next;
}

export function markThemePublished(
  localThemeId: string,
  publishedDocId: string,
  authorId: string,
  authorName: string
): GlyphTheme[] {
  const existing = loadSavedThemes();
  const next = existing.map((t) =>
    t.id === localThemeId
      ? { ...t, publishedDocId, authorId, authorName, updatedAt: Date.now() }
      : t
  );
  try {
    localStorage.setItem(SAVED_THEMES_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage issues
  }
  return next;
}

export function saveCustomWallpaperPresetJson(json: string | null): void {
  try {
    if (!json) {
      localStorage.removeItem(WALLPAPER_CUSTOM_KEY);
    } else {
      localStorage.setItem(WALLPAPER_CUSTOM_KEY, json);
    }
  } catch {
    // Ignore storage issues
  }
}

export function loadCustomWallpaperPresetJson(): string | null {
  try {
    return localStorage.getItem(WALLPAPER_CUSTOM_KEY);
  } catch {
    return null;
  }
}
