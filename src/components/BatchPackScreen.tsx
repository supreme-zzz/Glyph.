import {
  ArrowRight,
  Check,
  Home,
  ImagePlus,
  RefreshCw,
  SkipForward,
  Smartphone,
  Sparkles,
  X,
} from 'lucide-react';
import { motion } from 'motion/react';
import { ChangeEvent, useCallback, useEffect, useRef, useState } from 'react';
import { useMotionSettings } from '../context/MotionSettingsContext';
import {
  IconFilter,
  IconShape,
  IconStyleConfig,
  InstalledApp,
  SavedShortcut,
  ThemeAccent,
} from '../types';
import {
  isNativeBridgeAvailable,
  pinNativeIconWidget,
  pinNativeShortcut,
} from '../utils/androidBridge';
import { triggerHaptic } from '../utils/haptics';
import { getCssFilterString, renderCustomizedIconDataUrl } from '../utils/iconExport';
import { ACCEPTED_IMAGE_TYPES, readImageFileAsPickedImage } from '../utils/imageInput';
import { AppGlyph } from './AppGlyph';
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

export function BatchPackScreen({
  direction,
  apps,
  themeAccent,
  removeWatermark = false,
  onSaveShortcut,
  onMainMenu,
  onBack,
}: BatchPackScreenProps) {
  const { screenVariants } = useMotionSettings();

  const [shape, setShape] = useState<IconShape>('squircle');
  const [filter, setFilter] = useState<IconFilter>('original');
  const [rimBorder, setRimBorder] = useState(false);

  const [customImages, setCustomImages] = useState<Record<string, string>>({});
  const [pinnedIds, setPinnedIds] = useState<Record<string, boolean>>({});
  const [activePickTarget, setActivePickTarget] = useState<string | '__all__' | null>(null);
  const [imageError, setImageError] = useState<string | null>(null);
  const [isPreparing, setIsPreparing] = useState(false);
  const [applyDone, setApplyDone] = useState(false);

  // Sequential Android pin confirmation queue (never piles multiple prompts on top of each other)
  const [pinQueue, setPinQueue] = useState<PinQueueItem[]>([]);
  const [queueIndex, setQueueIndex] = useState(0);
  const [awaitingPinConfirm, setAwaitingPinConfirm] = useState(false);
  const [queuePausedNotice, setQueuePausedNotice] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const advanceTimerRef = useRef<number | null>(null);
  const focusGraceTimerRef = useRef<number | null>(null);
  const confirmedThisStepRef = useRef(false);
  const isNative = isNativeBridgeAvailable();

  const styleConfig: IconStyleConfig = {
    shape,
    filter,
    padding: 0,
    plateColor: '#000000',
    rimBorder,
  };

  const assignedCount = apps.filter((a) => Boolean(customImages[a.id])).length;
  const activeQueueItem = pinQueue[queueIndex] || null;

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

  const launchPinStep = useCallback(
    (items: PinQueueItem[], idx: number) => {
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

      const sent = removeWatermark
        ? pinNativeIconWidget({
            packageName: item.app.packageName,
            label: item.app.name,
            iconBase64: item.rendered,
          })
        : pinNativeShortcut({
            packageName: item.app.packageName,
            label: item.app.name,
            iconBase64: item.rendered,
            shape,
          });

      if (!sent) {
        // Custom/non-installed entry cannot open system pin dialog — pause cleanly for user or skip
        setAwaitingPinConfirm(false);
        setQueuePausedNotice(`${item.app.name} is a custom app entry (saved to library).`);
      }
    },
    [clearQueueTimers, shape, removeWatermark]
  );

  // Listen for real Android confirmation (ShortcutPinReceiver) & host focus regain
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

      // Move to the next confirmation only AFTER this shortcut was genuinely confirmed
      advanceTimerRef.current = window.setTimeout(() => {
        launchPinStep(pinQueue, queueIndex + 1);
      }, 380);
    };

    const handleHostFocus = () => {
      if (!awaitingPinConfirm || confirmedThisStepRef.current) return;
      // Wait briefly for ShortcutPinReceiver broadcast; if it didn't fire, pause safely instead of overlapping popups
      clearQueueTimers();
      focusGraceTimerRef.current = window.setTimeout(() => {
        if (!confirmedThisStepRef.current) {
          setAwaitingPinConfirm(false);
          setQueuePausedNotice(
            `Tap Pin next when you're ready for the next shortcut, or Retry if cancelled.`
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

  const openPickerFor = (target: string | '__all__') => {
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
    if (!file || !activePickTarget) return;

    try {
      const picked = await readImageFileAsPickedImage(file);
      if (activePickTarget === '__all__') {
        setCustomImages((prev) => {
          const next = { ...prev };
          for (const app of apps) {
            if (!next[app.id]) {
              next[app.id] = picked.src;
            }
          }
          return next;
        });
      } else {
        setCustomImages((prev) => ({
          ...prev,
          [activePickTarget]: picked.src,
        }));
      }
      setApplyDone(false);
      triggerHaptic('success');
    } catch (err) {
      setImageError(err instanceof Error ? err.message : 'Could not read image.');
    } finally {
      setActivePickTarget(null);
    }
  };

  const handleDropForApp = async (appId: string, file: File) => {
    setImageError(null);
    try {
      const picked = await readImageFileAsPickedImage(file);
      setCustomImages((prev) => ({ ...prev, [appId]: picked.src }));
      setApplyDone(false);
      triggerHaptic('success');
    } catch (err) {
      setImageError(err instanceof Error ? err.message : 'Could not read dropped image.');
    }
  };

  const handlePinSingle = async (app: InstalledApp) => {
    const src = customImages[app.id];
    if (!src) {
      openPickerFor(app.id);
      return;
    }

    triggerHaptic('medium');
    const rendered = await renderCustomizedIconDataUrl(src, styleConfig, app.name[0] || 'G');
    onSaveShortcut({
      id: `${app.id}-${Date.now()}`,
      app,
      name: app.name,
      croppedImageSrc: src,
      exportedDataUrl: rendered,
      style: styleConfig,
      createdAt: Date.now(),
    });

    if (isNative) {
      setPinQueue([{ app, rendered }]);
      launchPinStep([{ app, rendered }], 0);
    }
  };

  const handleApplyAndSaveAll = async () => {
    if (isPreparing || assignedCount === 0) return;
    setIsPreparing(true);
    setApplyDone(false);
    triggerHaptic('success');

    try {
      const targets = apps.filter((a) => Boolean(customImages[a.id]));
      const renderedQueue: PinQueueItem[] = [];

      for (let i = 0; i < targets.length; i++) {
        const app = targets[i];
        const src = customImages[app.id];
        const rendered = await renderCustomizedIconDataUrl(src, styleConfig, app.name[0] || 'G');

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

      if (isNative && renderedQueue.length > 0) {
        setPinQueue(renderedQueue);
        launchPinStep(renderedQueue, 0);
      } else {
        setApplyDone(true);
      }
    } finally {
      setIsPreparing(false);
    }
  };

  return (
    <motion.div
      custom={direction}
      variants={screenVariants}
      initial="enter"
      animate="center"
      exit="exit"
      className="relative z-10 mx-auto flex min-h-[100dvh] w-full max-w-[520px] flex-col overflow-x-hidden px-4 sm:px-5 pt-2 pb-44"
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
          <button
            type="button"
            onClick={() => openPickerFor('__all__')}
            className="flex h-10 cursor-pointer items-center gap-1.5 rounded-full border border-white/[0.12] bg-[#161619] px-3.5 text-[12px] font-semibold text-zinc-200 transition-colors hover:bg-[#202025]"
          >
            <Sparkles className="h-3.5 w-3.5 shrink-0" style={{ color: themeAccent.hex }} />
            <span>Fill empty</span>
          </button>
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

          <button
            type="button"
            onClick={() => {
              triggerHaptic('light');
              setRimBorder((v) => !v);
            }}
            className={`shrink-0 cursor-pointer rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
              rimBorder
                ? 'border-white bg-white/[0.14] text-white'
                : 'border-white/[0.08] bg-[#19191d] text-zinc-400'
            }`}
          >
            Rim
          </button>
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

      {/* Vertical Line List: Left = App -> Arrow -> Right = Easy Image Replacer */}
      <div className="flex flex-col gap-2.5">
        {apps.map((app) => {
          const pickedSrc = customImages[app.id];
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
              className="grid w-full grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2.5 rounded-[22px] border border-white/[0.1] bg-[#131316]/95 p-3"
            >
              {/* LEFT SIDE: Vertical list app icon & name */}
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
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/[0.08] bg-[#1b1b20]"
                style={
                  pickedSrc
                    ? {
                        borderColor: themeAccent.hex,
                        color: themeAccent.hex,
                      }
                    : { color: '#71717a' }
                }
              >
                <ArrowRight className="h-4 w-4" strokeWidth={2.3} />
              </div>

              {/* RIGHT SIDE: Easy tap-to-replace image slot */}
              <div className="flex min-w-0 items-center justify-end gap-2">
                {pickedSrc ? (
                  <>
                    <button
                      type="button"
                      onClick={() => openPickerFor(app.id)}
                      aria-label={`Change image for ${app.name}`}
                      className="group relative flex h-12 w-12 shrink-0 cursor-pointer items-center justify-center overflow-hidden bg-black transition-transform active:scale-90"
                      style={{
                        borderRadius: SHAPE_RADIUS[shape],
                        border: rimBorder
                          ? '1.5px solid rgba(255,255,255,0.48)'
                          : '1px solid rgba(255,255,255,0.16)',
                      }}
                    >
                      <img
                        src={pickedSrc}
                        alt={`${app.name} replacement`}
                        style={{ filter: getCssFilterString(filter) }}
                        className="h-full w-full object-cover"
                      />
                      <span className="absolute inset-0 flex items-center justify-center bg-black/50 opacity-0 transition-opacity group-hover:opacity-100">
                        <RefreshCw className="h-3.5 w-3.5 text-white" />
                      </span>
                    </button>

                    <div className="flex min-w-0 flex-col gap-1">
                      {isNative ? (
                        <button
                          type="button"
                          onClick={() => {
                            void handlePinSingle(app);
                          }}
                          className="flex h-7 cursor-pointer items-center gap-1 rounded-full border border-white/[0.12] bg-[#1c1c21] px-2.5 text-[11px] font-bold text-white hover:bg-[#25252b]"
                        >
                          {isPinned ? (
                            <>
                              <Check className="h-3 w-3 shrink-0" style={{ color: themeAccent.hex }} />
                              <span className="truncate">Pinned</span>
                            </>
                          ) : (
                            <>
                              <Smartphone className="h-3 w-3 shrink-0" />
                              <span className="truncate">Pin</span>
                            </>
                          )}
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => openPickerFor(app.id)}
                          className="flex h-7 cursor-pointer items-center rounded-full border border-white/[0.12] bg-[#1c1c21] px-2.5 text-[11px] font-semibold text-zinc-200 hover:bg-[#25252b]"
                        >
                          Change
                        </button>
                      )}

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
                        className="flex h-6 cursor-pointer items-center justify-center gap-1 rounded-full text-[10px] font-medium text-zinc-500 hover:text-zinc-300"
                      >
                        <X className="h-3 w-3" />
                        <span>Clear</span>
                      </button>
                    </div>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => openPickerFor(app.id)}
                    className="flex h-12 min-w-0 w-full max-w-[138px] cursor-pointer items-center justify-center gap-1.5 rounded-[14px] border border-dashed border-white/[0.2] bg-[#17171b] px-2.5 text-[12px] font-semibold text-zinc-200 transition-colors hover:border-white/40 hover:bg-[#1e1e23] active:scale-[0.96]"
                  >
                    <ImagePlus className="h-4 w-4 shrink-0 text-zinc-300" />
                    <span className="truncate">Pick image</span>
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Bottom Sticky Action / Sequential Confirmation Queue Bar */}
      <div className="fixed right-0 bottom-0 left-0 z-30 mx-auto w-full max-w-[520px] bg-gradient-to-t from-black via-black/95 to-transparent px-4 sm:px-5 pt-4 pb-6">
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
                  launchPinStep(pinQueue, queueIndex);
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
                  launchPinStep(pinQueue, queueIndex + 1);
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
                        ? 'Pick images on the right to continue'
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
  );
}
