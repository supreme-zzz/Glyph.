import { SavedShortcut } from '../types';

const STORAGE_KEY = 'glyph_recent_shortcuts_v1';
const MAX_ITEMS = 12;

export function loadSavedShortcuts(): SavedShortcut[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as SavedShortcut[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveShortcutToHistory(shortcut: SavedShortcut): SavedShortcut[] {
  const existing = loadSavedShortcuts().filter((item) => item.id !== shortcut.id);
  const next = [shortcut, ...existing].slice(0, MAX_ITEMS);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Handle storage quota limits gracefully by trimming older items
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next.slice(0, 4)));
    } catch {
      // Ignore if storage is disabled
    }
  }
  return next;
}

export function deleteSavedShortcut(id: string): SavedShortcut[] {
  const next = loadSavedShortcuts().filter((item) => item.id !== id);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors
  }
  return next;
}

export function clearSavedShortcuts(): SavedShortcut[] {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
  return [];
}
