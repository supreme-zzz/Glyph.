import {
  AlertCircle,
  Check,
  ImagePlus,
  LayoutGrid,
  RefreshCw,
  ShieldCheck,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useCallback, useEffect, useState } from 'react';
import { useMotionSettings } from '../context/MotionSettingsContext';
import {
  LauncherCalibrationConfig,
  LauncherScanResult,
  ThemeAccent,
} from '../types';
import {
  getLauncherCalibration,
  isNativeBridgeAvailable,
  openNativeAppSettings,
  scanActiveLauncher,
  setLauncherCalibration,
} from '../utils/androidBridge';
import { triggerHaptic } from '../utils/haptics';
import { getElementAnimate, getElementInitial } from '../utils/transitions';
import { ScreenHeader } from './ScreenHeader';

interface LaunchScreenProps {
  direction: number;
  themeAccent: ThemeAccent;
  removeWatermark: boolean;
  onToggleRemoveWatermark: (enabled: boolean) => void;
  onOpenReplace: () => void;
  onBack: () => void;
  onMainMenu: () => void;
}

interface LauncherPreset {
  id: string;
  label: string;
  config: LauncherCalibrationConfig;
}

const LAUNCHER_PRESETS: LauncherPreset[] = [
  {
    id: 'default',
    label: 'Standard',
    config: {
      iconScale: 90,
      innerPaddingDp: 4,
      verticalOffsetDp: 2,
      cornerRadiusDp: 0,
      showLabel: true,
      labelSizeSp: 11,
    },
  },
  {
    id: 'supernova',
    label: 'Supernova',
    config: {
      iconScale: 94,
      innerPaddingDp: 4,
      verticalOffsetDp: 2,
      cornerRadiusDp: 14,
      showLabel: true,
      labelSizeSp: 11,
    },
  },
  {
    id: 'lawnchair',
    label: 'Lawnchair',
    config: {
      iconScale: 96,
      innerPaddingDp: 3,
      verticalOffsetDp: 1,
      cornerRadiusDp: 16,
      showLabel: true,
      labelSizeSp: 11,
    },
  },
  {
    id: 'nova',
    label: 'Nova',
    config: {
      iconScale: 92,
      innerPaddingDp: 5,
      verticalOffsetDp: 2,
      cornerRadiusDp: 14,
      showLabel: true,
      labelSizeSp: 11,
    },
  },
  {
    id: 'oneui',
    label: 'One UI',
    config: {
      iconScale: 90,
      innerPaddingDp: 6,
      verticalOffsetDp: 0,
      cornerRadiusDp: 20,
      showLabel: true,
      labelSizeSp: 12,
    },
  },
  {
    id: 'pixel',
    label: 'Pixel',
    config: {
      iconScale: 98,
      innerPaddingDp: 2,
      verticalOffsetDp: 1,
      cornerRadiusDp: 22,
      showLabel: true,
      labelSizeSp: 11,
    },
  },
];

function matchLauncherPresetId(pkg: string, label: string): string | null {
  const hay = `${pkg} ${label}`.toLowerCase();
  if (hay.includes('supernova')) return 'supernova';
  if (hay.includes('lawnchair')) return 'lawnchair';
  if (hay.includes('nova') || hay.includes('teslacoil')) return 'nova';
  if (hay.includes('sec.android') || hay.includes('oneui')) return 'oneui';
  if (hay.includes('nexuslauncher') || hay.includes('pixel')) return 'pixel';
  return null;
}

const MODE_LABELS: Record<LauncherScanResult['recommendedMode'], string> = {
  icon_picker: 'Native Icon Picker + Shortcuts',
  icon_widget: '1×1 Icon Widget (No Watermark)',
  pinned_shortcut: 'Standard Pinned Shortcut',
  manual_widget: 'Manual Widgets Drawer',
};

