import { PickedImage } from '../types';

export type GlyphPackId =
  | 'apps'
  | 'minimal'
  | 'solid'
  | 'duotone'
  | 'abstract'
  | 'cute'
  | 'cats'
  | 'jolly'
  | 'cartoony'
  | 'random'
  | 'pixel';

export interface GlyphPackMeta {
  id: GlyphPackId;
  name: string;
  description: string;
}

export interface PackColorTheme {
  id: string;
  name: string;
  bg: string;
  bgEnd?: string;
  fg: string;
  secondary?: string;
  accent?: string;
}

export interface GlyphSymbol {
  id: string;
  label: string;
  pack: GlyphPackId;
  svgBody: string;
  mode: 'stroke' | 'fill' | 'duotone' | 'sticker' | 'cartoon';
  keywords?: string[];
}

export const GLYPH_PACKS: GlyphPackMeta[] = [
  { id: 'apps', name: 'Apps & Games', description: 'Jolly & cartoony icons styled after top Android apps & games' },
  { id: 'cute', name: 'Cute', description: 'Sweet pastel & kawaii buddies' },
  { id: 'jolly', name: 'Jolly', description: 'Cheerful, festive & cozy vibes' },
  { id: 'cartoony', name: 'Cartoony', description: 'Bold comic & playful doodles' },
  { id: 'cats', name: 'Cats', description: 'Playful kitties, paws & purrs' },
  { id: 'random', name: 'Random', description: 'Quirky frogs, ducks & chaos' },
  { id: 'minimal', name: 'Minimal Line', description: 'Crisp fine-line icons' },
  { id: 'solid', name: 'Solid Bold', description: 'High-contrast filled glyphs' },
  { id: 'duotone', name: 'Duotone', description: 'Layered translucent accents' },
  { id: 'abstract', name: 'Abstract Neo', description: 'Geometric & orbital marks' },
  { id: 'pixel', name: 'Retro Pixel', description: 'Crisp 8-bit arcade classics' },
];

export const PACK_COLOR_THEMES: PackColorTheme[] = [
  {
    id: 'obsidian',
    name: 'Obsidian',
    bg: '#121215',
    fg: '#ffffff',
    secondary: 'rgba(255,255,255,0.24)',
    accent: '#fb7185',
  },
  {
    id: 'chalk',
    name: 'Chalk',
    bg: '#f4f4f5',
    fg: '#111113',
    secondary: 'rgba(17,17,19,0.18)',
    accent: '#f43f5e',
  },
  {
    id: 'candy',
    name: 'Candy',
    bg: '#fdf2f8',
    bgEnd: '#fbcfe8',
    fg: '#831843',
    secondary: '#f9a8d4',
    accent: '#ec4899',
  },
  {
    id: 'matcha',
    name: 'Matcha',
    bg: '#ecfdf5',
    bgEnd: '#bbf7d0',
    fg: '#14532d',
    secondary: '#86efac',
    accent: '#fb7185',
  },
  {
    id: 'butter',
    name: 'Butter',
    bg: '#fef9c3',
    bgEnd: '#fde68a',
    fg: '#713f12',
    secondary: '#fcd34d',
    accent: '#f97316',
  },
  {
    id: 'sky',
    name: 'Sky Soda',
    bg: '#e0f2fe',
    bgEnd: '#bae6fd',
    fg: '#0c4a6e',
    secondary: '#7dd3fc',
    accent: '#f43f5e',
  },
  {
    id: 'lavender',
    name: 'Lavender',
    bg: '#f3e8ff',
    bgEnd: '#ddd6fe',
    fg: '#4c1d95',
    secondary: '#c4b5fd',
    accent: '#ec4899',
  },
  {
    id: 'cobalt',
    name: 'Cobalt',
    bg: '#0c1b36',
    bgEnd: '#172554',
    fg: '#93c5fd',
    secondary: 'rgba(96,165,250,0.34)',
    accent: '#fbbf24',
  },
  {
    id: 'emerald',
    name: 'Emerald',
    bg: '#062019',
    bgEnd: '#064e3b',
    fg: '#6ee7b7',
    secondary: 'rgba(52,211,153,0.32)',
    accent: '#fde047',
  },
  {
    id: 'violet',
    name: 'Violet',
    bg: '#1b1136',
    bgEnd: '#3b0764',
    fg: '#d8b4fe',
    secondary: 'rgba(192,132,252,0.32)',
    accent: '#f472b6',
  },
  {
    id: 'amber',
    name: 'Amber',
    bg: '#261705',
    bgEnd: '#451a03',
    fg: '#fcd34d',
    secondary: 'rgba(251,191,36,0.32)',
    accent: '#fb7185',
  },
  {
    id: 'rose',
    name: 'Rose',
    bg: '#2b0b16',
    bgEnd: '#4c0519',
    fg: '#fda4af',
    secondary: 'rgba(251,113,133,0.32)',
    accent: '#fde047',
  },
];

