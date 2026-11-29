import {
  Bell,
  Calculator,
  Calendar,
  Camera,
  Clock,
  Compass,
  FileText,
  Folder,
  Image,
  Mail,
  MapPin,
  MessageCircle,
  Music,
  Phone,
  Play,
  Settings,
  ShoppingBag,
  Sparkles,
} from 'lucide-react';
import { PointerEvent, useRef } from 'react';
import { CustomAppOverride, IconFilter, IconShape, InstalledApp } from '../types';

interface AppIconTileProps {
  app?: InstalledApp;
  folderName?: string;
  folderApps?: InstalledApp[];
  override?: CustomAppOverride;
  overridesMap?: Record<string, CustomAppOverride>;
  sizePx: number;
  defaultShape: IconShape;
  monoIcons: boolean;
  glassIcons: boolean;
  showLabel: boolean;
  onTap: () => void;
  onLongPress: () => void;
}

const SHAPE_RADIUS: Record<IconShape, string> = {
  squircle: '16px',
  circle: '9999px',
  square: '8px',
};

function getFilterCss(filter: IconFilter): string {
  if (filter === 'bw') return 'grayscale(100%) contrast(1.08)';
  if (filter === 'contrast') return 'grayscale(100%) contrast(1.35)';
  if (filter === 'invert') return 'grayscale(100%) invert(1) contrast(1.08)';
  return 'none';
}

function FallbackGlyph({ name, packageName }: { name: string; packageName: string }) {
  const key = `${name} ${packageName}`.toLowerCase();
  const cls = 'h-[48%] w-[48%] text-white';
  if (key.includes('phone') || key.includes('dialer')) return <Phone className={cls} strokeWidth={1.75} />;
  if (key.includes('message') || key.includes('whatsapp') || key.includes('telegram'))
    return <MessageCircle className={cls} strokeWidth={1.75} />;
  if (key.includes('chrome') || key.includes('browser')) return <Compass className={cls} strokeWidth={1.75} />;
  if (key.includes('camera')) return <Camera className={cls} strokeWidth={1.75} />;
  if (key.includes('photo')) return <Image className={cls} strokeWidth={1.75} />;
  if (key.includes('music') || key.includes('spotify')) return <Music className={cls} strokeWidth={1.75} />;
  if (key.includes('youtube') || key.includes('play')) return <Play className={cls} strokeWidth={1.75} />;
  if (key.includes('clock')) return <Clock className={cls} strokeWidth={1.75} />;
  if (key.includes('calendar')) return <Calendar className={cls} strokeWidth={1.75} />;
  if (key.includes('note') || key.includes('keep')) return <FileText className={cls} strokeWidth={1.75} />;
  if (key.includes('map')) return <MapPin className={cls} strokeWidth={1.75} />;
  if (key.includes('file')) return <Folder className={cls} strokeWidth={1.75} />;
  if (key.includes('setting')) return <Settings className={cls} strokeWidth={1.75} />;
  if (key.includes('store')) return <ShoppingBag className={cls} strokeWidth={1.75} />;
  if (key.includes('calc')) return <Calculator className={cls} strokeWidth={1.75} />;
  if (key.includes('mail') || key.includes('gm')) return <Mail className={cls} strokeWidth={1.75} />;
  if (key.includes('glyph')) return <Sparkles className={cls} strokeWidth={1.75} />;
  if (key.includes('bell')) return <Bell className={cls} strokeWidth={1.75} />;
  return (
    <span className="text-[16px] font-bold tracking-tight text-white">
      {name.slice(0, 2).toUpperCase()}
    </span>
  );
}

