import {
  ArrowRight,
  Check,
  Crop,
  Grid2x2,
  Home,
  ImagePlus,
  RefreshCw,
  ShieldCheck,
  SkipForward,
  Smartphone,
  Sparkles,
  Type,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { ChangeEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useMotionSettings } from '../context/MotionSettingsContext';
import {
  GLYPH_PACKS,
  GLYPH_SYMBOLS,
  GlyphPackId,
  PackColorTheme,
  findBestGlyphForApp,
  renderGlyphToPickedImage,
} from '../data/glyphLibrary';
import {
  IconFilter,
  IconShape,
  IconStyleConfig,
  InstalledApp,
  PickedImage,
  SavedShortcut,
  ThemeAccent,
} from '../types';
import {
  hasNativeIconWidgetScale,
  isNativeBridgeAvailable,
  pinNativeIconWidgetDetailed,
  pinNativeShortcutDetailed,
} from '../utils/androidBridge';
import { triggerHaptic } from '../utils/haptics';
import {
  getCssFilterString,
  renderCustomizedIconDataUrl,
  renderWidgetScaledIconDataUrl,
} from '../utils/iconExport';
import { ACCEPTED_IMAGE_TYPES, readImageFileAsPickedImage } from '../utils/imageInput';
import { matchImageToPlateBackground } from '../utils/plateMatch';
import { loadWidgetIconScale } from '../utils/watermarkStorage';
import { AppGlyph } from './AppGlyph';
import { CropEditor } from './CropEditor';
import { GlyphingOverlay, GlyphingPhase } from './GlyphingOverlay';
import { IconPackSheet } from './IconPackSheet';
import { MonogramSheet } from './MonogramSheet';
import { ScreenHeader } from './ScreenHeader';

interface BatchPackScreenProps {
  direction: number;
  apps: InstalledApp[];
  themeAccent: ThemeAccent;
  removeWatermark?: boolean;
  onSaveShortcut: (shortcut: SavedShortcut) => void;
  onMainMenu: () => void;
  onBack: () => void;
}

interface PinQueueItem {
  app: InstalledApp;
  rendered: string;
}

const SHAPE_OPTIONS: { value: IconShape; label: string }[] = [
  { value: 'squircle', label: 'Squircle' },
  { value: 'circle', label: 'Circle' },
  { value: 'square', label: 'Square' },
];

const FILTER_OPTIONS: { value: IconFilter; label: string }[] = [
  { value: 'original', label: 'Original' },
  { value: 'bw', label: 'B&W' },
  { value: 'contrast', label: 'Contrast' },
  { value: 'invert', label: 'Invert' },
];

const SHAPE_RADIUS: Record<IconShape, string> = {
  squircle: '16px',
  circle: '9999px',
  square: '7px',
};

function defaultInitials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    return (words[0][0] + words[1][0]).toUpperCase();
  }
  return name.trim().slice(0, 2).toUpperCase() || 'G';
}

