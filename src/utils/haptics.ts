type HapticIntensity = 'light' | 'medium' | 'success';

const HAPTIC_PATTERNS: Record<HapticIntensity, number | number[]> = {
  light: 8,
  medium: 14,
  success: [10, 35, 16],
};

export function triggerHaptic(intensity: HapticIntensity = 'light'): void {
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate(HAPTIC_PATTERNS[intensity]);
    } catch {
      // Ignore vibration errors in restricted browser contexts
    }
  }
}
