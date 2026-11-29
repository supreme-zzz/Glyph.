import { AnimationSpeedId, AnimationStyleId } from '../types';

export interface AnimationStylePreset {
  id: AnimationStyleId;
  label: string;
  subtitle: string;
}

export interface AnimationSpeedPreset {
  id: AnimationSpeedId;
  label: string;
  shortLabel: string;
  durationScale: number;
}

export const ANIMATION_STYLES: AnimationStylePreset[] = [
  { id: 'slide', label: 'Fluid', subtitle: 'Smooth slide & sweeping drift' },
  { id: 'bounce', label: 'Bounce', subtitle: 'Springy pop & lively pulse' },
  { id: 'zoom', label: 'Zoom', subtitle: 'Depth scale & breathing aura' },
  { id: 'orbit', label: 'Orbit', subtitle: 'Arc glide & spinning backdrop' },
  { id: 'minimal', label: 'Minimal', subtitle: 'Crisp fade & still backdrop' },
];

export const ANIMATION_SPEEDS: AnimationSpeedPreset[] = [
  { id: 'slow', label: 'Slow', shortLabel: '0.5×', durationScale: 1.85 },
  { id: 'normal', label: 'Normal', shortLabel: '1×', durationScale: 1.0 },
  { id: 'fast', label: 'Fast', shortLabel: '1.5×', durationScale: 0.56 },
  { id: 'turbo', label: 'Turbo', shortLabel: '2×', durationScale: 0.3 },
];

const STYLE_KEY = 'glyph_anim_style_v1';
const SPEED_KEY = 'glyph_anim_speed_v1';

export function getAnimationStyle(id: AnimationStyleId): AnimationStylePreset {
  return ANIMATION_STYLES.find((s) => s.id === id) || ANIMATION_STYLES[0];
}

export function getAnimationSpeed(id: AnimationSpeedId): AnimationSpeedPreset {
  return ANIMATION_SPEEDS.find((s) => s.id === id) || ANIMATION_SPEEDS[1];
}

export function loadSavedAnimationStyle(): AnimationStyleId {
  try {
    const raw = localStorage.getItem(STYLE_KEY);
    if (raw && ANIMATION_STYLES.some((s) => s.id === raw)) {
      return raw as AnimationStyleId;
    }
  } catch {
    // Ignore storage errors
  }
  return 'slide';
}

export function saveAnimationStyle(id: AnimationStyleId): void {
  try {
    localStorage.setItem(STYLE_KEY, id);
  } catch {
    // Ignore storage errors
  }
}

export function loadSavedAnimationSpeed(): AnimationSpeedId {
  try {
    const raw = localStorage.getItem(SPEED_KEY);
    if (raw && ANIMATION_SPEEDS.some((s) => s.id === raw)) {
      return raw as AnimationSpeedId;
    }
  } catch {
    // Ignore storage errors
  }
  return 'normal';
}

export function saveAnimationSpeed(id: AnimationSpeedId): void {
  try {
    localStorage.setItem(SPEED_KEY, id);
  } catch {
    // Ignore storage errors
  }
}
