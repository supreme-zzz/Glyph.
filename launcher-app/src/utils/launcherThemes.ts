export type LauncherMotionStyle = 'slide' | 'bounce' | 'zoom' | 'orbit' | 'minimal';
export type LauncherMotionSpeed = 'slow' | 'normal' | 'fast' | 'turbo';
export type LauncherAccentId = 'mono' | 'cobalt' | 'emerald' | 'violet' | 'amber' | 'rose';

export interface LauncherAccent {
  id: LauncherAccentId;
  label: string;
  hex: string;
  onAccentHex: string;
  blobPrimary: string;
  blobSecondary: string;
}

export interface LauncherWallpaper {
  id: string;
  name: string;
  subtitle: string;
  previewCss: string;
}

export const LAUNCHER_ACCENTS: LauncherAccent[] = [
  {
    id: 'mono',
    label: 'Mono',
    hex: '#ffffff',
    onAccentHex: '#0b0b0c',
    blobPrimary: 'rgba(255, 255, 255, 0.085)',
    blobSecondary: 'rgba(240, 240, 246, 0.065)',
  },
  {
    id: 'cobalt',
    label: 'Cobalt',
    hex: '#3b82f6',
    onAccentHex: '#ffffff',
    blobPrimary: 'rgba(59, 130, 246, 0.17)',
    blobSecondary: 'rgba(96, 165, 250, 0.12)',
  },
  {
    id: 'emerald',
    label: 'Emerald',
    hex: '#10b981',
    onAccentHex: '#061510',
    blobPrimary: 'rgba(16, 185, 129, 0.16)',
    blobSecondary: 'rgba(52, 211, 153, 0.11)',
  },
  {
    id: 'violet',
    label: 'Violet',
    hex: '#8b5cf6',
    onAccentHex: '#ffffff',
    blobPrimary: 'rgba(139, 92, 246, 0.18)',
    blobSecondary: 'rgba(167, 139, 250, 0.12)',
  },
  {
    id: 'amber',
    label: 'Amber',
    hex: '#f59e0b',
    onAccentHex: '#120c02',
    blobPrimary: 'rgba(245, 158, 11, 0.16)',
    blobSecondary: 'rgba(251, 191, 36, 0.11)',
  },
  {
    id: 'rose',
    label: 'Rose',
    hex: '#f43f5e',
    onAccentHex: '#ffffff',
    blobPrimary: 'rgba(244, 63, 94, 0.17)',
    blobSecondary: 'rgba(251, 113, 133, 0.11)',
  },
];

export const LAUNCHER_WALLPAPERS: LauncherWallpaper[] = [
  {
    id: 'pure-void',
    name: 'Pure Void',
    subtitle: 'AMOLED black',
    previewCss:
      'radial-gradient(circle at 50% 42%, rgba(255,255,255,0.06) 0%, rgba(11,11,12,1) 62%, #000000 100%)',
  },
  {
    id: 'blackhole',
    name: 'Blackhole',
    subtitle: 'Event horizon ring',
    previewCss:
      'radial-gradient(circle at 50% 45%, #000000 0%, #000000 18%, rgba(255,255,255,0.42) 21.5%, rgba(255,255,255,0.12) 28%, rgba(255,255,255,0.03) 44%, #050506 68%, #000000 100%)',
  },
  {
    id: 'monolith-glass',
    name: 'Monolith',
    subtitle: 'Frosted rays & ripples',
    previewCss:
      'radial-gradient(circle at 50% 45%, rgba(255,255,255,0.09) 0%, transparent 56%), repeating-radial-gradient(circle at 50% 48%, rgba(255,255,255,0.04) 0px, rgba(255,255,255,0.04) 1px, transparent 1px, transparent 34px), #000000',
  },
  {
    id: 'cobalt-aura',
    name: 'Cobalt Aura',
    subtitle: 'Deep electric glow',
    previewCss:
      'radial-gradient(circle at 28% 28%, rgba(59,130,246,0.34) 0%, transparent 56%), radial-gradient(circle at 75% 74%, rgba(37,99,235,0.22) 0%, transparent 55%), #070b14',
  },
  {
    id: 'violet-bloom',
    name: 'Violet Bloom',
    subtitle: 'Soft ultraviolet',
    previewCss:
      'radial-gradient(circle at 70% 28%, rgba(139,92,246,0.34) 0%, transparent 55%), radial-gradient(circle at 25% 76%, rgba(192,132,252,0.18) 0%, transparent 55%), #0a0712',
  },
  {
    id: 'emerald-mist',
    name: 'Emerald Mist',
    subtitle: 'Forest horizon',
    previewCss:
      'radial-gradient(circle at 30% 65%, rgba(16,185,129,0.28) 0%, transparent 58%), radial-gradient(circle at 75% 24%, rgba(52,211,153,0.16) 0%, transparent 52%), #050d0a',
  },
  {
    id: 'rose-ember',
    name: 'Rose Ember',
    subtitle: 'Crimson velvet',
    previewCss:
      'radial-gradient(circle at 68% 35%, rgba(244,63,94,0.32) 0%, transparent 56%), radial-gradient(circle at 22% 78%, rgba(251,113,133,0.16) 0%, transparent 54%), #10070a',
  },
  {
    id: 'amber-dusk',
    name: 'Amber Dusk',
    subtitle: 'Warm gold glow',
    previewCss:
      'radial-gradient(circle at 50% 34%, rgba(245,158,11,0.28) 0%, transparent 55%), radial-gradient(circle at 50% 85%, rgba(251,191,36,0.14) 0%, transparent 55%), #0e0a05',
  },
  {
    id: 'obsidian-mist',
    name: 'Obsidian Mist',
    subtitle: 'Mono dual glow',
    previewCss:
      'radial-gradient(circle at 22% 24%, rgba(255,255,255,0.16) 0%, transparent 50%), radial-gradient(circle at 78% 76%, rgba(255,255,255,0.1) 0%, transparent 55%), #09090b',
  },
];

export const LAUNCHER_MOTION_STYLES: { id: LauncherMotionStyle; label: string }[] = [
  { id: 'slide', label: 'Fluid' },
  { id: 'bounce', label: 'Bounce' },
  { id: 'zoom', label: 'Zoom' },
  { id: 'orbit', label: 'Orbit' },
  { id: 'minimal', label: 'Minimal' },
];

export const LAUNCHER_MOTION_SPEEDS: {
  id: LauncherMotionSpeed;
  shortLabel: string;
  scale: number;
}[] = [
  { id: 'slow', shortLabel: '0.5×', scale: 1.85 },
  { id: 'normal', shortLabel: '1×', scale: 1.0 },
  { id: 'fast', shortLabel: '1.5×', scale: 0.56 },
  { id: 'turbo', shortLabel: '2×', scale: 0.3 },
];

export function getLauncherAccent(id: string): LauncherAccent {
  return LAUNCHER_ACCENTS.find((a) => a.id === id) || LAUNCHER_ACCENTS[0];
}

export function getLauncherWallpaper(id: string): LauncherWallpaper {
  return LAUNCHER_WALLPAPERS.find((w) => w.id === id) || LAUNCHER_WALLPAPERS[0];
}

export function getMotionDurationScale(speed: LauncherMotionSpeed): number {
  return LAUNCHER_MOTION_SPEEDS.find((s) => s.id === speed)?.scale ?? 1.0;
}