export const GLYPH_SYMBOLS: GlyphSymbol[] = [
  // Minimal Line (12)
  {
    id: 'min-camera',
    label: 'Camera',
    pack: 'minimal',
    mode: 'stroke',
    svgBody:
      '<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/>',
  },
  {
    id: 'min-chat',
    label: 'Chat',
    pack: 'minimal',
    mode: 'stroke',
    svgBody: '<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/>',
  },
  {
    id: 'min-phone',
    label: 'Phone',
    pack: 'minimal',
    mode: 'stroke',
    svgBody:
      '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>',
  },
  {
    id: 'min-music',
    label: 'Music',
    pack: 'minimal',
    mode: 'stroke',
    svgBody:
      '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
  },
  {
    id: 'min-compass',
    label: 'Browser',
    pack: 'minimal',
    mode: 'stroke',
    svgBody:
      '<circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/>',
  },
  {
    id: 'min-mail',
    label: 'Mail',
    pack: 'minimal',
    mode: 'stroke',
    svgBody:
      '<rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>',
  },
  {
    id: 'min-map',
    label: 'Maps',
    pack: 'minimal',
    mode: 'stroke',
    svgBody:
      '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
  },
  {
    id: 'min-clock',
    label: 'Clock',
    pack: 'minimal',
    mode: 'stroke',
    svgBody: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
  },
  {
    id: 'min-notes',
    label: 'Notes',
    pack: 'minimal',
    mode: 'stroke',
    svgBody:
      '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M10 9H8"/><path d="M16 13H8"/><path d="M16 17H8"/>',
  },
  {
    id: 'min-terminal',
    label: 'Terminal',
    pack: 'minimal',
    mode: 'stroke',
    svgBody: '<polyline points="4 17 10 11 4 5"/><line x1="12" x2="20" y1="19" y2="19"/>',
  },
  {
    id: 'min-heart',
    label: 'Health',
    pack: 'minimal',
    mode: 'stroke',
    svgBody:
      '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>',
  },
  {
    id: 'min-wallet',
    label: 'Wallet',
    pack: 'minimal',
    mode: 'stroke',
    svgBody:
      '<path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/>',
  },

  // Solid Bold (12)
  {
    id: 'sol-play',
    label: 'Play',
    pack: 'solid',
    mode: 'fill',
    svgBody: '<polygon points="6,4 20,12 6,20"/>',
  },
  {
    id: 'sol-bolt',
    label: 'Energy',
    pack: 'solid',
    mode: 'fill',
    svgBody: '<polygon points="13,2 4,14 11,14 10,22 20,10 13,10"/>',
  },
  {
    id: 'sol-star',
    label: 'Star',
    pack: 'solid',
    mode: 'fill',
    svgBody:
      '<polygon points="12,2 15.1,8.3 22,9.3 17,14.2 18.2,21 12,17.8 5.8,21 7,14.2 2,9.3 8.9,8.3"/>',
  },
  {
    id: 'sol-heart',
    label: 'Heart',
    pack: 'solid',
    mode: 'fill',
    svgBody:
      '<path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/>',
  },
  {
    id: 'sol-moon',
    label: 'Night',
    pack: 'solid',
    mode: 'fill',
    svgBody: '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>',
  },
  {
    id: 'sol-send',
    label: 'Send',
    pack: 'solid',
    mode: 'fill',
    svgBody: '<path d="M2 21l21-9L2 3v7l15 2-15 2v7z"/>',
  },
  {
    id: 'sol-bookmark',
    label: 'Saved',
    pack: 'solid',
    mode: 'fill',
    svgBody: '<path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/>',
  },
  {
    id: 'sol-chat',
    label: 'Bubble',
    pack: 'solid',
    mode: 'fill',
    svgBody:
      '<path d="M20 2H4a2 2 0 0 0-2 2v18l4-4h14a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2z"/>',
  },
  {
    id: 'sol-folder',
    label: 'Folder',
    pack: 'solid',
    mode: 'fill',
    svgBody:
      '<path d="M10 4H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-8l-2-2z"/>',
  },
  {
    id: 'sol-cloud',
    label: 'Cloud',
    pack: 'solid',
    mode: 'fill',
    svgBody: '<path d="M18 10h-1.26A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z"/>',
  },
  {
    id: 'sol-diamond',
    label: 'Prism',
    pack: 'solid',
    mode: 'fill',
    svgBody: '<polygon points="12,2 22,12 12,22 2,12"/>',
  },
  {
    id: 'sol-shield',
    label: 'Shield',
    pack: 'solid',
    mode: 'fill',
    svgBody: '<path d="M12 2L4 5v6.09c0 5.05 3.41 9.76 8 10.91 4.59-1.15 8-5.86 8-10.91V5l-8-3z"/>',
  },

  // Duotone (12)
  {
    id: 'duo-orbit',
    label: 'Orbit',
    pack: 'duotone',
    mode: 'duotone',
    svgBody:
      '<circle cx="12" cy="12" r="9" fill="SECONDARY"/><circle cx="12" cy="12" r="4" fill="PRIMARY"/>',
  },
  {
    id: 'duo-layers',
    label: 'Stack',
    pack: 'duotone',
    mode: 'duotone',
    svgBody:
      '<rect x="4" y="8" width="16" height="12" rx="3" fill="SECONDARY"/><rect x="6" y="4" width="12" height="10" rx="3" fill="PRIMARY"/>',
  },
  {
    id: 'duo-camera',
    label: 'Lens',
    pack: 'duotone',
    mode: 'duotone',
    svgBody:
      '<rect x="3" y="5" width="18" height="14" rx="4" fill="SECONDARY"/><circle cx="12" cy="12" r="4" fill="PRIMARY"/>',
  },
  {
    id: 'duo-wave',
    label: 'Sound',
    pack: 'duotone',
    mode: 'duotone',
    svgBody:
      '<rect x="3" y="7" width="3.5" height="10" rx="1.75" fill="SECONDARY"/><rect x="10.25" y="3" width="3.5" height="18" rx="1.75" fill="PRIMARY"/><rect x="17.5" y="7" width="3.5" height="10" rx="1.75" fill="SECONDARY"/>',
  },
  {
    id: 'duo-grid',
    label: 'Bento',
    pack: 'duotone',
    mode: 'duotone',
    svgBody:
      '<rect x="3" y="3" width="8" height="8" rx="2.5" fill="PRIMARY"/><rect x="13" y="3" width="8" height="8" rx="2.5" fill="SECONDARY"/><rect x="3" y="13" width="8" height="8" rx="2.5" fill="SECONDARY"/><rect x="13" y="13" width="8" height="8" rx="2.5" fill="PRIMARY"/>',
  },
  {
    id: 'duo-pill',
    label: 'Capsules',
    pack: 'duotone',
    mode: 'duotone',
    svgBody:
      '<rect x="3" y="5" width="18" height="6" rx="3" fill="PRIMARY"/><rect x="3" y="13" width="12" height="6" rx="3" fill="SECONDARY"/>',
  },
  {
    id: 'duo-compass',
    label: 'Radar',
    pack: 'duotone',
    mode: 'duotone',
    svgBody:
      '<circle cx="12" cy="12" r="9" fill="SECONDARY"/><polygon points="15.5,8.5 13,13 8.5,15.5 11,11" fill="PRIMARY"/>',
  },
  {
    id: 'duo-mail',
    label: 'Inbox',
    pack: 'duotone',
    mode: 'duotone',
    svgBody:
      '<rect x="2" y="5" width="20" height="14" rx="3" fill="SECONDARY"/><path d="M4 7l8 6 8-6" stroke="PRIMARY" stroke-width="2.2" stroke-linecap="round" fill="none"/>',
  },
  {
    id: 'duo-calendar',
    label: 'Date',
    pack: 'duotone',
    mode: 'duotone',
    svgBody:
      '<rect x="3" y="4" width="18" height="16" rx="3.5" fill="SECONDARY"/><rect x="3" y="4" width="18" height="5.5" rx="2.5" fill="PRIMARY"/>',
  },
  {
    id: 'duo-play',
    label: 'Media',
    pack: 'duotone',
    mode: 'duotone',
    svgBody:
      '<circle cx="12" cy="12" r="9.5" fill="SECONDARY"/><polygon points="10,8 17,12 10,16" fill="PRIMARY"/>',
  },
  {
    id: 'duo-spark',
    label: 'AI',
    pack: 'duotone',
    mode: 'duotone',
    svgBody:
      '<circle cx="16.5" cy="7.5" r="3" fill="SECONDARY"/><path d="M11 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z" fill="PRIMARY"/>',
  },
  {
    id: 'duo-lock',
    label: 'Vault',
    pack: 'duotone',
    mode: 'duotone',
    svgBody:
      '<path d="M8 10V7a4 4 0 0 1 8 0v3" stroke="PRIMARY" stroke-width="2.2" fill="none"/><rect x="4" y="10" width="16" height="11" rx="3" fill="SECONDARY"/>',
  },

  // Abstract Neo (12)
  {
    id: 'abs-rings',
    label: 'Ripple',
    pack: 'abstract',
    mode: 'stroke',
    svgBody:
      '<circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="6.5"/><circle cx="12" cy="12" r="10"/>',
  },
  {
    id: 'abs-infinity',
    label: 'Loop',
    pack: 'abstract',
    mode: 'stroke',
    svgBody:
      '<path d="M18.178 8c5.096 0 5.096 8 0 8-5.095 0-7.133-8-12.739-8-4.585 0-4.585 8 0 8 5.606 0 7.644-8 12.74-8z"/>',
  },
  {
    id: 'abs-prism',
    label: 'Cube',
    pack: 'abstract',
    mode: 'stroke',
    svgBody:
      '<path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/>',
  },
  {
    id: 'abs-waves',
    label: 'Flow',
    pack: 'abstract',
    mode: 'stroke',
    svgBody:
      '<path d="M2 8c2-2 4-2 6 0s4 2 6 0 4-2 6 0"/><path d="M2 13c2-2 4-2 6 0s4 2 6 0 4-2 6 0"/><path d="M2 18c2-2 4-2 6 0s4 2 6 0 4-2 6 0"/>',
  },
  {
    id: 'abs-crosshair',
    label: 'Focus',
    pack: 'abstract',
    mode: 'stroke',
    svgBody:
      '<circle cx="12" cy="12" r="8"/><line x1="12" y1="2" x2="12" y2="6"/><line x1="12" y1="18" x2="12" y2="22"/><line x1="2" y1="12" x2="6" y2="12"/><line x1="18" y1="12" x2="22" y2="12"/>',
  },
  {
    id: 'abs-hex',
    label: 'Hex',
    pack: 'abstract',
    mode: 'stroke',
    svgBody:
      '<polygon points="12 2 21 7 21 17 12 22 3 17 3 7"/><circle cx="12" cy="12" r="3"/>',
  },
  {
    id: 'abs-orbit',
    label: 'Atom',
    pack: 'abstract',
    mode: 'stroke',
    svgBody:
      '<ellipse cx="12" cy="12" rx="10" ry="4.5" transform="rotate(45 12 12)"/><ellipse cx="12" cy="12" rx="10" ry="4.5" transform="rotate(-45 12 12)"/><circle cx="12" cy="12" r="1.5"/>',
  },
  {
    id: 'abs-matrix',
    label: 'Matrix',
    pack: 'abstract',
    mode: 'fill',
    svgBody:
      '<circle cx="6" cy="6" r="2"/><circle cx="12" cy="6" r="2"/><circle cx="18" cy="6" r="2"/><circle cx="6" cy="12" r="2"/><circle cx="12" cy="12" r="2.6"/><circle cx="18" cy="12" r="2"/><circle cx="6" cy="18" r="2"/><circle cx="12" cy="18" r="2"/><circle cx="18" cy="18" r="2"/>',
  },
  {
    id: 'abs-spiral',
    label: 'Pulse',
    pack: 'abstract',
    mode: 'stroke',
    svgBody: '<polyline points="22 12 18 12 15 20 9 4 6 12 2 12"/>',
  },
  {
    id: 'abs-eclipse',
    label: 'Crescent',
    pack: 'abstract',
    mode: 'duotone',
    svgBody:
      '<circle cx="12" cy="12" r="9" fill="SECONDARY"/><circle cx="14.5" cy="10.5" r="7" fill="PRIMARY"/>',
  },
  {
    id: 'abs-arch',
    label: 'Portal',
    pack: 'abstract',
    mode: 'stroke',
    svgBody:
      '<path d="M5 20V11a7 7 0 0 1 14 0v9"/><path d="M9 20v-7a3 3 0 0 1 6 0v7"/>',
  },
  {
    id: 'abs-knot',
    label: 'Link',
    pack: 'abstract',
    mode: 'stroke',
    svgBody:
      '<rect x="3" y="8" width="11" height="8" rx="4"/><rect x="10" y="8" width="11" height="8" rx="4"/>',
  },

  // Cute & Kawaii (12)
  {
    id: 'cute-blush',
    label: 'Blush',
    pack: 'cute',
    mode: 'sticker',
    svgBody:
      '<circle cx="12" cy="12" r="9" fill="SECONDARY" stroke="PRIMARY" stroke-width="1.8"/><circle cx="8.8" cy="11" r="1.15" fill="PRIMARY"/><circle cx="15.2" cy="11" r="1.15" fill="PRIMARY"/><circle cx="7.4" cy="13.3" r="1.25" fill="ACCENT" opacity="0.85"/><circle cx="16.6" cy="13.3" r="1.25" fill="ACCENT" opacity="0.85"/><path d="M9.8 14.3c1 1.1 3.4 1.1 4.4 0" fill="none" stroke="PRIMARY" stroke-width="1.6" stroke-linecap="round"/>',
  },
  {
    id: 'cute-boba',
    label: 'Boba',
    pack: 'cute',
    mode: 'sticker',
    svgBody:
      '<path d="M13 3l1.6 4.5" stroke="PRIMARY" stroke-width="2" stroke-linecap="round"/><rect x="6" y="7.5" width="12" height="2.4" rx="1.2" fill="ACCENT" stroke="PRIMARY" stroke-width="1.5"/><path d="M7.2 10h9.6l-1.1 10.2a1.4 1.4 0 0 1-1.4 1.3H9.7a1.4 1.4 0 0 1-1.4-1.3Z" fill="SECONDARY" stroke="PRIMARY" stroke-width="1.7"/><circle cx="10" cy="18.2" r="1.05" fill="PRIMARY"/><circle cx="13.8" cy="18.2" r="1.05" fill="PRIMARY"/><circle cx="11.9" cy="16.1" r="1.05" fill="PRIMARY"/><path d="M10.4 12.6c.8.8 2.4.8 3.2 0" fill="none" stroke="PRIMARY" stroke-width="1.4" stroke-linecap="round"/>',
  },
  {
    id: 'cute-bunny',
    label: 'Bunny',
    pack: 'cute',
    mode: 'sticker',
    svgBody:
      '<ellipse cx="9" cy="6.4" rx="2" ry="4.4" fill="SECONDARY" stroke="PRIMARY" stroke-width="1.7"/><ellipse cx="15" cy="6.4" rx="2" ry="4.4" fill="SECONDARY" stroke="PRIMARY" stroke-width="1.7"/><ellipse cx="12" cy="14.8" rx="6.8" ry="5.6" fill="SECONDARY" stroke="PRIMARY" stroke-width="1.7"/><circle cx="9.6" cy="14.2" r="1" fill="PRIMARY"/><circle cx="14.4" cy="14.2" r="1" fill="PRIMARY"/><ellipse cx="12" cy="16" rx="1" ry="0.7" fill="ACCENT"/>',
  },
  {
    id: 'cute-berry',
    label: 'Berry',
    pack: 'cute',
    mode: 'sticker',
    svgBody:
      '<path d="M12 6.5c4.6 0 7 2.7 6 7-.9 4-3.7 7-6 7s-5.1-3-6-7c-1-4.3 1.4-7 6-7Z" fill="ACCENT" stroke="PRIMARY" stroke-width="1.7"/><path d="M8.5 6.8c1.2-2.2 5.8-2.2 7 0l-3.5 1.8Z" fill="SECONDARY" stroke="PRIMARY" stroke-width="1.5" stroke-linejoin="round"/><circle cx="10" cy="11.8" r="0.8" fill="PRIMARY"/><circle cx="14" cy="11.8" r="0.8" fill="PRIMARY"/><circle cx="12" cy="15.2" r="0.8" fill="PRIMARY"/>',
  },
  {
    id: 'cute-cloud',
    label: 'Puff',
    pack: 'cute',
    mode: 'sticker',
    svgBody:
      '<path d="M6.8 18.2h10.8a3.8 3.8 0 0 0 .5-7.55 5.2 5.2 0 0 0-10.1-1.35A4.1 4.1 0 0 0 6.8 18.2Z" fill="SECONDARY" stroke="PRIMARY" stroke-width="1.7" stroke-linejoin="round"/><circle cx="10" cy="13.4" r="0.95" fill="PRIMARY"/><circle cx="14.2" cy="13.4" r="0.95" fill="PRIMARY"/><path d="M11.2 15.1c.5.55 1.3.55 1.8 0" fill="none" stroke="PRIMARY" stroke-width="1.4" stroke-linecap="round"/><circle cx="8.6" cy="14.6" r="0.9" fill="ACCENT" opacity="0.8"/><circle cx="15.6" cy="14.6" r="0.9" fill="ACCENT" opacity="0.8"/>',
  },
  {
    id: 'cute-heart',
    label: 'Love',
    pack: 'cute',
    mode: 'sticker',
    svgBody:
      '<path d="M12 20.5s-7.5-4.8-8.5-9.8A4.7 4.7 0 0 1 12 7.2a4.7 4.7 0 0 1 8.5 3.5c-1 5-8.5 9.8-8.5 9.8Z" fill="ACCENT" stroke="PRIMARY" stroke-width="1.7" stroke-linejoin="round"/><circle cx="9.6" cy="11.4" r="0.9" fill="PRIMARY"/><circle cx="14.4" cy="11.4" r="0.9" fill="PRIMARY"/><path d="M11 13.6c.6.6 1.4.6 2 0" fill="none" stroke="PRIMARY" stroke-width="1.4" stroke-linecap="round"/>',
  },
  {
    id: 'cute-bow',
    label: 'Ribbon',
    pack: 'cute',
    mode: 'sticker',
    svgBody:
      '<path d="M11 11.5L4.5 7.5a2.5 2.5 0 0 0-1 4.5l6.5 1.5ZM13 11.5l6.5-4a2.5 2.5 0 0 1 1 4.5L14 13.5Z" fill="ACCENT" stroke="PRIMARY" stroke-width="1.6" stroke-linejoin="round"/><path d="M10.4 13.6L7.5 19M13.6 13.6L16.5 19" stroke="PRIMARY" stroke-width="1.8" stroke-linecap="round"/><circle cx="12" cy="12" r="2.2" fill="SECONDARY" stroke="PRIMARY" stroke-width="1.6"/>',
  },
  {
    id: 'cute-wand',
    label: 'Sparkle',
    pack: 'cute',
    mode: 'sticker',
    svgBody:
      '<line x1="5" y1="19" x2="12.2" y2="11.8" stroke="PRIMARY" stroke-width="2.1" stroke-linecap="round"/><polygon points="15,4 16.6,8 20.8,8.3 17.5,11 18.6,15.1 15,12.8 11.4,15.1 12.5,11 9.2,8.3 13.4,8" fill="ACCENT" stroke="PRIMARY" stroke-width="1.5" stroke-linejoin="round"/><circle cx="6.5" cy="7.5" r="1.1" fill="SECONDARY"/>',
  },
  {
    id: 'cute-sprout',
    label: 'Sprout',
    pack: 'cute',
    mode: 'sticker',
    svgBody:
      '<path d="M12 20v-9" stroke="PRIMARY" stroke-width="2" stroke-linecap="round"/><path d="M12 11c0-4 3.5-6.5 7.5-6 0 4-3 6.5-7.5 6Z" fill="SECONDARY" stroke="PRIMARY" stroke-width="1.6" stroke-linejoin="round"/><path d="M12 13c0-3.5-3.2-5.6-7-5.2 0 3.6 2.8 5.6 7 5.2Z" fill="ACCENT" stroke="PRIMARY" stroke-width="1.6" stroke-linejoin="round"/><path d="M7.5 20h9" stroke="PRIMARY" stroke-width="1.8" stroke-linecap="round"/>',
  },
  {
    id: 'cute-moon',
    label: 'Dreamy',
    pack: 'cute',
    mode: 'sticker',
    svgBody:
      '<path d="M19.5 14.2A7.8 7.8 0 0 1 9.8 4.5a7.8 7.8 0 1 0 9.7 9.7Z" fill="SECONDARY" stroke="PRIMARY" stroke-width="1.7" stroke-linejoin="round"/><path d="M16 6l.8 1.8L18.6 8.5l-1.8.7L16 11l-.8-1.8-1.8-.7 1.8-.7Z" fill="ACCENT"/>',
  },
  {
    id: 'cute-cupcake',
    label: 'Muffin',
    pack: 'cute',
    mode: 'sticker',
    svgBody:
      '<path d="M6.5 13h11l-1.3 7H7.8Z" fill="SECONDARY" stroke="PRIMARY" stroke-width="1.7" stroke-linejoin="round"/><path d="M5.5 13a3 3 0 0 1 2.2-5.1 4.2 4.2 0 0 1 8.6 0A3 3 0 0 1 18.5 13Z" fill="ACCENT" stroke="PRIMARY" stroke-width="1.7" stroke-linejoin="round"/><circle cx="12" cy="4.2" r="1.4" fill="PRIMARY"/>',
  },
  {
    id: 'cute-bear',
    label: 'Bear Cub',
    pack: 'cute',
    mode: 'sticker',
    svgBody:
      '<circle cx="7" cy="7.5" r="2.6" fill="SECONDARY" stroke="PRIMARY" stroke-width="1.7"/><circle cx="17" cy="7.5" r="2.6" fill="SECONDARY" stroke="PRIMARY" stroke-width="1.7"/><circle cx="12" cy="13.4" r="6.8" fill="SECONDARY" stroke="PRIMARY" stroke-width="1.7"/><ellipse cx="12" cy="15.2" rx="2.5" ry="1.9" fill="ACCENT" opacity="0.75"/><circle cx="9.6" cy="12.2" r="1" fill="PRIMARY"/><circle cx="14.4" cy="12.2" r="1" fill="PRIMARY"/><circle cx="12" cy="14.7" r="0.9" fill="PRIMARY"/>',
  },

  // Cats (12)
  {
    id: 'cat-face',
    label: 'Kitty',
    pack: 'cats',
    mode: 'sticker',
    svgBody:
      '<path d="M5 10.5L6.2 4.2l4.1 3a8.2 8.2 0 0 1 3.4 0l4.1-3L19 10.5a6.8 6.8 0 0 1-7 9.5 6.8 6.8 0 0 1-7-9.5Z" fill="SECONDARY" stroke="PRIMARY" stroke-width="1.7" stroke-linejoin="round"/><circle cx="9.4" cy="12.2" r="1.05" fill="PRIMARY"/><circle cx="14.6" cy="12.2" r="1.05" fill="PRIMARY"/><polygon points="11.2,14 12.8,14 12,15" fill="ACCENT"/><path d="M10.5 16c.8.7 2.2.7 3 0" fill="none" stroke="PRIMARY" stroke-width="1.35" stroke-linecap="round"/>',
  },
  {
    id: 'cat-loaf',
    label: 'Cat Loaf',
    pack: 'cats',
    mode: 'sticker',
    svgBody:
      '<path d="M5 12c0-3 1.4-4.8 2-6l2.4 2.2h5.2L17 6c.6 1.2 2 3 2 6v3.5a3.5 3.5 0 0 1-3.5 3.5h-7A3.5 3.5 0 0 1 5 15.5Z" fill="SECONDARY" stroke="PRIMARY" stroke-width="1.7" stroke-linejoin="round"/><circle cx="9.6" cy="12.2" r="0.95" fill="PRIMARY"/><circle cx="14.4" cy="12.2" r="0.95" fill="PRIMARY"/><path d="M11.1 14.3c.5.5 1.3.5 1.8 0" fill="none" stroke="PRIMARY" stroke-width="1.4" stroke-linecap="round"/><path d="M3.5 13h2.2M18.3 13h2.2" stroke="PRIMARY" stroke-width="1.4" stroke-linecap="round"/>',
  },
  {
    id: 'cat-peek',
    label: 'Peeking',
    pack: 'cats',
    mode: 'sticker',
    svgBody:
      '<path d="M4.5 19c0-4.2 1.8-7.4 2.4-11l3.3 2.7h3.6l3.3-2.7c.6 3.6 2.4 6.8 2.4 11Z" fill="SECONDARY" stroke="PRIMARY" stroke-width="1.7" stroke-linejoin="round"/><circle cx="9.5" cy="14" r="1.05" fill="PRIMARY"/><circle cx="14.5" cy="14" r="1.05" fill="PRIMARY"/><ellipse cx="7.4" cy="18.6" rx="1.7" ry="1.2" fill="ACCENT" stroke="PRIMARY" stroke-width="1.3"/><ellipse cx="16.6" cy="18.6" rx="1.7" ry="1.2" fill="ACCENT" stroke="PRIMARY" stroke-width="1.3"/>',
  },
  {
    id: 'cat-paw',
    label: 'Toe Beans',
    pack: 'cats',
    mode: 'sticker',
    svgBody:
      '<ellipse cx="6.2" cy="9.5" rx="1.8" ry="2.4" transform="rotate(-18 6.2 9.5)" fill="ACCENT" stroke="PRIMARY" stroke-width="1.5"/><ellipse cx="10" cy="6.6" rx="1.7" ry="2.4" fill="ACCENT" stroke="PRIMARY" stroke-width="1.5"/><ellipse cx="14" cy="6.6" rx="1.7" ry="2.4" fill="ACCENT" stroke="PRIMARY" stroke-width="1.5"/><ellipse cx="17.8" cy="9.5" rx="1.8" ry="2.4" transform="rotate(18 17.8 9.5)" fill="ACCENT" stroke="PRIMARY" stroke-width="1.5"/><path d="M7.2 15.2c0-2.4 2.1-4.1 4.8-4.1s4.8 1.7 4.8 4.1c0 2.1-1.9 3.6-4.8 3.6s-4.8-1.5-4.8-3.6Z" fill="SECONDARY" stroke="PRIMARY" stroke-width="1.7"/>',
  },
  {
    id: 'cat-sleepy',
    label: 'Nap Cat',
    pack: 'cats',
    mode: 'sticker',
    svgBody:
      '<path d="M5 11.2L6.4 5l3.9 2.6a7.5 7.5 0 0 1 3.4 0L17.6 5 19 11.2a6.8 6.8 0 0 1-7 8.8 6.8 6.8 0 0 1-7-8.8Z" fill="SECONDARY" stroke="PRIMARY" stroke-width="1.7" stroke-linejoin="round"/><path d="M8.3 12.6c.7.7 1.7.7 2.4 0M13.3 12.6c.7.7 1.7.7 2.4 0" fill="none" stroke="PRIMARY" stroke-width="1.6" stroke-linecap="round"/><path d="M17.5 5.2h2.6l-2.2 2.4h2.5" fill="none" stroke="ACCENT" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>',
  },
  {
    id: 'cat-grumpy',
    label: 'Grumpy',
    pack: 'cats',
    mode: 'sticker',
    svgBody:
      '<path d="M5 10.5L6.2 4.5l4.1 2.8a8 8 0 0 1 3.4 0l4.1-2.8L19 10.5a6.8 6.8 0 0 1-7 9.5 6.8 6.8 0 0 1-7-9.5Z" fill="SECONDARY" stroke="PRIMARY" stroke-width="1.7" stroke-linejoin="round"/><path d="M8 10.6l2.6 1.1M16 10.6l-2.6 1.1" stroke="PRIMARY" stroke-width="1.6" stroke-linecap="round"/><circle cx="9.4" cy="12.7" r="0.95" fill="PRIMARY"/><circle cx="14.6" cy="12.7" r="0.95" fill="PRIMARY"/><path d="M9.8 16.5c1.1-.9 3.3-.9 4.4 0" fill="none" stroke="PRIMARY" stroke-width="1.5" stroke-linecap="round"/>',
  },
  {
    id: 'cat-fish',
    label: 'Fishy',
    pack: 'cats',
    mode: 'sticker',
    svgBody:
      '<path d="M16 12c-2.6-3.4-6.4-4-9.8-2.2L3.5 7.5v9l2.7-2.3C9.6 16 13.4 15.4 16 12Z" fill="SECONDARY" stroke="PRIMARY" stroke-width="1.7" stroke-linejoin="round"/><path d="M16 12l4.5-3.2v6.4Z" fill="ACCENT" stroke="PRIMARY" stroke-width="1.6" stroke-linejoin="round"/><circle cx="9" cy="11.4" r="0.95" fill="PRIMARY"/>',
  },
  {
    id: 'cat-yarn',
    label: 'Yarn Ball',
    pack: 'cats',
    mode: 'sticker',
    svgBody:
      '<circle cx="11.5" cy="11.5" r="7.2" fill="ACCENT" stroke="PRIMARY" stroke-width="1.7"/><path d="M6.5 8.5c3.5 1.2 6.8.2 9.5-2.1M5.3 13c4-1 7.8-.2 11.4 2.4M8 17.5c2.2-3 2.5-6.6 1.2-10.5M14.5 18.6c2.5 1.8 5.2 1.2 6.2-1.1" fill="none" stroke="PRIMARY" stroke-width="1.5" stroke-linecap="round"/>',
  },
  {
    id: 'cat-bell',
    label: 'Meow Bell',
    pack: 'cats',
    mode: 'sticker',
    svgBody:
      '<circle cx="12" cy="12.5" r="7" fill="ACCENT" stroke="PRIMARY" stroke-width="1.7"/><circle cx="12" cy="5" r="1.6" fill="SECONDARY" stroke="PRIMARY" stroke-width="1.5"/><path d="M7.5 13.5h9" stroke="PRIMARY" stroke-width="1.6" stroke-linecap="round"/><circle cx="12" cy="15.4" r="1.35" fill="PRIMARY"/>',
  },
  {
    id: 'cat-crown',
    label: 'King Cat',
    pack: 'cats',
    mode: 'sticker',
    svgBody:
      '<polygon points="7.5,7.2 9,3.8 12,6 15,3.8 16.5,7.2" fill="ACCENT" stroke="PRIMARY" stroke-width="1.4" stroke-linejoin="round"/><path d="M5.5 11.5L6.8 6.8l3.5 2.2h3.4l3.5-2.2 1.3 4.7a6.6 6.6 0 0 1-6.5 8.5 6.6 6.6 0 0 1-6.5-8.5Z" fill="SECONDARY" stroke="PRIMARY" stroke-width="1.7" stroke-linejoin="round"/><circle cx="9.6" cy="12.8" r="0.95" fill="PRIMARY"/><circle cx="14.4" cy="12.8" r="0.95" fill="PRIMARY"/><path d="M10.8 15.2c.7.6 1.7.6 2.4 0" fill="none" stroke="PRIMARY" stroke-width="1.4" stroke-linecap="round"/>',
  },
  {
    id: 'cat-twins',
    label: 'Twins',
    pack: 'cats',
    mode: 'sticker',
    svgBody:
      '<path d="M3.5 13.2L4.4 8.5l2.8 1.9h2.2l2.8-1.9.9 4.7a4.8 4.8 0 0 1-4.8 5.6 4.8 4.8 0 0 1-4.8-5.6Z" fill="SECONDARY" stroke="PRIMARY" stroke-width="1.5" stroke-linejoin="round"/><path d="M11 11.8l.9-4.7 2.8 1.9h2.2l2.8-1.9.9 4.7a4.8 4.8 0 0 1-4.8 5.6 4.8 4.8 0 0 1-4.8-5.6Z" fill="ACCENT" stroke="PRIMARY" stroke-width="1.5" stroke-linejoin="round"/><circle cx="7.1" cy="13.5" r="0.8" fill="PRIMARY"/><circle cx="9.7" cy="13.5" r="0.8" fill="PRIMARY"/><circle cx="14.5" cy="12.1" r="0.8" fill="PRIMARY"/><circle cx="17.1" cy="12.1" r="0.8" fill="PRIMARY"/>',
  },
  {
    id: 'cat-wizard',
    label: 'Wiz Cat',
    pack: 'cats',
    mode: 'sticker',
    svgBody:
      '<polygon points="12,3 8.2,9.2 15.8,9.2" fill="ACCENT" stroke="PRIMARY" stroke-width="1.5" stroke-linejoin="round"/><path d="M6.2 9.4h11.6" stroke="PRIMARY" stroke-width="1.7" stroke-linecap="round"/><path d="M6 12.6a6 6 0 0 0 12 0V10H6Z" fill="SECONDARY" stroke="PRIMARY" stroke-width="1.7" stroke-linejoin="round"/><circle cx="9.8" cy="13" r="0.95" fill="PRIMARY"/><circle cx="14.2" cy="13" r="0.95" fill="PRIMARY"/><path d="M11 15.4c.6.6 1.4.6 2 0" fill="none" stroke="PRIMARY" stroke-width="1.4" stroke-linecap="round"/>',
  },

  // Jolly & Cozy (12)
  {
    id: 'jol-sun',
    label: 'Happy Sun',
    pack: 'jolly',
    mode: 'sticker',
    svgBody:
      '<circle cx="12" cy="12" r="5.5" fill="ACCENT" stroke="PRIMARY" stroke-width="1.7"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M18.7 5.3l-1.4 1.4M6.7 17.3l-1.4 1.4" stroke="PRIMARY" stroke-width="1.8" stroke-linecap="round"/><circle cx="10.2" cy="11.3" r="0.8" fill="PRIMARY"/><circle cx="13.8" cy="11.3" r="0.8" fill="PRIMARY"/><path d="M10.4 13.4c.8.8 2.4.8 3.2 0" fill="none" stroke="PRIMARY" stroke-width="1.35" stroke-linecap="round"/>',
  },
  {
    id: 'jol-popper',
    label: 'Party',
    pack: 'jolly',
    mode: 'sticker',
    svgBody:
      '<polygon points="4,20 9,9 15,15" fill="ACCENT" stroke="PRIMARY" stroke-width="1.7" stroke-linejoin="round"/><path d="M13 6c1-1.5 2.5-2 4-1.5M17 11c1.8-.3 3 .5 3.5 2M11 4.5l-.6-1.8" stroke="PRIMARY" stroke-width="1.7" stroke-linecap="round"/><circle cx="18.5" cy="6.2" r="1.2" fill="SECONDARY"/>',
  },
  {
    id: 'jol-rainbow',
    label: 'Rainbow',
    pack: 'jolly',
    mode: 'sticker',
    svgBody:
      '<path d="M4 17a8 8 0 0 1 16 0" fill="none" stroke="ACCENT" stroke-width="2.4" stroke-linecap="round"/><path d="M7.2 17a4.8 4.8 0 0 1 9.6 0" fill="none" stroke="PRIMARY" stroke-width="2.1" stroke-linecap="round"/><path d="M10.2 17a1.8 1.8 0 0 1 3.6 0" fill="none" stroke="SECONDARY" stroke-width="2" stroke-linecap="round"/>',
  },
  {
    id: 'jol-gift',
    label: 'Gift',
    pack: 'jolly',
    mode: 'sticker',
    svgBody:
      '<rect x="4" y="8" width="16" height="3.5" rx="1" fill="ACCENT" stroke="PRIMARY" stroke-width="1.6"/><rect x="5" y="11.5" width="14" height="8.5" rx="1.5" fill="SECONDARY" stroke="PRIMARY" stroke-width="1.6"/><line x1="12" y1="8" x2="12" y2="20" stroke="PRIMARY" stroke-width="1.8"/><path d="M12 8c-1.8-3-4.6-2.6-4.4-.5C7.8 8 10 8 12 8ZM12 8c1.8-3 4.6-2.6 4.4-.5C16.2 8 14 8 12 8Z" fill="ACCENT" stroke="PRIMARY" stroke-width="1.4"/>',
  },
  {
    id: 'jol-cocoa',
    label: 'Cocoa',
    pack: 'jolly',
    mode: 'sticker',
    svgBody:
      '<path d="M5 10h11v6.2A4.8 4.8 0 0 1 11.2 21H9.8A4.8 4.8 0 0 1 5 16.2Z" fill="SECONDARY" stroke="PRIMARY" stroke-width="1.7" stroke-linejoin="round"/><path d="M16 11.5h1.8a2.2 2.2 0 0 1 0 4.4H16" fill="none" stroke="PRIMARY" stroke-width="1.7"/><path d="M8.2 6.8c0-1.2 1.2-1.8 1.2-3M12 6.8c0-1.2 1.2-1.8 1.2-3" fill="none" stroke="ACCENT" stroke-width="1.6" stroke-linecap="round"/>',
  },
  {
    id: 'jol-melody',
    label: 'Tunes',
    pack: 'jolly',
    mode: 'sticker',
    svgBody:
      '<path d="M10 17V6l9-2v11" fill="none" stroke="PRIMARY" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="7.5" cy="17.5" r="2.7" fill="ACCENT" stroke="PRIMARY" stroke-width="1.6"/><circle cx="16.5" cy="15.5" r="2.7" fill="SECONDARY" stroke="PRIMARY" stroke-width="1.6"/>',
  },
  {
    id: 'jol-balloon',
    label: 'Balloon',
    pack: 'jolly',
    mode: 'sticker',
    svgBody:
      '<ellipse cx="12" cy="9.4" rx="5.8" ry="6.8" fill="ACCENT" stroke="PRIMARY" stroke-width="1.7"/><polygon points="10.8,16.2 13.2,16.2 12,17.8" fill="SECONDARY" stroke="PRIMARY" stroke-width="1.2"/><path d="M12 17.8c1 1.4-1.2 2.5 0 4" fill="none" stroke="PRIMARY" stroke-width="1.5" stroke-linecap="round"/><path d="M9.5 6.4a2.4 3.4 0 0 1 2.2-1.6" fill="none" stroke="SECONDARY" stroke-width="1.5" stroke-linecap="round"/>',
  },
  {
    id: 'jol-campfire',
    label: 'Campfire',
    pack: 'jolly',
    mode: 'sticker',
    svgBody:
      '<path d="M12 3.5c2.2 2.6 5.2 4.9 5.2 8.5a5.2 5.2 0 1 1-10.4 0c0-2.1 1-3.8 2.2-5.2.3 1.4 1.2 2.1 2 2.1.2-1.8.4-3.7 1-5.4Z" fill="ACCENT" stroke="PRIMARY" stroke-width="1.6" stroke-linejoin="round"/><path d="M6 19.5l12-2.2M6 17.3l12 2.2" stroke="PRIMARY" stroke-width="1.9" stroke-linecap="round"/>',
  },
  {
    id: 'jol-clover',
    label: 'Lucky',
    pack: 'jolly',
    mode: 'sticker',
    svgBody:
      '<circle cx="12" cy="7.4" r="3" fill="SECONDARY" stroke="PRIMARY" stroke-width="1.5"/><circle cx="7.4" cy="12" r="3" fill="SECONDARY" stroke="PRIMARY" stroke-width="1.5"/><circle cx="16.6" cy="12" r="3" fill="SECONDARY" stroke="PRIMARY" stroke-width="1.5"/><circle cx="12" cy="12" r="2.2" fill="ACCENT"/><path d="M12 14.5c0 2.5.8 4.4 2.5 6" fill="none" stroke="PRIMARY" stroke-width="1.8" stroke-linecap="round"/>',
  },
  {
    id: 'jol-trophy',
    label: 'Winner',
    pack: 'jolly',
    mode: 'sticker',
    svgBody:
      '<path d="M7.5 5h9v5.2a4.5 4.5 0 0 1-9 0Z" fill="ACCENT" stroke="PRIMARY" stroke-width="1.7" stroke-linejoin="round"/><path d="M7.5 6.8H5a1.8 1.8 0 0 0 0 3.6h2.5M16.5 6.8H19a1.8 1.8 0 0 1 0 3.6h-2.5" fill="none" stroke="PRIMARY" stroke-width="1.5"/><path d="M12 14.8v3.5M8.8 19.5h6.4" stroke="PRIMARY" stroke-width="1.8" stroke-linecap="round"/>',
  },
  {
    id: 'jol-bell',
    label: 'Jingle',
    pack: 'jolly',
    mode: 'sticker',
    svgBody:
      '<path d="M12 4.2a5.5 5.5 0 0 0-5.5 5.5v4L4.8 16.5h14.4l-1.7-2.8v-4A5.5 5.5 0 0 0 12 4.2Z" fill="SECONDARY" stroke="PRIMARY" stroke-width="1.7" stroke-linejoin="round"/><path d="M10 18a2 2 0 0 0 4 0" fill="ACCENT" stroke="PRIMARY" stroke-width="1.6"/>',
  },
  {
    id: 'jol-star',
    label: 'Glee Star',
    pack: 'jolly',
    mode: 'sticker',
    svgBody:
      '<polygon points="12,3 14.7,8.6 20.9,9.5 16.4,13.9 17.5,20 12,17.1 6.5,20 7.6,13.9 3.1,9.5 9.3,8.6" fill="ACCENT" stroke="PRIMARY" stroke-width="1.6" stroke-linejoin="round"/><circle cx="10.2" cy="11.6" r="0.8" fill="PRIMARY"/><circle cx="13.8" cy="11.6" r="0.8" fill="PRIMARY"/><path d="M10.7 13.6c.7.6 1.9.6 2.6 0" fill="none" stroke="PRIMARY" stroke-width="1.35" stroke-linecap="round"/>',
  },

  // Cartoony (12)
  {
    id: 'car-pow',
    label: 'POW!',
    pack: 'cartoony',
    mode: 'sticker',
    svgBody:
      '<polygon points="12,2.5 14.4,7 19.6,5.2 17.6,10.2 21.8,13 17,15 18.6,20 13.4,18.2 11,22 9.4,17.4 4.2,18.8 6.4,14 2.4,11 7.2,9 6,4 10.6,6.6" fill="ACCENT" stroke="PRIMARY" stroke-width="1.6" stroke-linejoin="round"/><circle cx="12" cy="12" r="2.2" fill="SECONDARY"/>',
  },
  {
    id: 'car-rocket',
    label: 'Rocket',
    pack: 'cartoony',
    mode: 'sticker',
    svgBody:
      '<path d="M12 3c3.5 2.4 4.8 6.2 4.8 10.5l-2.4 2.3H9.6l-2.4-2.3C7.2 9.2 8.5 5.4 12 3Z" fill="SECONDARY" stroke="PRIMARY" stroke-width="1.7" stroke-linejoin="round"/><path d="M7.2 12.8L4.5 15.8l2.7.5M16.8 12.8l2.7 3-2.7.5" fill="ACCENT" stroke="PRIMARY" stroke-width="1.6" stroke-linejoin="round"/><circle cx="12" cy="9.5" r="1.7" fill="ACCENT" stroke="PRIMARY" stroke-width="1.4"/><path d="M10.3 17.5l1.7 3.2 1.7-3.2" fill="ACCENT" stroke="PRIMARY" stroke-width="1.5" stroke-linejoin="round"/>',
  },
  {
    id: 'car-ufo',
    label: 'Saucer',
    pack: 'cartoony',
    mode: 'sticker',
    svgBody:
      '<path d="M8.5 11.2a3.5 3.5 0 0 1 7 0" fill="SECONDARY" stroke="PRIMARY" stroke-width="1.7"/><ellipse cx="12" cy="12.8" rx="8.5" ry="3.2" fill="ACCENT" stroke="PRIMARY" stroke-width="1.7"/><circle cx="8" cy="12.8" r="0.8" fill="PRIMARY"/><circle cx="12" cy="13.2" r="0.8" fill="PRIMARY"/><circle cx="16" cy="12.8" r="0.8" fill="PRIMARY"/><path d="M9 17.8l-1 2.2M15 17.8l1 2.2" stroke="PRIMARY" stroke-width="1.5" stroke-linecap="round"/>',
  },
  {
    id: 'car-bubble',
    label: 'Comic',
    pack: 'cartoony',
    mode: 'sticker',
    svgBody:
      '<path d="M4.5 6.5h15a2 2 0 0 1 2 2v7.5a2 2 0 0 1-2 2H10l-4.2 3v-3H4.5a2 2 0 0 1-2-2V8.5a2 2 0 0 1 2-2Z" fill="SECONDARY" stroke="PRIMARY" stroke-width="1.8" stroke-linejoin="round"/><circle cx="8.8" cy="12.2" r="1.2" fill="ACCENT"/><circle cx="12" cy="12.2" r="1.2" fill="ACCENT"/><circle cx="15.2" cy="12.2" r="1.2" fill="ACCENT"/>',
  },
  {
    id: 'car-ghost',
    label: 'Boo!',
    pack: 'cartoony',
    mode: 'sticker',
    svgBody:
      '<path d="M6 19.5V11a6 6 0 0 1 12 0v8.5l-2-1.8-2 1.8-2-1.8-2 1.8-2-1.8Z" fill="SECONDARY" stroke="PRIMARY" stroke-width="1.7" stroke-linejoin="round"/><circle cx="9.8" cy="10.8" r="1.2" fill="PRIMARY"/><circle cx="14.2" cy="10.8" r="1.2" fill="PRIMARY"/><ellipse cx="12" cy="13.6" rx="1.2" ry="1.5" fill="ACCENT"/>',
  },
  {
    id: 'car-zap',
    label: 'Zap!',
    pack: 'cartoony',
    mode: 'sticker',
    svgBody:
      '<polygon points="13.5,2.5 5,13 11.2,13 10,21.5 19,10.5 12.6,10.5" fill="ACCENT" stroke="PRIMARY" stroke-width="1.7" stroke-linejoin="round"/>',
  },
  {
    id: 'car-burger',
    label: 'Burger',
    pack: 'cartoony',
    mode: 'sticker',
    svgBody:
      '<path d="M5 10.5a7 5.5 0 0 1 14 0Z" fill="ACCENT" stroke="PRIMARY" stroke-width="1.6" stroke-linejoin="round"/><rect x="4" y="12.4" width="16" height="2.4" rx="1.2" fill="PRIMARY"/><path d="M5 16.5h14a2 2 0 0 1-2 2.5H7a2 2 0 0 1-2-2.5Z" fill="SECONDARY" stroke="PRIMARY" stroke-width="1.6"/>',
  },
  {
    id: 'car-tv',
    label: 'Retro TV',
    pack: 'cartoony',
    mode: 'sticker',
    svgBody:
      '<path d="M8.5 4.5L12 7.5l3.5-3" fill="none" stroke="PRIMARY" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><rect x="3.5" y="7.5" width="17" height="12.5" rx="3" fill="SECONDARY" stroke="PRIMARY" stroke-width="1.7"/><rect x="6" y="10" width="9.5" height="7.5" rx="1.5" fill="ACCENT" stroke="PRIMARY" stroke-width="1.3"/><circle cx="18" cy="12" r="0.9" fill="PRIMARY"/><circle cx="18" cy="15.2" r="0.9" fill="PRIMARY"/>',
  },
  {
    id: 'car-shades',
    label: 'Cool',
    pack: 'cartoony',
    mode: 'sticker',
    svgBody:
      '<path d="M3 10.5h18" stroke="PRIMARY" stroke-width="1.9" stroke-linecap="round"/><path d="M3.5 10.5h7l-.8 4.6a2.5 2.5 0 0 1-2.5 2H6.5a2.5 2.5 0 0 1-2.5-2Z" fill="ACCENT" stroke="PRIMARY" stroke-width="1.6" stroke-linejoin="round"/><path d="M13.5 10.5h7l-.5 4.6a2.5 2.5 0 0 1-2.5 2h-.7a2.5 2.5 0 0 1-2.5-2Z" fill="ACCENT" stroke="PRIMARY" stroke-width="1.6" stroke-linejoin="round"/>',
  },
  {
    id: 'car-crown',
    label: 'Royalty',
    pack: 'cartoony',
    mode: 'sticker',
    svgBody:
      '<polygon points="4,17.5 3.5,8 8.5,12 12,6 15.5,12 20.5,8 20,17.5" fill="ACCENT" stroke="PRIMARY" stroke-width="1.7" stroke-linejoin="round"/><rect x="4" y="17.5" width="16" height="2.4" rx="1.2" fill="SECONDARY" stroke="PRIMARY" stroke-width="1.5"/>',
  },
  {
    id: 'car-bomb',
    label: 'Boom!',
    pack: 'cartoony',
    mode: 'sticker',
    svgBody:
      '<circle cx="10.5" cy="14" r="6.2" fill="SECONDARY" stroke="PRIMARY" stroke-width="1.8"/><path d="M14.5 9.2c1.2-1.8 2.8-2.2 4-1.8" fill="none" stroke="PRIMARY" stroke-width="1.8" stroke-linecap="round"/><circle cx="19.2" cy="6.6" r="1.7" fill="ACCENT"/><path d="M8 12.2a2.5 2.5 0 0 1 2-1.5" fill="none" stroke="PRIMARY" stroke-width="1.5" stroke-linecap="round"/>',
  },
  {
    id: 'car-skate',
    label: 'Skate',
    pack: 'cartoony',
    mode: 'sticker',
    svgBody:
      '<path d="M3.5 11.5c1.5 1.8 3.2 2 5 2h7c1.8 0 3.5-.2 5-2" fill="none" stroke="PRIMARY" stroke-width="2.4" stroke-linecap="round"/><circle cx="8" cy="16.4" r="1.9" fill="ACCENT" stroke="PRIMARY" stroke-width="1.5"/><circle cx="16" cy="16.4" r="1.9" fill="ACCENT" stroke="PRIMARY" stroke-width="1.5"/>',
  },

  // Random & Weird (12)
  {
    id: 'ran-duck',
    label: 'Ducky',
    pack: 'random',
    mode: 'sticker',
    svgBody:
      '<path d="M15.5 9.2a3.5 3.5 0 1 0-5.8 2.4C7.2 12 4.5 13.4 4.5 16c0 2.4 2.5 3.8 6.8 3.8 4.7 0 7.7-2 7.7-5 0-2-1.2-3.3-3.5-3.8Z" fill="SECONDARY" stroke="PRIMARY" stroke-width="1.6" stroke-linejoin="round"/><polygon points="16.5,8.5 20.5,9.4 16.5,10.5" fill="ACCENT" stroke="PRIMARY" stroke-width="1.3" stroke-linejoin="round"/><circle cx="13.5" cy="8.2" r="0.9" fill="PRIMARY"/>',
  },
  {
    id: 'ran-frog',
    label: 'Froggy',
    pack: 'random',
    mode: 'sticker',
    svgBody:
      '<circle cx="8.2" cy="8.2" r="2.6" fill="SECONDARY" stroke="PRIMARY" stroke-width="1.6"/><circle cx="15.8" cy="8.2" r="2.6" fill="SECONDARY" stroke="PRIMARY" stroke-width="1.6"/><ellipse cx="12" cy="14.2" rx="7.2" ry="5" fill="SECONDARY" stroke="PRIMARY" stroke-width="1.7"/><circle cx="8.2" cy="8.2" r="1" fill="PRIMARY"/><circle cx="15.8" cy="8.2" r="1" fill="PRIMARY"/><circle cx="7.4" cy="14.6" r="1.1" fill="ACCENT" opacity="0.8"/><circle cx="16.6" cy="14.6" r="1.1" fill="ACCENT" opacity="0.8"/><path d="M9.6 15.2c1.2 1 3.6 1 4.8 0" fill="none" stroke="PRIMARY" stroke-width="1.5" stroke-linecap="round"/>',
  },
  {
    id: 'ran-shroom',
    label: 'Shroom',
    pack: 'random',
    mode: 'sticker',
    svgBody:
      '<path d="M4.5 12.8a7.5 7 0 0 1 15 0Z" fill="ACCENT" stroke="PRIMARY" stroke-width="1.7" stroke-linejoin="round"/><path d="M9.2 12.8v5.8a1.4 1.4 0 0 0 1.4 1.4h2.8a1.4 1.4 0 0 0 1.4-1.4v-5.8Z" fill="SECONDARY" stroke="PRIMARY" stroke-width="1.7"/><circle cx="8.8" cy="9.6" r="1.1" fill="SECONDARY"/><circle cx="14.6" cy="9.2" r="1.3" fill="SECONDARY"/>',
  },
  {
    id: 'ran-banana',
    label: 'Banana',
    pack: 'random',
    mode: 'sticker',
    svgBody:
      '<path d="M17.5 4.5c2 5.2-1 12.2-8.2 14.5-2.6.8-4.5.3-5.3-.7 3.8-1 6.7-3.4 8.5-6.7 1.6-3 1.7-5.7 1.2-7.4Z" fill="ACCENT" stroke="PRIMARY" stroke-width="1.7" stroke-linejoin="round"/>',
  },
  {
    id: 'ran-cactus',
    label: 'Cactus',
    pack: 'random',
    mode: 'sticker',
    svgBody:
      '<path d="M9.8 20V6.8a2.2 2.2 0 0 1 4.4 0V20Z" fill="SECONDARY" stroke="PRIMARY" stroke-width="1.7"/><path d="M9.8 13.5H7.6A2.1 2.1 0 0 1 5.5 11.4V9.5M14.2 11.5h2.2a2.1 2.1 0 0 0 2.1-2.1V8" fill="none" stroke="PRIMARY" stroke-width="2" stroke-linecap="round"/><path d="M7 20h10" stroke="PRIMARY" stroke-width="1.8" stroke-linecap="round"/><circle cx="12" cy="4.2" r="1.3" fill="ACCENT"/>',
  },
  {
    id: 'ran-8ball',
    label: '8-Ball',
    pack: 'random',
    mode: 'sticker',
    svgBody:
      '<circle cx="12" cy="12" r="8.5" fill="PRIMARY"/><circle cx="12" cy="11.2" r="4.2" fill="SECONDARY"/><circle cx="12" cy="9.8" r="1.3" fill="none" stroke="PRIMARY" stroke-width="1.4"/><circle cx="12" cy="12.6" r="1.5" fill="none" stroke="PRIMARY" stroke-width="1.4"/>',
  },
  {
    id: 'ran-dice',
    label: 'Dice',
    pack: 'random',
    mode: 'sticker',
    svgBody:
      '<rect x="4.5" y="4.5" width="15" height="15" rx="3.2" fill="SECONDARY" stroke="PRIMARY" stroke-width="1.7"/><circle cx="8.8" cy="8.8" r="1.15" fill="PRIMARY"/><circle cx="15.2" cy="8.8" r="1.15" fill="PRIMARY"/><circle cx="12" cy="12" r="1.15" fill="ACCENT"/><circle cx="8.8" cy="15.2" r="1.15" fill="PRIMARY"/><circle cx="15.2" cy="15.2" r="1.15" fill="PRIMARY"/>',
  },
  {
    id: 'ran-pizza',
    label: 'Pizza',
    pack: 'random',
    mode: 'sticker',
    svgBody:
      '<path d="M5 7.2c4.4-2 9.6-2 14 0L12 20.5Z" fill="SECONDARY" stroke="PRIMARY" stroke-width="1.7" stroke-linejoin="round"/><path d="M5.5 7.2c4.2-1.8 8.8-1.8 13 0" fill="none" stroke="ACCENT" stroke-width="2.5" stroke-linecap="round"/><circle cx="10.4" cy="11.4" r="1.15" fill="ACCENT"/><circle cx="13.5" cy="13.4" r="1.15" fill="ACCENT"/>',
  },
  {
    id: 'ran-plane',
    label: 'Paper Jet',
    pack: 'random',
    mode: 'sticker',
    svgBody:
      '<polygon points="20.5,4.5 3.5,11 9.5,13.5 11.5,19.5" fill="SECONDARY" stroke="PRIMARY" stroke-width="1.7" stroke-linejoin="round"/><line x1="9.5" y1="13.5" x2="20.5" y2="4.5" stroke="PRIMARY" stroke-width="1.5"/>',
  },
  {
    id: 'ran-octo',
    label: 'Octo',
    pack: 'random',
    mode: 'sticker',
    svgBody:
      '<path d="M6.5 12a5.5 5.5 0 0 1 11 0c0 2-1 3-1 4.2l1.8 2.2M16.5 15c-1.5 1-2.5 2-2.5 4M12 16v4M9.5 15c-1.5 1-2 2.2-2 4M7.5 15.2L5.7 18.4" fill="none" stroke="PRIMARY" stroke-width="1.6" stroke-linecap="round"/><circle cx="12" cy="10.8" r="5.5" fill="ACCENT" stroke="PRIMARY" stroke-width="1.7"/><circle cx="10" cy="10.8" r="0.95" fill="PRIMARY"/><circle cx="14" cy="10.8" r="0.95" fill="PRIMARY"/>',
  },
  {
    id: 'ran-alien',
    label: 'Alien',
    pack: 'random',
    mode: 'sticker',
    svgBody:
      '<path d="M12 3.8c4.4 0 7.2 3.2 7.2 6.8 0 4.6-4.2 9.2-7.2 9.2s-7.2-4.6-7.2-9.2c0-3.6 2.8-6.8 7.2-6.8Z" fill="SECONDARY" stroke="PRIMARY" stroke-width="1.7"/><ellipse cx="9" cy="11.2" rx="1.6" ry="2.2" transform="rotate(-18 9 11.2)" fill="PRIMARY"/><ellipse cx="15" cy="11.2" rx="1.6" ry="2.2" transform="rotate(18 15 11.2)" fill="PRIMARY"/><path d="M10.4 16c.9.6 2.3.6 3.2 0" fill="none" stroke="PRIMARY" stroke-width="1.4" stroke-linecap="round"/>',
  },
  {
    id: 'ran-dino',
    label: 'Tiny Dino',
    pack: 'random',
    mode: 'sticker',
    svgBody:
      '<path d="M7 18V9.5A4.5 4.5 0 0 1 11.5 5h4.2a2.8 2.8 0 0 1 2.8 2.8V10h-3.8v3.5H17V18h-2.5v-2.2H10V18Z" fill="SECONDARY" stroke="PRIMARY" stroke-width="1.6" stroke-linejoin="round"/><circle cx="14.5" cy="7.4" r="0.9" fill="PRIMARY"/><path d="M6.8 9L4.8 10.2l2 1.2M6.8 12.2l-2 1.2 2 1.2" fill="ACCENT" stroke="PRIMARY" stroke-width="1.2" stroke-linejoin="round"/>',
  },

  // Retro Pixel (12)
  {
    id: 'pix-heart',
    label: '8-Bit Love',
    pack: 'pixel',
    mode: 'sticker',
    svgBody:
      '<path d="M6 6h4v2h4V6h4v2h2v4h-2v2h-2v2h-2v2h-4v-2H8v-2H6v-2H4V8h2Z" fill="ACCENT" stroke="PRIMARY" stroke-width="1.3" shape-rendering="crispEdges"/><rect x="6" y="8" width="2" height="2" fill="SECONDARY"/>',
  },
  {
    id: 'pix-kitty',
    label: 'Pix Cat',
    pack: 'pixel',
    mode: 'sticker',
    svgBody:
      '<path d="M5 6h2v2h10V6h2v10h-2v2H7v-2H5Z" fill="SECONDARY" stroke="PRIMARY" stroke-width="1.3" shape-rendering="crispEdges"/><rect x="8" y="10" width="2" height="2" fill="PRIMARY"/><rect x="14" y="10" width="2" height="2" fill="PRIMARY"/><rect x="11" y="13" width="2" height="1.5" fill="ACCENT"/>',
  },
  {
    id: 'pix-ghost',
    label: 'Arcade',
    pack: 'pixel',
    mode: 'sticker',
    svgBody:
      '<path d="M6 19V9h2V7h2V5h4v2h2v2h2v10l-3-2-3 2-3-2Z" fill="ACCENT" stroke="PRIMARY" stroke-width="1.3" shape-rendering="crispEdges"/><rect x="8.5" y="10" width="2.2" height="2.6" fill="SECONDARY"/><rect x="13.5" y="10" width="2.2" height="2.6" fill="SECONDARY"/>',
  },
  {
    id: 'pix-coin',
    label: 'Coin',
    pack: 'pixel',
    mode: 'sticker',
    svgBody:
      '<rect x="6" y="4" width="12" height="16" rx="2" fill="ACCENT" stroke="PRIMARY" stroke-width="1.5" shape-rendering="crispEdges"/><rect x="10.5" y="8" width="3" height="8" fill="PRIMARY"/>',
  },
  {
    id: 'pix-sword',
    label: 'Blade',
    pack: 'pixel',
    mode: 'sticker',
    svgBody:
      '<polygon points="16,4 20,4 20,8 12,16 8,12" fill="SECONDARY" stroke="PRIMARY" stroke-width="1.4" shape-rendering="crispEdges"/><path d="M6 13l5 5M5 19l3-3" stroke="ACCENT" stroke-width="2.2" stroke-linecap="square"/>',
  },
  {
    id: 'pix-potion',
    label: 'Potion',
    pack: 'pixel',
    mode: 'sticker',
    svgBody:
      '<rect x="9" y="4" width="6" height="2" fill="PRIMARY"/><rect x="10" y="6" width="4" height="3" fill="SECONDARY" stroke="PRIMARY" stroke-width="1.3"/><path d="M6 11h12v7a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2Z" fill="ACCENT" stroke="PRIMARY" stroke-width="1.5"/>',
  },
  {
    id: 'pix-pad',
    label: 'Game',
    pack: 'pixel',
    mode: 'sticker',
    svgBody:
      '<rect x="3" y="7" width="18" height="10" rx="2" fill="SECONDARY" stroke="PRIMARY" stroke-width="1.6"/><path d="M8 10v4M6 12h4" stroke="PRIMARY" stroke-width="1.6"/><rect x="14.5" y="10" width="2" height="2" fill="ACCENT"/><rect x="16.5" y="12" width="2" height="2" fill="ACCENT"/>',
  },
  {
    id: 'pix-star',
    label: 'PowerUp',
    pack: 'pixel',
    mode: 'sticker',
    svgBody:
      '<polygon points="12,3 14,9 20,9 15,13 17,19 12,15 7,19 9,13 4,9 10,9" fill="ACCENT" stroke="PRIMARY" stroke-width="1.4" shape-rendering="crispEdges"/>',
  },
  {
    id: 'pix-gem',
    label: 'Gem',
    pack: 'pixel',
    mode: 'sticker',
    svgBody:
      '<polygon points="7,5 17,5 21,10 12,20 3,10" fill="ACCENT" stroke="PRIMARY" stroke-width="1.5"/><polygon points="7,5 17,5 15,10 9,10" fill="SECONDARY"/>',
  },
  {
    id: 'pix-tape',
    label: 'Cassette',
    pack: 'pixel',
    mode: 'sticker',
    svgBody:
      '<rect x="3" y="6" width="18" height="12" rx="1.5" fill="SECONDARY" stroke="PRIMARY" stroke-width="1.6"/><rect x="6.5" y="9" width="11" height="4" fill="ACCENT" stroke="PRIMARY" stroke-width="1.2"/><circle cx="9" cy="11" r="1" fill="PRIMARY"/><circle cx="15" cy="11" r="1" fill="PRIMARY"/>',
  },
  {
    id: 'pix-home',
    label: 'Home',
    pack: 'pixel',
    mode: 'sticker',
    svgBody:
      '<polygon points="12,4 3,12 6,12 6,19 18,19 18,12 21,12" fill="SECONDARY" stroke="PRIMARY" stroke-width="1.6" stroke-linejoin="miter"/><rect x="10" y="13" width="4" height="6" fill="ACCENT" stroke="PRIMARY" stroke-width="1.2"/>',
  },
  {
    id: 'pix-bolt',
    label: 'Turbo',
    pack: 'pixel',
    mode: 'sticker',
    svgBody:
      '<polygon points="13,3 6,13 11,13 10,21 18,11 13,11" fill="ACCENT" stroke="PRIMARY" stroke-width="1.5" shape-rendering="crispEdges"/>',
  },

  // Apps & Games (28 common Android apps & games in Jolly/Cartoony original-look style)
  {
    id: 'app-youtube',
    label: 'YouTube',
    pack: 'apps',
    mode: 'cartoon',
    keywords: ['youtube', 'yt', 'video'],
    svgBody:
      '<rect x="2.2" y="4.8" width="19.6" height="14.4" rx="4.6" fill="#ef4444" stroke="INK" stroke-width="1.55"/><path d="M5.4 7.4h3.2" stroke="#ffffff" stroke-opacity="0.55" stroke-width="1.3" stroke-linecap="round"/><polygon points="10,8.8 16.2,12 10,15.2" fill="#ffffff" stroke="INK" stroke-width="1.25" stroke-linejoin="round"/>',
  },
  {
    id: 'app-whatsapp',
    label: 'WhatsApp',
    pack: 'apps',
    mode: 'cartoon',
    keywords: ['whatsapp'],
    svgBody:
      '<path d="M12 3.2a8.6 8.6 0 0 0-7.5 12.8L3.4 20.6l4.8-1.1A8.6 8.6 0 1 0 12 3.2Z" fill="#22c55e" stroke="INK" stroke-width="1.55" stroke-linejoin="round"/><path d="M9.3 8.4c-.3 0-.8.2-1 .6-.3.5-.3 1.3.2 2.2.8 1.5 2 2.7 3.5 3.5.9.5 1.7.5 2.2.2.4-.2.6-.7.6-1 0-.3-.2-.5-.5-.6l-1.3-.6c-.3-.1-.5 0-.7.2l-.4.5c-.7-.3-1.4-1-1.7-1.7l.5-.4c.2-.2.3-.4.2-.7l-.6-1.3c-.1-.3-.3-.6-.7-.6Z" fill="#ffffff" stroke="INK" stroke-width="0.95" stroke-linejoin="round"/>',
  },
  {
    id: 'app-instagram',
    label: 'Instagram',
    pack: 'apps',
    mode: 'cartoon',
    keywords: ['instagram', 'insta', 'ig'],
    svgBody:
      '<rect x="3" y="3" width="18" height="18" rx="5.5" fill="#e1306c" stroke="INK" stroke-width="1.55"/><rect x="4.5" y="10.4" width="15" height="9" rx="3.8" fill="#f97316" opacity="0.72"/><rect x="4.5" y="4.5" width="15" height="5.5" rx="2.8" fill="#8b5cf6" opacity="0.58"/><rect x="6.5" y="6.5" width="11" height="11" rx="3.4" fill="none" stroke="#ffffff" stroke-width="1.65"/><circle cx="12" cy="12" r="2.7" fill="none" stroke="#ffffff" stroke-width="1.65"/><circle cx="15.3" cy="8.7" r="0.95" fill="#ffffff"/>',
  },
  {
    id: 'app-tiktok',
    label: 'TikTok',
    pack: 'apps',
    mode: 'cartoon',
    keywords: ['tiktok', 'musically'],
    svgBody:
      '<rect x="3" y="3" width="18" height="18" rx="5.5" fill="#18181f" stroke="#ffffff" stroke-opacity="0.32" stroke-width="1.3"/><path d="M12.4 6.1v7.9a2.7 2.7 0 1 1-2.1-2.6v1.9a1 1 0 1 0 .7 1V6.1h1.7a3 3 0 0 0 2.9 2.6v1.7a4.6 4.6 0 0 1-3.2-1.2" fill="none" stroke="#22d3ee" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/><path d="M13.6 7v7.9a2.7 2.7 0 1 1-2.1-2.6v1.9a1 1 0 1 0 .7 1V7h1.7a3 3 0 0 0 2.9 2.6v1.7a4.6 4.6 0 0 1-3.2-1.2" fill="none" stroke="#fb7185" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/><path d="M13 6.5v7.9a2.7 2.7 0 1 1-2.1-2.6v1.9a1 1 0 1 0 .7 1V6.5h1.7a3 3 0 0 0 2.9 2.6v1.7a4.6 4.6 0 0 1-3.2-1.2" fill="none" stroke="#ffffff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
  },
  {
    id: 'app-spotify',
    label: 'Spotify',
    pack: 'apps',
    mode: 'cartoon',
    keywords: ['spotify'],
    svgBody:
      '<circle cx="12" cy="12" r="9.1" fill="#22c55e" stroke="INK" stroke-width="1.55"/><path d="M7.3 9.4c3.1-.9 6.6-.6 9.5.9M8.1 12.6c2.5-.7 5.3-.4 7.7.8M8.9 15.6c1.9-.5 4-.3 5.8.6" fill="none" stroke="#111827" stroke-width="1.9" stroke-linecap="round"/><path d="M7.5 6.4a5.8 5.8 0 0 1 3-1.3" stroke="#ffffff" stroke-opacity="0.45" stroke-width="1.2" stroke-linecap="round"/>',
  },
  {
    id: 'app-discord',
    label: 'Discord',
    pack: 'apps',
    mode: 'cartoon',
    keywords: ['discord'],
    svgBody:
      '<rect x="3" y="3" width="18" height="18" rx="5.5" fill="#5865f2" stroke="INK" stroke-width="1.55"/><path d="M16.1 8.3a10 10 0 0 0-2.5-.8l-.3.7a9 9 0 0 0-2.6 0l-.3-.7a10 10 0 0 0-2.5.8c-1.5 2.2-1.9 4.5-1.6 6.8a10.2 10.2 0 0 0 3.1 1.5l.6-.9a6.4 6.4 0 0 1-1-.5l.2-.2a7.4 7.4 0 0 0 5.6 0l.2.2a6.4 6.4 0 0 1-1 .5l.6.9a10.2 10.2 0 0 0 3.1-1.5c.3-2.5-.4-4.7-1.6-6.8Z" fill="#ffffff" stroke="INK" stroke-width="1.15" stroke-linejoin="round"/><circle cx="9.9" cy="12.6" r="1.1" fill="#5865f2"/><circle cx="14.1" cy="12.6" r="1.1" fill="#5865f2"/>',
  },
  {
    id: 'app-snapchat',
    label: 'Snapchat',
    pack: 'apps',
    mode: 'cartoon',
    keywords: ['snapchat', 'snap'],
    svgBody:
      '<rect x="3" y="3" width="18" height="18" rx="5.5" fill="#facc15" stroke="INK" stroke-width="1.55"/><path d="M12 5.7c2.2 0 3.5 1.5 3.5 3.7 0 .6-.1 1.1-.1 1.5l1.2.4c.3.1.4.5.2.8l-.9.6c.3.8 1.1 1.5 2.1 1.7.3.1.3.6 0 .8-.8.3-1.5.5-1.9.6-.2.5-.5.9-1 .8-.6-.1-1.2-.3-2-.3-.8 0-1.5.5-1.9.5s-1.1-.5-1.9-.5c-.8 0-1.4.2-2 .3-.5.1-.8-.3-1-.8-.4-.1-1.1-.3-1.9-.6-.3-.2-.3-.7 0-.8 1-.2 1.8-.9 2.1-1.7l-.9-.6c-.2-.3-.1-.7.2-.8l1.2-.4c0-.4-.1-.9-.1-1.5 0-2.2 1.3-3.7 3.5-3.7Z" fill="#ffffff" stroke="INK" stroke-width="1.35" stroke-linejoin="round"/>',
  },
  {
    id: 'app-telegram',
    label: 'Telegram',
    pack: 'apps',
    mode: 'cartoon',
    keywords: ['telegram', 'tg'],
    svgBody:
      '<circle cx="12" cy="12" r="9.1" fill="#38bdf8" stroke="INK" stroke-width="1.55"/><polygon points="5.8,11.8 17.6,7.1 15.1,17.2 11.4,14.5 9.7,16 9.6,13.2" fill="#ffffff" stroke="INK" stroke-width="1.15" stroke-linejoin="round"/><path d="M9.6 13.2l7.1-5.3" stroke="#0284c7" stroke-width="1.2" stroke-linecap="round"/>',
  },
  {
    id: 'app-chrome',
    label: 'Chrome',
    pack: 'apps',
    mode: 'cartoon',
    keywords: ['chrome', 'browser', 'internet'],
    svgBody:
      '<path d="M4.2 7.5A9 9 0 0 1 19.8 7.5H12Z" fill="#ef4444"/><path d="M4.2 7.5A9 9 0 0 0 12 21L15.8 14.3 12 12Z" fill="#22c55e"/><path d="M19.8 7.5H12l3.8 6.8L12 21a9 9 0 0 0 7.8-13.5Z" fill="#facc15"/><circle cx="12" cy="12" r="9" fill="none" stroke="INK" stroke-width="1.55"/><circle cx="12" cy="12" r="4.3" fill="#ffffff" stroke="INK" stroke-width="1.25"/><circle cx="12" cy="12" r="2.8" fill="#3b82f6"/>',
  },
  {
    id: 'app-gmail',
    label: 'Gmail',
    pack: 'apps',
    mode: 'cartoon',
    keywords: ['gmail', 'mail', 'email'],
    svgBody:
      '<rect x="3" y="5.5" width="18" height="13" rx="3" fill="#ffffff" stroke="INK" stroke-width="1.55"/><line x1="5.2" y1="9" x2="5.2" y2="16.8" stroke="#3b82f6" stroke-width="2.5" stroke-linecap="round"/><line x1="18.8" y1="9" x2="18.8" y2="16.8" stroke="#22c55e" stroke-width="2.5" stroke-linecap="round"/><path d="M15.4 11.4l3.4-2.4" stroke="#facc15" stroke-width="2.5" stroke-linecap="round"/><path d="M5.2 9L12 13.8 16 11" fill="none" stroke="#ef4444" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>',
  },
  {
    id: 'app-maps',
    label: 'Maps',
    pack: 'apps',
    mode: 'cartoon',
    keywords: ['maps', 'navigation', 'gps'],
    svgBody:
      '<path d="M12 2.9a6.7 6.7 0 0 0-6.7 6.7c0 4.7 6.7 11.5 6.7 11.5s6.7-6.8 6.7-11.5A6.7 6.7 0 0 0 12 2.9Z" fill="#22c55e" stroke="INK" stroke-width="1.5" stroke-linejoin="round"/><path d="M12 2.9A6.7 6.7 0 0 0 5.5 8.1l6.5 2.4Z" fill="#ef4444"/><path d="M12 2.9A6.7 6.7 0 0 1 18.5 8.1L12 10.5Z" fill="#3b82f6"/><path d="M5.5 8.1c-.4 1.6.1 3.3 1.2 4.7l5.3-2.3Z" fill="#facc15"/><path d="M12 2.9a6.7 6.7 0 0 0-6.7 6.7c0 4.7 6.7 11.5 6.7 11.5s6.7-6.8 6.7-11.5A6.7 6.7 0 0 0 12 2.9Z" fill="none" stroke="INK" stroke-width="1.5" stroke-linejoin="round"/><circle cx="12" cy="9.2" r="2.7" fill="#ffffff" stroke="INK" stroke-width="1.25"/>',
  },
  {
    id: 'app-messages',
    label: 'Messages',
    pack: 'apps',
    mode: 'cartoon',
    keywords: ['messages', 'messaging', 'sms'],
    svgBody:
      '<path d="M5 5.8h14a2.4 2.4 0 0 1 2.4 2.4v7.4A2.4 2.4 0 0 1 19 18H9.2l-4.6 2.6V8.2A2.4 2.4 0 0 1 7 5.8Z" fill="#3b82f6" stroke="INK" stroke-width="1.55" stroke-linejoin="round"/><line x1="8" y1="10" x2="16" y2="10" stroke="#ffffff" stroke-width="1.7" stroke-linecap="round"/><line x1="8" y1="12.6" x2="14.2" y2="12.6" stroke="#ffffff" stroke-width="1.7" stroke-linecap="round"/><line x1="8" y1="15.2" x2="11.5" y2="15.2" stroke="#ffffff" stroke-width="1.7" stroke-linecap="round"/>',
  },
  {
    id: 'app-phone',
    label: 'Phone',
    pack: 'apps',
    mode: 'cartoon',
    keywords: ['phone', 'dialer', 'call'],
    svgBody:
      '<rect x="3" y="3" width="18" height="18" rx="6" fill="#22c55e" stroke="INK" stroke-width="1.55"/><path d="M16.3 14.2l-2-.6c-.4-.1-.8 0-1.1.3l-.7.7c-1.4-.7-2.5-1.8-3.2-3.2l.7-.7c.3-.3.4-.7.3-1.1l-.6-2c-.1-.5-.6-.8-1.1-.8H7.3c-.6 0-1.1.5-1 1.1.6 4.7 4.3 8.4 9 9 .6.1 1.1-.4 1.1-1v-1.3c0-.5-.3-1-.8-1.2Z" fill="#ffffff" stroke="INK" stroke-width="1.1" stroke-linejoin="round"/>',
  },
  {
    id: 'app-camera',
    label: 'Camera',
    pack: 'apps',
    mode: 'cartoon',
    keywords: ['camera', 'cam'],
    svgBody:
      '<path d="M7.6 5.8h8.8l1.4 2H20a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.2Z" fill="#334155" stroke="INK" stroke-width="1.55" stroke-linejoin="round"/><circle cx="12" cy="13.5" r="4.2" fill="#38bdf8" stroke="#ffffff" stroke-width="1.4"/><circle cx="12" cy="13.5" r="1.9" fill="#0f172a"/><circle cx="10.7" cy="12.2" r="0.8" fill="#ffffff"/><circle cx="17.8" cy="10.3" r="0.9" fill="#fb7185"/>',
  },
  {
    id: 'app-photos',
    label: 'Photos',
    pack: 'apps',
    mode: 'cartoon',
    keywords: ['photos', 'gallery', 'pictures'],
    svgBody:
      '<path d="M4.6 12a3.7 3.7 0 0 1 7.4 0Z" fill="#ef4444" stroke="INK" stroke-width="1.35" stroke-linejoin="round"/><path d="M12 4.6a3.7 3.7 0 0 1 0 7.4Z" fill="#facc15" stroke="INK" stroke-width="1.35" stroke-linejoin="round"/><path d="M19.4 12a3.7 3.7 0 0 1-7.4 0Z" fill="#22c55e" stroke="INK" stroke-width="1.35" stroke-linejoin="round"/><path d="M12 19.4a3.7 3.7 0 0 1 0-7.4Z" fill="#3b82f6" stroke="INK" stroke-width="1.35" stroke-linejoin="round"/><circle cx="12" cy="12" r="1.3" fill="#ffffff" stroke="INK" stroke-width="1"/>',
  },
  {
    id: 'app-netflix',
    label: 'Netflix',
    pack: 'apps',
    mode: 'cartoon',
    keywords: ['netflix'],
    svgBody:
      '<rect x="3.5" y="3.5" width="17" height="17" rx="5" fill="#141418" stroke="#ffffff" stroke-opacity="0.28" stroke-width="1.3"/><rect x="7.4" y="6.2" width="2.7" height="11.6" rx="0.6" fill="#b91c1c"/><rect x="13.9" y="6.2" width="2.7" height="11.6" rx="0.6" fill="#b91c1c"/><polygon points="7.4,6.2 10.1,6.2 16.6,17.8 13.9,17.8" fill="#ef4444"/>',
  },
  {
    id: 'app-playstore',
    label: 'Play Store',
    pack: 'apps',
    mode: 'cartoon',
    keywords: ['play store', 'google play', 'vending', 'store'],
    svgBody:
      '<rect x="3" y="3" width="18" height="18" rx="5.5" fill="#ffffff" stroke="INK" stroke-width="1.5"/><polygon points="7.2,6.2 14,12 7.2,17.8" fill="#38bdf8"/><polygon points="7.2,6.2 15.8,10.6 14,12" fill="#22c55e"/><polygon points="7.2,17.8 14,12 15.8,13.4" fill="#ef4444"/><polygon points="14,12 15.8,10.6 18.6,12 15.8,13.4" fill="#facc15"/><polygon points="7.2,6.2 18.6,12 7.2,17.8" fill="none" stroke="INK" stroke-width="1.35" stroke-linejoin="round"/>',
  },
  {
    id: 'app-settings',
    label: 'Settings',
    pack: 'apps',
    mode: 'cartoon',
    keywords: ['settings', 'gear', 'preferences'],
    svgBody:
      '<rect x="10.2" y="2.6" width="3.6" height="18.8" rx="1.4" fill="#64748b" stroke="INK" stroke-width="1.3"/><rect x="2.6" y="10.2" width="18.8" height="3.6" rx="1.4" fill="#64748b" stroke="INK" stroke-width="1.3"/><rect x="10.2" y="2.6" width="3.6" height="18.8" rx="1.4" transform="rotate(45 12 12)" fill="#64748b" stroke="INK" stroke-width="1.3"/><rect x="10.2" y="2.6" width="3.6" height="18.8" rx="1.4" transform="rotate(-45 12 12)" fill="#64748b" stroke="INK" stroke-width="1.3"/><circle cx="12" cy="12" r="6.6" fill="#94a3b8" stroke="INK" stroke-width="1.4"/><circle cx="12" cy="12" r="3.1" fill="#e2e8f0" stroke="INK" stroke-width="1.3"/>',
  },
  {
    id: 'app-clock',
    label: 'Clock',
    pack: 'apps',
    mode: 'cartoon',
    keywords: ['clock', 'deskclock', 'alarm', 'timer'],
    svgBody:
      '<circle cx="12" cy="12" r="9.1" fill="#3b82f6" stroke="INK" stroke-width="1.55"/><circle cx="12" cy="12" r="6.4" fill="#ffffff" stroke="INK" stroke-width="1.2"/><path d="M9.4 9.7L12 12l3.8-2.3" fill="none" stroke="#1e293b" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"/><circle cx="12" cy="12" r="1.1" fill="#ef4444"/>',
  },
  {
    id: 'app-minecraft',
    label: 'Minecraft',
    pack: 'apps',
    mode: 'cartoon',
    keywords: ['minecraft', 'mojang', 'mcpe'],
    svgBody:
      '<rect x="3.5" y="3.5" width="17" height="17" rx="3.2" fill="#854d0e" stroke="INK" stroke-width="1.6"/><path d="M4.2 6.6c0-1.4 1.1-2.4 2.4-2.4h10.8c1.3 0 2.4 1 2.4 2.4v3h-2.5v2h-2.6V9.2h-3v2.5H9V9.6H6.5v1.6H4.2Z" fill="#4ade80" stroke="INK" stroke-width="1.25" stroke-linejoin="round"/><rect x="6.5" y="5.4" width="2.1" height="1.6" fill="#bbf7d0"/><rect x="14.5" y="5.8" width="2.2" height="1.6" fill="#22c55e"/><rect x="6.4" y="14.2" width="2.2" height="2" fill="#a16207"/><rect x="13.8" y="15.2" width="2.5" height="2" fill="#713f12"/>',
  },
  {
    id: 'app-roblox',
    label: 'Roblox',
    pack: 'apps',
    mode: 'cartoon',
    keywords: ['roblox'],
    svgBody:
      '<g transform="rotate(-14 12 12)"><rect x="4.5" y="4.5" width="15" height="15" rx="2.6" fill="#f8fafc" stroke="INK" stroke-width="1.65"/><rect x="9.7" y="9.7" width="4.6" height="4.6" rx="0.8" fill="#18181b" stroke="INK" stroke-width="1.25"/><path d="M6.8 6.8h4.2" stroke="#94a3b8" stroke-width="1.1" stroke-linecap="round"/></g>',
  },
  {
    id: 'app-amongus',
    label: 'Among Us',
    pack: 'apps',
    mode: 'cartoon',
    keywords: ['among us', 'amongus'],
    svgBody:
      '<rect x="4.3" y="9.2" width="3.4" height="6.6" rx="1.6" fill="#dc2626" stroke="INK" stroke-width="1.5"/><path d="M7.2 8.8a4.8 4.6 0 0 1 9.6 0v8.4a1.6 1.6 0 0 1-1.6 1.6h-1.3a1.3 1.3 0 0 1-1.3-1.3v-1.2h-1.2v1.2a1.3 1.3 0 0 1-1.3 1.3H8.8a1.6 1.6 0 0 1-1.6-1.6Z" fill="#ef4444" stroke="INK" stroke-width="1.55" stroke-linejoin="round"/><rect x="10.2" y="7.8" width="7.2" height="4.2" rx="2.1" fill="#7dd3fc" stroke="INK" stroke-width="1.4"/><path d="M12 8.9h3.2" stroke="#ffffff" stroke-width="1.1" stroke-linecap="round"/>',
  },
  {
    id: 'app-brawlstars',
    label: 'Brawl Stars',
    pack: 'apps',
    mode: 'cartoon',
    keywords: ['brawl stars', 'brawl'],
    svgBody:
      '<rect x="3" y="3" width="18" height="18" rx="5.5" fill="#facc15" stroke="INK" stroke-width="1.55"/><circle cx="12" cy="11.2" r="5" fill="#18181b"/><rect x="8.8" y="14.3" width="6.4" height="2.8" rx="1" fill="#18181b"/><circle cx="10.1" cy="11.4" r="1.3" fill="#facc15"/><circle cx="13.9" cy="11.4" r="1.3" fill="#facc15"/><line x1="10.3" y1="15.7" x2="10.3" y2="17" stroke="#facc15" stroke-width="1.1"/><line x1="12" y1="15.7" x2="12" y2="17" stroke="#facc15" stroke-width="1.1"/><line x1="13.7" y1="15.7" x2="13.7" y2="17" stroke="#facc15" stroke-width="1.1"/>',
  },
  {
    id: 'app-geodash',
    label: 'Geometry Dash',
    pack: 'apps',
    mode: 'cartoon',
    keywords: ['geometry dash', 'geodash', 'gd'],
    svgBody:
      '<rect x="3.5" y="3.5" width="17" height="17" rx="3" fill="#4ade80" stroke="INK" stroke-width="1.65"/><rect x="6.5" y="7.4" width="3.4" height="3.4" rx="0.6" fill="#22d3ee" stroke="INK" stroke-width="1.25"/><rect x="14.1" y="7.4" width="3.4" height="3.4" rx="0.6" fill="#22d3ee" stroke="INK" stroke-width="1.25"/><rect x="6.5" y="13.4" width="11" height="3.2" rx="0.8" fill="#22d3ee" stroke="INK" stroke-width="1.25"/>',
  },
  {
    id: 'app-clash',
    label: 'Clash',
    pack: 'apps',
    mode: 'cartoon',
    keywords: ['clash royale', 'clash of clans', 'clash'],
    svgBody:
      '<rect x="3" y="3" width="18" height="18" rx="5.5" fill="#2563eb" stroke="INK" stroke-width="1.55"/><polygon points="5.5,16.8 5,8.5 9.2,11.6 12,6.4 14.8,11.6 19,8.5 18.5,16.8" fill="#fbbf24" stroke="INK" stroke-width="1.45" stroke-linejoin="round"/><polygon points="12,11.2 13.5,13.4 12,15.6 10.5,13.4" fill="#38bdf8" stroke="INK" stroke-width="1"/>',
  },
  {
    id: 'app-subway',
    label: 'Subway Surfers',
    pack: 'apps',
    mode: 'cartoon',
    keywords: ['subway surfers', 'subway'],
    svgBody:
      '<rect x="3" y="3" width="18" height="18" rx="5.5" fill="#3b82f6" stroke="INK" stroke-width="1.55"/><polygon points="12,4.8 14.2,9.2 19,9.8 15.4,13.1 16.4,17.8 12,15.4 7.6,17.8 8.6,13.1 5,9.8 9.8,9.2" fill="#facc15" stroke="INK" stroke-width="1.4" stroke-linejoin="round"/><polygon points="13,7.6 9.3,12.5 12,12.5 11,16.4 14.9,11.3 12.2,11.3" fill="#f43f5e" stroke="INK" stroke-width="1" stroke-linejoin="round"/>',
  },
  {
    id: 'app-pokemongo',
    label: 'Pokémon GO',
    pack: 'apps',
    mode: 'cartoon',
    keywords: ['pokemon', 'pokémon', 'pokemongo'],
    svgBody:
      '<path d="M3.5 12a8.5 8.5 0 0 1 17 0Z" fill="#ef4444"/><path d="M3.5 12a8.5 8.5 0 0 0 17 0Z" fill="#ffffff"/><circle cx="12" cy="12" r="8.5" fill="none" stroke="INK" stroke-width="1.65"/><line x1="3.8" y1="12" x2="20.2" y2="12" stroke="INK" stroke-width="2.1"/><circle cx="12" cy="12" r="2.9" fill="#ffffff" stroke="INK" stroke-width="1.55"/><circle cx="12" cy="12" r="1.15" fill="#cbd5e1"/><path d="M6.8 8.2a5.5 5.5 0 0 1 3.4-2" stroke="#ffffff" stroke-opacity="0.75" stroke-width="1.35" stroke-linecap="round"/>',
  },
  {
    id: 'app-steam',
    label: 'Steam',
    pack: 'apps',
    mode: 'cartoon',
    keywords: ['steam'],
    svgBody:
      '<circle cx="12" cy="12" r="9.1" fill="#1e3a8a" stroke="INK" stroke-width="1.55"/><line x1="5.2" y1="12.2" x2="10.2" y2="14.5" stroke="#ffffff" stroke-width="2.4" stroke-linecap="round"/><line x1="10.6" y1="14" x2="14.2" y2="9.3" stroke="#ffffff" stroke-width="2.4" stroke-linecap="round"/><circle cx="14.5" cy="9.2" r="2.7" fill="#ffffff" stroke="INK" stroke-width="1.2"/><circle cx="14.5" cy="9.2" r="1.2" fill="#1e3a8a"/><circle cx="10.2" cy="14.5" r="2.2" fill="#ffffff" stroke="INK" stroke-width="1.1"/>',
  },
];