export function LaunchScreen({
  direction,
  themeAccent,
  removeWatermark,
  onToggleRemoveWatermark,
  onOpenReplace,
  onBack,
}: LaunchScreenProps) {
  const { screenVariants, animationStyle, animationSpeed } = useMotionSettings();
  const isNative = isNativeBridgeAvailable();

  const [isScanning, setIsScanning] = useState(false);
  const [scanResult, setScanResult] = useState<LauncherScanResult | null>(() =>
    scanActiveLauncher()
  );
  const [calibration, setCalibration] = useState<LauncherCalibrationConfig>(() =>
    getLauncherCalibration()
  );
  const [activePresetId, setActivePresetId] = useState<string>('custom');

  const runLauncherScan = useCallback((announce = false) => {
    if (announce) triggerHaptic('light');
    setIsScanning(true);
    window.setTimeout(() => {
      const fresh = scanActiveLauncher();
      setScanResult(fresh);
      setCalibration(getLauncherCalibration());
      if (fresh) {
        const matched = matchLauncherPresetId(fresh.packageName, fresh.label);
        if (matched) setActivePresetId(matched);
      }
      setIsScanning(false);
    }, 360);
  }, []);

  useEffect(() => {
    const initial = scanActiveLauncher();
    if (initial) {
      setScanResult(initial);
      const matched = matchLauncherPresetId(initial.packageName, initial.label);
      if (matched) setActivePresetId(matched);
    }
    const onFocus = () => {
      const updated = scanActiveLauncher();
      if (updated) {
        setScanResult(updated);
        const matched = matchLauncherPresetId(updated.packageName, updated.label);
        if (matched) setActivePresetId(matched);
      }
      setCalibration(getLauncherCalibration());
    };
    window.addEventListener('glyph-host-focus', onFocus);
    window.addEventListener('focus', onFocus);
    return () => {
      window.removeEventListener('glyph-host-focus', onFocus);
      window.removeEventListener('focus', onFocus);
    };
  }, []);

  const updateCalibration = (patch: Partial<LauncherCalibrationConfig>) => {
    const next = { ...calibration, ...patch };
    setCalibration(next);
    setActivePresetId('custom');
    setLauncherCalibration(next);
  };

  const applyPreset = (preset: LauncherPreset) => {
    triggerHaptic('medium');
    setActivePresetId(preset.id);
    setCalibration(preset.config);
    setLauncherCalibration(preset.config);
  };

  const detectedName = isNative
    ? scanResult?.label || 'Default Launcher'
    : 'Browser Preview';
  const detectedPackage = isNative
    ? scanResult?.packageName || 'No default home selected'
    : 'Install Glyph APK on Android to auto-scan your launcher';

  const cellSizeLabel =
    scanResult && scanResult.cellMinWidthDp > 0
      ? `${scanResult.cellMinWidthDp}×${scanResult.cellMinHeightDp} dp cell`
      : 'Auto-measures once a 1×1 widget is placed';

  const widgetBlocked = Boolean(isNative && scanResult && !scanResult.supportsPinWidget);
  const shortcutBlocked = Boolean(
    isNative && scanResult && !scanResult.supportsPinShortcut
  );

  // Preview visual scale math
  const previewScale = Math.max(0.55, Math.min(1.22, calibration.iconScale / 100));
  const previewPaddingPx = Math.round(calibration.innerPaddingDp * 0.6);
  const previewOffsetPx = Math.round(calibration.verticalOffsetDp * 0.65);

  return (
    <motion.div
      custom={direction}
      variants={screenVariants}
      initial="enter"
      animate="center"
      exit="exit"
      className="relative z-10 mx-auto flex min-h-[100dvh] w-full max-w-[480px] md:max-w-[640px] flex-col px-5 pt-2 pb-10"
    >
      <ScreenHeader
        title="Launcher Sync"
        onBack={onBack}
        rightAction={
          <button
            type="button"
            aria-label="Rescan active launcher"
            onClick={() => runLauncherScan(true)}
            disabled={isScanning}
            className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-white/[0.1] bg-[#18181b] text-zinc-200 transition-transform duration-150 ease-out hover:bg-[#222226] active:scale-90 disabled:opacity-60"
          >
            <RefreshCw
              className={`h-[17px] w-[17px] ${isScanning ? 'animate-spin' : ''}`}
              strokeWidth={2.1}
            />
          </button>
        }
      />

      <div className="mt-4 flex flex-col gap-4">
        {/* Active Launcher Scan Summary */}
        <motion.section
          initial={getElementInitial(animationStyle, 0)}
          animate={getElementAnimate(animationStyle, animationSpeed, 0)}
          className="rounded-[24px] border border-white/[0.1] bg-[#141416] p-5"
        >
          <div className="flex items-center gap-3.5">
            <div className="flex h-13 w-13 shrink-0 items-center justify-center overflow-hidden rounded-[16px] border border-white/[0.12] bg-[#1b1b20]">
              {scanResult?.iconDataUrl ? (
                <img
                  src={scanResult.iconDataUrl}
                  alt={detectedName}
                  className="h-full w-full object-cover"
                />
              ) : (
                <Smartphone
                  className="h-6 w-6"
                  style={{ color: themeAccent.hex }}
                  strokeWidth={2}
                />
              )}
            </div>

            <div className="min-w-0 flex-1">
              <div className="truncate text-[18px] font-bold tracking-[-0.015em] text-white">
                {detectedName}
              </div>
              <div className="mt-0.5 truncate text-[12px] font-medium text-zinc-400">
                {detectedPackage}
              </div>
              {isNative && scanResult && (
                <div className="mt-1 text-[12px] font-medium text-zinc-500 tabular-nums">
                  <span>{MODE_LABELS[scanResult.recommendedMode]}</span>
                  <span aria-hidden="true"> · </span>
                  <span>{cellSizeLabel}</span>
                </div>
              )}
            </div>
          </div>

          {/* Capability Breakdown */}
          <div className="mt-4 divide-y divide-white/[0.07] border-t border-white/[0.08] text-[13px]">
            <div className="flex items-center justify-between py-2.5">
              <span className="font-medium text-zinc-300">Direct App Shortcuts</span>
              <span className="flex items-center gap-1.5 font-semibold text-zinc-200">
                {isNative ? (
                  shortcutBlocked || scanResult?.shortcutRateLimited ? (
                    <>
                      <AlertCircle className="h-4 w-4 text-amber-400" />
                      <span>
                        {scanResult?.shortcutRateLimited ? 'Rate-limited' : 'Blocked'}
                      </span>
                    </>
                  ) : (
                    <>
                      <Check className="h-4 w-4" style={{ color: themeAccent.hex }} />
                      <span>Supported</span>
                    </>
                  )
                ) : (
                  <span className="text-zinc-500">Android only</span>
                )}
              </span>
            </div>

            <div className="flex items-center justify-between py-2.5">
              <span className="font-medium text-zinc-300">Auto-Pin Widgets</span>
              <span className="flex items-center gap-1.5 font-semibold text-zinc-200">
                {isNative ? (
                  widgetBlocked ? (
                    <>
                      <AlertCircle className="h-4 w-4 text-amber-400" />
                      <span>Manual drawer only</span>
                    </>
                  ) : (
                    <>
                      <Check className="h-4 w-4" style={{ color: themeAccent.hex }} />
                      <span>Supported</span>
                    </>
                  )
                ) : (
                  <span className="text-zinc-500">Android only</span>
                )}
              </span>
            </div>

            <div className="flex items-center justify-between py-2.5">
              <span className="font-medium text-zinc-300">Launcher Icon Picker</span>
              <span className="flex items-center gap-1.5 font-semibold text-zinc-200">
                {isNative ? (
                  scanResult?.supportsIconPicker ? (
                    <>
                      <Check className="h-4 w-4" style={{ color: themeAccent.hex }} />
                      <span>Pick Glyph directly</span>
                    </>
                  ) : (
                    <span className="text-zinc-400">Pin mode</span>
                  )
                ) : (
                  <span className="text-zinc-500">Enabled in APK</span>
                )}
              </span>
            </div>

            {isNative && scanResult && (
              <div className="flex items-center justify-between py-2.5">
                <span className="font-medium text-zinc-300">Active Glyph Tiles</span>
                <span className="font-semibold text-zinc-300 tabular-nums">
                  {scanResult.iconWidgetCount} icons · {scanResult.customWidgetCount} widgets
                </span>
              </div>
            )}
          </div>

          {/* Launcher-specific routing fix */}
          {isNative && widgetBlocked && removeWatermark && (
            <div className="mt-3 rounded-[16px] border border-amber-500/25 bg-amber-500/[0.07] p-3.5 text-left">
              <p className="text-[13px] font-semibold text-amber-200">
                {detectedName} blocks remote 1×1 widget pins
              </p>
              <p className="mt-1 text-[12px] leading-relaxed text-zinc-300">
                Switch Glyph to Standard Shortcut mode (or long-press any app in{' '}
                {detectedName} and pick Glyph from its Icon Picker) so every icon places cleanly.
              </p>
              <button
                type="button"
                onClick={() => {
                  triggerHaptic('medium');
                  onToggleRemoveWatermark(false);
                }}
                style={{
                  backgroundColor: themeAccent.hex,
                  color: themeAccent.onAccentHex,
                }}
                className="mt-3 flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-[14px] px-4 text-[13px] font-bold whitespace-nowrap"
              >
                <Sparkles className="h-4 w-4" />
                <span>Switch to Shortcut Mode</span>
              </button>
            </div>
          )}

          {isNative && !widgetBlocked && !removeWatermark && (
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  triggerHaptic('medium');
                  onToggleRemoveWatermark(true);
                }}
                className="flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-[16px] border border-white/[0.12] bg-[#1c1c21] px-4 text-[13px] font-semibold text-white whitespace-nowrap transition-colors hover:bg-[#25252b]"
              >
                <LayoutGrid className="h-4 w-4 shrink-0" style={{ color: themeAccent.hex }} />
                <span>Use 1×1 Widget Mode</span>
              </button>
            </div>
          )}

          <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => {
                triggerHaptic('medium');
                onOpenReplace();
              }}
              style={{
                backgroundColor: themeAccent.hex,
                color: themeAccent.onAccentHex,
                boxShadow: themeAccent.glowShadow,
              }}
              className="flex min-h-[48px] cursor-pointer items-center justify-center gap-2 rounded-[16px] px-4 text-[14px] font-bold whitespace-nowrap transition-transform active:scale-[0.97]"
            >
              <ImagePlus className="h-4 w-4 shrink-0" />
              <span>Open Icon Studio</span>
            </button>

            {isNative && (
              <button
                type="button"
                onClick={() => {
                  triggerHaptic('light');
                  openNativeAppSettings();
                }}
                className="flex min-h-[48px] cursor-pointer items-center justify-center gap-2 rounded-[16px] border border-white/[0.12] bg-[#1a1a1f] px-4 text-[14px] font-semibold text-white whitespace-nowrap transition-colors hover:bg-[#24242a]"
              >
                <ShieldCheck className="h-4 w-4 shrink-0" style={{ color: themeAccent.hex }} />
                <span>App Permissions</span>
              </button>
            )}
          </div>
        </motion.section>

        {/* Live Size, Padding & Alignment Calibration */}
        <motion.section
          initial={getElementInitial(animationStyle, 1)}
          animate={getElementAnimate(animationStyle, animationSpeed, 1)}
          className="rounded-[24px] border border-white/[0.1] bg-[#141416] p-5"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <SlidersHorizontal
                className="h-4 w-4 shrink-0"
                style={{ color: themeAccent.hex }}
              />
              <h2 className="text-[16px] font-bold tracking-[-0.01em] text-white">
                Size & Padding Calibration
              </h2>
            </div>
            <span className="text-[12px] font-medium text-zinc-400 tabular-nums">
              {calibration.iconScale}%
            </span>
          </div>

          <p className="mt-1 text-[13px] text-zinc-400">
            Saved separately for {detectedName}—updates placed 1×1 Glyph icons in this launcher without changing other launchers.
          </p>

          {/* Launcher Profile Presets */}
          <div className="no-scrollbar mt-4 flex gap-1.5 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible">
            {LAUNCHER_PRESETS.map((preset) => {
              const selected = activePresetId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => applyPreset(preset)}
                  style={
                    selected
                      ? {
                          backgroundColor: themeAccent.hex,
                          color: themeAccent.onAccentHex,
                        }
                      : undefined
                  }
                  className={`min-h-[40px] shrink-0 cursor-pointer rounded-[12px] px-3.5 text-[12px] font-semibold whitespace-nowrap transition-colors ${
                    selected
                      ? ''
                      : 'border border-white/[0.08] bg-[#1c1c20] text-zinc-300 hover:bg-[#24242a]'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>

          {/* Side-by-side alignment preview */}
          <div className="mt-4 flex items-center justify-center gap-8 rounded-[18px] border border-white/[0.07] bg-[#0b0b0d] py-5">
            <div className="flex flex-col items-center gap-1.5">
              <div className="flex h-[56px] w-[56px] items-center justify-center rounded-[15px] border border-white/[0.14] bg-[#222228]">
                <Smartphone className="h-6 w-6 text-zinc-300" />
              </div>
              <span className="text-[11px] font-medium text-zinc-400">System</span>
            </div>

            <div className="flex flex-col items-center gap-1.5">
              <div className="flex h-[56px] w-[56px] items-center justify-center">
                <div
                  style={{
                    transform: `translateY(${previewOffsetPx}px) scale(${previewScale})`,
                    padding: `${previewPaddingPx}px`,
                    borderRadius:
                      calibration.cornerRadiusDp > 0
                        ? `${Math.min(28, calibration.cornerRadiusDp)}px`
                        : '15px',
                    backgroundColor: themeAccent.hex,
                    color: themeAccent.onAccentHex,
                  }}
                  className="flex h-[56px] w-[56px] items-center justify-center border border-white/25 transition-all duration-150"
                >
                  <Sparkles className="h-6 w-6" strokeWidth={2.2} />
                </div>
              </div>
              {calibration.showLabel ? (
                <span
                  style={{ fontSize: `${calibration.labelSizeSp}px` }}
                  className="font-medium text-zinc-200 tabular-nums"
                >
                  Glyph
                </span>
              ) : (
                <span className="text-[11px] font-medium text-zinc-600">Hidden</span>
              )}
            </div>
          </div>

          {/* Sliders */}
          <div className="mt-5 space-y-4">
            <div>
              <div className="flex items-center justify-between text-[13px]">
                <span className="font-semibold text-zinc-200">App Size</span>
                <span className="font-medium text-zinc-400 tabular-nums">
                  {calibration.iconScale}%
                </span>
              </div>
              <input
                type="range"
                min={50}
                max={130}
                step={2}
                value={calibration.iconScale}
                aria-label="App icon size percentage"
                style={{ accentColor: themeAccent.hex }}
                onChange={(e) =>
                  updateCalibration({ iconScale: parseInt(e.target.value, 10) })
                }
                className="glyph-slider mt-2 w-full cursor-pointer"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-[13px]">
                <span className="font-semibold text-zinc-200">Inner Padding</span>
                <span className="font-medium text-zinc-400 tabular-nums">
                  {calibration.innerPaddingDp} dp
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={20}
                step={1}
                value={calibration.innerPaddingDp}
                aria-label="Inner padding dp"
                style={{ accentColor: themeAccent.hex }}
                onChange={(e) =>
                  updateCalibration({ innerPaddingDp: parseInt(e.target.value, 10) })
                }
                className="glyph-slider mt-2 w-full cursor-pointer"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-[13px]">
                <span className="font-semibold text-zinc-200">Vertical Offset</span>
                <span className="font-medium text-zinc-400 tabular-nums">
                  {calibration.verticalOffsetDp > 0
                    ? `+${calibration.verticalOffsetDp}`
                    : calibration.verticalOffsetDp}{' '}
                  dp
                </span>
              </div>
              <input
                type="range"
                min={-12}
                max={12}
                step={1}
                value={calibration.verticalOffsetDp}
                aria-label="Vertical offset dp"
                style={{ accentColor: themeAccent.hex }}
                onChange={(e) =>
                  updateCalibration({ verticalOffsetDp: parseInt(e.target.value, 10) })
                }
                className="glyph-slider mt-2 w-full cursor-pointer"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-[13px]">
                <span className="font-semibold text-zinc-200">Corner Clip</span>
                <span className="font-medium text-zinc-400 tabular-nums">
                  {calibration.cornerRadiusDp === 0
                    ? 'Original'
                    : `${calibration.cornerRadiusDp} dp`}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={28}
                step={2}
                value={calibration.cornerRadiusDp}
                aria-label="Corner clip dp"
                style={{ accentColor: themeAccent.hex }}
                onChange={(e) =>
                  updateCalibration({ cornerRadiusDp: parseInt(e.target.value, 10) })
                }
                className="glyph-slider mt-2 w-full cursor-pointer"
              />
            </div>

            <div className="flex items-center justify-between border-t border-white/[0.08] pt-3.5">
              <div>
                <div className="text-[13px] font-semibold text-zinc-200">
                  Show Bottom Label
                </div>
                <div className="text-[12px] text-zinc-500">
                  Match launcher app name under 1×1 icons
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={calibration.showLabel}
                onClick={() => {
                  triggerHaptic('light');
                  updateCalibration({ showLabel: !calibration.showLabel });
                }}
                className="flex min-h-[44px] cursor-pointer items-center pl-3"
              >
                <div
                  style={
                    calibration.showLabel
                      ? { backgroundColor: themeAccent.hex }
                      : undefined
                  }
                  className={`flex h-6 w-10 items-center rounded-full p-0.5 transition-colors ${
                    calibration.showLabel ? '' : 'bg-white/15'
                  }`}
                >
                  <div
                    className={`h-5 w-5 rounded-full transition-transform duration-150 ${
                      calibration.showLabel
                        ? 'translate-x-4 bg-[#0b0b0c]'
                        : 'translate-x-0 bg-zinc-400'
                    }`}
                  />
                </div>
              </button>
            </div>

            {calibration.showLabel && (
              <div>
                <div className="flex items-center justify-between text-[13px]">
                  <span className="font-semibold text-zinc-200">Label Font Size</span>
                  <span className="font-medium text-zinc-400 tabular-nums">
                    {calibration.labelSizeSp} sp
                  </span>
                </div>
                <input
                  type="range"
                  min={9}
                  max={14}
                  step={1}
                  value={calibration.labelSizeSp}
                  aria-label="Label size sp"
                  style={{ accentColor: themeAccent.hex }}
                  onChange={(e) =>
                    updateCalibration({ labelSizeSp: parseInt(e.target.value, 10) })
                  }
                  className="glyph-slider mt-2 w-full cursor-pointer"
                />
              </div>
            )}
          </div>
        </motion.section>
      </div>
    </motion.div>
  );
}
