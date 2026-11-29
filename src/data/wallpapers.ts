import monolithGlassBgUrl from '../assets/images/monolith_glass_bg_1795874036522.jpg';
import { CustomWallpaperConfig } from '../types';
import { hexToRgb } from './themes';

export interface WallpaperPreset {
  id: string;
  name: string;
  subtitle: string;
  previewCss: string;
  customConfig?: CustomWallpaperConfig;
}

export const WALLPAPER_PRESETS: WallpaperPreset[] = [
  {
    id: 'monolith-glass',
    name: 'Monolith',
    subtitle: 'Frosted rays & ripples',
    previewCss: `url("${monolithGlassBgUrl}") center / cover no-repeat, #000000`,
  },
  {
    id: 'blackhole',
    name: 'Blackhole',
    subtitle: 'Event horizon ring',
    previewCss:
      'radial-gradient(circle at 50% 45%, #000000 0%, #000000 18%, rgba(255,255,255,0.42) 21.5%, rgba(255,255,255,0.12) 28%, rgba(255,255,255,0.03) 44%, #050506 68%, #000000 100%)',
  },
  {
    id: 'pure-void',
    name: 'Pure Void',
    subtitle: 'AMOLED black',
    previewCss:
      'radial-gradient(circle at 50% 42%, rgba(255,255,255,0.06) 0%, rgba(11,11,12,1) 62%, #000000 100%)',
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
  {
    id: 'contour-arcs',
    name: 'Contour',
    subtitle: 'Fine orbital lines',
    previewCss:
      'repeating-radial-gradient(circle at 50% 50%, rgba(255,255,255,0.06) 0px, rgba(255,255,255,0.06) 1px, transparent 1px, transparent 22px), #0a0a0c',
  },
];

export function buildWallpaperCss(cfg: CustomWallpaperConfig): string {
  if (cfg.mode === 'preset') {
    const found = WALLPAPER_PRESETS.find((w) => w.id === cfg.presetId);
    if (found) return found.previewCss;
  }

  if (cfg.mode === 'photo' && cfg.photoDataUrl) {
    return `linear-gradient(to bottom, rgba(0,0,0,0.18), rgba(0,0,0,0.45)), url("${cfg.photoDataUrl}") center / cover no-repeat, ${cfg.baseHex}`;
  }

  const g1 = hexToRgb(cfg.glow1Hex);
  const g2 = hexToRgb(cfg.glow2Hex);
  return `radial-gradient(circle at 28% 26%, rgba(${g1.r},${g1.g},${g1.b},0.38) 0%, transparent 56%), radial-gradient(circle at 76% 74%, rgba(${g2.r},${g2.g},${g2.b},0.26) 0%, transparent 58%), ${cfg.baseHex}`;
}

export function wallpaperConfigToPreset(
  cfg: CustomWallpaperConfig,
  label = 'Custom Theme'
): WallpaperPreset {
  if (cfg.mode === 'preset') {
    const found = WALLPAPER_PRESETS.find((w) => w.id === cfg.presetId);
    if (found) return found;
  }

  return {
    id: cfg.mode === 'photo' ? 'custom-photo' : 'custom-mesh',
    name: label,
    subtitle: cfg.mode === 'photo' ? 'Custom photo' : 'Custom gradient',
    previewCss: buildWallpaperCss(cfg),
    customConfig: cfg,
  };
}

export function renderWallpaperBlob(input: string | WallpaperPreset): Promise<Blob | null> {
  return new Promise((resolve) => {
    const w = 1080;
    const h = 2400;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      resolve(null);
      return;
    }

    const customCfg = typeof input === 'string' ? undefined : input.customConfig;
    const id = typeof input === 'string' ? input : input.id;

    ctx.fillStyle = customCfg?.baseHex || '#070708';
    ctx.fillRect(0, 0, w, h);

    const drawGlow = (x: number, y: number, r: number, color: string) => {
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, color);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    };

    if (customCfg?.mode === 'photo' && customCfg.photoDataUrl) {
      const img = new Image();
      img.onload = () => {
        const imgRatio = img.width / Math.max(1, img.height);
        const boxRatio = w / h;
        let dw = w;
        let dh = h;
        if (imgRatio > boxRatio) {
          dw = h * imgRatio;
        } else {
          dh = w / imgRatio;
        }
        ctx.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);
        canvas.toBlob((blob) => resolve(blob), 'image/png');
      };
      img.onerror = () => {
        canvas.toBlob((blob) => resolve(blob), 'image/png');
      };
      img.src = customCfg.photoDataUrl;
      return;
    }

    if (customCfg?.mode === 'mesh') {
      const g1 = hexToRgb(customCfg.glow1Hex);
      const g2 = hexToRgb(customCfg.glow2Hex);
      ctx.fillStyle = customCfg.baseHex;
      ctx.fillRect(0, 0, w, h);
      drawGlow(w * 0.28, h * 0.26, w * 0.9, `rgba(${g1.r},${g1.g},${g1.b},0.38)`);
      drawGlow(w * 0.76, h * 0.74, w * 0.85, `rgba(${g2.r},${g2.g},${g2.b},0.26)`);
      canvas.toBlob((blob) => resolve(blob), 'image/png');
      return;
    }

    if (id === 'monolith-glass') {
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, w, h);
      const img = new Image();
      img.onload = () => {
        const imgRatio = img.width / Math.max(1, img.height);
        const boxRatio = w / h;
        let dw = w;
        let dh = h;
        if (imgRatio > boxRatio) {
          dw = h * imgRatio;
        } else {
          dh = w / imgRatio;
        }
        ctx.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);
        canvas.toBlob((blob) => resolve(blob), 'image/png');
      };
      img.onerror = () => {
        canvas.toBlob((blob) => resolve(blob), 'image/png');
      };
      img.src = monolithGlassBgUrl;
      return;
    }

    if (id === 'blackhole') {
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, w, h);

      const cx = w * 0.5;
      const cy = h * 0.45;
      const horizonR = w * 0.21;

      const outer = ctx.createRadialGradient(cx, cy, horizonR * 0.9, cx, cy, w * 0.72);
      outer.addColorStop(0, 'rgba(255,255,255,0.34)');
      outer.addColorStop(0.18, 'rgba(255,255,255,0.14)');
      outer.addColorStop(0.45, 'rgba(255,255,255,0.035)');
      outer.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = outer;
      ctx.fillRect(0, 0, w, h);

      ctx.beginPath();
      ctx.arc(cx, cy, horizonR, 0, Math.PI * 2);
      ctx.fillStyle = '#000000';
      ctx.fill();

      ctx.beginPath();
      ctx.arc(cx, cy, horizonR + 3, 0, Math.PI * 2);
      ctx.lineWidth = 5;
      ctx.strokeStyle = 'rgba(255,255,255,0.52)';
      ctx.stroke();
    } else if (id === 'pure-void') {
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, w, h);
      drawGlow(w * 0.5, h * 0.42, w * 0.75, 'rgba(255,255,255,0.06)');
    } else if (id === 'cobalt-aura') {
      ctx.fillStyle = '#070b14';
      ctx.fillRect(0, 0, w, h);
      drawGlow(w * 0.28, h * 0.28, w * 0.85, 'rgba(59,130,246,0.34)');
      drawGlow(w * 0.75, h * 0.74, w * 0.8, 'rgba(37,99,235,0.22)');
    } else if (id === 'violet-bloom') {
      ctx.fillStyle = '#0a0712';
      ctx.fillRect(0, 0, w, h);
      drawGlow(w * 0.7, h * 0.28, w * 0.85, 'rgba(139,92,246,0.34)');
      drawGlow(w * 0.25, h * 0.76, w * 0.8, 'rgba(192,132,252,0.18)');
    } else if (id === 'emerald-mist') {
      ctx.fillStyle = '#050d0a';
      ctx.fillRect(0, 0, w, h);
      drawGlow(w * 0.3, h * 0.65, w * 0.85, 'rgba(16,185,129,0.28)');
      drawGlow(w * 0.75, h * 0.24, w * 0.75, 'rgba(52,211,153,0.16)');
    } else if (id === 'rose-ember') {
      ctx.fillStyle = '#10070a';
      ctx.fillRect(0, 0, w, h);
      drawGlow(w * 0.68, h * 0.35, w * 0.85, 'rgba(244,63,94,0.32)');
      drawGlow(w * 0.22, h * 0.78, w * 0.8, 'rgba(251,113,133,0.16)');
    } else if (id === 'amber-dusk') {
      ctx.fillStyle = '#0e0a05';
      ctx.fillRect(0, 0, w, h);
      drawGlow(w * 0.5, h * 0.34, w * 0.85, 'rgba(245,158,11,0.28)');
      drawGlow(w * 0.5, h * 0.85, w * 0.75, 'rgba(251,191,36,0.14)');
    } else if (id === 'obsidian-mist') {
      drawGlow(w * 0.2, h * 0.25, w * 0.7, 'rgba(255,255,255,0.15)');
      drawGlow(w * 0.82, h * 0.74, w * 0.75, 'rgba(255,255,255,0.11)');
    } else if (id === 'contour-arcs') {
      ctx.strokeStyle = 'rgba(255,255,255,0.065)';
      ctx.lineWidth = 2;
      for (let r = 80; r < h; r += 76) {
        ctx.beginPath();
        ctx.arc(w / 2, h * 0.48, r, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    canvas.toBlob((blob) => resolve(blob), 'image/png');
  });
}

export async function renderWallpaperPng(
  wallpaper: string | WallpaperPreset,
  name: string
): Promise<void> {
  const blob = await renderWallpaperBlob(wallpaper);
  if (!blob) return;
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.download = `glyph-wallpaper-${slug}.png`;
  link.href = url;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}
