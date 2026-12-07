import { Check, Layers, Plus, RefreshCw, Search, Smartphone, Trash2, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useMotionSettings } from '../context/MotionSettingsContext';
import { INSTALLED_APPS } from '../data/installedApps';
import { AppScanProgress, IconShape, InstalledApp, SavedShortcut, ThemeAccent } from '../types';
import {
  hasAsyncNativeAppScanner,
  isIconPickerMode,
  readNativeAndroidApps,
  readNativeAppsScanState,
  startNativeAppsScan,
} from '../utils/androidBridge';
import { triggerHaptic } from '../utils/haptics';
import { getElementAnimate, getElementInitial } from '../utils/transitions';
import { AppGlyph } from './AppGlyph';
import { ScreenHeader } from './ScreenHeader';

interface AppListScreenProps {
  direction: number;
  hasScanned: boolean;
  customApps: InstalledApp[];
  savedShortcuts: SavedShortcut[];
  themeAccent: ThemeAccent;
  onScanComplete: () => void;
  onAddCustomApp: (name: string) => InstalledApp;
  onBack: () => void;
  onSelectApp: (app: InstalledApp) => void;
  onOpenBatchBuilder: (apps: InstalledApp[]) => void;
  onSelectSavedShortcut: (shortcut: SavedShortcut) => void;
  onClearHistory: () => void;
}

const MINI_RADIUS: Record<IconShape, string> = {
  squircle: '16px',
  circle: '9999px',
  square: '7px',
};

const SCAN_RING_RADIUS = 58;
const SCAN_RING_CIRCUMFERENCE = 2 * Math.PI * SCAN_RING_RADIUS;

