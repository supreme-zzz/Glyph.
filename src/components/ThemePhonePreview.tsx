import { Camera, Clock, Compass, MessageCircle, Music, Phone, Search, Settings } from 'lucide-react';
import { useEffect, useState } from 'react';
import { buildThemeAccent, getContrastingTextHex } from '../data/themes';
import { buildWallpaperCss } from '../data/wallpapers';
import { GlyphTheme, IconShape } from '../types';
import { getCssFilterString } from '../utils/iconExport';
import { loadRemoveWatermark } from '../utils/watermarkStorage';

interface ThemePhonePreviewProps {
  theme: GlyphTheme;
  compact?: boolean;
  hideWatermark?: boolean;
}

const SHAPE_RADIUS: Record<IconShape, string> = {
  squircle: '12px',
  circle: '9999px',
  square: '5px',
};

const SAMPLE_APPS = [
  { name: 'Clock', icon: Clock },
  { name: 'Camera', icon: Camera },
  { name: 'Music', icon: Music },
  { name: 'Settings', icon: Settings },
];

export function ThemePhonePreview({
  theme,
  compact = false,
  hideWatermark,
}: ThemePhonePreviewProps) {
  const [storedHideWatermark, setStoredHideWatermark] = useState<boolean>(() =>
    loadRemoveWatermark()
  );

  useEffect(() => {
    const sync = () => setStoredHideWatermark(loadRemoveWatermark());
    window.addEventListener('glyph-watermark-changed', sync);
    return () => window.removeEventListener('glyph-watermark-changed', sync);
  }, []);

  const shouldHideWatermark = hideWatermark ?? storedHideWatermark;
  const accent = buildThemeAccent(theme.accentId, theme.accentHex);
  const wallpaperCss = buildWallpaperCss(theme.wallpaper);
  const { shape, filter, plateColor, rimBorder, padding } = theme.iconStyle;

  const isLightPlate = getContrastingTextHex(plateColor) === '#0b0b0c';
  const iconGlyphColor = isLightPlate ? '#0b0b0c' : '#ffffff';

  const isLightWidget =
    theme.widgetSurface === 'chalk' ||
    (theme.widgetSurface === 'accent' && accent.onAccentHex !== '#ffffff');

  const widgetBg =
    theme.widgetSurface === 'oled'
      ? '#000000'
      : theme.widgetSurface === 'chalk'
      ? '#f4f4f6'
      : theme.widgetSurface === 'accent'
      ? accent.hex
      : theme.widgetSurface === 'wallpaper'
      ? 'rgba(255, 255, 255, 0.065)'
      : '#161619';

  const widgetTextColor = isLightWidget ? '#0b0b0c' : '#ffffff';
  const widgetMutedColor = isLightWidget ? 'rgba(11,11,12,0.58)' : 'rgba(255,255,255,0.58)';
  const widgetRadius =
    theme.widgetCorners === 'pill'
      ? '20px'
      : theme.widgetCorners === 'square'
      ? '8px'
      : '15px';
  const widgetFontClass =
    theme.widgetFont === 'serif'
      ? 'font-serif'
      : theme.widgetFont === 'mono'
      ? 'font-mono'
      : '';

  const isBlackhole =
    theme.wallpaper.mode === 'preset' && theme.wallpaper.presetId === 'blackhole';

  const iconPadPx = Math.round((padding / 28) * (compact ? 7 : 10));

  return (
    <div
      style={{ background: wallpaperCss }}
      className={`relative w-full overflow-hidden border border-white/[0.14] shadow-[0_18px_40px_rgba(0,0,0,0.55)] ${
        compact ? 'rounded-[22px] p-3' : 'max-w-[276px] rounded-[28px] p-4'
      }`}
    >
      {isBlackhole && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-75">
          <div
            className={`${compact ? 'h-20 w-20' : 'h-28 w-28'} rounded-full border border-white/35 bg-black shadow-[0_0_24px_rgba(255,255,255,0.22)]`}
          />
        </div>
      )}

      {/* Status bar */}
      <div
        className={`relative z-10 flex items-center justify-between px-1 font-semibold text-zinc-200 tabular-nums ${
          compact ? 'mb-2.5 text-[9px]' : 'mb-3.5 text-[10px]'
        }`}
      >
        <span>9:41</span>
        <div className="h-1 w-6 rounded-full bg-white/25" />
        <span>5G</span>
      </div>

      {/* Starter widget preview */}
      <div
        style={{
          backgroundColor: widgetBg,
          color: widgetTextColor,
          borderRadius: widgetRadius,
        }}
        className={`relative z-10 border ${
          isLightWidget
            ? 'border-black/15'
            : theme.widgetSurface === 'wallpaper'
            ? 'border-white/[0.2] shadow-[inset_0_1px_0_rgba(255,255,255,0.16)]'
            : 'border-white/[0.14]'
        } ${widgetFontClass} ${compact ? 'mb-2.5 p-2.5' : 'mb-3.5 p-3'}`}
      >
        <div className="flex items-center justify-between">
          <span
            style={{
              color:
                theme.widgetSurface === 'accent' ? accent.onAccentHex : accent.hex,
            }}
            className={`font-bold uppercase tracking-wider ${
              compact ? 'text-[8px]' : 'text-[9px]'
            }`}
          >
            {theme.widgetType}
          </span>
          {!shouldHideWatermark && (
            <span
              style={{ color: widgetMutedColor }}
              className={compact ? 'text-[8px]' : 'text-[9px]'}
            >
              Glyph
            </span>
          )}
        </div>

        <div
          className={`mt-1 truncate font-extrabold leading-tight ${
            compact ? 'text-[14px]' : 'text-[17px]'
          }`}
        >
          {theme.widgetType === 'clock'
            ? '09:41'
            : theme.widgetType === 'battery'
            ? '84%'
            : theme.widgetType === 'countdown'
            ? '14d'
            : theme.widgetType === 'calendar'
            ? 'Thu 27'
            : theme.widgetQuote || 'Stay sharp.'}
        </div>
        {theme.widgetType !== 'note' && (
          <div
            style={{ color: widgetMutedColor }}
            className={`mt-0.5 truncate font-medium ${
              compact ? 'text-[9px]' : 'text-[10px]'
            }`}
          >
            {theme.widgetQuote || theme.name}
          </div>
        )}
      </div>

      {/* Styled App Icons Row */}
      <div className={`relative z-10 grid grid-cols-4 ${compact ? 'gap-2' : 'gap-2.5'}`}>
        {SAMPLE_APPS.map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.name} className="flex flex-col items-center gap-1">
              <div
                style={{
                  borderRadius: SHAPE_RADIUS[shape],
                  backgroundColor: plateColor,
                  padding: `${iconPadPx}px`,
                  filter: getCssFilterString(filter),
                }}
                className={`flex aspect-square w-full items-center justify-center overflow-hidden shadow-md ${
                  rimBorder
                    ? isLightPlate
                      ? 'border border-black/30'
                      : 'border border-white/40'
                    : 'border border-white/[0.15]'
                }`}
              >
                <Icon
                  style={{ color: iconGlyphColor }}
                  className={compact ? 'h-4 w-4' : 'h-[18px] w-[18px]'}
                  strokeWidth={1.9}
                />
              </div>
              {!compact && (
                <span className="w-full truncate text-center text-[9px] font-medium text-zinc-200">
                  {item.name}
                </span>
              )}
            </div>
          );
        })}
      </div>

      {/* Bottom Dock */}
      <div
        className={`relative z-10 flex items-center justify-around rounded-[16px] border border-white/[0.16] bg-[#121216]/85 px-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.14)] ${
          compact ? 'mt-2.5 py-1.5' : 'mt-3.5 py-2'
        }`}
      >
        <Phone className={compact ? 'h-3 w-3 text-zinc-300' : 'h-3.5 w-3.5 text-zinc-300'} />
        <MessageCircle
          className={compact ? 'h-3 w-3 text-zinc-300' : 'h-3.5 w-3.5 text-zinc-300'}
        />
        <Compass className={compact ? 'h-3 w-3 text-zinc-300' : 'h-3.5 w-3.5 text-zinc-300'} />
        <Search className={compact ? 'h-3 w-3 text-zinc-300' : 'h-3.5 w-3.5 text-zinc-300'} />
      </div>
    </div>
  );
}