export function BatchPackScreen({
  direction,
  apps,
  themeAccent,
  removeWatermark = false,
  onSaveShortcut,
  onMainMenu,
  onBack,
}: BatchPackScreenProps) {
  const { screenVariants, sheetTransition, durationScale } = useMotionSettings();

  const [shape, setShape] = useState<IconShape>('squircle');
  const [filter, setFilter] = useState<IconFilter>('original');
  const [plateColor, setPlateColor] = useState<string>('#000000');
  const [rimBorder, setRimBorder] = useState(false);

  const [customImages, setCustomImages] = useState<Record<string, string>>({});
  const [matchedImages, setMatchedImages] = useState<Record<string, string>>({});
  const [pinnedIds, setPinnedIds] = useState<Record<string, boolean>>({});

  const [activePickTarget, setActivePickTarget] = useState<string | '__all__' | null>(null);
  const [sourceSheetTarget, setSourceSheetTarget] = useState<string | null>(null);
  const [packTarget, setPackTarget] = useState<string | '__fill__' | null>(null);
  const [monogramTarget, setMonogramTarget] = useState<string | null>(null);
  const [cropSession, setCropSession] = useState<{
    target: string | '__all__';
    image: PickedImage;
  } | null>(null);
  const [showCropSafeZone, setShowCropSafeZone] = useState(true);

  const [imageError, setImageError] = useState<string | null>(null);
  const [isPreparing, setIsPreparing] = useState(false);
  const [applyDone, setApplyDone] = useState(false);
  const [glyphPhase, setGlyphPhase] = useState<GlyphingPhase>('idle');
  const [glyphPreviewSrc, setGlyphPreviewSrc] = useState<string | null>(null);
  const [glyphLabel, setGlyphLabel] = useState<string>('');

  const [pinQueue, setPinQueue] = useState<PinQueueItem[]>([]);
  const [queueIndex, setQueueIndex] = useState(0);
  const [awaitingPinConfirm, setAwaitingPinConfirm] = useState(false);
  const [queuePausedNotice, setQueuePausedNotice] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const advanceTimerRef = useRef<number | null>(null);
  const focusGraceTimerRef = useRef<number | null>(null);
  const confirmedThisStepRef = useRef(false);
  const mountedRef = useRef(true);
  const isNative = isNativeBridgeAvailable();

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const plateColors = useMemo(
    () => [
      { value: '#000000', label: 'Black' },
      { value: '#18181b', label: 'Charcoal' },
      { value: '#ffffff', label: 'White' },
      ...(themeAccent.id !== 'mono'
        ? [{ value: themeAccent.hex, label: themeAccent.label }]
        : []),
    ],
    [themeAccent]
  );

  const styleConfig: IconStyleConfig = useMemo(
    () => ({
      shape,
      filter,
      padding: 0,
      plateColor,
      rimBorder,
    }),
    [shape, filter, plateColor, rimBorder]
  );

  // Match assigned white-background images to current plate color for crisp live row previews
  useEffect(() => {
    let cancelled = false;
    const entries = Object.entries(customImages) as [string, string][];
    if (entries.length === 0) {
      setMatchedImages({});
      return;
    }

    void Promise.all(
      entries.map(async ([id, src]) => {
        const resolved = await matchImageToPlateBackground(src, plateColor);
        return [id, resolved] as const;
      })
    ).then((resolvedEntries) => {
      if (!cancelled) {
        setMatchedImages(Object.fromEntries(resolvedEntries));
      }
    });

    return () => {
      cancelled = true;
    };
  }, [customImages, plateColor]);

  const assignedCount = apps.filter((a) => Boolean(customImages[a.id])).length;
  const activeQueueItem = pinQueue[queueIndex] || null;

  const sourceTargetApp = useMemo(
    () => apps.find((a) => a.id === sourceSheetTarget) || null,
    [apps, sourceSheetTarget]
  );
  const packTargetApp = useMemo(
    () =>
      packTarget && packTarget !== '__fill__'
        ? apps.find((a) => a.id === packTarget) || null
        : null,
    [apps, packTarget]
  );
  const monogramTargetApp = useMemo(
    () => apps.find((a) => a.id === monogramTarget) || null,
    [apps, monogramTarget]
  );
  const cropTargetApp = useMemo(
    () =>
      cropSession && cropSession.target !== '__all__'
        ? apps.find((a) => a.id === cropSession.target) || null
        : null,
    [apps, cropSession]
  );

  const clearQueueTimers = useCallback(() => {
    if (advanceTimerRef.current !== null) {
      window.clearTimeout(advanceTimerRef.current);
      advanceTimerRef.current = null;
    }
    if (focusGraceTimerRef.current !== null) {
      window.clearTimeout(focusGraceTimerRef.current);
      focusGraceTimerRef.current = null;
    }
  }, []);

  useEffect(() => clearQueueTimers, [clearQueueTimers]);

  const assignImageToTarget = useCallback(
    (target: string | '__all__', src: string) => {
      if (target === '__all__') {
        setCustomImages((prev) => {
          const next = { ...prev };
          for (const app of apps) {
            if (!next[app.id]) {
              next[app.id] = src;
            }
          }
          return next;
        });
      } else {
        setCustomImages((prev) => ({
          ...prev,
          [target]: src,
        }));
      }
      setApplyDone(false);
    },
    [apps]
  );

  const launchPinStep = useCallback(
    async (items: PinQueueItem[], idx: number) => {
      clearQueueTimers();
      if (idx >= items.length) {
        setPinQueue([]);
        setQueueIndex(0);
        setAwaitingPinConfirm(false);
        setQueuePausedNotice(null);
        setApplyDone(true);
        return;
      }

      const item = items[idx];
      confirmedThisStepRef.current = false;
      setQueueIndex(idx);
      setQueuePausedNotice(null);
      setAwaitingPinConfirm(true);

      const widgetIconBase64 =
        removeWatermark && !hasNativeIconWidgetScale()
          ? await renderWidgetScaledIconDataUrl(item.rendered, loadWidgetIconScale())
          : item.rendered;

      const dispatch = removeWatermark
        ? pinNativeIconWidgetDetailed({
            packageName: item.app.packageName,
            label: item.app.name,
            iconBase64: widgetIconBase64,
          })
        : pinNativeShortcutDetailed({
            packageName: item.app.packageName,
            label: item.app.name,
            iconBase64: item.rendered,
            shape,
          });

      if (!dispatch.dispatched) {
        setAwaitingPinConfirm(false);
        setQueuePausedNotice(
          dispatch.reason || `${item.app.name} could not be pinned by your launcher (saved to library).`
        );
      }
    },
    [clearQueueTimers, shape, removeWatermark]
  );

  useEffect(() => {
    if (pinQueue.length === 0) return;

    const handleConfirmed = () => {
      const current = pinQueue[queueIndex];
      if (!current || confirmedThisStepRef.current) return;
      confirmedThisStepRef.current = true;
      clearQueueTimers();
      setPinnedIds((prev) => ({ ...prev, [current.app.id]: true }));
      setAwaitingPinConfirm(false);
      setQueuePausedNotice(null);

      advanceTimerRef.current = window.setTimeout(() => {
        void launchPinStep(pinQueue, queueIndex + 1);
      }, 380);
    };

    const handleHostFocus = () => {
      if (!awaitingPinConfirm || confirmedThisStepRef.current) return;
      clearQueueTimers();
      focusGraceTimerRef.current = window.setTimeout(() => {
        if (!confirmedThisStepRef.current) {
          setAwaitingPinConfirm(false);
          setQueuePausedNotice(
            `Tap Pin now when you're ready for the next shortcut, or Next app to skip.`
          );
        }
      }, 650);
    };

    window.addEventListener('glyph-pin-confirmed', handleConfirmed);
    window.addEventListener('glyph-host-focus', handleHostFocus);
    window.addEventListener('focus', handleHostFocus);
    return () => {
      window.removeEventListener('glyph-pin-confirmed', handleConfirmed);
      window.removeEventListener('glyph-host-focus', handleHostFocus);
      window.removeEventListener('focus', handleHostFocus);
    };
  }, [pinQueue, queueIndex, awaitingPinConfirm, clearQueueTimers, launchPinStep]);

  const openFilePickerFor = (target: string | '__all__') => {
    triggerHaptic('light');
    setImageError(null);
    setActivePickTarget(target);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
      fileInputRef.current.click();
    }
  };

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    const target = activePickTarget;
    setActivePickTarget(null);
    if (!file || !target) return;

    try {
      const picked = await readImageFileAsPickedImage(file);
      // Open crop modal automatically so gallery picks can be cropped cleanly
      setCropSession({ target, image: picked });
      triggerHaptic('success');
    } catch (err) {
      setImageError(err instanceof Error ? err.message : 'Could not read image.');
    }
  };

  const handleDropForApp = async (appId: string, file: File) => {
    setImageError(null);
    try {
      const picked = await readImageFileAsPickedImage(file);
      setCropSession({ target: appId, image: picked });
      triggerHaptic('success');
    } catch (err) {
      setImageError(err instanceof Error ? err.message : 'Could not read dropped image.');
    }
  };

  const handleOpenCropForAssigned = (appId: string) => {
    const src = customImages[appId];
    if (!src) return;
    triggerHaptic('light');
    setCropSession({
      target: appId,
      image: { src, width: 512, height: 512 },
    });
  };

  const handleFillEmptyWithPack = async (packId: GlyphPackId, theme: PackColorTheme) => {
    const symbols = GLYPH_SYMBOLS.filter((s) => s.pack === packId);
    if (symbols.length === 0) return;

    const emptyApps = apps.filter((a) => !customImages[a.id]);
    const targets = emptyApps.length > 0 ? emptyApps : apps;

    const nextEntries: Record<string, string> = {};
    for (let i = 0; i < targets.length; i++) {
      const target = targets[i];
      const matched = findBestGlyphForApp(target, symbols);
      const symbol = matched ?? symbols[i % symbols.length];
      const rendered = await renderGlyphToPickedImage(symbol, theme);
      nextEntries[target.id] = rendered.src;
    }

    setCustomImages((prev) => ({ ...prev, ...nextEntries }));
    setApplyDone(false);
  };

  const sleep = (ms: number) =>
    new Promise<void>((resolve) => {
      window.setTimeout(resolve, ms);
    });

  const handlePinSingle = async (app: InstalledApp) => {
    const src = customImages[app.id];
    if (!src) {
      setSourceSheetTarget(app.id);
      return;
    }
    if (isPreparing || glyphPhase !== 'idle' || pinQueue.length > 0) return;

    setIsPreparing(true);
    setGlyphPreviewSrc(matchedImages[app.id] || src);
    setGlyphLabel(app.name);
    setGlyphPhase('glyphing');
    triggerHaptic('light');

    try {
      const [rendered] = await Promise.all([
        renderCustomizedIconDataUrl(src, styleConfig, app.name[0] || 'G'),
        sleep(2000),
      ]);
      if (!mountedRef.current) return;

      onSaveShortcut({
        id: `${app.id}-${Date.now()}`,
        app,
        name: app.name,
        croppedImageSrc: src,
        exportedDataUrl: rendered,
        style: styleConfig,
        createdAt: Date.now(),
      });

      setGlyphPhase('glyphed');
      triggerHaptic('success');

      await sleep(1000);
      if (!mountedRef.current) return;

      // Clear overlay completely BEFORE starting native confirmation queue
      setGlyphPhase('idle');
      setIsPreparing(false);
      await sleep(60);
      if (!mountedRef.current) return;

      if (isNative) {
        setPinQueue([{ app, rendered }]);
        void launchPinStep([{ app, rendered }], 0);
      }
    } finally {
      if (mountedRef.current) {
        setGlyphPhase('idle');
        setIsPreparing(false);
      }
    }
  };

  const handleApplyAndSaveAll = async () => {
    if (isPreparing || assignedCount === 0 || glyphPhase !== 'idle') return;
    const targets = apps.filter((a) => Boolean(customImages[a.id]));
    if (targets.length === 0) return;

    setIsPreparing(true);
    setApplyDone(false);
    setGlyphPreviewSrc(matchedImages[targets[0].id] || customImages[targets[0].id] || null);
    setGlyphLabel(`${targets.length} ${targets.length === 1 ? 'icon' : 'icons'}`);
    setGlyphPhase('glyphing');
    triggerHaptic('light');

    try {
      const renderAll = async () => {
        const renderedQueue: PinQueueItem[] = [];
        for (let i = 0; i < targets.length; i++) {
          const app = targets[i];
          const src = customImages[app.id];
          const rendered = await renderCustomizedIconDataUrl(
            src,
            styleConfig,
            app.name[0] || 'G'
          );

          onSaveShortcut({
            id: `${app.id}-${Date.now()}-${i}`,
            app,
            name: app.name,
            croppedImageSrc: src,
            exportedDataUrl: rendered,
            style: styleConfig,
            createdAt: Date.now() + i,
          });

          renderedQueue.push({ app, rendered });
        }
        return renderedQueue;
      };

      const [renderedQueue] = await Promise.all([renderAll(), sleep(2000)]);
      if (!mountedRef.current) return;

      setGlyphPhase('glyphed');
      triggerHaptic('success');

      await sleep(1000);
      if (!mountedRef.current) return;

      // Dismiss overlay cleanly BEFORE launching sequential confirmation queue
      setGlyphPhase('idle');
      setIsPreparing(false);
      await sleep(60);
      if (!mountedRef.current) return;

      if (isNative && renderedQueue.length > 0) {
        setPinQueue(renderedQueue);
        void launchPinStep(renderedQueue, 0);
      } else {
        setApplyDone(true);
      }
    } finally {
      if (mountedRef.current) {
        setGlyphPhase('idle');
        setIsPreparing(false);
      }
    }
  };

  return (
    <>
      <motion.div
        custom={direction}
        variants={screenVariants}
        initial="enter"
        animate="center"
        exit="exit"
        className="relative z-10 mx-auto flex min-h-[100dvh] w-full max-w-[540px] flex-col overflow-x-hidden px-4 sm:px-5 pt-2 pb-44"
      >
        <input
          ref={fileInputRef}
          type="file"
          accept={ACCEPTED_IMAGE_TYPES}
          className="hidden"
          onChange={(e) => {
            void handleFileChange(e);
          }}
        />

        <ScreenHeader
          title="Batch replace"
          onBack={onBack}
          rightAction={
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  triggerHaptic('light');
                  setPackTarget('__fill__');
                }}
                className="flex h-10 cursor-pointer items-center gap-1.5 rounded-full border border-white/[0.12] bg-[#161619] px-3 text-[12px] font-semibold text-zinc-100 whitespace-nowrap transition-colors hover:bg-[#202025]"
              >
                <Grid2x2 className="h-3.5 w-3.5 shrink-0" style={{ color: themeAccent.hex }} />
                <span>Packs ({GLYPH_PACKS.length})</span>
              </button>

              <button
                type="button"
                aria-label="Fill empty apps with a photo"
                onClick={() => openFilePickerFor('__all__')}
                className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-white/[0.12] bg-[#161619] text-zinc-200 transition-colors hover:bg-[#202025]"
              >
                <ImagePlus className="h-4 w-4 shrink-0" />
              </button>
            </div>
          }
        />

        {/* Compact Shared Style Bar */}
        <div className="mt-3 rounded-[22px] border border-white/[0.09] bg-[#131316] p-3">
          <div className="grid grid-cols-3 gap-1 rounded-[14px] border border-white/[0.07] bg-[#0b0b0d] p-1">
            {SHAPE_OPTIONS.map((opt) => {
              const active = shape === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => {
                    triggerHaptic('light');
                    setShape(opt.value);
                  }}
                  style={
                    active
                      ? { backgroundColor: themeAccent.hex, color: themeAccent.onAccentHex }
                      : undefined
                  }
                  className={`h-8 cursor-pointer rounded-[10px] text-[12px] font-bold transition-colors ${
                    active ? '' : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <div className="mt-2.5 flex items-center justify-between gap-2">
            <div className="no-scrollbar flex min-w-0 gap-1 overflow-x-auto">
              {FILTER_OPTIONS.map((opt) => {
                const active = filter === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => {
                      triggerHaptic('light');
                      setFilter(opt.value);
                    }}
                    className={`shrink-0 cursor-pointer rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                      active
                        ? 'border-white bg-white/[0.14] text-white'
                        : 'border-white/[0.08] bg-[#19191d] text-zinc-400'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              {plateColors.map((c) => {
                const selected = plateColor === c.value;
                return (
                  <button
                    key={c.value}
                    type="button"
                    aria-label={`${c.label} plate`}
                    onClick={() => {
                      triggerHaptic('light');
                      setPlateColor(c.value);
                    }}
                    style={{ backgroundColor: c.value }}
                    className={`h-5 w-5 cursor-pointer rounded-full border border-white/25 transition-transform active:scale-90 ${
                      selected ? 'ring-2 ring-white ring-offset-1 ring-offset-[#131316]' : 'opacity-70'
                    }`}
                  />
                );
              })}

              <button
                type="button"
                onClick={() => {
                  triggerHaptic('light');
                  setRimBorder((v) => !v);
                }}
                className={`ml-0.5 shrink-0 cursor-pointer rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                  rimBorder
                    ? 'border-white bg-white/[0.14] text-white'
                    : 'border-white/[0.08] bg-[#19191d] text-zinc-400'
                }`}
              >
                Rim
              </button>
            </div>
          </div>
        </div>

        {imageError && (
          <div className="mt-3 rounded-[16px] border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-[12px] font-medium text-red-300">
            {imageError}
          </div>
        )}

        {/* Column Legend */}
        <div className="mt-4 mb-2 flex items-center justify-between gap-2 px-2 text-[11px] font-semibold tracking-wide text-zinc-500 uppercase">
          <span className="truncate">Selected apps ({apps.length})</span>
          <span className="shrink-0">New icon ({assignedCount}/{apps.length})</span>
        </div>

        {/* Vertical Line List */}
        <div className="flex flex-col gap-2.5">
          {apps.map((app) => {
            const rawSrc = customImages[app.id];
            const previewSrc = matchedImages[app.id] || rawSrc;
            const isPinned = Boolean(pinnedIds[app.id]);

            return (
              <div
                key={app.id}
                onDragOver={(e) => {
                  e.preventDefault();
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  const file = e.dataTransfer.files?.[0];
                  if (file) {
                    void handleDropForApp(app.id, file);
                  }
                }}
                className="grid w-full grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 rounded-[22px] border border-white/[0.1] bg-[#131316]/95 p-3"
              >
                {/* LEFT SIDE: App icon & name */}
                <div className="flex min-w-0 items-center gap-2.5">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-[14px] border border-white/[0.12] bg-[#1c1c21]">
                    {app.iconDataUrl ? (
                      <img
                        src={app.iconDataUrl}
                        alt={app.name}
                        decoding="async"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <AppGlyph iconName={app.iconName} className="h-5 w-5 text-white" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[14px] font-bold text-white">
                      {app.name}
                    </div>
                    <div className="truncate text-[11px] text-zinc-500">
                      Original
                    </div>
                  </div>
                </div>

                {/* CENTER: Arrow pointing right */}
                <div
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-white/[0.08] bg-[#1b1b20]"
                  style={
                    rawSrc
                      ? {
                          borderColor: themeAccent.hex,
                          color: themeAccent.hex,
                        }
                      : { color: '#71717a' }
                  }
                >
                  <ArrowRight className="h-3.5 w-3.5" strokeWidth={2.3} />
                </div>

                {/* RIGHT SIDE: Replacement preview + Crop / Source / Pin / Clear */}
                <div className="flex min-w-0 items-center justify-end gap-1.5">
                  {rawSrc ? (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          triggerHaptic('light');
                          setSourceSheetTarget(app.id);
                        }}
                        aria-label={`Change icon for ${app.name}`}
                        className="group relative flex h-12 w-12 shrink-0 cursor-pointer items-center justify-center overflow-hidden transition-transform active:scale-90"
                        style={{
                          backgroundColor: plateColor,
                          borderRadius: SHAPE_RADIUS[shape],
                          border: rimBorder
                            ? '1.5px solid rgba(255,255,255,0.48)'
                            : '1px solid rgba(255,255,255,0.16)',
                        }}
                      >
                        <img
                          src={previewSrc}
                          alt={`${app.name} replacement`}
                          style={{ filter: getCssFilterString(filter) }}
                          className="h-full w-full object-cover"
                        />
                        <span className="absolute inset-0 flex items-center justify-center bg-black/50 opacity-0 transition-opacity group-hover:opacity-100">
                          <RefreshCw className="h-3.5 w-3.5 text-white" />
                        </span>
                      </button>

                      <div className="flex min-w-0 flex-col gap-1">
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            aria-label={`Crop icon for ${app.name}`}
                            onClick={() => handleOpenCropForAssigned(app.id)}
                            className="flex h-7 cursor-pointer items-center gap-1 rounded-full border border-white/[0.12] bg-[#1c1c21] px-2 text-[11px] font-semibold text-zinc-200 hover:bg-[#25252b]"
                          >
                            <Crop className="h-3 w-3 shrink-0" />
                            <span>Crop</span>
                          </button>

                          {isNative && (
                            <button
                              type="button"
                              disabled={isPreparing || glyphPhase !== 'idle' || pinQueue.length > 0}
                              onClick={() => {
                                void handlePinSingle(app);
                              }}
                              className="flex h-7 cursor-pointer items-center gap-1 rounded-full border border-white/[0.12] bg-[#1c1c21] px-2 text-[11px] font-bold text-white hover:bg-[#25252b] disabled:opacity-45"
                            >
                              {isPinned ? (
                                <Check
                                  className="h-3 w-3 shrink-0"
                                  style={{ color: themeAccent.hex }}
                                />
                              ) : (
                                <Smartphone className="h-3 w-3 shrink-0" />
                              )}
                            </button>
                          )}
                        </div>

                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              triggerHaptic('light');
                              setSourceSheetTarget(app.id);
                            }}
                            className="cursor-pointer text-[10px] font-semibold text-zinc-400 hover:text-white"
                          >
                            Change
                          </button>
                          <button
                            type="button"
                            aria-label={`Clear image for ${app.name}`}
                            onClick={() => {
                              triggerHaptic('light');
                              setCustomImages((prev) => {
                                const next = { ...prev };
                                delete next[app.id];
                                return next;
                              });
                            }}
                            className="flex cursor-pointer items-center gap-0.5 text-[10px] font-medium text-zinc-500 hover:text-zinc-300"
                          >
                            <X className="h-2.5 w-2.5" />
                            <span>Clear</span>
                          </button>
                        </div>
                      </div>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        triggerHaptic('light');
                        setSourceSheetTarget(app.id);
                      }}
                      className="flex h-12 min-w-0 w-full max-w-[138px] cursor-pointer items-center justify-center gap-1.5 rounded-[14px] border border-dashed border-white/[0.2] bg-[#17171b] px-2.5 text-[12px] font-semibold text-zinc-200 transition-colors hover:border-white/40 hover:bg-[#1e1e23] active:scale-[0.96]"
                    >
                      <ImagePlus className="h-4 w-4 shrink-0 text-zinc-300" />
                      <span className="truncate">Pick icon</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Bottom Sticky Action / Sequential Confirmation Queue Bar */}
        <div className="fixed right-0 bottom-0 left-0 z-30 mx-auto w-full max-w-[540px] bg-gradient-to-t from-black via-black/95 to-transparent px-4 sm:px-5 pt-4 pb-6">
          {activeQueueItem ? (
            <div className="rounded-[22px] border border-white/[0.16] bg-[#141418] p-4 shadow-[0_-12px_36px_rgba(0,0,0,0.7)]">
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="text-[12px] font-semibold text-zinc-400 tabular-nums">
                    Shortcut {queueIndex + 1} of {pinQueue.length}
                  </div>
                  <div className="truncate text-[15px] font-bold text-white">
                    {awaitingPinConfirm
                      ? `Confirm "${activeQueueItem.app.name}" on your phone popup`
                      : `Ready for "${activeQueueItem.app.name}"`}
                  </div>
                  {queuePausedNotice && (
                    <p className="mt-1 truncate text-[11px] text-zinc-400">
                      {queuePausedNotice}
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  aria-label="Cancel batch queue"
                  onClick={() => {
                    clearQueueTimers();
                    setPinQueue([]);
                    setAwaitingPinConfirm(false);
                    setQueuePausedNotice(null);
                  }}
                  className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full bg-white/[0.08] text-zinc-300 hover:bg-white/[0.15]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-3 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('medium');
                    void launchPinStep(pinQueue, queueIndex);
                  }}
                  style={{
                    backgroundColor: themeAccent.hex,
                    color: themeAccent.onAccentHex,
                  }}
                  className="flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-[14px] px-3 text-[13px] font-bold"
                >
                  <RefreshCw className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">
                    {awaitingPinConfirm ? 'Show popup again' : 'Pin now'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('light');
                    void launchPinStep(pinQueue, queueIndex + 1);
                  }}
                  className="flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-[14px] border border-white/[0.12] bg-[#1e1e24] px-3 text-[13px] font-semibold text-zinc-200 hover:bg-[#26262e]"
                >
                  <SkipForward className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">
                    {queueIndex + 1 >= pinQueue.length ? 'Finish' : 'Next app'}
                  </span>
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              <button
                type="button"
                disabled={isPreparing || assignedCount === 0}
                onClick={() => {
                  void handleApplyAndSaveAll();
                }}
                style={{
                  backgroundColor: themeAccent.hex,
                  color: themeAccent.onAccentHex,
                  boxShadow: themeAccent.glowShadow,
                }}
                className="flex h-[54px] w-full cursor-pointer items-center justify-center gap-2 rounded-[22px] px-5 text-[15px] font-bold transition-transform duration-150 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-40"
              >
                {applyDone ? (
                  <>
                    <Check className="h-5 w-5 shrink-0" strokeWidth={2.5} />
                    <span className="truncate">
                      {isNative
                        ? `Finished ${assignedCount} shortcuts`
                        : `Saved ${assignedCount} custom icons`}
                    </span>
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4 shrink-0" strokeWidth={2.2} />
                    <span className="truncate">
                      {isPreparing
                        ? 'Preparing icons…'
                        : assignedCount === 0
                          ? 'Pick icons on the right to continue'
                          : isNative
                            ? `Pin & save ${assignedCount} ${assignedCount === 1 ? 'icon' : 'icons'} one by one`
                            : `Save ${assignedCount} ${assignedCount === 1 ? 'icon' : 'icons'}`}
                    </span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  triggerHaptic('light');
                  onMainMenu();
                }}
                className="flex h-[46px] w-full cursor-pointer items-center justify-center gap-2 rounded-[18px] border border-white/[0.12] bg-[#18181c] text-[14px] font-bold text-white transition-colors hover:bg-[#222227]"
              >
                <Home className="h-4 w-4 shrink-0" />
                <span>Main menu</span>
              </button>
            </div>
          )}
        </div>
      </motion.div>

      {/* Choose Icon Source Sheet (Gallery+Crop / Icon Packs / Monogram) */}
      <AnimatePresence>
        {sourceTargetApp && (
          <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 * durationScale }}
              onClick={() => {
                triggerHaptic('light');
                setSourceSheetTarget(null);
              }}
              className="fixed inset-0 bg-black/75"
            />

            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="batch-source-title"
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={sheetTransition}
              className="relative z-10 w-full max-w-[440px] rounded-t-[32px] border-t border-white/[0.1] bg-[#151517] px-6 pt-3.5 pb-8 shadow-[0_-20px_60px_rgba(0,0,0,0.75)] sm:rounded-[32px] sm:border"
            >
              <div className="mx-auto mb-4 h-[4px] w-10 rounded-full bg-white/20 sm:hidden" />

              <div className="mb-5 flex items-center justify-between">
                <div className="min-w-0 pr-2">
                  <h2
                    id="batch-source-title"
                    className="truncate text-[19px] font-bold tracking-[-0.02em] text-white"
                  >
                    Icon for {sourceTargetApp.name}
                  </h2>
                  <p className="text-[13px] text-zinc-400">
                    Pick a photo to crop, browse icon packs, or make a monogram
                  </p>
                </div>
                <button
                  type="button"
                  aria-label="Close icon source menu"
                  onClick={() => setSourceSheetTarget(null)}
                  className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full bg-white/[0.08] text-zinc-300"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="flex flex-col gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    const id = sourceTargetApp.id;
                    setSourceSheetTarget(null);
                    openFilePickerFor(id);
                  }}
                  style={{
                    backgroundColor: themeAccent.hex,
                    color: themeAccent.onAccentHex,
                    boxShadow: themeAccent.glowShadow,
                  }}
                  className="flex h-[54px] w-full cursor-pointer items-center justify-center gap-2.5 rounded-[20px] px-5 text-[15px] font-bold transition-transform active:scale-[0.97]"
                >
                  <ImagePlus className="h-5 w-5 shrink-0" strokeWidth={2.2} />
                  <span>Choose photo & crop</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('light');
                    const id = sourceTargetApp.id;
                    setSourceSheetTarget(null);
                    setPackTarget(id);
                  }}
                  className="flex h-[50px] w-full cursor-pointer items-center justify-center gap-2.5 rounded-[18px] border border-white/[0.1] bg-[#1e1e22] px-5 text-[15px] font-semibold text-zinc-100 hover:bg-[#25252a]"
                >
                  <Grid2x2 className="h-[18px] w-[18px] shrink-0 text-zinc-300" strokeWidth={2} />
                  <span>Browse icon packs ({GLYPH_PACKS.length})</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('light');
                    const id = sourceTargetApp.id;
                    setSourceSheetTarget(null);
                    setMonogramTarget(id);
                  }}
                  className="flex h-[50px] w-full cursor-pointer items-center justify-center gap-2.5 rounded-[18px] border border-white/[0.08] bg-[#18181c] px-5 text-[15px] font-semibold text-zinc-200 hover:bg-[#212126]"
                >
                  <Type className="h-[18px] w-[18px] shrink-0 text-zinc-300" strokeWidth={2} />
                  <span>Create monogram</span>
                </button>

                {customImages[sourceTargetApp.id] && (
                  <button
                    type="button"
                    onClick={() => {
                      const id = sourceTargetApp.id;
                      setSourceSheetTarget(null);
                      handleOpenCropForAssigned(id);
                    }}
                    className="flex h-[46px] w-full cursor-pointer items-center justify-center gap-2 rounded-[16px] border border-white/[0.08] bg-[#141417] px-5 text-[14px] font-semibold text-zinc-300 hover:text-white"
                  >
                    <Crop className="h-4 w-4 shrink-0" />
                    <span>Crop current icon</span>
                  </button>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Inline Crop Modal for Batch Replace */}
      <AnimatePresence>
        {cropSession && (
          <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 * durationScale }}
              onClick={() => {
                triggerHaptic('light');
                setCropSession(null);
              }}
              className="fixed inset-0 bg-black/80"
            />

            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="batch-crop-title"
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={sheetTransition}
              className="relative z-10 flex max-h-[92dvh] w-full max-w-[440px] flex-col overflow-y-auto rounded-t-[32px] border-t border-white/[0.1] bg-[#151517] px-5 pt-3.5 pb-7 shadow-[0_-20px_60px_rgba(0,0,0,0.8)] sm:rounded-[32px] sm:border"
            >
              <div className="mx-auto mb-3.5 h-[4px] w-10 rounded-full bg-white/20 sm:hidden" />

              <div className="mb-4 flex items-center justify-between px-1">
                <div className="min-w-0 pr-2">
                  <h2
                    id="batch-crop-title"
                    className="truncate text-[19px] font-bold tracking-[-0.02em] text-white"
                  >
                    {cropTargetApp
                      ? `Crop ${cropTargetApp.name}`
                      : 'Crop icon for empty apps'}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('light');
                    setShowCropSafeZone((v) => !v);
                  }}
                  style={
                    showCropSafeZone
                      ? { borderColor: themeAccent.hex, color: themeAccent.hex }
                      : undefined
                  }
                  className={`flex h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-3 text-[12px] font-semibold transition-colors ${
                    showCropSafeZone
                      ? 'bg-white/[0.06]'
                      : 'border-white/[0.1] bg-[#1a1a1d] text-zinc-400'
                  }`}
                >
                  <ShieldCheck className="h-3.5 w-3.5" />
                  <span>Safe zone</span>
                </button>
              </div>

              <CropEditor
                pickedImage={cropSession.image}
                themeAccent={themeAccent}
                showSafeZone={showCropSafeZone}
                onCancel={() => setCropSession(null)}
                onConfirm={(croppedUrl) => {
                  assignImageToTarget(cropSession.target, croppedUrl);
                  setCropSession(null);
                }}
                confirmLabel="Apply crop"
              />
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Icon Packs Drawer */}
      <IconPackSheet
        isOpen={Boolean(packTarget)}
        themeAccent={themeAccent}
        targetAppName={packTargetApp?.name}
        targetPackageName={packTargetApp?.packageName}
        onClose={() => setPackTarget(null)}
        onPickImage={(picked) => {
          if (packTarget === '__fill__') {
            assignImageToTarget('__all__', picked.src);
          } else if (packTarget) {
            assignImageToTarget(packTarget, picked.src);
          }
        }}
        onFillPack={handleFillEmptyWithPack}
        fillLabel={
          assignedCount < apps.length
            ? `Auto-fill ${apps.length - assignedCount} empty with this pack`
            : 'Apply this pack to all apps'
        }
      />

      {/* Monogram Drawer */}
      <MonogramSheet
        isOpen={Boolean(monogramTarget)}
        initialText={defaultInitials(monogramTargetApp?.name || 'G')}
        themeAccent={themeAccent}
        onClose={() => setMonogramTarget(null)}
        onConfirm={(picked) => {
          if (monogramTarget) {
            assignImageToTarget(monogramTarget, picked.src);
          }
        }}
      />

      <GlyphingOverlay
        phase={glyphPhase}
        themeAccent={themeAccent}
        iconPreviewSrc={glyphPreviewSrc}
        targetLabel={glyphLabel}
      />
    </>
  );
}
