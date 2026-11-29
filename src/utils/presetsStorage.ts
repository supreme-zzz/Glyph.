import { IconStyleConfig, StylePreset } from '../types';

const PRESETS_KEY = 'glyph_style_presets_v1';

export const BUILT_IN_PRESETS: StylePreset[] = [
  {
    id: 'stealth',
    name: 'Stealth',
    isBuiltIn: true,
    style: {
      shape: 'squircle',
      filter: 'bw',
      padding: 8,
      plateColor: '#000000',
      rimBorder: true,
    },
  },
  {
    id: 'chalk',
    name: 'Chalk',
    isBuiltIn: true,
    style: {
      shape: 'squircle',
      filter: 'invert',
      padding: 10,
      plateColor: '#ffffff',
      rimBorder: false,
    },
  },
  {
    id: 'frost',
    name: 'Frost',
    isBuiltIn: true,
    style: {
      shape: 'circle',
      filter: 'contrast',
      padding: 6,
      plateColor: '#18181b',
      rimBorder: true,
    },
  },
  {
    id: 'vivid',
    name: 'Vivid',
    isBuiltIn: true,
    style: {
      shape: 'squircle',
      filter: 'original',
      padding: 0,
      plateColor: '#000000',
      rimBorder: false,
    },
  },
];

export function loadCustomPresets(): StylePreset[] {
  try {
    const raw = localStorage.getItem(PRESETS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as StylePreset[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveCustomPreset(
  name: string,
  style: IconStyleConfig
): StylePreset[] {
  const existing = loadCustomPresets();
  const next: StylePreset[] = [
    {
      id: `preset-${Date.now()}`,
      name: name.trim() || 'Custom',
      style,
      isBuiltIn: false,
    },
    ...existing,
  ].slice(0, 8);

  try {
    localStorage.setItem(PRESETS_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage limits
  }
  return next;
}

export function deleteCustomPreset(id: string): StylePreset[] {
  const next = loadCustomPresets().filter((p) => p.id !== id);
  try {
    localStorage.setItem(PRESETS_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage limits
  }
  return next;
}
