import { GlyphTheme, ThemeAccent, ThemeAccentId, ThemeVibe } from '../types';

export const THEME_ACCENTS: ThemeAccent[] = [
  {
    id: 'mono',
    label: 'Mono',
    hex: '#ffffff',
    onAccentHex: '#0b0b0c',
    blobPrimary: 'rgba(255, 255, 255, 0.085)',
    blobSecondary: 'rgba(240, 240, 246, 0.065)',
    glowShadow: '0 12px 34px rgba(255, 255, 255, 0.14)',
  },
  {
    id: 'cobalt',
    label: 'Cobalt',
    hex: '#3b82f6',
    onAccentHex: '#ffffff',
    blobPrimary: 'rgba(59, 130, 246, 0.17)',
    blobSecondary: 'rgba(96, 165, 250, 0.12)',
    glowShadow: '0 12px 34px rgba(59, 130, 246, 0.28)',
  },
  {
    id: 'emerald',
    label: 'Emerald',
    hex: '#10b981',
    onAccentHex: '#061510',
    blobPrimary: 'rgba(16, 185, 129, 0.16)',
    blobSecondary: 'rgba(52, 211, 153, 0.11)',
    glowShadow: '0 12px 34px rgba(16, 185, 129, 0.26)',
  },
  {
    id: 'violet',
    label: 'Violet',
    hex: '#8b5cf6',
    onAccentHex: '#ffffff',
    blobPrimary: 'rgba(139, 92, 246, 0.18)',
    blobSecondary: 'rgba(167, 139, 250, 0.12)',
    glowShadow: '0 12px 34px rgba(139, 92, 246, 0.28)',
  },
  {
    id: 'amber',
    label: 'Amber',
    hex: '#f59e0b',
    onAccentHex: '#120c02',
    blobPrimary: 'rgba(245, 158, 11, 0.16)',
    blobSecondary: 'rgba(251, 191, 36, 0.11)',
    glowShadow: '0 12px 34px rgba(245, 158, 11, 0.26)',
  },
  {
    id: 'rose',
    label: 'Rose',
    hex: '#f43f5e',
    onAccentHex: '#ffffff',
    blobPrimary: 'rgba(244, 63, 94, 0.17)',
    blobSecondary: 'rgba(251, 113, 133, 0.11)',
    glowShadow: '0 12px 34px rgba(244, 63, 94, 0.27)',
  },
];

export const THEME_VIBES: { id: ThemeVibe; label: string }[] = [
  { id: 'minimal', label: 'Minimal' },
  { id: 'mono', label: 'Mono' },
  { id: 'neon', label: 'Neon' },
  { id: 'editorial', label: 'Editorial' },
  { id: 'nature', label: 'Nature' },
  { id: 'pastel', label: 'Pastel' },
];

export function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace('#', '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) {
    return { r: 59, g: 130, b: 246 };
  }
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16),
  };
}

export function getContrastingTextHex(bgHex: string): string {
  const { r, g, b } = hexToRgb(bgHex);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.62 ? '#0b0b0c' : '#ffffff';
}

export function buildThemeAccent(
  accentId: ThemeAccentId | 'custom',
  customHex?: string
): ThemeAccent {
  if (accentId !== 'custom') {
    const preset = THEME_ACCENTS.find((t) => t.id === accentId);
    if (preset) return preset;
  }
  const safeHex =
    customHex && /^#[0-9a-fA-F]{6}$/.test(customHex) ? customHex : '#3b82f6';
  const presetMatch = THEME_ACCENTS.find(
    (t) => t.hex.toLowerCase() === safeHex.toLowerCase()
  );
  if (presetMatch) return presetMatch;

  const { r, g, b } = hexToRgb(safeHex);
  return {
    id: 'custom',
    label: 'Custom',
    hex: safeHex,
    onAccentHex: getContrastingTextHex(safeHex),
    blobPrimary: `rgba(${r}, ${g}, ${b}, 0.17)`,
    blobSecondary: `rgba(${r}, ${g}, ${b}, 0.11)`,
    glowShadow: `0 12px 34px rgba(${r}, ${g}, ${b}, 0.27)`,
  };
}

