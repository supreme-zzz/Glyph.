import JSZip from 'jszip';
import {
  ArrowRight,
  Check,
  Home,
  ImagePlus,
  Package,
  RefreshCw,
  Smartphone,
  Sparkles,
  X,
} from 'lucide-react';
import { motion } from 'motion/react';
import { ChangeEvent, useRef, useState } from 'react';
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
  onSaveShortcut: (shortcut: SavedShortcut) => void;
  onMainMenu: () => void;
  onBack: () => void;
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

function dataUrlToBlob(dataUrl: string): Blob | null {
  try {
    const [, b64] = dataUrl.split(',');
    if (!b64) return null;
    const binary = atob(b64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new Blob([bytes], { type: 'image/png' });
  } catch {
    return null;
  }
}

export function BatchPackScreen({
  direction,
  apps,
  themeAccent,
  onSaveShortcut,
  onMainMenu,
  onBack,
}: BatchPackScreenProps) {
  const { screenVariants } = useMotionSettings();

  const [shape, setShape] = useState<IconShape>('squircle');
  const [filter, setFilter] = useState<IconFilter>('original');
  const [rimBorder, setRimBorder] = useState(false);

  // Per-app replacement image map (appId -> cropped/picked image dataUrl)
  const [customImages, setCustomImages] = useState<Record<string, string>>({});
  const [pinnedIds, setPinnedIds] = useState<Record<string, boolean>>({});
  const [activePickTarget, setActivePickTarget] = useState<string | '__all__' | null>(null);
  const [imageError, setImageError] = useState<string | null>(null);
  const [isApplying, setIsApplying] = useState(false);
  const [applyDone, setApplyDone] = useState(false);
  const [isExportingZip, setIsExportingZip] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const isNative = isNativeBridgeAvailable();

  const styleConfig: IconStyleConfig = {
    shape,
    filter,
    padding: 0,
    plateColor: '#000000',
    rimBorder,
  };

  const assignedCount = apps.filter((a) => Boolean(customImages[a.id])).length;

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
    const pinned = pinNativeShortcut({
      packageName: app.packageName,
      label: app.name,
      iconBase64: rendered,
      shape: styleConfig.shape,
    });

    onSaveShortcut({
      id: `${app.id}-${Date.now()}`,
      app,
      name: app.name,
      croppedImageSrc: src,
      exportedDataUrl: rendered,
      style: styleConfig,
      createdAt: Date.now(),
    });

    if (pinned) {
      setPinnedIds((prev) => ({ ...prev, [app.id]: true }));
    }
  };

  const handleApplyAndSaveAll = async () => {
    if (isApplying || assignedCount === 0) return;
    setIsApplying(true);
    triggerHaptic('success');

    try {
      const targets = apps.filter((a) => Boolean(customImages[a.id]));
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

        if (isNative) {
          const ok = pinNativeShortcut({
            packageName: app.packageName,
            label: app.name,
            iconBase64: rendered,
            shape: styleConfig.shape,
          });
          if (ok) {
            setPinnedIds((prev) => ({ ...prev, [app.id]: true }));
          }
          // Brief gap so launcher pin prompts do not collide back-to-back
          if (i < targets.length - 1) {
            await new Promise((r) => window.setTimeout(r, 240));
          }
        }
      }
      setApplyDone(true);
    } finally {
      setIsApplying(false);
    }
  };

  const handleExportZip = async () => {
    if (isExportingZip || assignedCount === 0) return;
    setIsExportingZip(true);
    triggerHaptic('medium');
    try {
      const zip = new JSZip();
      for (const app of apps) {
        const src = customImages[app.id];
        if (!src) continue;
        const dataUrl = await renderCustomizedIconDataUrl(src, styleConfig, app.name[0] || 'G');
        const blob = dataUrlToBlob(dataUrl);
        if (blob) {
          const slug = app.name.toLowerCase().replace(/[^a-z0-9-_]+/g, '-') || app.id;
          zip.file(`${slug}.png`, blob);
        }
      }
      const archive = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(archive);
      const a = document.createElement('a');
      a.href = url;
      a.download = `glyph-batch-icons.zip`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.setTimeout(() => URL.revokeObjectURL(url), 4000);
    } finally {
      setIsExportingZip(false);
    }
  };

  return (
    <motion.div
      custom={direction}
      variants={screenVariants}
      initial="enter"
      animate="center"
      exit="exit"
      className="relative z-10 mx-auto flex min-h-[100dvh] w-full max-w-[520px] flex-col px-5 pt-2 pb-40"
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
            <Sparkles className="h-3.5 w-3.5" style={{ color: themeAccent.hex }} />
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
          <div className="no-scrollbar flex gap-1 overflow-x-auto">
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
      <div className="mt-4 mb-2 flex items-center justify-between px-2 text-[11px] font-semibold tracking-wide text-zinc-500 uppercase">
        <span>Selected apps ({apps.length})</span>
        <span>New icon ({assignedCount}/{apps.length})</span>
      </div>

      {/* Vertical Line List: Left = App → Arrow → Right = Easy Image Replacer */}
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
              className="grid grid-cols-[1fr_auto_1fr] items-center gap-2.5 rounded-[22px] border border-white/[0.1] bg-[#131316]/95 p-3"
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
                <div className="min-w-0">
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

                    <div className="flex flex-col gap-1">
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
                              <Check className="h-3 w-3" style={{ color: themeAccent.hex }} />
                              <span>Pinned</span>
                            </>
                          ) : (
                            <>
                              <Smartphone className="h-3 w-3" />
                              <span>Pin</span>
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
                    className="flex h-12 w-full max-w-[138px] cursor-pointer items-center justify-center gap-1.5 rounded-[14px] border border-dashed border-white/[0.2] bg-[#17171b] px-2.5 text-[12px] font-semibold text-zinc-200 transition-colors hover:border-white/40 hover:bg-[#1e1e23] active:scale-[0.96]"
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

      {/* Bottom Sticky Action Bar */}
      <div className="fixed right-0 bottom-0 left-0 z-30 mx-auto w-full max-w-[520px] bg-gradient-to-t from-black via-black/95 to-transparent px-5 pt-4 pb-6">
        <div className="flex flex-col gap-2">
          <button
            type="button"
            disabled={isApplying || assignedCount === 0}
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
                <Check className="h-5 w-5" strokeWidth={2.5} />
                <span>
                  {isNative
                    ? `Pinned & saved ${assignedCount} icons`
                    : `Saved ${assignedCount} custom icons`}
                </span>
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" strokeWidth={2.2} />
                <span>
                  {isApplying
                    ? 'Applying icons…'
                    : assignedCount === 0
                      ? 'Pick images on the right to continue'
                      : isNative
                        ? `Pin & save ${assignedCount} ${assignedCount === 1 ? 'icon' : 'icons'}`
                        : `Save ${assignedCount} ${assignedCount === 1 ? 'icon' : 'icons'}`}
                </span>
              </>
            )}
          </button>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={isExportingZip || assignedCount === 0}
              onClick={() => {
                void handleExportZip();
              }}
              className="flex h-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-[16px] border border-white/[0.1] bg-[#161619] text-[13px] font-semibold text-zinc-200 transition-colors hover:bg-[#1f1f24] disabled:opacity-40"
            >
              <Package className="h-3.5 w-3.5" />
              <span>{isExportingZip ? 'Packing…' : 'Save pack ZIP'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                triggerHaptic('light');
                onMainMenu();
              }}
              className="flex h-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-[16px] border border-white/[0.12] bg-[#1c1c21] text-[13px] font-bold text-white transition-colors hover:bg-[#25252b]"
            >
              <Home className="h-3.5 w-3.5" />
              <span>Main menu</span>
            </button>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
