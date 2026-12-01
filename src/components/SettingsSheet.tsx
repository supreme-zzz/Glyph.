import { Check, Download, RefreshCw, Sparkles, X } from 'lucide-react';
import { AnimatePresence, motion, useAnimation } from 'motion/react';
import { useEffect, useState } from 'react';
import { useMotionSettings } from '../context/MotionSettingsContext';
import {
  ANIMATION_SPEEDS,
  ANIMATION_STYLES,
  getAnimationStyle,
} from '../data/animations';
import { THEME_ACCENTS } from '../data/themes';
import { WALLPAPER_PRESETS, WallpaperPreset, renderWallpaperPng } from '../data/wallpapers';
import {
  AnimationSpeedId,
  AnimationStyleId,
  ThemeAccent,
  ThemeAccentId,
} from '../types';
import {
  NativeAppUpdateInfo,
  applyNativePendingUpdate,
  getNativeIconWidgetScale,
  hasNativeIconWidgetScale,
  isNativeBridgeAvailable,
  openNativeExternalUrl,
  readNativeAppUpdateInfo,
  setNativeIconWidgetScale,
  triggerNativeUpdateCheck,
} from '../utils/androidBridge';
import { triggerHaptic } from '../utils/haptics';
import { getElementAnimate, getElementInitial } from '../utils/transitions';
import {
  MAX_WIDGET_ICON_SCALE,
  MIN_WIDGET_ICON_SCALE,
  loadWidgetIconScale,
  saveWidgetIconScale,
} from '../utils/watermarkStorage';

interface SettingsSheetProps {
  isOpen: boolean;
  activeWallpaper: WallpaperPreset;
  themeAccent: ThemeAccent;
  animationStyle: AnimationStyleId;
  animationSpeed: AnimationSpeedId;
  removeWatermark: boolean;
  onChangeTheme: (id: ThemeAccentId) => void;
  onChangeAnimationStyle: (id: AnimationStyleId) => void;
  onChangeAnimationSpeed: (id: AnimationSpeedId) => void;
  onApplyWallpaper: (preset: WallpaperPreset) => void;
  onToggleRemoveWatermark: (enabled: boolean) => void;
  onClose: () => void;
}