export interface ColorSchemePreset {
  id: string;
  name: string;
  accentId: ThemeAccentId | 'custom';
  accentHex: string;
  baseHex: string;
  glow1Hex: string;
  glow2Hex: string;
  plateColor: string;
  widgetSurface: GlyphTheme['widgetSurface'];
}

export const COLOR_SCHEME_PRESETS: ColorSchemePreset[] = [
  {
    id: 'obsidian-mono',
    name: 'Obsidian',
    accentId: 'mono',
    accentHex: '#ffffff',
    baseHex: '#070708',
    glow1Hex: '#ffffff',
    glow2Hex: '#52525b',
    plateColor: '#000000',
    widgetSurface: 'oled',
  },
  {
    id: 'cobalt-pulse',
    name: 'Cobalt',
    accentId: 'cobalt',
    accentHex: '#3b82f6',
    baseHex: '#070b14',
    glow1Hex: '#3b82f6',
    glow2Hex: '#1d4ed8',
    plateColor: '#18181b',
    widgetSurface: 'matte',
  },
  {
    id: 'emerald-dusk',
    name: 'Emerald',
    accentId: 'emerald',
    accentHex: '#10b981',
    baseHex: '#050d0a',
    glow1Hex: '#10b981',
    glow2Hex: '#059669',
    plateColor: '#000000',
    widgetSurface: 'matte',
  },
  {
    id: 'ultraviolet',
    name: 'Violet',
    accentId: 'violet',
    accentHex: '#8b5cf6',
    baseHex: '#0a0712',
    glow1Hex: '#8b5cf6',
    glow2Hex: '#ec4899',
    plateColor: '#18181b',
    widgetSurface: 'accent',
  },
  {
    id: 'amber-film',
    name: 'Amber',
    accentId: 'amber',
    accentHex: '#f59e0b',
    baseHex: '#0f0a05',
    glow1Hex: '#f59e0b',
    glow2Hex: '#d97706',
    plateColor: '#000000',
    widgetSurface: 'wallpaper',
  },
  {
    id: 'crimson-rose',
    name: 'Crimson',
    accentId: 'rose',
    accentHex: '#f43f5e',
    baseHex: '#12070c',
    glow1Hex: '#f43f5e',
    glow2Hex: '#fb7185',
    plateColor: '#18181b',
    widgetSurface: 'oled',
  },
  {
    id: 'sakura-chalk',
    name: 'Sakura',
    accentId: 'custom',
    accentHex: '#f472b6',
    baseHex: '#140c14',
    glow1Hex: '#f472b6',
    glow2Hex: '#c084fc',
    plateColor: '#ffffff',
    widgetSurface: 'chalk',
  },
  {
    id: 'arctic-cyan',
    name: 'Arctic',
    accentId: 'custom',
    accentHex: '#22d3ee',
    baseHex: '#051014',
    glow1Hex: '#22d3ee',
    glow2Hex: '#3b82f6',
    plateColor: '#0b141a',
    widgetSurface: 'matte',
  },
];

function toHexChannel(n: number): string {
  return Math.max(0, Math.min(255, Math.round(n)))
    .toString(16)
    .padStart(2, '0');
}

export function harmonizeSchemeFromAccent(accentHex: string): {
  baseHex: string;
  glow1Hex: string;
  glow2Hex: string;
} {
  const { r, g, b } = hexToRgb(accentHex);
  const baseHex = `#${toHexChannel(6 + r * 0.05)}${toHexChannel(6 + g * 0.05)}${toHexChannel(
    8 + b * 0.06
  )}`;
  const glow2Hex = `#${toHexChannel(r * 0.65 + 16)}${toHexChannel(g * 0.65 + 16)}${toHexChannel(
    b * 0.65 + 24
  )}`;
  return {
    baseHex,
    glow1Hex: accentHex,
    glow2Hex,
  };
}

const THEME_STORAGE_KEY = 'glyph_ui_theme_v1';
const CUSTOM_HEX_STORAGE_KEY = 'glyph_ui_custom_hex_v1';

export function getThemeAccent(id: ThemeAccentId | 'custom', customHex?: string): ThemeAccent {
  return buildThemeAccent(id, customHex);
}