export function AppListScreen({
  direction,
  hasScanned,
  customApps,
  savedShortcuts,
  themeAccent,
  onScanComplete,
  onAddCustomApp,
  onBack,
  onSelectApp,
  onOpenBatchBuilder,
  onSelectSavedShortcut,
  onClearHistory,
}: AppListScreenProps) {
  const { screenVariants, sheetTransition, durationScale, animationStyle, animationSpeed } =
    useMotionSettings();
  const [query, setQuery] = useState('');
  const [isScanning, setIsScanning] = useState(!hasScanned);
  const [scanForceRefresh, setScanForceRefresh] = useState(false);
  const [scanIndex, setScanIndex] = useState(0);
  const [scanProgress, setScanProgress] = useState<AppScanProgress | null>(null);
  const [nativeApps, setNativeApps] = useState<InstalledApp[]>(() => {
    if (!hasScanned) return [];
    return readNativeAndroidApps();
  });
  const [isCustomModalOpen, setIsCustomModalOpen] = useState(false);
  const [customAppInput, setCustomAppInput] = useState('');
  const pickerMode = isIconPickerMode();

  // Batch multi-select state
  const [isBatchMode, setIsBatchMode] = useState(false);
  const [batchSelectedIds, setBatchSelectedIds] = useState<string[]>([]);

  useEffect(() => {
    if (!isCustomModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsCustomModalOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isCustomModalOpen]);

  const allApps = useMemo(() => {
    const base = nativeApps.length > 0 ? nativeApps : INSTALLED_APPS;
    const seen = new Set(customApps.map((a) => a.name.toLowerCase()));
    const dedupedBase = base.filter((a) => !seen.has(a.name.toLowerCase()));
    return [...customApps, ...dedupedBase];
  }, [customApps, nativeApps]);

  const progressCircleRef = useRef<SVGCircleElement>(null);
  const percentTextRef = useRef<HTMLSpanElement>(null);

  const finishScanWithApps = useCallback(() => {
    const loaded = readNativeAndroidApps();
    if (loaded.length > 0) {
      setNativeApps(loaded);
    }
    setIsScanning(false);
    setScanForceRefresh(false);
    onScanComplete();
  }, [onScanComplete]);

  useEffect(() => {
    if (!isScanning) return;

    const useNativeAsync = hasAsyncNativeAppScanner();
    let cancelled = false;
    let rafId = 0;
    let pollTimer: number | null = null;

    if (useNativeAsync) {
      const updateCircle = (ratio: number) => {
        const clamped = Math.max(0, Math.min(1, ratio));
        if (progressCircleRef.current) {
          progressCircleRef.current.style.strokeDashoffset = String(
            SCAN_RING_CIRCUMFERENCE * (1 - clamped)
          );
        }
        if (percentTextRef.current) {
          percentTextRef.current.textContent = `${Math.round(clamped * 100)}%`;
        }
      };

      const applyState = (state: AppScanProgress | null) => {
        if (cancelled || !state) return;
        setScanProgress(state);
        const ratio =
          state.total > 0 ? state.scanned / state.total : state.done ? 1 : 0.08;
        updateCircle(ratio);
        if (state.done && !state.running) {
          finishScanWithApps();
        }
      };

      const onScanEvent = (evt: Event) => {
        const custom = evt as CustomEvent<AppScanProgress>;
        applyState(custom.detail);
      };

      window.addEventListener('glyph-app-scan', onScanEvent);

      // Wait one paint frame so the circular scanner renders immediately without freeze
      rafId = requestAnimationFrame(() => {
        if (cancelled) return;
        updateCircle(0.04);
        startNativeAppsScan(scanForceRefresh);
        applyState(readNativeAppsScanState());
        pollTimer = window.setInterval(() => {
          applyState(readNativeAppsScanState());
        }, 160);
      });

      return () => {
        cancelled = true;
        cancelAnimationFrame(rafId);
        if (pollTimer !== null) window.clearInterval(pollTimer);
        window.removeEventListener('glyph-app-scan', onScanEvent);
      };
    }

    // Smooth circular scan for web / synchronous fallback
    const total = Math.max(1, allApps.length);
    const duration = Math.max(360, Math.round(950 * durationScale));
    const start = performance.now();
    let lastStateUpdate = 0;

    const tick = (now: number) => {
      if (cancelled) return;
      const progress = Math.min(1, (now - start) / duration);
      if (progressCircleRef.current) {
        progressCircleRef.current.style.strokeDashoffset = String(
          SCAN_RING_CIRCUMFERENCE * (1 - progress)
        );
      }
      if (percentTextRef.current) {
        percentTextRef.current.textContent = `${Math.round(progress * 100)}%`;
      }
      if (now - lastStateUpdate >= 70 || progress >= 1) {
        lastStateUpdate = now;
        const idx = Math.min(total - 1, Math.floor(progress * total));
        setScanIndex(idx);
      }

      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        finishScanWithApps();
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
    };
  }, [isScanning, scanForceRefresh, allApps.length, durationScale, finishScanWithApps]);

  const handleRescan = () => {
    if (isScanning) return;
    triggerHaptic('light');
    setScanIndex(0);
    setScanProgress(null);
    setScanForceRefresh(true);
    setIsScanning(true);
  };

  const trimmedQuery = query.trim();

  const filteredApps = useMemo(() => {
    const q = trimmedQuery.toLowerCase();
    if (!q) return allApps;
    return allApps.filter(
      (app) =>
        app.name.toLowerCase().includes(q) ||
        app.packageName.toLowerCase().includes(q)
    );
  }, [allApps, trimmedQuery]);

  const hasExactMatch = useMemo(() => {
    if (!trimmedQuery) return true;
    const q = trimmedQuery.toLowerCase();
    return allApps.some((app) => app.name.toLowerCase() === q);
  }, [allApps, trimmedQuery]);

  const toggleBatchApp = (id: string) => {
    triggerHaptic('light');
    setBatchSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleCreateCustomApp = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = customAppInput.trim();
    if (!cleaned) return;
    triggerHaptic('medium');
    const created = onAddCustomApp(cleaned);
    setCustomAppInput('');
    setIsCustomModalOpen(false);
    if (isBatchMode) {
      setBatchSelectedIds((prev) => [...prev, created.id]);
    } else {
      onSelectApp(created);
    }
  };

  const scanningApp = allApps[scanIndex] || allApps[0];
  const displayScannedCount =
    scanProgress && scanProgress.total > 0 ? scanProgress.scanned : scanIndex + 1;
  const displayTotalCount =
    scanProgress && scanProgress.total > 0 ? scanProgress.total : allApps.length;
  const displayCurrentName =
    scanProgress?.currentName || scanningApp?.name || 'Reading apps…';
  const displayCurrentPkg =
    scanProgress?.currentPkg || scanningApp?.packageName || 'Querying installed packages';

  const selectedBatchApps = useMemo(
    () => allApps.filter((a) => batchSelectedIds.includes(a.id)),
    [allApps, batchSelectedIds]
  );

  return (
    <>
      <motion.div
        custom={direction}
        variants={screenVariants}
        initial="enter"
        animate="center"
        exit="exit"
        className="relative z-10 mx-auto flex min-h-[100dvh] w-full max-w-[480px] md:max-w-[660px] flex-col px-5 pt-2 pb-24"
      >
        <ScreenHeader
          title={
            pickerMode
              ? 'Pick icon for launcher'
              : isBatchMode
                ? 'Select apps'
                : 'Choose an app'
          }
          onBack={() => {
            if (isBatchMode) {
              setIsBatchMode(false);
              setBatchSelectedIds([]);
            } else {
              onBack();
            }
          }}
          rightAction={
            <div className="flex items-center gap-2">
              {!pickerMode && (
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('light');
                    setIsBatchMode((v) => !v);
                    setBatchSelectedIds([]);
                  }}
                  style={
                    isBatchMode
                      ? { backgroundColor: themeAccent.hex, color: themeAccent.onAccentHex }
                      : undefined
                  }
                  className={`flex h-10 cursor-pointer items-center gap-1.5 rounded-full border px-3.5 text-[13px] font-semibold transition-colors ${
                    isBatchMode
                      ? 'border-transparent'
                      : 'border-white/[0.1] bg-[#18181b] text-zinc-200 hover:bg-[#222226]'
                  }`}
                >
                  <Layers className="h-3.5 w-3.5" />
                  <span>{isBatchMode ? 'Done' : 'Batch'}</span>
                </button>
              )}

              <button
                type="button"
                aria-label="Scan all apps"
                onClick={handleRescan}
                disabled={isScanning}
                className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-white/[0.1] bg-[#18181b] text-zinc-200 transition-transform duration-150 ease-out hover:bg-[#222226] active:scale-90 disabled:opacity-60"
              >
                <RefreshCw
                  className={`h-[16px] w-[16px] ${isScanning ? 'animate-spin' : ''}`}
                  strokeWidth={2.1}
                />
              </button>
            </div>
          }
        />

        {isScanning ? (
          <div className="flex flex-1 flex-col items-center justify-center py-12 text-center">
            <motion.div
              initial={getElementInitial(animationStyle, 0)}
              animate={getElementAnimate(animationStyle, animationSpeed, 0)}
              className="flex flex-col items-center px-4 py-6"
            >
              <div className="relative flex h-[152px] w-[152px] items-center justify-center rounded-full bg-[#121215]/95 shadow-[0_24px_64px_rgba(0,0,0,0.85)] ring-1 ring-white/[0.1]">
                <svg viewBox="0 0 144 144" className="h-full w-full -rotate-90">
                  <circle
                    cx="72"
                    cy="72"
                    r={SCAN_RING_RADIUS}
                    fill="none"
                    stroke="rgba(255,255,255,0.09)"
                    strokeWidth="7"
                  />
                  <circle
                    ref={progressCircleRef}
                    cx="72"
                    cy="72"
                    r={SCAN_RING_RADIUS}
                    fill="none"
                    stroke={themeAccent.hex}
                    strokeWidth="7"
                    strokeLinecap="round"
                    strokeDasharray={SCAN_RING_CIRCUMFERENCE}
                    strokeDashoffset={SCAN_RING_CIRCUMFERENCE}
                    style={{ transition: 'stroke-dashoffset 80ms linear' }}
                  />
                </svg>

                <div className="absolute flex flex-col items-center justify-center">
                  <Smartphone
                    className="mb-1 h-5 w-5 text-zinc-300"
                    strokeWidth={1.9}
                  />
                  <span
                    ref={percentTextRef}
                    className="text-[20px] font-extrabold tracking-tight text-white tabular-nums"
                  >
                    0%
                  </span>
                </div>
              </div>

              <h2 className="mt-6 text-[20px] font-extrabold tracking-[-0.02em] text-white">
                Scanning apps
              </h2>

              <p className="mt-1.5 text-[14px] font-medium text-zinc-300 tabular-nums">
                {displayScannedCount} / {displayTotalCount} apps
              </p>

              <p className="mt-1 max-w-[260px] truncate text-[12px] font-medium text-zinc-400">
                {displayCurrentName}
              </p>
              <p className="mt-0.5 max-w-[260px] truncate text-[11px] text-zinc-600">
                {displayCurrentPkg}
              </p>
            </motion.div>
          </div>
        ) : (
          <motion.div
            initial={getElementInitial(animationStyle, 0)}
            animate={getElementAnimate(animationStyle, animationSpeed, 0)}
            className="flex flex-1 flex-col"
          >
            <div className="relative mt-4 mb-3 shrink-0">
              <Search className="pointer-events-none absolute top-1/2 left-4 h-[18px] w-[18px] -translate-y-1/2 text-zinc-500" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search apps or type any app"
                aria-label="Search installed apps"
                className="h-[52px] w-full rounded-[20px] border border-white/[0.09] bg-[#161618] pr-11 pl-11 text-[15px] font-medium text-white placeholder:text-zinc-500 transition-colors focus:border-white/25 focus:bg-[#1a1a1d] focus:outline-none"
              />
              {query && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => {
                    triggerHaptic('light');
                    setQuery('');
                  }}
                  className="absolute top-1/2 right-3 flex h-7 w-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-white/[0.1] text-zinc-300 transition-colors hover:bg-white/[0.18] hover:text-white"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            {!isBatchMode && !trimmedQuery && savedShortcuts.length > 0 && (
              <section className="mb-5">
                <div className="mb-2.5 flex items-center justify-between px-1">
                  <span className="text-[12px] font-semibold text-zinc-400">
                    Recent shortcuts
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic('light');
                      onClearHistory();
                    }}
                    className="flex cursor-pointer items-center gap-1 text-[12px] font-medium text-zinc-500 transition-colors hover:text-zinc-200"
                  >
                    <Trash2 className="h-3 w-3" />
                    <span>Clear</span>
                  </button>
                </div>

                <div className="no-scrollbar flex gap-3 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible">
                  {savedShortcuts.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        triggerHaptic('medium');
                        onSelectSavedShortcut(item);
                      }}
                      className="flex w-[64px] shrink-0 cursor-pointer flex-col items-center gap-1.5 transition-transform duration-100 active:scale-90"
                    >
                      <div
                        style={{ borderRadius: MINI_RADIUS[item.style.shape] }}
                        className="h-[58px] w-[58px] overflow-hidden border border-white/[0.14] bg-[#161618]"
                      >
                        <img
                          src={item.exportedDataUrl || item.croppedImageSrc}
                          alt={item.name}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover"
                        />
                      </div>
                      <span className="w-full truncate text-center text-[11px] font-medium text-zinc-300">
                        {item.name}
                      </span>
                    </button>
                  ))}
                </div>
              </section>
            )}

            <div className="mb-4 flex items-center justify-between px-1 text-[12px] font-medium text-zinc-500 tabular-nums">
              <span>
                {isBatchMode
                  ? `${batchSelectedIds.length} selected for pack`
                  : `${allApps.length} apps scanned`}
              </span>
              <button
                type="button"
                onClick={() => {
                  triggerHaptic('light');
                  setCustomAppInput(trimmedQuery);
                  setIsCustomModalOpen(true);
                }}
                className="cursor-pointer font-semibold text-zinc-300 transition-colors hover:text-white"
              >
                + Custom app
              </button>
            </div>

            {trimmedQuery && !hasExactMatch && (
              <button
                type="button"
                onClick={() => {
                  triggerHaptic('medium');
                  const created = onAddCustomApp(trimmedQuery);
                  if (isBatchMode) {
                    setBatchSelectedIds((prev) => [...prev, created.id]);
                  } else {
                    onSelectApp(created);
                  }
                }}
                className="mb-4 flex h-[56px] w-full cursor-pointer items-center justify-between rounded-[20px] border border-white/[0.14] bg-[#1b1b1f] px-4 text-left transition-transform duration-150 ease-out hover:bg-[#232328] active:scale-[0.98]"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div
                    style={{
                      backgroundColor: themeAccent.hex,
                      color: themeAccent.onAccentHex,
                    }}
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[12px]"
                  >
                    <Plus className="h-4 w-4" strokeWidth={2.5} />
                  </div>
                  <div className="min-w-0">
                    <div className="truncate text-[15px] font-semibold text-white">
                      Use &ldquo;{trimmedQuery}&rdquo;
                    </div>
                    <div className="text-[12px] text-zinc-400">
                      Customize this app icon
                    </div>
                  </div>
                </div>
              </button>
            )}

            <div className="grid grid-cols-4 md:grid-cols-6 gap-x-3 gap-y-5">
              {filteredApps.map((app) => {
                const isSelected = batchSelectedIds.includes(app.id);
                return (
                  <button
                    key={app.id}
                    type="button"
                    onClick={() => {
                      if (isBatchMode) {
                        toggleBatchApp(app.id);
                      } else {
                        triggerHaptic('medium');
                        onSelectApp(app);
                      }
                    }}
                    className="group relative flex cursor-pointer flex-col items-center gap-2 transition-transform duration-100 ease-out active:scale-90 focus-visible:outline-none"
                  >
                    <div
                      style={
                        isSelected
                          ? {
                              borderColor: themeAccent.hex,
                              boxShadow: themeAccent.glowShadow,
                            }
                          : undefined
                      }
                      className={`relative flex h-[64px] w-[64px] items-center justify-center rounded-[20px] border bg-[#161618] text-white transition-colors duration-150 ${
                        isSelected
                          ? 'bg-[#1f1f24]'
                          : 'border-white/[0.1] group-hover:border-white/[0.22] group-hover:bg-[#1f1f23]'
                      }`}
                    >
                      {app.iconDataUrl ? (
                        <div className="h-full w-full overflow-hidden rounded-[19px]">
                          <img
                            src={app.iconDataUrl}
                            alt={app.name}
                            decoding="async"
                            loading="lazy"
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover"
                          />
                        </div>
                      ) : (
                        <AppGlyph iconName={app.iconName} className="h-6 w-6" strokeWidth={1.85} />
                      )}
                      {isBatchMode && isSelected && (
                        <div
                          style={{
                            backgroundColor: themeAccent.hex,
                            color: themeAccent.onAccentHex,
                          }}
                          className="absolute -top-1.5 -right-1.5 z-10 flex h-5 w-5 items-center justify-center rounded-full shadow"
                        >
                          <Check className="h-3 w-3" strokeWidth={2.8} />
                        </div>
                      )}
                    </div>
                    <span className="w-full truncate text-center text-[12px] font-medium tracking-[-0.005em] text-zinc-300 group-hover:text-white">
                      {app.name}
                    </span>
                  </button>
                );
              })}

              {!trimmedQuery && (
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('light');
                    setCustomAppInput('');
                    setIsCustomModalOpen(true);
                  }}
                  className="group flex cursor-pointer flex-col items-center gap-2 transition-transform duration-100 ease-out active:scale-90 focus-visible:outline-none"
                >
                  <div className="flex h-[64px] w-[64px] items-center justify-center rounded-[20px] border border-dashed border-white/[0.18] bg-[#121214] text-zinc-300 transition-colors duration-150 group-hover:border-white/35 group-hover:text-white">
                    <Plus className="h-6 w-6" strokeWidth={1.9} />
                  </div>
                  <span className="w-full truncate text-center text-[12px] font-medium tracking-[-0.005em] text-zinc-400 group-hover:text-white">
                    Any app
                  </span>
                </button>
              )}
            </div>
          </motion.div>
        )}
      </motion.div>

      {/* Sticky batch CTA bar */}
      <AnimatePresence>
        {isBatchMode && selectedBatchApps.length > 0 && (
          <motion.div
            initial={{ y: 90, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 90, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 420, damping: 32 }}
            className="fixed right-0 bottom-0 left-0 z-30 mx-auto w-full max-w-[480px] md:max-w-[660px] px-5 pb-6 pt-3 bg-gradient-to-t from-[#0b0b0c] via-[#0b0b0c]/95 to-transparent"
          >
            <button
              type="button"
              onClick={() => {
                triggerHaptic('medium');
                onOpenBatchBuilder(selectedBatchApps);
              }}
              style={{
                backgroundColor: themeAccent.hex,
                color: themeAccent.onAccentHex,
                boxShadow: themeAccent.glowShadow,
              }}
              className="flex h-[56px] w-full cursor-pointer items-center justify-center gap-2 rounded-[22px] text-[16px] font-bold transition-transform duration-150 active:scale-[0.97]"
            >
              <span>
                Build pack ({selectedBatchApps.length}{' '}
                {selectedBatchApps.length === 1 ? 'app' : 'apps'})
              </span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Custom app modal */}
      <AnimatePresence>
        {isCustomModalOpen && (
          <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 * durationScale }}
              onClick={() => {
                triggerHaptic('light');
                setIsCustomModalOpen(false);
              }}
              className="fixed inset-0 bg-black/75"
            />
            <motion.form
              onSubmit={handleCreateCustomApp}
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={sheetTransition}
              className="relative z-10 w-full max-w-[440px] rounded-t-[32px] border-t border-white/[0.1] bg-[#151517] px-6 pt-3.5 pb-8 shadow-[0_-20px_60px_rgba(0,0,0,0.75)] sm:rounded-[32px] sm:border"
            >
              <div className="mx-auto mb-5 h-[4px] w-10 rounded-full bg-white/20 sm:hidden" />
              <h2 className="text-[20px] font-bold tracking-[-0.02em] text-white">
                Custom app
              </h2>
              <p className="mt-1 text-[14px] text-zinc-400">
                Enter the name of any app you want to customize.
              </p>

              <input
                type="text"
                autoFocus
                value={customAppInput}
                maxLength={28}
                onChange={(e) => setCustomAppInput(e.target.value)}
                placeholder="e.g. Spotify, Discord, WhatsApp"
                className="mt-4 h-[54px] w-full rounded-[18px] border border-white/[0.12] bg-[#1c1c20] px-4 text-[16px] font-semibold text-white placeholder:text-zinc-500 focus:border-white/35 focus:outline-none"
              />

              <div className="mt-5 grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('light');
                    setIsCustomModalOpen(false);
                  }}
                  className="flex h-[52px] cursor-pointer items-center justify-center rounded-[18px] border border-white/[0.1] bg-[#1e1e22] text-[15px] font-bold text-white transition-transform duration-150 active:scale-[0.97]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!customAppInput.trim()}
                  style={{
                    backgroundColor: themeAccent.hex,
                    color: themeAccent.onAccentHex,
                  }}
                  className="flex h-[52px] cursor-pointer items-center justify-center rounded-[18px] text-[15px] font-bold transition-transform duration-150 active:scale-[0.97] disabled:opacity-40"
                >
                  Continue
                </button>
              </div>
            </motion.form>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
