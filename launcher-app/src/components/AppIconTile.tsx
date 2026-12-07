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
import { IconShape, InstalledApp } from '../types';
import { HomeItem } from '../utils/fluixDefaults';
import { LauncherAccent } from '../utils/launcherThemes';

interface AppIconTileProps {
  item: HomeItem;
  resolvedApp?: InstalledApp;
  appSizePercent: number;
  defaultShape: IconShape;
  monoIcons: boolean;
  glassIcons: boolean;
  showLabel: boolean;
  accent: LauncherAccent;
  baseIconPx?: number;
  isDragging?: boolean;
  onTap: () => void;
  onStartDrag: (clientX: number, clientY: number) => void;
  onLongPressAction: () => void;
}

const SHAPE_RADIUS: Record<IconShape, string> = {
  squircle: '26%',
  circle: '9999px',
  square: '16%',
};

function FallbackGlyph({ iconKey, label }: { iconKey: string; label: string }) {
  const key = `${iconKey} ${label}`.toLowerCase();
  const cls = 'h-[48%] w-[48%] text-white';
  if (key.includes('phone') || key.includes('dialer')) return <Phone className={cls} strokeWidth={1.8} />;
  if (key.includes('message') || key.includes('whatsapp') || key.includes('telegram'))
    return <MessageCircle className={cls} strokeWidth={1.8} />;
  if (key.includes('chrome') || key.includes('browser') || key.includes('compass'))
    return <Compass className={cls} strokeWidth={1.8} />;
  if (key.includes('camera')) return <Camera className={cls} strokeWidth={1.8} />;
  if (key.includes('photo') || key.includes('image')) return <Image className={cls} strokeWidth={1.8} />;
  if (key.includes('music') || key.includes('spotify')) return <Music className={cls} strokeWidth={1.8} />;
  if (key.includes('youtube') || key.includes('play')) return <Play className={cls} strokeWidth={1.8} />;
  if (key.includes('clock')) return <Clock className={cls} strokeWidth={1.8} />;
  if (key.includes('calendar')) return <Calendar className={cls} strokeWidth={1.8} />;
  if (key.includes('note') || key.includes('keep') || key.includes('file-text'))
    return <FileText className={cls} strokeWidth={1.8} />;
  if (key.includes('map')) return <MapPin className={cls} strokeWidth={1.8} />;
  if (key.includes('file') || key.includes('folder')) return <Folder className={cls} strokeWidth={1.8} />;
  if (key.includes('setting')) return <Settings className={cls} strokeWidth={1.8} />;
  if (key.includes('store')) return <ShoppingBag className={cls} strokeWidth={1.8} />;
  if (key.includes('calc')) return <Calculator className={cls} strokeWidth={1.8} />;
  if (key.includes('mail') || key.includes('gm')) return <Mail className={cls} strokeWidth={1.8} />;
  if (key.includes('glyph') || key.includes('sparkle'))
    return <Sparkles className={cls} strokeWidth={1.8} />;
  if (key.includes('bell')) return <Bell className={cls} strokeWidth={1.8} />;
  return (
    <span className="text-[14px] font-bold tracking-tight text-white">
      {(label || 'AP').slice(0, 2).toUpperCase()}
    </span>
  );
}

/**
 * Renders both 1x1 system apps (`type === 'app'`) and 1x1 pinned shortcuts (`type === 'shortcut'`)
 * at identical grid bounds and visual size, scaled proportionally by `appSizePercent` (85-200%).
 */
export function AppIconTile({
  item,
  resolvedApp,
  appSizePercent,
  defaultShape,
  monoIcons,
  glassIcons,
  showLabel,
  accent,
  baseIconPx = 44,
  isDragging = false,
  onTap,
  onStartDrag,
  onLongPressAction,
}: AppIconTileProps) {
  const holdTimer = useRef<number | null>(null);
  const startPos = useRef<{ x: number; y: number } | null>(null);
  const heldRef = useRef(false);

  const scaleFactor = appSizePercent / 100;
  const visualPx = Math.round(baseIconPx * scaleFactor);
  const iconSrc = item.iconDataUrl || resolvedApp?.iconDataUrl;
  const tint = item.customTint || accent.hex;

  const clearHold = () => {
    if (holdTimer.current !== null) {
      window.clearTimeout(holdTimer.current);
      holdTimer.current = null;
    }
  };

  const handlePointerDown = (e: PointerEvent<HTMLButtonElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    heldRef.current = false;
    startPos.current = { x: e.clientX, y: e.clientY };
    clearHold();
    holdTimer.current = window.setTimeout(() => {
      heldRef.current = true;
      if (startPos.current) {
        onStartDrag(startPos.current.x, startPos.current.y);
      }
    }, 280);
  };

  const handlePointerMove = (e: PointerEvent<HTMLButtonElement>) => {
    if (!startPos.current || heldRef.current) return;
    if (
      Math.abs(e.clientX - startPos.current.x) > 12 ||
      Math.abs(e.clientY - startPos.current.y) > 12
    ) {
      clearHold();
      startPos.current = null;
    }
  };

  const handleClick = () => {
    clearHold();
    if (heldRef.current) {
      heldRef.current = false;
      return;
    }
    onTap();
  };

  return (
    <button
      type="button"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={() => {
        clearHold();
        startPos.current = null;
      }}
      onPointerCancel={() => {
        clearHold();
        startPos.current = null;
      }}
      onContextMenu={(e) => {
        e.preventDefault();
        clearHold();
        onLongPressAction();
      }}
      onClick={handleClick}
      className={`group relative flex h-full w-full cursor-pointer select-none flex-col items-center justify-center gap-1 overflow-visible rounded-xl p-0.5 transition-opacity duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 ${
        isDragging ? 'opacity-20' : 'opacity-100'
      }`}
    >
      <div
        style={{
          width: `${baseIconPx}px`,
          height: `${baseIconPx}px`,
          transform: `scale(${scaleFactor})`,
          borderRadius: SHAPE_RADIUS[defaultShape],
          borderColor: glassIcons && item.customTint ? `${tint}66` : undefined,
        }}
        className={`relative flex shrink-0 items-center justify-center overflow-hidden transition-transform duration-150 group-active:scale-90 ${
          iconSrc && !glassIcons
            ? 'bg-transparent'
            : glassIcons
            ? 'border border-white/[0.22] bg-white/[0.06] shadow-[0_10px_24px_rgba(0,0,0,0.62),inset_0_1px_0_rgba(255,255,255,0.2)] backdrop-blur-xl'
            : 'border border-white/[0.12] bg-[#111113]'
        }`}
      >
        {iconSrc ? (
          <img
            src={iconSrc}
            alt={item.label || 'App'}
            draggable={false}
            style={{
              filter: monoIcons ? 'grayscale(100%) contrast(1.12)' : 'none',
            }}
            className="h-full w-full object-cover"
          />
        ) : (
          <FallbackGlyph iconKey={item.iconKey} label={item.label || resolvedApp?.name || ''} />
        )}
      </div>

      {showLabel && item.label && (
        <span
          style={{
            marginTop: `${Math.max(2, Math.round((visualPx - baseIconPx) * 0.42))}px`,
          }}
          className="relative z-10 max-w-full truncate px-0.5 text-center text-[10.5px] font-medium leading-tight tracking-[-0.01em] text-zinc-100 drop-shadow-[0_1px_3px_rgba(0,0,0,0.95)]"
        >
          {item.label}
        </span>
      )}
    </button>
  );
}
