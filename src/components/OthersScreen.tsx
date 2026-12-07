import { BookmarkPlus, X } from 'lucide-react';
import { motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { WallpaperPreset } from '../data/wallpapers';
import {
  IconFilter,
  IconShape,
  IconStyleConfig,
  InstalledApp,
  PinOutcomeStatus,
  SavedShortcut,
  StylePreset,
  ThemeAccent,
} from '../types';
import {
  completeIconPickerSelection,
  hasNativeIconWidgetScale,
  isIconPickerMode,
  isNativeBridgeAvailable,
  pinNativeIconWidgetDetailed,
  pinNativeShortcutDetailed,
  waitForLauncherPinOutcome,
} from '../utils/androidBridge';
import { triggerHaptic } from '../utils/haptics';
import {
  renderCustomizedIconDataUrl,
  renderWidgetScaledIconDataUrl,
} from '../utils/iconExport';
import { matchImageToPlateBackground } from '../utils/plateMatch';
import { loadWidgetIconScale } from '../utils/watermarkStorage';
import { useMotionSettings } from '../context/MotionSettingsContext';
import {
  BUILT_IN_PRESETS,
  deleteCustomPreset,
  loadCustomPresets,
  saveCustomPreset,
} from '../utils/presetsStorage';
import { getElementAnimate, getElementInitial } from '../utils/transitions';
import { FloatingIconPreview } from './FloatingIconPreview';
import { GlyphingOverlay, GlyphingPhase } from './GlyphingOverlay';
import { HomeGridPreview } from './HomeGridPreview';
import { ScreenHeader } from './ScreenHeader';
import { ShortcutCreatedSheet } from './ShortcutCreatedSheet';

interface OthersScreenProps {
  direction: number;
  selectedApp: InstalledApp;
  croppedImageSrc: string;
  name: string;
  styleConfig: IconStyleConfig;
  themeAccent: ThemeAccent;
  activeWallpaper: WallpaperPreset;
  removeWatermark?: boolean;
  onNameChange: (name: string) => void;
  onStyleChange: (next: IconStyleConfig) => void;
  onSaveShortcut: (shortcut: SavedShortcut) => void;
  onOpenSettings: () => void;
  onAddAnother: () => void;
  onMainMenu: () => void;
  onBack: () => void;
  onChangeImage: () => void;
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

export function OthersScreen({
  direction,
  selectedApp,
  croppedImageSrc,
  name,
  styleConfig,
  themeAccent,
  activeWallpaper,
  removeWatermark = false,
  onNameChange,
  onStyleChange,
  onSaveShortcut,
  onOpenSettings,
  onAddAnother,
  onMainMenu,
  onBack,
  onChangeImage,
}: OthersScreenProps) {
  const { screenVariants, animationStyle, animationSpeed } = useMotionSettings();
  const [previewMode, setPreviewMode] = useState<'icon' | 'home'>('icon');
  const [isCreatedSheetOpen, setIsCreatedSheetOpen] = useState(false);
  const [exportedDataUrl, setExportedDataUrl] = useState<string | null>(null);
  const [pinnedNatively, setPinnedNatively] = useState(false);
  const [pinStatus, setPinStatus] = useState<PinOutcomeStatus>('saved_only');
  const [pinReason, setPinReason] = useState<string>('');
  const [isSaving, setIsSaving] = useState(false);
  const [glyphPhase, setGlyphPhase] = useState<GlyphingPhase>('idle');
  const mountedRef = useRef(true);
  const pickerMode = isIconPickerMode();

  const [customPresets, setCustomPresets] = useState<StylePreset[]>(() =>
    loadCustomPresets()
  );
  const [matchedImageSrc, setMatchedImageSrc] = useState<string>(croppedImageSrc);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    setMatchedImageSrc(croppedImageSrc);
    void matchImageToPlateBackground(croppedImageSrc, styleConfig.plateColor).then(
      (resolved) => {
        if (!cancelled) {
          setMatchedImageSrc(resolved);
        }
      }
    );
    return () => {
      cancelled = true;
    };
  }, [croppedImageSrc, styleConfig.plateColor]);

  const allPresets = [...customPresets, ...BUILT_IN_PRESETS];
  const displayName = name.trim() || selectedApp.name;

  const plateColors = [
    { value: '#000000', label: 'Black', style: { backgroundColor: '#000000' } },
    { value: '#18181b', label: 'Charcoal', style: { backgroundColor: '#18181b' } },
    { value: '#ffffff', label: 'White', style: { backgroundColor: '#ffffff' } },
    ...(themeAccent.id !== 'mono'
      ? [{ value: themeAccent.hex, label: themeAccent.label, style: { backgroundColor: themeAccent.hex } }]
      : []),
  ];

  const updateStyle = (patch: Partial<IconStyleConfig>) => {
    onStyleChange({ ...styleConfig, ...patch });
  };

  const handleSavePreset = () => {
    triggerHaptic('medium');
    const label = `Look ${customPresets.length + 1}`;
    setCustomPresets(saveCustomPreset(label, styleConfig));
  };

  const handleDeletePreset = (id: string) => {
    triggerHaptic('light');
    setCustomPresets(deleteCustomPreset(id));
  };

  const handleSaveToHome = async () => {
    if (isSaving || glyphPhase !== 'idle') return;
    setIsSaving(true);
    setGlyphPhase('glyphing');
    triggerHaptic('light');

    const sleep = (ms: number) =>
      new Promise<void>((resolve) => {
        window.setTimeout(resolve, ms);
      });

    try {
      const [renderResult] = await Promise.all([
        (async () => {
          const dataUrl = await renderCustomizedIconDataUrl(
            matchedImageSrc,
            styleConfig,
            displayName[0] || 'G'
          );

          const widgetPayloadIcon =
            removeWatermark && !hasNativeIconWidgetScale()
              ? await renderWidgetScaledIconDataUrl(dataUrl, loadWidgetIconScale())
              : dataUrl;

          return { dataUrl, widgetPayloadIcon };
        })(),
        sleep(2000),
      ]);

      const { dataUrl, widgetPayloadIcon } = renderResult;

      onSaveShortcut({
        id: `${selectedApp.id}-${Date.now()}`,
        app: selectedApp,
        name: displayName,
        croppedImageSrc,
        exportedDataUrl: dataUrl,
        style: styleConfig,
        createdAt: Date.now(),
      });
      setExportedDataUrl(dataUrl);

      if (pickerMode) {
        setGlyphPhase('glyphed');
        triggerHaptic('success');
        await sleep(1000);
        if (!mountedRef.current) return;
        setGlyphPhase('idle');
        completeIconPickerSelection(dataUrl);
        return;
      }

      if (!isNativeBridgeAvailable()) {
        setGlyphPhase('glyphed');
        triggerHaptic('success');
        await sleep(1000);
        if (!mountedRef.current) return;
        setGlyphPhase('idle');
        setPinnedNatively(false);
        setPinStatus('saved_only');
        setPinReason('');
        setIsCreatedSheetOpen(true);
        return;
      }

      // Clear overlay before opening system launcher confirmation dialog
      setGlyphPhase('idle');
      await sleep(60);
      if (!mountedRef.current) return;

      const dispatch = removeWatermark
        ? pinNativeIconWidgetDetailed({
            packageName: selectedApp.packageName,
            label: displayName,
            iconBase64: widgetPayloadIcon,
          })
        : pinNativeShortcutDetailed({
            packageName: selectedApp.packageName,
            label: displayName,
            iconBase64: dataUrl,
            shape: styleConfig.shape,
          });

      const outcome = await waitForLauncherPinOutcome({
        kind: removeWatermark ? 'icon_widget' : 'shortcut',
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

      setIsCreatedSheetOpen(true);
    } finally {
      if (mountedRef.current) {
        setGlyphPhase('idle');
        setIsSaving(false);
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
        className="relative z-10 mx-auto flex min-h-[100dvh] w-full max-w-[480px] md:max-w-[780px] flex-col px-5 pt-2 pb-6"
      >
        <ScreenHeader
          title="Others"
          onBack={onBack}
          rightAction={
            <div className="flex rounded-full border border-white/[0.1] bg-[#161618] p-1 text-[12px] font-semibold">
              <button
                type="button"
                onClick={() => {
                  triggerHaptic('light');
                  setPreviewMode('icon');
                }}
                style={
                  previewMode === 'icon'
                    ? { backgroundColor: themeAccent.hex, color: themeAccent.onAccentHex }
                    : undefined
                }
                className={`cursor-pointer rounded-full px-3 py-1 transition-colors ${
                  previewMode === 'icon' ? '' : 'text-zinc-400'
                }`}
              >
                Icon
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

        <div className="mt-4 flex flex-1 flex-col md:grid md:grid-cols-[300px_1fr] md:items-start md:gap-8">
          {/* Center live preview */}
          <motion.div
            initial={getElementInitial(animationStyle, 0)}
            animate={getElementAnimate(animationStyle, animationSpeed, 0)}
            className="my-4 flex min-h-[205px] flex-col items-center justify-center md:sticky md:top-[84px] md:my-2 md:rounded-[28px] md:border md:border-white/[0.08] md:bg-[#141416]/75 md:py-8"
          >
            {previewMode === 'icon' ? (
              <>
                <FloatingIconPreview
                  imageSrc={matchedImageSrc}
                  imageVersion={1}
                  styleConfig={styleConfig}
                  selectedApp={selectedApp}
                  onPickImage={onChangeImage}
                />
                <span className="mt-3.5 text-[13px] font-medium text-zinc-400">
                  {displayName}
                </span>
              </>
            ) : (
              <HomeGridPreview
                imageSrc={matchedImageSrc}
                label={displayName}
                styleConfig={styleConfig}
                wallpaper={activeWallpaper}
                onChangeWallpaper={onOpenSettings}
              />
            )}
          </motion.div>

          <div className="flex flex-1 flex-col gap-4">
          {/* One-tap Style Presets */}
          <section>
            <div className="mb-1.5 flex items-center justify-between px-1">
              <span className="text-[13px] font-semibold tracking-[-0.005em] text-zinc-400">
                Presets
              </span>
              <button
                type="button"
                onClick={handleSavePreset}
                className="flex cursor-pointer items-center gap-1 text-[12px] font-semibold text-zinc-300 transition-colors hover:text-white"
              >
                <BookmarkPlus className="h-3.5 w-3.5" />
                <span>Save look</span>
              </button>
            </div>

            <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible">
              {allPresets.map((preset) => {
                const isActive =
                  preset.style.shape === styleConfig.shape &&
                  preset.style.filter === styleConfig.filter &&
                  preset.style.padding === styleConfig.padding &&
                  preset.style.plateColor === styleConfig.plateColor &&
                  preset.style.rimBorder === styleConfig.rimBorder;

                return (
                  <div
                    key={preset.id}
                    className={`flex shrink-0 items-center rounded-full border transition-colors ${
                      isActive
                        ? 'border-white bg-white/[0.12] text-white'
                        : 'border-white/[0.08] bg-[#161618] text-zinc-300'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        triggerHaptic('light');
                        onStyleChange(preset.style);
                      }}
                      className="cursor-pointer px-3.5 py-1.5 text-[12px] font-semibold"
                    >
                      {preset.name}
                    </button>
                    {!preset.isBuiltIn && (
                      <button
                        type="button"
                        aria-label={`Remove ${preset.name}`}
                        onClick={() => handleDeletePreset(preset.id)}
                        className="mr-1.5 flex h-4 w-4 cursor-pointer items-center justify-center rounded-full text-zinc-400 hover:text-white"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          {/* Name text field */}
          <section>
            <label
              htmlFor="others-name-input"
              className="mb-1.5 block px-1 text-[13px] font-semibold tracking-[-0.005em] text-zinc-400"
            >
              Name
            </label>
            <input
              id="others-name-input"
              type="text"
              value={name}
              maxLength={24}
              placeholder={selectedApp.name}
              onChange={(e) => onNameChange(e.target.value)}
              className="h-[52px] w-full rounded-[18px] border border-white/[0.09] bg-[#161618] px-4 text-[16px] font-semibold tracking-[-0.01em] text-white placeholder:text-zinc-500 transition-colors focus:border-white/30 focus:bg-[#1a1a1d] focus:outline-none"
            />
          </section>

          {/* Shape selector */}
          <section>
            <span className="mb-1.5 block px-1 text-[13px] font-semibold tracking-[-0.005em] text-zinc-400">
              Shape
            </span>
            <div
              role="radiogroup"
              aria-label="Icon shape"
              className="grid grid-cols-3 gap-1 rounded-[18px] border border-white/[0.08] bg-[#141416] p-1"
            >
              {SHAPE_OPTIONS.map((option) => {
                const isActive = styleConfig.shape === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    role="radio"
                    aria-checked={isActive}
                    onClick={() => {
                      if (styleConfig.shape !== option.value) {
                        triggerHaptic('light');
                        updateStyle({ shape: option.value });
                      }
                    }}
                    style={isActive ? { color: themeAccent.onAccentHex } : undefined}
                    className={`relative flex h-10 cursor-pointer items-center justify-center rounded-[14px] text-[14px] font-semibold tracking-[-0.01em] transition-colors focus-visible:outline-none ${
                      isActive ? '' : 'text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="others-shape-pill"
                        style={{ backgroundColor: themeAccent.hex }}
                        transition={{ type: 'spring', stiffness: 480, damping: 34 }}
                        className="absolute inset-0 rounded-[14px] shadow-sm"
                      />
                    )}
                    <span className="relative z-10 whitespace-nowrap">{option.label}</span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Filter */}
          <section>
            <span className="mb-1.5 block px-1 text-[13px] font-semibold tracking-[-0.005em] text-zinc-400">
              Filter
            </span>
            <div
              role="radiogroup"
              aria-label="Icon filter"
              className="grid grid-cols-4 gap-1 rounded-[18px] border border-white/[0.08] bg-[#141416] p-1"
            >
              {FILTER_OPTIONS.map((option) => {
                const isActive = styleConfig.filter === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    role="radio"
                    aria-checked={isActive}
                    onClick={() => {
                      if (styleConfig.filter !== option.value) {
                        triggerHaptic('light');
                        updateStyle({ filter: option.value });
                      }
                    }}
                    style={isActive ? { color: themeAccent.onAccentHex } : undefined}
                    className={`relative flex h-9 cursor-pointer items-center justify-center rounded-[13px] text-[13px] font-semibold tracking-[-0.01em] transition-colors focus-visible:outline-none ${
                      isActive ? '' : 'text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="others-filter-pill"
                        style={{ backgroundColor: themeAccent.hex }}
                        transition={{ type: 'spring', stiffness: 480, damping: 34 }}
                        className="absolute inset-0 rounded-[13px] shadow-sm"
                      />
                    )}
                    <span className="relative z-10 whitespace-nowrap">{option.label}</span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Padding, Plate & Rim */}
          <section className="rounded-[20px] border border-white/[0.08] bg-[#141416] p-4">
            <div className="flex items-center justify-between">
              <span className="text-[13px] font-semibold text-zinc-300">Padding</span>
              <span className="text-[12px] font-medium text-zinc-500 tabular-nums">
                {styleConfig.padding === 0 ? 'Full' : `${styleConfig.padding}%`}
              </span>
            </div>

            <input
              type="range"
              min={0}
              max={24}
              step={2}
              value={styleConfig.padding}
              aria-label="Icon padding"
              style={{ accentColor: themeAccent.hex }}
              onChange={(e) => updateStyle({ padding: parseInt(e.target.value, 10) })}
              className="glyph-slider mt-3 w-full cursor-pointer"
            />

            <div className="mt-4 flex items-center justify-between border-t border-white/[0.07] pt-3.5">
              <div className="flex items-center gap-2">
                <span className="mr-1 text-[13px] font-semibold text-zinc-300">Plate</span>
                {plateColors.map((c) => {
                  const isSelected = styleConfig.plateColor === c.value;
                  return (
                    <button
                      key={c.value}
                      type="button"
                      aria-label={`${c.label} plate`}
                      onClick={() => {
                        triggerHaptic('light');
                        updateStyle({ plateColor: c.value });
                      }}
                      style={c.style}
                      className={`h-6 w-6 cursor-pointer rounded-full border border-white/25 transition-transform active:scale-90 ${
                        isSelected ? 'ring-2 ring-white ring-offset-2 ring-offset-[#141416]' : 'opacity-70'
                      }`}
                    />
                  );
                })}
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={styleConfig.rimBorder}
                onClick={() => {
                  triggerHaptic('light');
                  updateStyle({ rimBorder: !styleConfig.rimBorder });
                }}
                className="flex cursor-pointer items-center gap-2.5"
              >
                <span className="text-[13px] font-semibold text-zinc-300">Rim border</span>
                <div
                  style={
                    styleConfig.rimBorder
                      ? { backgroundColor: themeAccent.hex }
                      : undefined
                  }
                  className={`flex h-6 w-10 items-center rounded-full p-0.5 transition-colors ${
                    styleConfig.rimBorder ? '' : 'bg-white/15'
                  }`}
                >
                  <div
                    className={`h-5 w-5 rounded-full transition-transform duration-150 ${
                      styleConfig.rimBorder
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
                void handleSaveToHome();
              }}
              style={{
                backgroundColor: themeAccent.hex,
                color: themeAccent.onAccentHex,
                boxShadow: themeAccent.glowShadow,
              }}
              className="flex h-[58px] w-full cursor-pointer items-center justify-center rounded-[24px] px-6 text-[16px] font-bold tracking-[-0.01em] transition-transform duration-150 ease-out active:scale-[0.97] disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
            >
              {isSaving
                ? 'Preparing icon…'
                : pickerMode
                  ? 'Send icon to launcher'
                  : 'Save to home screen'}
            </button>
          </div>
        </div>
        </div>
      </motion.div>

      <GlyphingOverlay
        phase={glyphPhase}
        themeAccent={themeAccent}
        iconPreviewSrc={matchedImageSrc}
        targetLabel={displayName}
      />

      <ShortcutCreatedSheet
        isOpen={isCreatedSheetOpen}
        imageSrc={matchedImageSrc}
        exportedDataUrl={exportedDataUrl}
        pinnedNatively={pinnedNatively}
        pinStatus={pinStatus}
        pinReason={pinReason}
        removeWatermark={removeWatermark}
        styleConfig={styleConfig}
        themeAccent={themeAccent}
        shortcutName={name}
        selectedApp={selectedApp}
        onAddAnother={() => {
          setIsCreatedSheetOpen(false);
          onAddAnother();
        }}
        onMainMenu={() => {
          setIsCreatedSheetOpen(false);
          onMainMenu();
        }}
        onClose={() => setIsCreatedSheetOpen(false)}
      />
    </>
  );
}
