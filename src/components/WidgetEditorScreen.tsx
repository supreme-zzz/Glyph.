import { Camera, Clock, Compass, ImagePlus, MessageCircle, Music, Settings } from 'lucide-react';
import { motion } from 'motion/react';
import { ChangeEvent, DragEvent, useCallback, useEffect, useRef, useState } from 'react';
import { useMotionSettings } from '../context/MotionSettingsContext';
import { WallpaperPreset } from '../data/wallpapers';
import {
  WIDGET_CORNERS,
  WIDGET_FONTS,
  WIDGET_SIZES,
  WIDGET_SURFACES,
  getWidgetTemplateLabel,
} from '../data/widgets';
import { useWidgetLiveState } from '../hooks/useWidgetLiveState';
import {
  PickedImage,
  PinOutcomeStatus,
  SavedShortcut,
  ThemeAccent,
  WidgetConfig,
} from '../types';
import {
  isNativeBridgeAvailable,
  pinNativeWidgetDetailed,
  waitForLauncherPinOutcome,
} from '../utils/androidBridge';
import { triggerHaptic } from '../utils/haptics';
import {
  ACCEPTED_IMAGE_TYPES,
  extractImageFileFromDataTransfer,
  isEditableElement,
  readImageFileAsPickedImage,
} from '../utils/imageInput';
import { getElementAnimate, getElementInitial } from '../utils/transitions';
import { renderWidgetPngDataUrl } from '../utils/widgetExport';
import { GlyphingOverlay, GlyphingPhase } from './GlyphingOverlay';
import { ScreenHeader } from './ScreenHeader';
import { WidgetCreatedSheet } from './WidgetCreatedSheet';
import { WidgetRenderer } from './WidgetRenderer';

interface WidgetEditorScreenProps {
  direction: number;
  widget: WidgetConfig;
  savedShortcuts: SavedShortcut[];
  themeAccent: ThemeAccent;
  activeWallpaper: WallpaperPreset;
  onChange: (next: WidgetConfig) => void;
  onSaveWidget: (saved: WidgetConfig) => void;
  onPickPhotoForCrop: (image: PickedImage) => void;
  onOpenSettings: () => void;
  onAddAnother: () => void;
  onMainMenu: () => void;
  onBack: () => void;
}

const FALLBACK_DOCK_APPS = [
  { name: 'Clock', icon: Clock },
  { name: 'Camera', icon: Camera },
  { name: 'Music', icon: Music },
  { name: 'Settings', icon: Settings },
];