export function AppIconTile({
  app,
  folderName,
  folderApps,
  override,
  overridesMap,
  sizePx,
  defaultShape,
  monoIcons,
  glassIcons,
  showLabel,
  onTap,
  onLongPress,
}: AppIconTileProps) {
  const holdTimer = useRef<number | null>(null);
  const startPos = useRef<{ x: number; y: number } | null>(null);
  const firedLongPress = useRef(false);

  const shape = override?.shape || defaultShape;
  const activeFilter: IconFilter = override?.filter || (monoIcons ? 'bw' : 'original');
  const displayLabel =
    folderName !== undefined
      ? folderName
      : override?.label !== undefined
      ? override.label
      : app?.name || '';
  const iconSrc = override?.iconDataUrl || app?.iconDataUrl;

  const clearHold = () => {
    if (holdTimer.current !== null) {
      window.clearTimeout(holdTimer.current);
      holdTimer.current = null;
    }
  };

  const handlePointerDown = (e: PointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    firedLongPress.current = false;
    startPos.current = { x: e.clientX, y: e.clientY };
    clearHold();
    holdTimer.current = window.setTimeout(() => {
      firedLongPress.current = true;
      onLongPress();
    }, 450);
  };

  const handlePointerMove = (e: PointerEvent<HTMLButtonElement>) => {
    if (!startPos.current) return;
    const dx = Math.abs(e.clientX - startPos.current.x);
    const dy = Math.abs(e.clientY - startPos.current.y);
    if (dx > 8 || dy > 8) clearHold();
  };

  const handleClick = () => {
    clearHold();
    if (firedLongPress.current) {
      firedLongPress.current = false;
      return;
    }
    onTap();
  };

  return (
    <button
      type="button"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={clearHold}
      onPointerCancel={clearHold}
      onContextMenu={(e) => {
        e.preventDefault();
        clearHold();
        onLongPress();
      }}
      onClick={handleClick}
      className="group flex w-full cursor-pointer flex-col items-center justify-start gap-1.5 rounded-xl p-1 transition-transform duration-150 active:scale-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
    >
      <div
        style={{
          width: `${sizePx}px`,
          height: `${sizePx}px`,
          borderRadius: SHAPE_RADIUS[shape],
        }}
        className={`relative flex items-center justify-center overflow-hidden transition-transform duration-200 group-hover:scale-[1.03] ${
          glassIcons
            ? 'border border-white/[0.24] bg-white/[0.06] shadow-[0_12px_28px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,255,255,0.22)] backdrop-blur-xl'
            : 'border border-white/[0.12] bg-[#111113]'
        }`}
      >
        {folderApps ? (
          <div className="grid h-full w-full grid-cols-2 grid-rows-2 gap-1 p-1.5">
            {folderApps.slice(0, 4).map((fa) => {
              const faOv = overridesMap?.[fa.packageName];
              const faSrc = faOv?.iconDataUrl || fa.iconDataUrl;
              const faFilter = faOv?.filter || (monoIcons ? 'bw' : 'original');
              return (
                <div
                  key={fa.packageName}
                  className="flex items-center justify-center overflow-hidden rounded-[5px] border border-white/[0.14] bg-white/[0.06]"
                >
                  {faSrc ? (
                    <img
                      src={faSrc}
                      alt={fa.name}
                      style={{ filter: getFilterCss(faFilter) }}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span className="text-[9px] font-bold text-zinc-200">
                      {fa.name.slice(0, 1)}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        ) : iconSrc ? (
          <img
            src={iconSrc}
            alt={displayLabel || app?.name || 'App'}
            draggable={false}
            style={{ filter: getFilterCss(activeFilter) }}
            className={
              glassIcons && !override?.iconDataUrl
                ? 'h-[74%] w-[74%] rounded-[10px] object-contain'
                : 'h-full w-full object-cover'
            }
          />
        ) : app ? (
          <FallbackGlyph name={app.name} packageName={app.packageName} />
        ) : null}
      </div>

      {showLabel && displayLabel && (
        <span className="max-w-full truncate px-0.5 text-center text-[11px] font-medium tracking-[-0.01em] text-zinc-200 drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]">
          {displayLabel}
        </span>
      )}
    </button>
  );
}
