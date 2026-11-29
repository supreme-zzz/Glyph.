import { Camera, Clock, Compass, MessageCircle, Music, Phone, Search, Settings } from 'lucide-react';
import { getContrastingTextHex } from '../data/themes';
import { WallpaperPreset } from '../data/wallpapers';
import { IconShape, IconStyleConfig } from '../types';
import { getCssFilterString } from '../utils/iconExport';

interface HomeGridPreviewProps {
  imageSrc: string;
  label: string;
  styleConfig: IconStyleConfig;
  wallpaper: WallpaperPreset;
  onChangeWallpaper?: () => void;
}

const SHAPE_RADIUS: Record<IconShape, string> = {
  squircle: '14px',
  circle: '9999px',
  square: '6px',
};

const DUMMY_GRID_APPS = [
  { name: 'Clock', icon: Clock },
  { name: 'Camera', icon: Camera },
  { name: 'Music', icon: Music },
  { name: 'Settings', icon: Settings },
  { name: 'Notes', icon: MessageCircle },
];

export function HomeGridPreview({
  imageSrc,
  label,
  styleConfig,
  wallpaper,
  onChangeWallpaper,
}: HomeGridPreviewProps) {
  const { shape, filter, padding, plateColor, rimBorder } = styleConfig;
  const paddingPx = Math.round((padding / 100) * 52);
  const isLightPlate = getContrastingTextHex(plateColor) === '#0b0b0c';

  return (
    <div className="flex w-full flex-col items-center">
      <div
        style={{ background: wallpaper.previewCss }}
        className="w-full max-w-[296px] rounded-[28px] border border-white/[0.16] p-4 shadow-[0_24px_56px_rgba(0,0,0,0.72),inset_0_1px_0_rgba(255,255,255,0.12)] transition-all duration-300"
      >
        <div className="mb-4 flex items-center justify-between px-1 text-[11px] font-semibold text-zinc-200 tabular-nums">
          <span>9:41</span>
          <div className="h-1.5 w-8 rounded-full bg-white/25" />
          <span>5G</span>
        </div>

        <div className="grid grid-cols-4 gap-3">
          {DUMMY_GRID_APPS.slice(0, 2).map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.name} className="flex flex-col items-center gap-1.5 opacity-80">
                <div
                  style={{ borderRadius: SHAPE_RADIUS[shape] }}
                  className="flex h-[52px] w-[52px] items-center justify-center border border-white/[0.2] bg-white/[0.07] text-zinc-100 shadow-[0_8px_20px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.18)] backdrop-blur-md"
                >
                  <Icon className="h-5 w-5" strokeWidth={1.8} />
                </div>
                <span className="w-full truncate text-center text-[10px] text-zinc-300">
                  {item.name}
                </span>
              </div>
            );
          })}

          <div className="flex flex-col items-center gap-1.5">
            <div
              style={{
                borderRadius: SHAPE_RADIUS[shape],
                backgroundColor: plateColor,
                padding: `${paddingPx}px`,
              }}
              className={`flex h-[52px] w-[52px] items-center justify-center overflow-hidden shadow-[0_12px_26px_rgba(0,0,0,0.55),inset_0_1px_0_rgba(255,255,255,0.2)] ${
                rimBorder
                  ? isLightPlate
                    ? 'border border-black/30'
                    : 'border border-white/50'
                  : 'border border-white/[0.22]'
              }`}
            >
              <img
                src={imageSrc}
                alt={label}
                referrerPolicy="no-referrer"
                style={{ filter: getCssFilterString(filter) }}
                className="h-full w-full rounded-[6px] object-cover"
              />
            </div>
            <span className="w-full truncate text-center text-[10px] font-semibold text-white">
              {label}
            </span>
          </div>

          {DUMMY_GRID_APPS.slice(2, 3).map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.name} className="flex flex-col items-center gap-1.5 opacity-80">
                <div
                  style={{ borderRadius: SHAPE_RADIUS[shape] }}
                  className="flex h-[52px] w-[52px] items-center justify-center border border-white/[0.2] bg-white/[0.07] text-zinc-100 shadow-[0_8px_20px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.18)] backdrop-blur-md"
                >
                  <Icon className="h-5 w-5" strokeWidth={1.8} />
                </div>
                <span className="w-full truncate text-center text-[10px] text-zinc-300">
                  {item.name}
                </span>
              </div>
            );
          })}
        </div>

        <div className="mt-5 flex items-center justify-around rounded-[20px] border border-white/[0.16] bg-white/[0.06] px-3 py-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.14)] backdrop-blur-md">
          <Phone className="h-4 w-4 text-zinc-200" />
          <MessageCircle className="h-4 w-4 text-zinc-200" />
          <Compass className="h-4 w-4 text-zinc-200" />
          <Search className="h-4 w-4 text-zinc-200" />
        </div>
      </div>

      {onChangeWallpaper && (
        <button
          type="button"
          onClick={onChangeWallpaper}
          className="mt-2.5 cursor-pointer text-[12px] font-medium text-zinc-400 transition-colors hover:text-white"
        >
          Wallpaper: <span className="font-semibold text-zinc-200">{wallpaper.name}</span> · Change
        </button>
      )}
    </div>
  );
}