export function SettingsSheet({
  isOpen,
  activeWallpaper,
  themeAccent,
  animationStyle,
  animationSpeed,
  removeWatermark,
  onChangeTheme,
  onChangeAnimationStyle,
  onChangeAnimationSpeed,
  onApplyWallpaper,
  onToggleRemoveWatermark,
  onClose,
}: SettingsSheetProps) {
  const { sheetTransition, durationScale, replayCount } = useMotionSettings();
  const [downloadedId, setDownloadedId] = useState<string | null>(null);
  const [isNativeAndroid, setIsNativeAndroid] = useState<boolean>(() =>
    isNativeBridgeAvailable()
  );
  const [updateInfo, setUpdateInfo] = useState<NativeAppUpdateInfo | null>(() =>
    isNativeBridgeAvailable() ? readNativeAppUpdateInfo() : null
  );
  const [webUpdateNotice, setWebUpdateNotice] = useState<string | null>(null);
  const [isCheckingWebUpdate, setIsCheckingWebUpdate] = useState(false);
  const [remoteNativeMeta, setRemoteNativeMeta] = useState<{
    nativeCode: number;
    versionName: string;
  } | null>(null);
  const [widgetIconScale, setWidgetIconScale] = useState<number>(() =>
    loadWidgetIconScale()
  );
  const canResizeLive = !isNativeAndroid || hasNativeIconWidgetScale();

  const headerControls = useAnimation();
  const colorControls = useAnimation();
  const animControls = useAnimation();
  const bgControls = useAnimation();
  const footerControls = useAnimation();

  const activeStyleMeta = getAnimationStyle(animationStyle);

  useEffect(() => {
    if (!isOpen) return;
    const nativeNow = isNativeBridgeAvailable();
    setIsNativeAndroid(nativeNow);
    setWebUpdateNotice(null);
    if (nativeNow) {
      setUpdateInfo(readNativeAppUpdateInfo());
      const nativeScale = getNativeIconWidgetScale();
      if (nativeScale !== null) {
        saveWidgetIconScale(nativeScale);
        setWidgetIconScale(nativeScale);
      }
    }
    const onUpdateStatus = () => {
      setIsNativeAndroid(isNativeBridgeAvailable());
      setUpdateInfo(readNativeAppUpdateInfo());
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('glyph-update-status', onUpdateStatus);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('glyph-update-status', onUpdateStatus);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onClose]);

  useEffect(() => {
    if (
      !isOpen ||
      !isNativeAndroid ||
      (updateInfo?.status !== 'checking' && updateInfo?.status !== 'downloading')
    ) {
      return;
    }
    const timer = window.setInterval(() => {
      setUpdateInfo(readNativeAppUpdateInfo());
    }, 500);
    return () => window.clearInterval(timer);
  }, [isOpen, isNativeAndroid, updateInfo?.status]);

  useEffect(() => {
    const repo = updateInfo?.githubRepo?.trim();
    if (!isOpen || !isNativeAndroid || !repo) return;
    let cancelled = false;
    fetch(`https://api.github.com/repos/${repo}/releases/tags/latest`, {
      cache: 'no-store',
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { body?: string } | null) => {
        if (cancelled || !data?.body) return;
        const codeMatch = data.body.match(/\[nativeCode:(\d+)\]/);
        if (!codeMatch) return;
        const nativeCode = Number(codeMatch[1]);
        if (!Number.isFinite(nativeCode)) return;
        const nameMatch = data.body.match(/\[versionName:([^\]]+)\]/);
        setRemoteNativeMeta({
          nativeCode,
          versionName: nameMatch?.[1] || `1.0.${nativeCode}`,
        });
      })
      .catch(() => {
        // Ignore network errors cleanly
      });
    return () => {
      cancelled = true;
    };
  }, [isOpen, isNativeAndroid, updateInfo?.githubRepo]);

  useEffect(() => {
    if (!isOpen || replayCount === 0) return;

    const sequence = [
      { ctrl: headerControls, idx: 0 },
      { ctrl: colorControls, idx: 1 },
      { ctrl: animControls, idx: 2 },
      { ctrl: bgControls, idx: 3 },
      { ctrl: footerControls, idx: 4 },
    ];

    for (const item of sequence) {
      item.ctrl.set(getElementInitial(animationStyle, item.idx));
      void item.ctrl.start(getElementAnimate(animationStyle, animationSpeed, item.idx));
    }
  }, [
    isOpen,
    replayCount,
    animationStyle,
    animationSpeed,
    headerControls,
    colorControls,
    animControls,
    bgControls,
    footerControls,
  ]);

  const handleSelectWallpaper = (preset: WallpaperPreset) => {
    triggerHaptic('medium');
    onApplyWallpaper(preset);
  };

  const handleSaveWallpaper = async (preset: WallpaperPreset) => {
    triggerHaptic('success');
    await renderWallpaperPng(preset, preset.name);
    setDownloadedId(preset.id);
    window.setTimeout(() => setDownloadedId(null), 1800);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 * durationScale, ease: 'easeOut' }}
            onClick={() => {
              triggerHaptic('light');
              onClose();
            }}
            className="fixed inset-0 bg-black/55"
          />

          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="settings-sheet-title"
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={sheetTransition}
            className="relative z-10 flex max-h-[88dvh] w-full max-w-[480px] flex-col rounded-t-[32px] border-t border-white/[0.12] bg-[#141416] px-5 pt-3.5 pb-7 shadow-[0_-20px_60px_rgba(0,0,0,0.75)] sm:rounded-[32px] sm:border"
          >
            <div className="mx-auto mb-4 h-[4px] w-10 shrink-0 rounded-full bg-white/20 sm:hidden" />

            <motion.div
              animate={headerControls}
              className="mb-4 flex items-center justify-between px-1 shrink-0"
            >
              <div>
                <h2
                  id="settings-sheet-title"
                  className="text-[21px] font-bold tracking-[-0.02em] text-white"
                >
                  Settings
                </h2>
                <p className="text-[13px] text-zinc-400">
                  UI color, updates, watermark & wallpapers
                </p>
              </div>
              <button
                type="button"
                aria-label="Close settings"
                onClick={() => {
                  triggerHaptic('light');
                  onClose();
                }}
                className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full bg-white/[0.08] text-zinc-300 transition-colors hover:bg-white/[0.14] hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </motion.div>

            <div className="no-scrollbar flex-1 space-y-6 overflow-y-auto px-1 pb-2">
              {/* UI Color Accent Switcher */}
              <motion.section animate={colorControls}>
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-[13px] font-semibold text-zinc-200">
                    UI Color
                  </span>
                  <span className="text-[12px] font-medium text-zinc-400">
                    {themeAccent.label}
                  </span>
                </div>

                <div
                  className="grid grid-cols-6 gap-2"
                  role="radiogroup"
                  aria-label="UI accent color"
                >
                  {THEME_ACCENTS.map((accent) => {
                    const isSelected = accent.id === themeAccent.id;
                    return (
                      <motion.button
                        key={accent.id}
                        type="button"
                        role="radio"
                        aria-checked={isSelected}
                        aria-label={`${accent.label} UI color`}
                        whileTap={{ scale: 0.88 }}
                        onClick={() => {
                          triggerHaptic('light');
                          onChangeTheme(accent.id as ThemeAccentId);
                        }}
                        className="flex min-h-[44px] cursor-pointer flex-col items-center justify-center gap-1.5"
                      >
                        <div
                          style={{ backgroundColor: accent.hex }}
                          className={`flex h-9 w-9 items-center justify-center rounded-full transition-transform ${
                            isSelected
                              ? 'scale-110 ring-2 ring-white ring-offset-2 ring-offset-[#141416]'
                              : 'opacity-75 hover:opacity-100'
                          }`}
                        >
                          {isSelected && (
                            <Check
                              className="h-4 w-4"
                              style={{ color: accent.onAccentHex }}
                              strokeWidth={2.8}
                            />
                          )}
                        </div>
                        <span className="text-[11px] font-medium text-zinc-400">
                          {accent.label}
                        </span>
                      </motion.button>
                    );
                  })}
                </div>
              </motion.section>

              {/* App Updates (always visible near the top) */}
              {(() => {
                if (isNativeAndroid) {
                  const effectiveInfo: NativeAppUpdateInfo = updateInfo ?? {
                    versionName: 'Installed APK',
                    versionCode: 1,
                    activeSha: 'local',
                    githubRepo: '',
                    status: 'idle',
                    message:
                      'Tap Check for updates to pull the latest release from GitHub.',
                    hasPendingReload: false,
                    apkUrl: '',
                  };
                  const hasNewerApk =
                    Boolean(effectiveInfo.apkUrl) ||
                    (remoteNativeMeta !== null &&
                      remoteNativeMeta.nativeCode > effectiveInfo.versionCode);
                  const apkLabel =
                    remoteNativeMeta && hasNewerApk
                      ? `Get APK ${remoteNativeMeta.versionName}`
                      : 'Get latest APK';

                  return (
                    <section className="border-t border-white/[0.08] pt-5">
                      <div className="mb-2.5 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="text-[13px] font-semibold text-zinc-200">
                            App updates
                          </span>
                          {(hasNewerApk || effectiveInfo.hasPendingReload) && (
                            <span
                              style={{
                                backgroundColor: themeAccent.hex,
                                color: themeAccent.onAccentHex,
                              }}
                              className="rounded-full px-2 py-0.5 text-[10px] font-bold"
                            >
                              New
                            </span>
                          )}
                        </div>
                        <span className="truncate font-mono text-[11px] text-zinc-400">
                          {effectiveInfo.versionName} · {effectiveInfo.activeSha}
                        </span>
                      </div>

                      <div className="rounded-[18px] border border-white/[0.08] bg-[#1a1a1d] p-3.5">
                        <p className="text-[12px] leading-relaxed text-zinc-300">
                          {hasNewerApk
                            ? `New APK ${remoteNativeMeta?.versionName || ''} is ready — install it for native widget, icon & updater fixes.`
                            : effectiveInfo.message ||
                              (effectiveInfo.githubRepo
                                ? `Connected to ${effectiveInfo.githubRepo}. Tap Check for updates to pull the latest release.`
                                : 'Updates automatically in the background whenever a new release is pushed.')}
                        </p>

                        <div className="mt-3 flex flex-wrap gap-2">
                          {effectiveInfo.hasPendingReload ? (
                            <button
                              type="button"
                              onClick={() => {
                                triggerHaptic('success');
                                applyNativePendingUpdate();
                              }}
                              style={{
                                backgroundColor: themeAccent.hex,
                                color: themeAccent.onAccentHex,
                              }}
                              className="flex h-10 cursor-pointer items-center gap-1.5 rounded-[12px] px-4 text-[13px] font-bold"
                            >
                              <RefreshCw className="h-3.5 w-3.5 shrink-0" />
                              <span>Reload to apply update</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              disabled={
                                effectiveInfo.status === 'checking' ||
                                effectiveInfo.status === 'downloading'
                              }
                              onClick={() => {
                                triggerHaptic('light');
                                const started = triggerNativeUpdateCheck();
                                if (!started) {
                                  setUpdateInfo((prev) => ({
                                    ...(prev ?? effectiveInfo),
                                    status: 'error',
                                    message:
                                      'Updater bridge is unavailable on this APK build. Download the latest APK release to enable in-app updates.',
                                  }));
                                  return;
                                }
                                setUpdateInfo(readNativeAppUpdateInfo());
                              }}
                              className="flex h-10 cursor-pointer items-center gap-1.5 rounded-[12px] border border-white/[0.12] bg-white/[0.06] px-4 text-[13px] font-semibold text-white transition-colors hover:bg-white/[0.12] disabled:opacity-50"
                            >
                              <RefreshCw
                                className={`h-3.5 w-3.5 shrink-0 ${
                                  effectiveInfo.status === 'checking' ||
                                  effectiveInfo.status === 'downloading'
                                    ? 'animate-spin'
                                    : ''
                                }`}
                              />
                              <span>
                                {effectiveInfo.status === 'checking'
                                  ? 'Checking…'
                                  : effectiveInfo.status === 'downloading'
                                  ? 'Downloading…'
                                  : 'Check for updates'}
                              </span>
                            </button>
                          )}

                          {(effectiveInfo.apkUrl || effectiveInfo.githubRepo) && (
                            <button
                              type="button"
                              onClick={() => {
                                triggerHaptic('medium');
                                const url =
                                  effectiveInfo.apkUrl ||
                                  `https://github.com/${effectiveInfo.githubRepo}/releases/download/latest/Glyph-Studio.apk`;
                                openNativeExternalUrl(url);
                              }}
                              style={
                                hasNewerApk && !effectiveInfo.hasPendingReload
                                  ? {
                                      backgroundColor: themeAccent.hex,
                                      color: themeAccent.onAccentHex,
                                    }
                                  : undefined
                              }
                              className={`flex h-10 cursor-pointer items-center gap-1.5 rounded-[12px] px-3.5 text-[12px] ${
                                hasNewerApk && !effectiveInfo.hasPendingReload
                                  ? 'font-bold'
                                  : 'border border-white/[0.12] bg-white/[0.04] font-semibold text-zinc-200 hover:bg-white/[0.1]'
                              }`}
                            >
                              <Download className="h-3.5 w-3.5 shrink-0" />
                              <span>{apkLabel}</span>
                            </button>
                          )}
                        </div>
                      </div>
                    </section>
                  );
                }

                return (
                  <section className="border-t border-white/[0.08] pt-5">
                    <div className="mb-2.5 flex items-center justify-between gap-2">
                      <span className="text-[13px] font-semibold text-zinc-200">
                        App updates
                      </span>
                      <span className="font-mono text-[11px] text-zinc-400">
                        Web / PWA
                      </span>
                    </div>

                    <div className="rounded-[18px] border border-white/[0.08] bg-[#1a1a1d] p-3.5">
                      <p className="text-[12px] leading-relaxed text-zinc-300">
                        {webUpdateNotice ||
                          'Check for the latest web build now. GitHub APK & OTA auto-updates run automatically when opened inside the Android app.'}
                      </p>

                      <div className="mt-3 flex flex-wrap gap-2">
                        <button
                          type="button"
                          disabled={isCheckingWebUpdate}
                          onClick={async () => {
                            triggerHaptic('light');
                            setIsCheckingWebUpdate(true);
                            try {
                              if ('serviceWorker' in navigator) {
                                const reg = await navigator.serviceWorker.getRegistration();
                                if (reg) {
                                  await reg.update();
                                  if (reg.waiting) {
                                    reg.waiting.postMessage({ type: 'SKIP_WAITING' });
                                    window.location.reload();
                                    return;
                                  }
                                }
                              }
                              setWebUpdateNotice(
                                'Web app cache checked. Reloading to apply the latest bundle…'
                              );
                              window.setTimeout(() => window.location.reload(), 450);
                            } catch {
                              window.location.reload();
                            } finally {
                              setIsCheckingWebUpdate(false);
                            }
                          }}
                          className="flex h-10 cursor-pointer items-center gap-1.5 rounded-[12px] border border-white/[0.12] bg-white/[0.06] px-4 text-[13px] font-semibold text-white transition-colors hover:bg-white/[0.12] disabled:opacity-50"
                        >
                          <RefreshCw
                            className={`h-3.5 w-3.5 shrink-0 ${
                              isCheckingWebUpdate ? 'animate-spin' : ''
                            }`}
                          />
                          <span>
                            {isCheckingWebUpdate
                              ? 'Checking…'
                              : 'Check & reload web app'}
                          </span>
                        </button>
                      </div>
                    </div>
                  </section>
                );
              })()}

              {/* Watermark Removal Toggle */}
              <section className="border-t border-white/[0.08] pt-5">
                <button
                  type="button"
                  role="switch"
                  aria-checked={removeWatermark}
                  onClick={() => {
                    triggerHaptic('light');
                    onToggleRemoveWatermark(!removeWatermark);
                  }}
                  className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-[18px] border border-white/[0.08] bg-[#1a1a1d] px-4 py-3.5 text-left transition-colors hover:border-white/[0.16]"
                >
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[13px] font-semibold text-zinc-100">
                      Remove watermark
                    </div>
                    <div className="mt-0.5 text-[11px] leading-snug text-zinc-400">
                      Pins icons cleanly with app label & no corner Glyph badge
                    </div>
                  </div>
                  <div
                    style={
                      removeWatermark ? { backgroundColor: themeAccent.hex } : undefined
                    }
                    className={`flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-colors ${
                      removeWatermark ? '' : 'bg-white/15'
                    }`}
                  >
                    <div
                      className={`h-5 w-5 rounded-full transition-transform duration-150 ${
                        removeWatermark
                          ? 'translate-x-5 bg-[#0b0b0c]'
                          : 'translate-x-0 bg-zinc-300'
                      }`}
                    />
                  </div>
                </button>

                {removeWatermark && (
                  <div className="mt-2.5 rounded-[18px] border border-white/[0.08] bg-[#1a1a1d] px-4 py-3.5">
                    <div className="mb-2.5 flex items-center justify-between gap-2">
                      <span className="text-[12px] font-semibold text-zinc-200">
                        Watermark-free icon size
                      </span>
                      <span className="font-mono text-[12px] font-bold text-zinc-200 tabular-nums">
                        {widgetIconScale}%
                      </span>
                    </div>

                    {/* Visual size comparison: Normal app icon vs scaled widget icon */}
                    <div className="mb-3 flex items-center justify-center gap-6 rounded-[14px] border border-white/[0.06] bg-[#111114] py-2.5">
                      <div className="flex flex-col items-center gap-1">
                        <div className="flex h-11 w-11 items-center justify-center">
                          <div className="h-[34px] w-[34px] rounded-[10px] border border-white/25 bg-white/15" />
                        </div>
                        <span className="text-[10px] font-medium text-zinc-500">Normal</span>
                      </div>
                      <div className="flex flex-col items-center gap-1">
                        <div className="flex h-11 w-11 items-center justify-center">
                          <div
                            style={{
                              width: `${Math.round(40 * (widgetIconScale / 100))}px`,
                              height: `${Math.round(40 * (widgetIconScale / 100))}px`,
                              backgroundColor: themeAccent.hex,
                            }}
                            className="rounded-[10px] transition-all duration-100"
                          />
                        </div>
                        <span className="text-[10px] font-medium text-zinc-300">Yours</span>
                      </div>
                    </div>

                    <input
                      type="range"
                      min={MIN_WIDGET_ICON_SCALE}
                      max={MAX_WIDGET_ICON_SCALE}
                      step={1}
                      value={widgetIconScale}
                      aria-label="Watermark-free icon size"
                      style={{ accentColor: themeAccent.hex }}
                      onChange={(e) => {
                        const next = saveWidgetIconScale(Number(e.target.value));
                        setWidgetIconScale(next);
                        setNativeIconWidgetScale(next);
                      }}
                      className="glyph-slider w-full cursor-pointer"
                    />

                    <div className="mt-2.5 grid grid-cols-4 gap-1.5">
                      {[
                        { label: 'Compact', value: 70 },
                        { label: 'Normal', value: 85 },
                        { label: 'Full', value: 100 },
                        { label: 'Boost', value: 115 },
                      ].map((preset) => {
                        const active = widgetIconScale === preset.value;
                        return (
                          <button
                            key={preset.value}
                            type="button"
                            onClick={() => {
                              triggerHaptic('light');
                              const next = saveWidgetIconScale(preset.value);
                              setWidgetIconScale(next);
                              setNativeIconWidgetScale(next);
                            }}
                            style={
                              active
                                ? {
                                    backgroundColor: themeAccent.hex,
                                    color: themeAccent.onAccentHex,
                                  }
                                : undefined
                            }
                            className={`h-8 cursor-pointer rounded-[10px] text-[11px] font-semibold whitespace-nowrap transition-colors ${
                              active
                                ? ''
                                : 'border border-white/[0.08] bg-[#222227] text-zinc-300 hover:text-white'
                            }`}
                          >
                            {preset.label}
                          </button>
                        );
                      })}
                    </div>

                    {!canResizeLive && (
                      <p className="mt-2.5 text-[11px] leading-snug text-amber-300/90">
                        Applies to newly pinned watermark-free icons now. Install the latest APK above for instant live resizing of icons already on your home screen.
                      </p>
                    )}
                  </div>
                )}
              </section>

              {/* Animation Style & Speed */}
              <motion.section
                animate={animControls}
                className="border-t border-white/[0.08] pt-5"
              >
                <div className="mb-3 flex items-center justify-between">
                  <div>
                    <span className="block text-[13px] font-semibold text-zinc-200">
                      Animation
                    </span>
                    <span className="text-[12px] text-zinc-500">
                      {activeStyleMeta.subtitle}
                    </span>
                  </div>

                  <span className="flex items-center gap-1.5 text-[12px] font-semibold text-zinc-300">
                    <Sparkles
                      className="h-3.5 w-3.5"
                      style={{ color: themeAccent.hex }}
                    />
                    <span>{activeStyleMeta.label}</span>
                  </span>
                </div>

                {/* Animation Styles */}
                <div
                  className="no-scrollbar flex gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible"
                  role="radiogroup"
                  aria-label="Animation style"
                >
                  {ANIMATION_STYLES.map((styleOpt) => {
                    const selected = styleOpt.id === animationStyle;
                    return (
                      <motion.button
                        key={styleOpt.id}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        whileTap={{ scale: 0.92 }}
                        onClick={() => {
                          triggerHaptic('light');
                          onChangeAnimationStyle(styleOpt.id);
                        }}
                        style={
                          selected
                            ? {
                                backgroundColor: themeAccent.hex,
                                color: themeAccent.onAccentHex,
                              }
                            : undefined
                        }
                        className={`h-10 shrink-0 cursor-pointer rounded-full px-4 text-[13px] font-semibold whitespace-nowrap transition-colors ${
                          selected
                            ? ''
                            : 'border border-white/[0.08] bg-[#1c1c20] text-zinc-300 hover:bg-[#25252b]'
                        }`}
                      >
                        {styleOpt.label}
                      </motion.button>
                    );
                  })}
                </div>

                {/* Animation Speed */}
                <div className="mt-4">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-[13px] font-semibold text-zinc-200">
                      Speed
                    </span>
                    <span className="text-[12px] font-medium text-zinc-400">
                      {ANIMATION_SPEEDS.find((s) => s.id === animationSpeed)?.label}
                    </span>
                  </div>

                  <div
                    className="grid grid-cols-4 gap-1 rounded-[16px] border border-white/[0.08] bg-[#0e0e10] p-1"
                    role="radiogroup"
                    aria-label="Animation speed"
                  >
                    {ANIMATION_SPEEDS.map((speedOpt) => {
                      const selected = speedOpt.id === animationSpeed;
                      return (
                        <button
                          key={speedOpt.id}
                          type="button"
                          role="radio"
                          aria-checked={selected}
                          onClick={() => {
                            triggerHaptic('light');
                            onChangeAnimationSpeed(speedOpt.id);
                          }}
                          style={selected ? { color: themeAccent.onAccentHex } : undefined}
                          className={`relative flex h-9 cursor-pointer items-center justify-center rounded-[12px] text-[13px] font-bold tabular-nums transition-colors ${
                            selected ? '' : 'text-zinc-400 hover:text-zinc-200'
                          }`}
                        >
                          {selected && (
                            <motion.span
                              layoutId="settings-speed-pill"
                              style={{ backgroundColor: themeAccent.hex }}
                              transition={{ type: 'spring', stiffness: 460, damping: 32 }}
                              className="absolute inset-0 rounded-[12px]"
                            />
                          )}
                          <span className="relative z-10">{speedOpt.shortLabel}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </motion.section>

              {/* Live Background / Wallpaper Grid */}
              <motion.section
                animate={bgControls}
                className="border-t border-white/[0.08] pt-5"
              >
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-[13px] font-semibold text-zinc-200">
                    Backgrounds
                  </span>
                  <span className="text-[12px] font-medium text-zinc-400">
                    {activeWallpaper.name}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  {WALLPAPER_PRESETS.map((preset) => {
                    const isActive = activeWallpaper.id === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => handleSelectWallpaper(preset)}
                        className="group flex cursor-pointer flex-col text-left transition-transform duration-150 active:scale-95 focus-visible:outline-none"
                      >
                        <div
                          style={{
                            background: preset.previewCss,
                            borderColor: isActive ? themeAccent.hex : undefined,
                          }}
                          className={`relative aspect-[9/16] w-full overflow-hidden rounded-[18px] border transition-colors ${
                            isActive
                              ? 'ring-2 ring-white/25'
                              : 'border-white/[0.12] group-hover:border-white/30'
                          }`}
                        >
                          {preset.id === 'blackhole' && (
                            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                              <div className="h-10 w-10 rounded-full border border-white/45 bg-black shadow-[0_0_16px_rgba(255,255,255,0.28)]" />
                            </div>
                          )}

                          {isActive && (
                            <div
                              style={{
                                backgroundColor: themeAccent.hex,
                                color: themeAccent.onAccentHex,
                              }}
                              className="absolute top-2 right-2 flex h-5 w-5 items-center justify-center rounded-full"
                            >
                              <Check className="h-3 w-3" strokeWidth={2.8} />
                            </div>
                          )}
                        </div>
                        <span className="mt-1.5 truncate text-[12px] font-semibold text-white">
                          {preset.name}
                        </span>
                        <span className="truncate text-[11px] text-zinc-500">
                          {preset.subtitle}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </motion.section>
            </div>

            <motion.div
              animate={footerControls}
              className="mt-4 grid grid-cols-2 gap-2.5 shrink-0 border-t border-white/[0.06] pt-4"
            >
              <button
                type="button"
                onClick={() => {
                  void handleSaveWallpaper(activeWallpaper);
                }}
                className="flex h-[52px] cursor-pointer items-center justify-center gap-2 rounded-[18px] border border-white/[0.1] bg-[#1e1e22] px-4 text-[14px] font-bold whitespace-nowrap text-white transition-transform duration-150 ease-out hover:bg-[#25252b] active:scale-[0.97]"
              >
                {downloadedId === activeWallpaper.id ? (
                  <>
                    <Check className="h-4 w-4 shrink-0" strokeWidth={2.5} />
                    <span>Saved PNG</span>
                  </>
                ) : (
                  <>
                    <Download className="h-4 w-4 shrink-0" strokeWidth={2.2} />
                    <span>Save PNG</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  triggerHaptic('light');
                  onClose();
                }}
                style={{
                  backgroundColor: themeAccent.hex,
                  color: themeAccent.onAccentHex,
                }}
                className="flex h-[52px] cursor-pointer items-center justify-center rounded-[18px] px-4 text-[15px] font-bold tracking-[-0.01em] whitespace-nowrap transition-transform duration-150 ease-out active:scale-[0.97]"
              >
                Done
              </button>
            </motion.div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
