import { PickedImage } from '../types';

export type MonogramFontStyle = 'rounded' | 'serif' | 'mono';

export interface MonogramTheme {
  id: string;
  label: string;
  bg: string;
  bgEnd?: string;
  fg: string;
}

export const MONOGRAM_THEMES: MonogramTheme[] = [
  { id: 'dark', label: 'Dark', bg: '#121215', fg: '#ffffff' },
  { id: 'light', label: 'Light', bg: '#f4f4f5', fg: '#0b0b0c' },
  { id: 'cobalt', label: 'Cobalt', bg: '#172554', bgEnd: '#3b82f6', fg: '#ffffff' },
  { id: 'violet', label: 'Violet', bg: '#2e1065', bgEnd: '#8b5cf6', fg: '#ffffff' },
  { id: 'emerald', label: 'Emerald', bg: '#064e3b', bgEnd: '#10b981', fg: '#ffffff' },
  { id: 'rose', label: 'Rose', bg: '#4c0519', bgEnd: '#f43f5e', fg: '#ffffff' },
  { id: 'amber', label: 'Amber', bg: '#451a03', bgEnd: '#f59e0b', fg: '#ffffff' },
];

export function renderMonogramToPickedImage(options: {
  text: string;
  fontStyle: MonogramFontStyle;
  weight: number;
  letterSpacing: number;
  theme: MonogramTheme;
}): PickedImage {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (!ctx) {
    return { src: '', width: size, height: size };
  }

  if (options.theme.bgEnd) {
    const grad = ctx.createLinearGradient(0, 0, size, size);
    grad.addColorStop(0, options.theme.bg);
    grad.addColorStop(1, options.theme.bgEnd);
    ctx.fillStyle = grad;
  } else {
    ctx.fillStyle = options.theme.bg;
  }
  ctx.fillRect(0, 0, size, size);

  const label = (options.text.trim() || 'G').slice(0, 3);
  const fontSize = label.length === 1 ? 240 : label.length === 2 ? 185 : 140;
  const family =
    options.fontStyle === 'serif'
      ? 'Georgia, "Times New Roman", serif'
      : options.fontStyle === 'mono'
      ? 'ui-monospace, SFMono-Regular, Menlo, monospace'
      : '"SF Pro Rounded", ui-rounded, "Nunito", system-ui, sans-serif';

  ctx.fillStyle = options.theme.fg;
  ctx.font = `${options.weight} ${fontSize}px ${family}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Draw character by character if letterSpacing > 0 for clean centered kerning
  if (options.letterSpacing !== 0 && label.length > 1) {
    const chars = label.split('');
    const widths = chars.map((ch) => ctx.measureText(ch).width);
    const totalW =
      widths.reduce((a, b) => a + b, 0) + options.letterSpacing * (chars.length - 1);
    let cursorX = (size - totalW) / 2;
    chars.forEach((ch, idx) => {
      ctx.fillText(ch, cursorX + widths[idx] / 2, size / 2 + 6);
      cursorX += widths[idx] + options.letterSpacing;
    });
  } else {
    ctx.fillText(label, size / 2, size / 2 + 6);
  }

  return {
    src: canvas.toDataURL('image/png'),
    width: size,
    height: size,
  };
}