export function WidgetEditorScreen({
  direction,
  widget,
  savedShortcuts,
  themeAccent,
  activeWallpaper,
  onChange,
  onSaveWidget,
  onPickPhotoForCrop,
  onOpenSettings,
  onAddAnother,
  onMainMenu,
  onBack,
}: WidgetEditorScreenProps) {
  const { screenVariants, animationStyle, animationSpeed, durationScale } =
    useMotionSettings();
  const liveState = useWidgetLiveState();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [previewMode, setPreviewMode] = useState<'widget' | 'home'>('widget');
  const [isCreatedOpen, setIsCreatedOpen] = useState(false);
  const [pinnedNatively, setPinnedNatively] = useState(false);
  const [pinStatus, setPinStatus] = useState<PinOutcomeStatus>('saved_only');
  const [pinReason, setPinReason] = useState<string>('');
  const [isSaving, setIsSaving] = useState(false);
  const [glyphPhase, setGlyphPhase] = useState<GlyphingPhase>('idle');
  const [isDraggingPhoto, setIsDraggingPhoto] = useState(false);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const update = (patch: Partial<WidgetConfig>) => {
    onChange({ ...widget, ...patch });
  };

  const processPhotoFile = useCallback(
    async (file: File) => {
      try {
        const loaded = await readImageFileAsPickedImage(file);
        triggerHaptic('success');
        onPickPhotoForCrop(loaded);
      } catch {
        // Ignore invalid image
      }
    },
    [onPickPhotoForCrop]
  );

  const handlePhotoFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    await processPhotoFile(file);
  };

  const handlePhotoDrop = (e: DragEvent<HTMLElement>) => {
    e.preventDefault();
    setIsDraggingPhoto(false);
    const file = extractImageFileFromDataTransfer(e.dataTransfer);
    if (file) {
      void processPhotoFile(file);
    }
  };

  useEffect(() => {
    if (widget.type !== 'photo') return;
    const onPaste = (e: ClipboardEvent) => {
      if (isEditableElement(e.target)) return;
      const file = extractImageFileFromDataTransfer(e.clipboardData);
      if (file) {
        e.preventDefault();
        void processPhotoFile(file);
      }
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [widget.type, processPhotoFile]);

  const handleSave = async () => {
    if (isSaving || glyphPhase !== 'idle') return;
    setIsSaving(true);
    setGlyphPhase('glyphing');
    triggerHaptic('light');

    const sleep = (ms: number) =>
      new Promise<void>((resolve) => {
        window.setTimeout(resolve, ms);
      });

    try {
      const [dataUrl] = await Promise.all([
        renderWidgetPngDataUrl(
          widget,
          themeAccent,
          activeWallpaper,
          liveState.batteryLevel,
          liveState.isCharging
        ),
        sleep(2000),
      ]);

      if (!mountedRef.current) return;

      const savedRecord: WidgetConfig = {
        ...widget,
        createdAt: Date.now(),
        exportedDataUrl: dataUrl,
      };

      onChange(savedRecord);
      onSaveWidget(savedRecord);

      if (!isNativeBridgeAvailable()) {
        setGlyphPhase('glyphed');
        triggerHaptic('success');
        await sleep(1000);
        if (!mountedRef.current) return;
        setGlyphPhase('idle');
        setPinnedNatively(false);
        setPinStatus('saved_only');
        setPinReason('');
        setIsCreatedOpen(true);
        return;
      }

      setGlyphPhase('idle');
      await sleep(60);
      if (!mountedRef.current) return;

      const dispatch = pinNativeWidgetDetailed({
        widgetId: widget.id,
        type: widget.type,
        size: widget.size,
        imageBase64: dataUrl,
        surface: widget.surface,
        fontStyle: widget.fontStyle,
        corners: widget.corners,
        padding: widget.padding,
        rimBorder: widget.rimBorder,
        useAccentText: widget.useAccentText,
        clockMode: widget.clockMode,
        use24Hour: widget.use24Hour,
        showDate: widget.showDate,
        noteTitle: widget.noteTitle,
        noteBody: widget.noteBody,
        countdownTitle: widget.countdownTitle,
        countdownDate: widget.countdownDate,
        countdownMode: widget.countdownMode,
        calendarShowWeek: widget.calendarShowWeek,
        accentHex: themeAccent.hex,
        onAccentHex: themeAccent.onAccentHex,
        wallpaperBgHex: activeWallpaper.customConfig?.baseHex || '#0B0B0E',
        wallpaperGlowHex:
          activeWallpaper.customConfig?.glow1Hex || themeAccent.hex,
      });

      const outcome = await waitForLauncherPinOutcome({
        kind: 'widget',
        dispatch,
      });

      if (!mountedRef.current) return;

      if (outcome.status === 'pinned') {
        setPinnedNatively(true);
        setPinStatus('pinned');
        setPinReason('');
        setGlyphPhase('glyphed');
        triggerHaptic('success');
        await sleep(1000);
        if (!mountedRef.current) return;
        setGlyphPhase('idle');
      } else {
        setPinnedNatively(false);
        setPinStatus(outcome.status);
        setPinReason(outcome.reason || '');
      }

      setIsCreatedOpen(true);
    } finally {
      if (mountedRef.current) {
        setGlyphPhase('idle');
        setIsSaving(false);
      }
    }
  };

  const previewApps = savedShortcuts.slice(0, 4);

  return (
    <>
      <motion.div
        custom={direction}
        variants={screenVariants}
        initial="enter"
        animate="center"
        exit="exit"
        className="relative z-10 mx-auto flex min-h-[100dvh] w-full max-w-[480px] md:max-w-[780px] flex-col px-5 pt-2 pb-6"
      >
        <input
          ref={fileInputRef}
          type="file"
          accept={ACCEPTED_IMAGE_TYPES}
          onChange={handlePhotoFile}
          className="sr-only"
        />

        <ScreenHeader
          title={`${getWidgetTemplateLabel(widget.type)} widget`}
          onBack={onBack}
          rightAction={
            <div className="flex rounded-full border border-white/[0.1] bg-[#161618] p-1 text-[12px] font-semibold">
              <button
                type="button"
                onClick={() => {
                  triggerHaptic('light');
                  setPreviewMode('widget');
                }}
                style={
                  previewMode === 'widget'
                    ? { backgroundColor: themeAccent.hex, color: themeAccent.onAccentHex }
                    : undefined
                }
                className={`cursor-pointer rounded-full px-3 py-1 transition-colors ${
                  previewMode === 'widget' ? '' : 'text-zinc-400'
                }`}
              >
                Widget
              </button>
              <button
                type="button"
                onClick={() => {
                  triggerHaptic('light');
                  setPreviewMode('home');
                }}
                style={
                  previewMode === 'home'
                    ? { backgroundColor: themeAccent.hex, color: themeAccent.onAccentHex }
                    : undefined
                }
                className={`cursor-pointer rounded-full px-3 py-1 transition-colors ${
                  previewMode === 'home' ? '' : 'text-zinc-400'
                }`}
              >
                Home
              </button>
            </div>
          }
        />

        <div className="mt-4 flex flex-1 flex-col md:grid md:grid-cols-[310px_1fr] md:items-start md:gap-8">
          {/* Center Live Preview */}
          <motion.div
            initial={getElementInitial(animationStyle, 0)}
            animate={getElementAnimate(animationStyle, animationSpeed, 0)}
            className="my-4 flex min-h-[205px] flex-col items-center justify-center md:sticky md:top-[84px] md:my-2 md:rounded-[28px] md:border md:border-white/[0.08] md:bg-[#141416]/75 md:p-5"
          >
          {previewMode === 'widget' ? (
            <div
              className={animationStyle === 'minimal' ? '' : 'animate-icon-float'}
              style={{
                animationDuration:
                  animationStyle === 'minimal'
                    ? undefined
                    : `${(3.6 * durationScale).toFixed(2)}s`,
              }}
            >
              <WidgetRenderer
                widget={widget}
                themeAccent={themeAccent}
                wallpaper={activeWallpaper}
                liveState={liveState}
                onTapPhotoPick={
                  widget.type === 'photo'
                    ? () => fileInputRef.current?.click()
                    : undefined
                }
              />
            </div>
          ) : (
            <div className="flex w-full flex-col items-center">
              <div
                style={{ background: activeWallpaper.previewCss }}
                className="w-full max-w-[300px] rounded-[28px] border border-white/[0.12] p-4 shadow-[0_20px_50px_rgba(0,0,0,0.65)]"
              >
                <div className="mb-3 flex items-center justify-between px-1 text-[11px] font-semibold text-zinc-300 tabular-nums">
                  <span>9:41</span>
                  <div className="h-1.5 w-8 rounded-full bg-white/20" />
                  <span>5G</span>
                </div>

                {/* Widget placed on home grid */}
                <div className="mb-4 flex justify-center">
                  <div
                    className={
                      widget.size === '2x1' || widget.size === '2x2'
                        ? 'w-[54%]'
                        : 'w-full'
                    }
                  >
                    <WidgetRenderer
                      widget={widget}
                      themeAccent={themeAccent}
                      wallpaper={activeWallpaper}
                      liveState={liveState}
                      compact
                    />
                  </div>
                </div>

                {/* Combined Recent Shortcuts icons */}
                <div className="grid grid-cols-4 gap-3">
                  {previewApps.length > 0
                    ? previewApps.map((sc) => (
                        <div key={sc.id} className="flex flex-col items-center gap-1">
                          <div className="h-[46px] w-[46px] overflow-hidden rounded-[14px] border border-white/20 bg-black/50">
                            <img
                              src={sc.exportedDataUrl || sc.croppedImageSrc}
                              alt={sc.name}
                              referrerPolicy="no-referrer"
                              className="h-full w-full object-cover"
                            />
                          </div>
                          <span className="w-full truncate text-center text-[9px] font-medium text-white">
                            {sc.name}
                          </span>
                        </div>
                      ))
                    : FALLBACK_DOCK_APPS.map((item) => {
                        const Icon = item.icon;
                        return (
                          <div
                            key={item.name}
                            className="flex flex-col items-center gap-1 opacity-70"
                          >
                            <div className="flex h-[46px] w-[46px] items-center justify-center rounded-[14px] border border-white/[0.14] bg-black/45 text-zinc-200">
                              <Icon className="h-4 w-4" strokeWidth={1.8} />
                            </div>
                            <span className="w-full truncate text-center text-[9px] text-zinc-300">
                              {item.name}
                            </span>
                          </div>
                        );
                      })}
                </div>

                <div className="mt-4 flex items-center justify-around rounded-[18px] border border-white/[0.08] bg-black/40 px-3 py-2">
                  <Compass className="h-3.5 w-3.5 text-zinc-300" />
                  <MessageCircle className="h-3.5 w-3.5 text-zinc-300" />
                  <Camera className="h-3.5 w-3.5 text-zinc-300" />
                  <Settings className="h-3.5 w-3.5 text-zinc-300" />
                </div>
              </div>

              <button
                type="button"
                onClick={onOpenSettings}
                className="mt-2.5 cursor-pointer text-[12px] font-medium text-zinc-400 transition-colors hover:text-white"
              >
                Wallpaper: <span className="font-semibold text-zinc-200">{activeWallpaper.name}</span> · Change
              </button>
            </div>
          )}
        </motion.div>

        {/* Controls */}
        <div className="flex flex-1 flex-col gap-4">
          {/* Size */}
          <section>
            <span className="mb-1.5 block px-1 text-[13px] font-semibold text-zinc-400">
              Size
            </span>
            <div className="grid grid-cols-4 gap-1 rounded-[18px] border border-white/[0.08] bg-[#141416] p-1">
              {WIDGET_SIZES.map((s) => {
                const active = widget.size === s.id;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      triggerHaptic('light');
                      update({ size: s.id });
                    }}
                    style={
                      active
                        ? { backgroundColor: themeAccent.hex, color: themeAccent.onAccentHex }
                        : undefined
                    }
                    className={`flex h-9 cursor-pointer items-center justify-center rounded-[13px] text-[13px] font-bold transition-colors ${
                      active ? '' : 'text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    {s.label}
                  </button>
                );
              })}
            </div>
          </section>

          {/* Type-specific controls */}
          {widget.type === 'clock' && (
            <section className="rounded-[20px] border border-white/[0.08] bg-[#141416] p-4 space-y-3">
              <div className="grid grid-cols-2 gap-1 rounded-[14px] bg-[#0e0e10] p-1">
                {(['digital', 'analog'] as const).map((mode) => {
                  const active = widget.clockMode === mode;
                  return (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => {
                        triggerHaptic('light');
                        update({ clockMode: mode });
                      }}
                      style={
                        active
                          ? { backgroundColor: themeAccent.hex, color: themeAccent.onAccentHex }
                          : undefined
                      }
                      className={`h-9 cursor-pointer rounded-[10px] text-[13px] font-semibold capitalize ${
                        active ? '' : 'text-zinc-400'
                      }`}
                    >
                      {mode}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center justify-between pt-1">
                {widget.clockMode === 'digital' && (
                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic('light');
                      update({ use24Hour: !widget.use24Hour });
                    }}
                    className="cursor-pointer rounded-full border border-white/[0.1] bg-[#1c1c20] px-3.5 py-1.5 text-[12px] font-semibold text-zinc-200"
                  >
                    {widget.use24Hour ? '24-hour clock' : '12-hour clock'}
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('light');
                    update({ showDate: !widget.showDate });
                  }}
                  className="ml-auto cursor-pointer rounded-full border border-white/[0.1] bg-[#1c1c20] px-3.5 py-1.5 text-[12px] font-semibold text-zinc-200"
                >
                  {widget.showDate ? 'Date: Shown' : 'Date: Hidden'}
                </button>
              </div>
            </section>
          )}

          {widget.type === 'photo' && (
            <section
              onDragOver={(e) => {
                e.preventDefault();
                setIsDraggingPhoto(true);
              }}
              onDragLeave={() => setIsDraggingPhoto(false)}
              onDrop={handlePhotoDrop}
              className={`rounded-[20px] border bg-[#141416] p-4 space-y-3 transition-colors ${
                isDraggingPhoto ? 'border-white/50 bg-[#1c1c22]' : 'border-white/[0.08]'
              }`}
            >
              <button
                type="button"
                onClick={() => {
                  triggerHaptic('medium');
                  fileInputRef.current?.click();
                }}
                className="flex h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-[16px] border border-dashed border-white/[0.16] bg-[#1d1d22] text-[14px] font-bold text-white hover:bg-[#25252b]"
              >
                <ImagePlus className="h-4 w-4" />
                <span>
                  {isDraggingPhoto
                    ? 'Drop photo here'
                    : widget.photoSrc
                    ? 'Change, drop, or paste photo'
                    : 'Choose, drop, or paste photo (Ctrl+V)'}
                </span>
              </button>

              <input
                type="text"
                value={widget.photoCaption}
                maxLength={28}
                placeholder="Optional caption"
                onChange={(e) => update({ photoCaption: e.target.value })}
                className="h-[46px] w-full rounded-[14px] border border-white/[0.09] bg-[#101012] px-3.5 text-[14px] font-semibold text-white placeholder:text-zinc-500 focus:border-white/30 focus:outline-none"
              />
            </section>
          )}

          {widget.type === 'note' && (
            <section className="rounded-[20px] border border-white/[0.08] bg-[#141416] p-4 space-y-2.5">
              <input
                type="text"
                value={widget.noteTitle}
                maxLength={24}
                placeholder="Header label (e.g. FOCUS)"
                onChange={(e) => update({ noteTitle: e.target.value })}
                className="h-[44px] w-full rounded-[14px] border border-white/[0.09] bg-[#101012] px-3.5 text-[13px] font-bold uppercase tracking-wider text-white placeholder:text-zinc-500 focus:border-white/30 focus:outline-none"
              />
              <textarea
                value={widget.noteBody}
                maxLength={120}
                rows={2}
                placeholder="Write your quote or reminder..."
                onChange={(e) => update({ noteBody: e.target.value })}
                className="w-full resize-none rounded-[14px] border border-white/[0.09] bg-[#101012] p-3.5 text-[15px] font-semibold text-white placeholder:text-zinc-500 focus:border-white/30 focus:outline-none"
              />
            </section>
          )}

          {widget.type === 'battery' && (
            <section className="flex items-center justify-between rounded-[20px] border border-white/[0.08] bg-[#141416] px-4 py-3.5">
              <div>
                <div className="text-[13px] font-semibold text-zinc-200">
                  {liveState.isBatteryLive ? 'Live device battery' : 'Preview battery readout'}
                </div>
                <div className="text-[11px] text-zinc-500">
                  Updates automatically when pinned on Android
                </div>
              </div>
              <span
                style={{ color: themeAccent.hex }}
                className="text-[16px] font-extrabold tabular-nums"
              >
                {liveState.batteryLevel}%
              </span>
            </section>
          )}

          {widget.type === 'countdown' && (
            <section className="rounded-[20px] border border-white/[0.08] bg-[#141416] p-4 space-y-2.5">
              <div className="grid grid-cols-2 gap-1 rounded-[14px] bg-[#0e0e10] p-1">
                {(['until', 'since'] as const).map((m) => {
                  const active = widget.countdownMode === m;
                  return (
                    <button
                      key={m}
                      type="button"
                      onClick={() => {
                        triggerHaptic('light');
                        update({ countdownMode: m });
                      }}
                      style={
                        active
                          ? { backgroundColor: themeAccent.hex, color: themeAccent.onAccentHex }
                          : undefined
                      }
                      className={`h-8 cursor-pointer rounded-[10px] text-[12px] font-semibold ${
                        active ? '' : 'text-zinc-400'
                      }`}
                    >
                      {m === 'until' ? 'Days until' : 'Day streak'}
                    </button>
                  );
                })}
              </div>

              <input
                type="text"
                value={widget.countdownTitle}
                maxLength={28}
                placeholder="Event or habit name"
                onChange={(e) => update({ countdownTitle: e.target.value })}
                className="h-[44px] w-full rounded-[14px] border border-white/[0.09] bg-[#101012] px-3.5 text-[14px] font-semibold text-white placeholder:text-zinc-500 focus:border-white/30 focus:outline-none"
              />

              <input
                type="date"
                value={widget.countdownDate}
                onChange={(e) => update({ countdownDate: e.target.value })}
                className="h-[44px] w-full rounded-[14px] border border-white/[0.09] bg-[#101012] px-3.5 text-[14px] font-semibold text-white [color-scheme:dark] focus:border-white/30 focus:outline-none"
              />
            </section>
          )}

          {widget.type === 'calendar' && (
            <section className="flex items-center justify-between rounded-[20px] border border-white/[0.08] bg-[#141416] px-4 py-3.5">
              <span className="text-[13px] font-semibold text-zinc-300">7-day week strip</span>
              <button
                type="button"
                role="switch"
                aria-checked={widget.calendarShowWeek}
                onClick={() => {
                  triggerHaptic('light');
                  update({ calendarShowWeek: !widget.calendarShowWeek });
                }}
                style={widget.calendarShowWeek ? { backgroundColor: themeAccent.hex } : undefined}
                className={`flex h-6 w-10 cursor-pointer items-center rounded-full p-0.5 transition-colors ${
                  widget.calendarShowWeek ? '' : 'bg-white/15'
                }`}
              >
                <div
                  className={`h-5 w-5 rounded-full transition-transform duration-150 ${
                    widget.calendarShowWeek
                      ? 'translate-x-4 bg-[#0b0b0c]'
                      : 'translate-x-0 bg-zinc-400'
                  }`}
                />
              </button>
            </section>
          )}

          {/* Surface */}
          <section>
            <span className="mb-1.5 block px-1 text-[13px] font-semibold text-zinc-400">
              Surface
            </span>
            <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-0.5 sm:flex-wrap sm:overflow-visible">
              {WIDGET_SURFACES.map((surf) => {
                const active = widget.surface === surf.id;
                return (
                  <button
                    key={surf.id}
                    type="button"
                    onClick={() => {
                      triggerHaptic('light');
                      update({ surface: surf.id });
                    }}
                    style={
                      active
                        ? { backgroundColor: themeAccent.hex, color: themeAccent.onAccentHex }
                        : undefined
                    }
                    className={`shrink-0 cursor-pointer rounded-full px-3.5 py-2 text-[12px] font-semibold transition-colors ${
                      active
                        ? ''
                        : 'border border-white/[0.08] bg-[#161618] text-zinc-300'
                    }`}
                  >
                    {surf.label}
                  </button>
                );
              })}
            </div>
          </section>

          {/* Font & Corners */}
          <div className="grid grid-cols-2 gap-3">
            <section>
              <span className="mb-1.5 block px-1 text-[12px] font-semibold text-zinc-400">
                Font
              </span>
              <div className="grid grid-cols-3 gap-1 rounded-[16px] border border-white/[0.08] bg-[#141416] p-1">
                {WIDGET_FONTS.map((f) => {
                  const active = widget.fontStyle === f.id;
                  return (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => {
                        triggerHaptic('light');
                        update({ fontStyle: f.id });
                      }}
                      style={
                        active
                          ? { backgroundColor: themeAccent.hex, color: themeAccent.onAccentHex }
                          : undefined
                      }
                      className={`h-8 cursor-pointer rounded-[11px] text-[11px] font-semibold ${
                        active ? '' : 'text-zinc-400'
                      }`}
                    >
                      {f.label}
                    </button>
                  );
                })}
              </div>
            </section>

            <section>
              <span className="mb-1.5 block px-1 text-[12px] font-semibold text-zinc-400">
                Corners
              </span>
              <div className="grid grid-cols-3 gap-1 rounded-[16px] border border-white/[0.08] bg-[#141416] p-1">
                {WIDGET_CORNERS.map((c) => {
                  const active = widget.corners === c.id;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => {
                        triggerHaptic('light');
                        update({ corners: c.id });
                      }}
                      style={
                        active
                          ? { backgroundColor: themeAccent.hex, color: themeAccent.onAccentHex }
                          : undefined
                      }
                      className={`h-8 cursor-pointer rounded-[11px] text-[11px] font-semibold ${
                        active ? '' : 'text-zinc-400'
                      }`}
                    >
                      {c.label}
                    </button>
                  );
                })}
              </div>
            </section>
          </div>

          {/* Padding, Rim & Accent Text */}
          <section className="rounded-[20px] border border-white/[0.08] bg-[#141416] p-4">
            <div className="flex items-center justify-between">
              <span className="text-[13px] font-semibold text-zinc-300">Padding</span>
              <span className="text-[12px] font-medium text-zinc-500 tabular-nums">
                {widget.padding === 0 ? 'Default' : `${widget.padding}%`}
              </span>
            </div>

            <input
              type="range"
              min={0}
              max={18}
              step={2}
              value={widget.padding}
              aria-label="Widget padding"
              style={{ accentColor: themeAccent.hex }}
              onChange={(e) => update({ padding: parseInt(e.target.value, 10) })}
              className="glyph-slider mt-3 w-full cursor-pointer"
            />

            <div className="mt-4 flex items-center justify-between border-t border-white/[0.07] pt-3.5">
              <button
                type="button"
                role="switch"
                aria-checked={widget.useAccentText}
                onClick={() => {
                  triggerHaptic('light');
                  update({ useAccentText: !widget.useAccentText });
                }}
                className="flex cursor-pointer items-center gap-2"
              >
                <span className="text-[13px] font-semibold text-zinc-300">Accent text</span>
                <div
                  style={widget.useAccentText ? { backgroundColor: themeAccent.hex } : undefined}
                  className={`flex h-6 w-10 items-center rounded-full p-0.5 transition-colors ${
                    widget.useAccentText ? '' : 'bg-white/15'
                  }`}
                >
                  <div
                    className={`h-5 w-5 rounded-full transition-transform duration-150 ${
                      widget.useAccentText
                        ? 'translate-x-4 bg-[#0b0b0c]'
                        : 'translate-x-0 bg-zinc-400'
                    }`}
                  />
                </div>
              </button>

              <button
                type="button"
                role="switch"
                aria-checked={widget.rimBorder}
                onClick={() => {
                  triggerHaptic('light');
                  update({ rimBorder: !widget.rimBorder });
                }}
                className="flex cursor-pointer items-center gap-2"
              >
                <span className="text-[13px] font-semibold text-zinc-300">Rim border</span>
                <div
                  style={widget.rimBorder ? { backgroundColor: themeAccent.hex } : undefined}
                  className={`flex h-6 w-10 items-center rounded-full p-0.5 transition-colors ${
                    widget.rimBorder ? '' : 'bg-white/15'
                  }`}
                >
                  <div
                    className={`h-5 w-5 rounded-full transition-transform duration-150 ${
                      widget.rimBorder
                        ? 'translate-x-4 bg-[#0b0b0c]'
                        : 'translate-x-0 bg-zinc-400'
                    }`}
                  />
                </div>
              </button>
            </div>
          </section>

          <div className="sticky bottom-0 -mx-5 mt-auto bg-gradient-to-t from-[#0b0b0c] via-[#0b0b0c]/95 to-transparent px-5 pt-4 pb-2 md:static md:mx-0 md:bg-none md:px-0 md:pt-2">
            <button
              type="button"
              disabled={isSaving}
              onClick={() => {
                void handleSave();
              }}
              style={{
                backgroundColor: themeAccent.hex,
                color: themeAccent.onAccentHex,
                boxShadow: themeAccent.glowShadow,
              }}
              className="flex h-[58px] w-full cursor-pointer items-center justify-center rounded-[24px] px-6 text-[16px] font-bold tracking-[-0.01em] transition-transform duration-150 ease-out active:scale-[0.97] disabled:opacity-60"
            >
              {isSaving ? 'Preparing widget…' : 'Save widget'}
            </button>
          </div>
        </div>
        </div>
      </motion.div>

      <GlyphingOverlay
        phase={glyphPhase}
        themeAccent={themeAccent}
        targetLabel={`${getWidgetTemplateLabel(widget.type)} widget`}
      />

      <WidgetCreatedSheet
        isOpen={isCreatedOpen}
        widget={widget}
        pinnedNatively={pinnedNatively}
        pinStatus={pinStatus}
        pinReason={pinReason}
        themeAccent={themeAccent}
        wallpaper={activeWallpaper}
        liveState={liveState}
        onAddAnother={() => {
          setIsCreatedOpen(false);
          onAddAnother();
        }}
        onMainMenu={() => {
          setIsCreatedOpen(false);
          onMainMenu();
        }}
        onClose={() => setIsCreatedOpen(false)}
      />
    </>
  );
}
