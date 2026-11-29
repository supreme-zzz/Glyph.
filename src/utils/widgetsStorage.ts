import { WidgetConfig } from '../types';

const WIDGETS_KEY = 'glyph_saved_widgets_v1';
const MAX_SAVED_WIDGETS = 24;

export function loadSavedWidgets(): WidgetConfig[] {
  try {
    const raw = localStorage.getItem(WIDGETS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as WidgetConfig[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveWidgetToLibrary(widget: WidgetConfig): WidgetConfig[] {
  const current = loadSavedWidgets();
  const next = [widget, ...current.filter((w) => w.id !== widget.id)].slice(
    0,
    MAX_SAVED_WIDGETS
  );
  try {
    localStorage.setItem(WIDGETS_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota issues
  }
  return next;
}

export function deleteSavedWidget(id: string): WidgetConfig[] {
  const next = loadSavedWidgets().filter((w) => w.id !== id);
  try {
    localStorage.setItem(WIDGETS_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage issues
  }
  return next;
}
