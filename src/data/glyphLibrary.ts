import { PickedImage } from '../types';

export type GlyphPackId = 'minimal' | 'solid' | 'duotone' | 'abstract';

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
}

export interface GlyphSymbol {
  id: string;
  label: string;
  pack: GlyphPackId;
  svgBody: string;
  mode: 'stroke' | 'fill' | 'duotone';
}

export const GLYPH_PACKS: GlyphPackMeta[] = [
  { id: 'minimal', name: 'Minimal Line', description: 'Crisp fine-line icons' },
  { id: 'solid', name: 'Solid Bold', description: 'High-contrast filled glyphs' },
  { id: 'duotone', name: 'Duotone', description: 'Layered translucent accents' },
  { id: 'abstract', name: 'Abstract Neo', description: 'Geometric & orbital marks' },
];

export const PACK_COLOR_THEMES: PackColorTheme[] = [
  { id: 'obsidian', name: 'Obsidian', bg: '#121215', fg: '#ffffff', secondary: 'rgba(255,255,255,0.22)' },
  { id: 'chalk', name: 'Chalk', bg: '#f4f4f5', fg: '#0b0b0c', secondary: 'rgba(11,11,12,0.18)' },
  { id: 'cobalt', name: 'Cobalt', bg: '#0c1b36', bgEnd: '#172554', fg: '#60a5fa', secondary: 'rgba(96,165,250,0.28)' },
  { id: 'emerald', name: 'Emerald', bg: '#062019', bgEnd: '#064e3b', fg: '#34d399', secondary: 'rgba(52,211,153,0.28)' },
  { id: 'violet', name: 'Violet', bg: '#1b1136', bgEnd: '#3b0764', fg: '#c084fc', secondary: 'rgba(192,132,252,0.28)' },
  { id: 'amber', name: 'Amber', bg: '#261705', bgEnd: '#451a03', fg: '#fbbf24', secondary: 'rgba(251,191,36,0.28)' },
  { id: 'rose', name: 'Rose', bg: '#2b0b16', bgEnd: '#4c0519', fg: '#fb7185', secondary: 'rgba(251,113,133,0.28)' },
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
];

export function buildSymbolSvgInner(
  symbol: GlyphSymbol,
  primaryColor: string,
  secondaryColor: string
): string {
  if (symbol.mode === 'duotone') {
    return symbol.svgBody
      .replaceAll('PRIMARY', primaryColor)
      .replaceAll('SECONDARY', secondaryColor);
  }
  return symbol.svgBody;
}

export async function renderGlyphToPickedImage(
  symbol: GlyphSymbol,
  theme: PackColorTheme
): Promise<PickedImage> {
  const size = 512;
  const secondary = theme.secondary || 'rgba(255,255,255,0.24)';
  const inner = buildSymbolSvgInner(symbol, theme.fg, secondary);

  const bgMarkup = theme.bgEnd
    ? `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${theme.bg}"/><stop offset="100%" stop-color="${theme.bgEnd}"/></linearGradient></defs><rect width="512" height="512" fill="url(#g)"/>`
    : `<rect width="512" height="512" fill="${theme.bg}"/>`;

  const groupAttrs =
    symbol.mode === 'stroke'
      ? `fill="none" stroke="${theme.fg}" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"`
      : symbol.mode === 'fill'
      ? `fill="${theme.fg}" stroke="none"`
      : '';

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 512 512">
    ${bgMarkup}
    <g transform="translate(128,128) scale(10.6667)" ${groupAttrs}>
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