export function loadSavedThemeId(): ThemeAccentId | 'custom' {
  try {
    const raw = localStorage.getItem(THEME_STORAGE_KEY);
    if (raw === 'custom') return 'custom';
    if (raw && THEME_ACCENTS.some((t) => t.id === raw)) {
      return raw as ThemeAccentId;
    }
  } catch {
    // Ignore storage issues
  }
  return 'mono';
}

export function loadSavedCustomAccentHex(): string {
  try {
    const raw = localStorage.getItem(CUSTOM_HEX_STORAGE_KEY);
    if (raw && /^#[0-9a-fA-F]{6}$/.test(raw)) {
      return raw;
    }
  } catch {
    // Ignore storage issues
  }
  return '#ffffff';
}

export function saveThemeId(id: ThemeAccentId | 'custom', customHex?: string): void {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, id);
    if (customHex && /^#[0-9a-fA-F]{6}$/.test(customHex)) {
      localStorage.setItem(CUSTOM_HEX_STORAGE_KEY, customHex);
    }
  } catch {
    // Ignore storage issues
  }
}

export const CURATED_THEMES: GlyphTheme[] = [
  {
    id: 'curated-monolith-glass',
    name: 'Monolith Glass',
    description: 'Pure black glassmorphism, crisp white outlines, grayscale rays & ripples.',
    vibe: 'mono',
    wallpaper: {
      mode: 'preset',
      presetId: 'monolith-glass',
      baseHex: '#000000',
      glow1Hex: '#ffffff',
      glow2Hex: '#71717a',
      photoDataUrl: '',
    },
    accentId: 'mono',
    accentHex: '#ffffff',
    animationStyle: 'slide',
    animationSpeed: 'slow',
    iconStyle: {
      shape: 'squircle',
      filter: 'bw',
      padding: 8,
      plateColor: '#111113',
      rimBorder: true,
    },
    widgetSurface: 'wallpaper',
    widgetFont: 'mono',
    widgetCorners: 'squircle',
    widgetType: 'clock',
    widgetQuote: 'Monochrome precision.',
    createdAt: 1700000000000,
    updatedAt: 1700000000000,
    isBuiltIn: true,
  },
  {
    id: 'curated-blackhole-monolith',
    name: 'Event Horizon',
    description: 'Deep monochrome glass with crisp squircle plates and subtle ring glow.',
    vibe: 'mono',
    wallpaper: {
      mode: 'preset',
      presetId: 'blackhole',
      baseHex: '#000000',
      glow1Hex: '#ffffff',
      glow2Hex: '#52525b',
      photoDataUrl: '',
    },
    accentId: 'mono',
    accentHex: '#ffffff',
    animationStyle: 'orbit',
    animationSpeed: 'normal',
    iconStyle: {
      shape: 'squircle',
      filter: 'bw',
      padding: 6,
      plateColor: '#000000',
      rimBorder: true,
    },
    widgetSurface: 'oled',
    widgetFont: 'mono',
    widgetCorners: 'squircle',
    widgetType: 'clock',
    widgetQuote: 'Stay razor sharp.',
    createdAt: 1700000000001,
    updatedAt: 1700000000001,
    isBuiltIn: true,
  },
  {
    id: 'curated-cobalt-pulse',
    name: 'Cobalt Pulse',
    description: 'Electric cobalt aura paired with fluid motion and matte dark tiles.',
    vibe: 'neon',
    wallpaper: {
      mode: 'preset',
      presetId: 'cobalt-aura',
      baseHex: '#070b14',
      glow1Hex: '#3b82f6',
      glow2Hex: '#2563eb',
      photoDataUrl: '',
    },
    accentId: 'cobalt',
    accentHex: '#3b82f6',
    animationStyle: 'slide',
    animationSpeed: 'normal',
    iconStyle: {
      shape: 'squircle',
      filter: 'original',
      padding: 4,
      plateColor: '#18181b',
      rimBorder: true,
    },
    widgetSurface: 'matte',
    widgetFont: 'rounded',
    widgetCorners: 'squircle',
    widgetType: 'battery',
    widgetQuote: 'All systems go.',
    createdAt: 1700000000002,
    updatedAt: 1700000000002,
    isBuiltIn: true,
  },
  {
    id: 'curated-matcha-editorial',
    name: 'Forest Editorial',
    description: 'Calm sage-emerald gradient with serif widgets and clean chalk contrast.',
    vibe: 'nature',
    wallpaper: {
      mode: 'mesh',
      presetId: 'custom-mesh',
      baseHex: '#06100c',
      glow1Hex: '#10b981',
      glow2Hex: '#34d399',
      photoDataUrl: '',
    },
    accentId: 'emerald',
    accentHex: '#10b981',
    animationStyle: 'minimal',
    animationSpeed: 'slow',
    iconStyle: {
      shape: 'circle',
      filter: 'contrast',
      padding: 8,
      plateColor: '#18181b',
      rimBorder: false,
    },
    widgetSurface: 'chalk',
    widgetFont: 'serif',
    widgetCorners: 'pill',
    widgetType: 'note',
    widgetQuote: 'Quiet mornings build momentum.',
    createdAt: 1700000000003,
    updatedAt: 1700000000003,
    isBuiltIn: true,
  },
  {
    id: 'curated-amber-film',
    name: 'Amber Film',
    description: 'Warm darkroom gold with square editorial plates and serif calendar.',
    vibe: 'editorial',
    wallpaper: {
      mode: 'preset',
      presetId: 'amber-dusk',
      baseHex: '#0e0a05',
      glow1Hex: '#f59e0b',
      glow2Hex: '#fbbf24',
      photoDataUrl: '',
    },
    accentId: 'amber',
    accentHex: '#f59e0b',
    animationStyle: 'zoom',
    animationSpeed: 'normal',
    iconStyle: {
      shape: 'square',
      filter: 'contrast',
      padding: 6,
      plateColor: '#000000',
      rimBorder: true,
    },
    widgetSurface: 'wallpaper',
    widgetFont: 'serif',
    widgetCorners: 'square',
    widgetType: 'calendar',
    widgetQuote: '35mm Studio',
    createdAt: 1700000000004,
    updatedAt: 1700000000004,
    isBuiltIn: true,
  },
  {
    id: 'curated-ultraviolet',
    name: 'Ultraviolet Studio',
    description: 'High-bounce violet aura with inverted crisp icons and accent cards.',
    vibe: 'neon',
    wallpaper: {
      mode: 'preset',
      presetId: 'violet-bloom',
      baseHex: '#0a0712',
      glow1Hex: '#8b5cf6',
      glow2Hex: '#c084fc',
      photoDataUrl: '',
    },
    accentId: 'violet',
    accentHex: '#8b5cf6',
    animationStyle: 'bounce',
    animationSpeed: 'fast',
    iconStyle: {
      shape: 'squircle',
      filter: 'original',
      padding: 0,
      plateColor: '#000000',
      rimBorder: false,
    },
    widgetSurface: 'accent',
    widgetFont: 'rounded',
    widgetCorners: 'squircle',
    widgetType: 'countdown',
    widgetQuote: 'Launch Day',
    createdAt: 1700000000005,
    updatedAt: 1700000000005,
    isBuiltIn: true,
  },
  {
    id: 'curated-pastel-cloud',
    name: 'Soft Horizon',
    description: 'Airy rose-lavender twilight mesh with white icon plates and smooth motion.',
    vibe: 'pastel',
    wallpaper: {
      mode: 'mesh',
      presetId: 'custom-mesh',
      baseHex: '#120d16',
      glow1Hex: '#f472b6',
      glow2Hex: '#a78bfa',
      photoDataUrl: '',
    },
    accentId: 'custom',
    accentHex: '#f472b6',
    animationStyle: 'slide',
    animationSpeed: 'slow',
    iconStyle: {
      shape: 'circle',
      filter: 'original',
      padding: 10,
      plateColor: '#ffffff',
      rimBorder: false,
    },
    widgetSurface: 'chalk',
    widgetFont: 'rounded',
    widgetCorners: 'pill',
    widgetType: 'note',
    widgetQuote: 'Breathe & create.',
    createdAt: 1700000000006,
    updatedAt: 1700000000006,
    isBuiltIn: true,
  },
];