export function findBestGlyphForApp(
  app: { name: string; packageName?: string },
  symbols: GlyphSymbol[]
): GlyphSymbol | null {
  const haystack = `${app.name} ${app.packageName || ''}`.toLowerCase();
  for (const sym of symbols) {
    if (sym.keywords?.some((kw) => haystack.includes(kw.toLowerCase()))) {
      return sym;
    }
  }
  const normalizedLabel = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
  const appNorm = normalizedLabel(app.name);
  if (!appNorm) return null;
  return (
    symbols.find((sym) => {
      const lbl = normalizedLabel(sym.label);
      return lbl.length >= 3 && (appNorm.includes(lbl) || lbl.includes(appNorm));
    }) || null
  );
}

export function buildSymbolSvgInner(
  symbol: GlyphSymbol,
  primaryColor: string,
  secondaryColor: string,
  accentColor = '#fb7185'
): string {
  if (symbol.mode === 'cartoon') {
    return symbol.svgBody
      .replaceAll('INK', '#141419')
      .replaceAll('PRIMARY', primaryColor)
      .replaceAll('SECONDARY', secondaryColor)
      .replaceAll('ACCENT', accentColor);
  }
  if (symbol.mode === 'duotone' || symbol.mode === 'sticker') {
    return symbol.svgBody
      .replaceAll('PRIMARY', primaryColor)
      .replaceAll('SECONDARY', secondaryColor)
      .replaceAll('ACCENT', accentColor);
  }
  return symbol.svgBody;
}

