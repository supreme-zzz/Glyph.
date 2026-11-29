import { BatteryCharging, Calendar, Clock, ImagePlus, Sparkles, Zap } from 'lucide-react';
import { WallpaperPreset } from '../data/wallpapers';
import { WidgetLiveState } from '../hooks/useWidgetLiveState';
import { ThemeAccent, WidgetConfig, WidgetCornerStyle, WidgetSize } from '../types';

interface WidgetRendererProps {
  widget: WidgetConfig;
  themeAccent: ThemeAccent;
  wallpaper: WallpaperPreset;
  liveState: WidgetLiveState;
  compact?: boolean;
  onTapPhotoPick?: () => void;
}

const CORNER_RADIUS: Record<WidgetCornerStyle, Record<WidgetSize, string>> = {
  squircle: {
    '2x1': '24px',
    '2x2': '28px',
    '4x1': '24px',
    '4x2': '28px',
  },
  pill: {
    '2x1': '36px',
    '2x2': '42px',
    '4x1': '36px',
    '4x2': '40px',
  },
  square: {
    '2x1': '12px',
    '2x2': '14px',
    '4x1': '12px',
    '4x2': '14px',
  },
};

function computeCountdownDays(dateStr: string, mode: 'until' | 'since'): number {
  const target = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(target.getTime())) return 0;
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diffDays = Math.round((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  if (mode === 'since') return Math.max(0, -diffDays);
  return Math.max(0, diffDays);
}

export function WidgetRenderer({
  widget,
  themeAccent,
  wallpaper,
  liveState,
  compact = false,
  onTapPhotoPick,
}: WidgetRendererProps) {
  const { now, batteryLevel, isCharging } = liveState;

  const isLight =
    widget.surface === 'chalk' ||
    (widget.surface === 'accent' && themeAccent.onAccentHex !== '#ffffff');

  const fgPrimary = isLight ? '#0b0b0c' : '#ffffff';
  const fgMuted = isLight ? 'rgba(11,11,12,0.58)' : 'rgba(255,255,255,0.58)';
  const accentColor =
    widget.surface === 'accent'
      ? themeAccent.onAccentHex
      : widget.useAccentText
      ? themeAccent.hex
      : fgPrimary;
  const highlightColor = widget.surface === 'accent' ? fgPrimary : themeAccent.hex;

  const fontFamily =
    widget.fontStyle === 'serif'
      ? 'Georgia, serif'
      : widget.fontStyle === 'mono'
      ? 'ui-monospace, SFMono-Regular, monospace'
      : 'var(--font-sans)';

  const surfaceStyle: React.CSSProperties = (() => {
    switch (widget.surface) {
      case 'oled':
        return { backgroundColor: '#000000' };
      case 'chalk':
        return { backgroundColor: '#f4f4f6' };
      case 'accent':
        return { backgroundColor: themeAccent.hex };
      case 'wallpaper':
        return { background: wallpaper.previewCss };
      case 'matte':
      default:
        return { backgroundColor: '#151517' };
    }
  })();

  const radius = compact ? '18px' : CORNER_RADIUS[widget.corners][widget.size];
  const isWide = widget.size === '4x1' || widget.size === '4x2';
  const isShort = widget.size === '2x1' || widget.size === '4x1';

  const aspectClass =
    widget.size === '2x2'
      ? 'aspect-square'
      : widget.size === '4x1'
      ? 'aspect-[3.2/1]'
      : widget.size === '2x1'
      ? 'aspect-[2/1]'
      : 'aspect-[1.85/1]';

  const containerWidthClass = compact
    ? 'w-full'
    : widget.size === '2x2'
    ? 'w-[178px]'
    : widget.size === '2x1'
    ? 'w-[228px]'
    : 'w-full max-w-[320px]';

  const padPx = compact ? 10 : Math.round(14 + (widget.padding / 100) * 90);

  const renderInner = () => {
    if (widget.type === 'photo') {
      if (!widget.photoSrc) {
        return (
          <div
            onClick={onTapPhotoPick}
            className={`flex h-full w-full flex-col items-center justify-center gap-1.5 text-center ${
              onTapPhotoPick ? 'cursor-pointer' : ''
            }`}
            style={{ color: fgMuted }}
          >
            <ImagePlus className={compact ? 'h-5 w-5' : 'h-6 w-6'} />
            <span className={compact ? 'text-[10px] font-semibold' : 'text-[12px] font-semibold'}>
              Pick or drop photo
            </span>
          </div>
        );
      }

      return (
        <div
          className="relative h-full w-full overflow-hidden"
          style={{
            borderRadius:
              widget.padding > 0 && !compact ? '16px' : radius,
          }}
        >
          <img
            src={widget.photoSrc}
            alt={widget.photoCaption || 'Photo widget'}
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover"
          />
          {widget.photoCaption.trim() && (
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/30 to-transparent px-3 pt-5 pb-2.5">
              <p
                className={`truncate font-bold text-white ${
                  compact ? 'text-[10px]' : 'text-[13px]'
                }`}
              >
                {widget.photoCaption.trim()}
              </p>
            </div>
          )}
        </div>
      );
    }

    if (widget.type === 'clock') {
      if (widget.clockMode === 'analog') {
        const secAngle = now.getSeconds() * 6;
        const minAngle = now.getMinutes() * 6 + now.getSeconds() * 0.1;
        const hrAngle = (now.getHours() % 12) * 30 + now.getMinutes() * 0.5;
        const dialSize = compact ? (isShort ? 44 : 68) : isShort ? 74 : 114;

        return (
          <div className="flex h-full w-full items-center justify-center gap-4">
            <svg
              width={dialSize}
              height={dialSize}
              viewBox="0 0 100 100"
              className="shrink-0"
            >
              <circle
                cx="50"
                cy="50"
                r="44"
                fill="none"
                stroke={isLight ? 'rgba(0,0,0,0.16)' : 'rgba(255,255,255,0.2)'}
                strokeWidth="3"
              />
              {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((deg) => (
                <line
                  key={deg}
                  x1="50"
                  y1="10"
                  x2="50"
                  y2={deg % 90 === 0 ? '16' : '13'}
                  stroke={isLight ? 'rgba(0,0,0,0.35)' : 'rgba(255,255,255,0.35)'}
                  strokeWidth={deg % 90 === 0 ? '2.5' : '1.5'}
                  strokeLinecap="round"
                  transform={`rotate(${deg} 50 50)`}
                />
              ))}
              <line
                x1="50"
                y1="50"
                x2="50"
                y2="27"
                stroke={fgPrimary}
                strokeWidth="4.5"
                strokeLinecap="round"
                transform={`rotate(${hrAngle} 50 50)`}
              />
              <line
                x1="50"
                y1="50"
                x2="50"
                y2="17"
                stroke={fgPrimary}
                strokeWidth="3"
                strokeLinecap="round"
                transform={`rotate(${minAngle} 50 50)`}
              />
              <line
                x1="50"
                y1="55"
                x2="50"
                y2="14"
                stroke={highlightColor}
                strokeWidth="1.6"
                strokeLinecap="round"
                transform={`rotate(${secAngle} 50 50)`}
              />
              <circle cx="50" cy="50" r="3.8" fill={highlightColor} />
            </svg>

            {isWide && widget.showDate && (
              <div className="min-w-0 text-left">
                <div
                  className={compact ? 'text-[11px] font-bold' : 'text-[14px] font-bold'}
                  style={{ color: fgPrimary }}
                >
                  {now.toLocaleDateString('en-US', { weekday: 'long' })}
                </div>
                <div
                  className={compact ? 'text-[10px]' : 'text-[12px] font-medium'}
                  style={{ color: fgMuted }}
                >
                  {now.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                </div>
              </div>
            )}
          </div>
        );
      }

      const hours = widget.use24Hour ? now.getHours() : now.getHours() % 12 || 12;
      const amPm = now.getHours() >= 12 ? 'PM' : 'AM';
      const timeStr = `${String(hours).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      const dateStr = now
        .toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })
        .toUpperCase();

      return (
        <div
          className={`flex h-full w-full ${
            widget.size === '4x1'
              ? 'flex-row items-center justify-between px-2'
              : 'flex-col items-center justify-center text-center'
          }`}
        >
          <div className="flex items-baseline gap-1.5">
            <span
              style={{ color: accentColor }}
              className={`font-extrabold tracking-tight tabular-nums leading-none ${
                compact
                  ? isShort
                    ? 'text-[22px]'
                    : 'text-[26px]'
                  : isShort
                  ? 'text-[34px]'
                  : 'text-[42px]'
              }`}
            >
              {timeStr}
            </span>
            {!widget.use24Hour && !compact && (
              <span className="text-[11px] font-bold" style={{ color: fgMuted }}>
                {amPm}
              </span>
            )}
          </div>
          {widget.showDate && (
            <span
              style={{ color: fgMuted }}
              className={`font-bold tracking-wider ${
                compact
                  ? 'mt-1 text-[8px]'
                  : widget.size === '4x1'
                  ? 'text-[12px]'
                  : 'mt-1.5 text-[11px]'
              }`}
            >
              {dateStr}
            </span>
          )}
        </div>
      );
    }

    if (widget.type === 'note') {
      return (
        <div className="flex h-full w-full flex-col justify-between text-left">
          <div className="flex items-center gap-1.5">
            <Sparkles
              className={compact ? 'h-2.5 w-2.5 shrink-0' : 'h-3.5 w-3.5 shrink-0'}
              style={{ color: highlightColor }}
            />
            <span
              style={{ color: highlightColor }}
              className={`truncate font-bold tracking-wider uppercase ${
                compact ? 'text-[8px]' : 'text-[11px]'
              }`}
            >
              {widget.noteTitle || 'Note'}
            </span>
          </div>
          <p
            style={{ color: accentColor }}
            className={`line-clamp-3 font-bold leading-snug ${
              compact
                ? 'text-[10px]'
                : isShort
                ? 'text-[15px]'
                : 'text-[18px]'
            }`}
          >
            {widget.noteBody || 'Tap to write your daily reminder.'}
          </p>
        </div>
      );
    }

    if (widget.type === 'battery') {
      return (
        <div className="flex h-full w-full flex-col justify-between text-left">
          <div className="flex items-center justify-between">
            <span
              style={{ color: fgMuted }}
              className={`font-bold tracking-wider uppercase ${
                compact ? 'text-[8px]' : 'text-[11px]'
              }`}
            >
              {isCharging ? 'Charging' : 'Battery'}
            </span>
            {isCharging ? (
              <BatteryCharging
                className={compact ? 'h-3.5 w-3.5' : 'h-4 w-4'}
                style={{ color: highlightColor }}
              />
            ) : (
              <Zap
                className={compact ? 'h-3 w-3' : 'h-3.5 w-3.5'}
                style={{ color: highlightColor }}
              />
            )}
          </div>

          <div className="flex items-baseline justify-between gap-2">
            <span
              style={{ color: accentColor }}
              className={`font-extrabold tabular-nums leading-none ${
                compact ? 'text-[22px]' : isShort ? 'text-[28px]' : 'text-[38px]'
              }`}
            >
              {batteryLevel}%
            </span>
          </div>

          <div
            className={`w-full overflow-hidden rounded-full ${compact ? 'h-2' : 'h-2.5'}`}
            style={{
              backgroundColor: isLight ? 'rgba(0,0,0,0.12)' : 'rgba(255,255,255,0.12)',
            }}
          >
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{
                width: `${Math.max(8, batteryLevel)}%`,
                backgroundColor: highlightColor,
              }}
            />
          </div>
        </div>
      );
    }

    if (widget.type === 'countdown') {
      const days = computeCountdownDays(widget.countdownDate, widget.countdownMode);
      return (
        <div className="flex h-full w-full flex-col justify-between text-left">
          <span
            style={{ color: fgMuted }}
            className={`font-bold tracking-wider uppercase ${
              compact ? 'text-[8px]' : 'text-[10px]'
            }`}
          >
            {widget.countdownMode === 'since' ? 'Streak' : 'Countdown'}
          </span>

          <div className="flex items-baseline gap-1.5">
            <span
              style={{ color: accentColor }}
              className={`font-extrabold tabular-nums leading-none ${
                compact ? 'text-[24px]' : isShort ? 'text-[30px]' : 'text-[42px]'
              }`}
            >
              {days}
            </span>
            <span
              style={{ color: fgMuted }}
              className={compact ? 'text-[9px] font-semibold' : 'text-[12px] font-semibold'}
            >
              {days === 1 ? 'day' : 'days'}
            </span>
          </div>

          <span
            style={{ color: fgPrimary }}
            className={`truncate font-bold ${compact ? 'text-[9px]' : 'text-[13px]'}`}
          >
            {widget.countdownTitle || 'Milestone'}
          </span>
        </div>
      );
    }

    // Calendar widget
    const dayLetters = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
    const startOfWeek = new Date(now);
    startOfWeek.setDate(now.getDate() - now.getDay());
    const weekDays = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(startOfWeek);
      d.setDate(startOfWeek.getDate() + i);
      return {
        letter: dayLetters[i],
        num: d.getDate(),
        isToday: d.toDateString() === now.toDateString(),
      };
    });

    return (
      <div className="flex h-full w-full items-center justify-between gap-3 text-left">
        <div className="flex flex-col justify-center">
          <span
            style={{ color: highlightColor }}
            className={`font-bold tracking-wider uppercase ${
              compact ? 'text-[8px]' : 'text-[10px]'
            }`}
          >
            {now.toLocaleDateString('en-US', { month: 'short' })}
          </span>
          <span
            style={{ color: accentColor }}
            className={`font-extrabold tabular-nums leading-none ${
              compact ? 'text-[22px]' : isShort ? 'text-[28px]' : 'text-[38px]'
            }`}
          >
            {now.getDate()}
          </span>
          <span
            style={{ color: fgMuted }}
            className={`truncate font-semibold ${compact ? 'text-[8px]' : 'text-[11px]'}`}
          >
            {now.toLocaleDateString('en-US', { weekday: 'short' })}
          </span>
        </div>

        {(widget.calendarShowWeek || isWide) && (
          <div className="grid flex-1 grid-cols-7 gap-1 text-center">
            {weekDays.map((d, idx) => (
              <div key={idx} className="flex flex-col items-center gap-0.5">
                <span
                  style={{ color: fgMuted }}
                  className={compact ? 'text-[7px] font-semibold' : 'text-[9px] font-semibold'}
                >
                  {d.letter}
                </span>
                <span
                  style={
                    d.isToday
                      ? {
                          backgroundColor: highlightColor,
                          color:
                            widget.surface === 'accent'
                              ? themeAccent.hex
                              : themeAccent.onAccentHex,
                        }
                      : { color: fgPrimary }
                  }
                  className={`flex items-center justify-center rounded-full font-bold tabular-nums ${
                    compact ? 'h-4 w-4 text-[8px]' : 'h-6 w-6 text-[11px]'
                  }`}
                >
                  {d.num}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div
      style={{
        ...surfaceStyle,
        borderRadius: radius,
        fontFamily,
        padding:
          widget.type === 'photo' && widget.photoSrc && widget.padding === 0
            ? '0px'
            : `${padPx}px`,
      }}
      className={`relative overflow-hidden shadow-[0_20px_44px_rgba(0,0,0,0.55)] transition-[border-radius,padding,background-color] duration-200 select-none ${containerWidthClass} ${aspectClass} ${
        widget.rimBorder
          ? isLight
            ? 'border-[1.5px] border-black/20'
            : 'border-[1.5px] border-white/25'
          : 'border border-white/[0.1]'
      }`}
    >
      {renderInner()}
    </div>
  );
}

export function WidgetTypeIcon({
  type,
  className = 'h-5 w-5',
}: {
  type: WidgetConfig['type'];
  className?: string;
}) {
  switch (type) {
    case 'clock':
      return <Clock className={className} strokeWidth={1.9} />;
    case 'photo':
      return <ImagePlus className={className} strokeWidth={1.9} />;
    case 'note':
      return <Sparkles className={className} strokeWidth={1.9} />;
    case 'battery':
      return <BatteryCharging className={className} strokeWidth={1.9} />;
    case 'countdown':
      return <Zap className={className} strokeWidth={1.9} />;
    case 'calendar':
    default:
      return <Calendar className={className} strokeWidth={1.9} />;
  }
}