export async function renderGlyphToPickedImage(
  symbol: GlyphSymbol,
  theme: PackColorTheme
): Promise<PickedImage> {
  const size = 512;
  const secondary = theme.secondary || 'rgba(255,255,255,0.24)';
  const accent = theme.accent || '#fb7185';
  const inner = buildSymbolSvgInner(symbol, theme.fg, secondary, accent);

  const bgMarkup = theme.bgEnd
    ? `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${theme.bg}"/><stop offset="100%" stop-color="${theme.bgEnd}"/></linearGradient></defs><rect width="512" height="512" fill="url(#g)"/>`
    : `<rect width="512" height="512" fill="${theme.bg}"/>`;

  const groupAttrs =
    symbol.mode === 'stroke'
      ? `fill="none" stroke="${theme.fg}" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"`
      : symbol.mode === 'fill'
      ? `fill="${theme.fg}" stroke="none"`
      : `stroke-linecap="round" stroke-linejoin="round"`;

  const scaleFactor =
    symbol.mode === 'cartoon' ? 13.5 : symbol.mode === 'sticker' ? 12 : 10.6667;
  const offset =
    symbol.mode === 'cartoon' ? 94 : symbol.mode === 'sticker' ? 112 : 128;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 512 512">
    ${bgMarkup}
    <g transform="translate(${offset},${offset}) scale(${scaleFactor})" ${groupAttrs}>
      ${inner}
    </g>
  </svg>`;

  const svgBlob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
  const svgUrl = URL.createObjectURL(svgBlob);

  try {
    const pngDataUrl = await new Promise<string>((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('No canvas context'));
          return;
        }
        ctx.drawImage(img, 0, 0, size, size);
        resolve(canvas.toDataURL('image/png'));
      };
      img.onerror = () => reject(new Error('SVG render error'));
      img.src = svgUrl;
    });
    return { src: pngDataUrl, width: size, height: size };
  } finally {
    URL.revokeObjectURL(svgUrl);
  }
}
