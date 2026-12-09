import { AlertCircle, Check, Home, Plus, RefreshCw } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { useMotionSettings } from '../context/MotionSettingsContext';
import { WallpaperPreset } from '../data/wallpapers';
import { getWidgetTemplateLabel } from '../data/widgets';
import { WidgetLiveState } from '../hooks/useWidgetLiveState';
import { PinOutcomeStatus, ThemeAccent, WidgetConfig } from '../types';
import {
  isNativeBridgeAvailable,
  pinNativeWidgetDetailed,
  waitForLauncherPinOutcome,
} from '../utils/androidBridge';
import { triggerHaptic } from '../utils/haptics';
import { getElementAnimate, getElementInitial } from '../utils/transitions';
import { WidgetRenderer } from './WidgetRenderer';

interface WidgetCreatedSheetProps {
  isOpen: boolean;
  widget: WidgetConfig;
  pinnedNatively: boolean;
  pinStatus?: PinOutcomeStatus;
  pinReason?: string;
  themeAccent: ThemeAccent;
  wallpaper: WallpaperPreset;
  liveState: WidgetLiveState;
  onAddAnother: () => void;
  onMainMenu: () => void;
  onClose: () => void;
}

export function WidgetCreatedSheet({
  isOpen,
  widget,
  pinnedNatively,
  pinStatus,
  pinReason,
  themeAccent,
  wallpaper,
  liveState,
  onAddAnother,
  onMainMenu,
  onClose,
}: WidgetCreatedSheetProps) {
  const { sheetTransition, durationScale, animationStyle, animationSpeed } = useMotionSettings();

  const initialStatus: PinOutcomeStatus =
    pinStatus ??
    (pinnedNatively ? 'pinned' : isNativeBridgeAvailable() ? 'rejected' : 'saved_only');

  const [liveStatus, setLiveStatus] = useState<PinOutcomeStatus>(initialStatus);
  const [liveReason, setLiveReason] = useState<string>(pinReason || '');
  const [isRetrying, setIsRetrying] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setLiveStatus(initialStatus);
      setLiveReason(pinReason || '');
      setIsRetrying(false);
    }
  }, [isOpen, initialStatus, pinReason]);

  const resolvedStatus = liveStatus;
  const isRejected = resolvedStatus === 'rejected';
  const isWarning = isRejected || resolvedStatus === 'unconfirmed';

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const statusText =
    resolvedStatus === 'pinned'
      ? 'Pinned to Android home screen'
      : resolvedStatus === 'rejected'
        ? 'Launcher declined widget pin'
        : resolvedStatus === 'unconfirmed'
          ? 'Sent to Android launcher'
          : 'Saved to Others widget library';

  const titleText =
    resolvedStatus === 'rejected' ? 'Widget saved, not pinned' : 'Widget ready';

  const handleRetryWidget = async () => {
    if (!widget.exportedDataUrl || isRetrying) return;
    triggerHaptic('medium');
    setIsRetrying(true);
    try {
      const dispatch = pinNativeWidgetDetailed({
        widgetId: widget.id,
        type: widget.type,
        size: widget.size,
        imageBase64: widget.exportedDataUrl,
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
        wallpaperBgHex: wallpaper.customConfig?.baseHex || '#0B0B0E',
        wallpaperGlowHex: wallpaper.customConfig?.glow1Hex || themeAccent.hex,
      });
      const outcome = await waitForLauncherPinOutcome({ kind: 'widget', dispatch });
      setLiveStatus(outcome.status);
      setLiveReason(outcome.reason || '');
      if (outcome.status === 'pinned') triggerHaptic('success');
    } finally {
      setIsRetrying(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 * durationScale }}
            onClick={() => {
              triggerHaptic('light');
              onClose();
            }}
            className="fixed inset-0 bg-black/75"
          />

          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="widget-created-title"
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={sheetTransition}
            className="no-scrollbar relative z-10 max-h-[88dvh] w-full max-w-[440px] overflow-y-auto rounded-t-[32px] border-t border-white/[0.1] bg-[#151517] px-6 pt-3.5 pb-8 shadow-[0_-20px_60px_rgba(0,0,0,0.75)] sm:rounded-[32px] sm:border"
          >
            <div className="mx-auto mb-6 h-[4px] w-10 rounded-full bg-white/20 sm:hidden" />

            <div className="flex flex-col items-center text-center">
              <motion.div
                initial={getElementInitial(animationStyle, 0)}
                animate={getElementAnimate(animationStyle, animationSpeed, 0)}
                className="mb-5 flex w-full items-center justify-center rounded-[24px] border border-white/[0.08] bg-[#0b0b0c] px-5 py-5"
              >
                <WidgetRenderer
                  widget={widget}
                  themeAccent={themeAccent}
                  wallpaper={wallpaper}
                  liveState={liveState}
                />
              </motion.div>

              <div className="mb-2 flex items-center gap-1.5 text-[13px] font-semibold text-zinc-300">
                {isRejected ? (
                  <AlertCircle className="h-4 w-4 text-amber-400" strokeWidth={2.4} />
                ) : (
                  <Check
                    className="h-4 w-4"
                    style={{ color: themeAccent.hex }}
                    strokeWidth={2.5}
                  />
                )}
                <span>{statusText}</span>
              </div>

              <h2
                id="widget-created-title"
                className="text-[22px] font-bold tracking-[-0.02em] text-white"
              >
                {titleText}
              </h2>

              <p className="mt-1.5 max-w-[310px] text-[14px] leading-[1.45] text-zinc-400">
                {isWarning && liveReason
                  ? liveReason
                  : `${getWidgetTemplateLabel(widget.type)} (${widget.size.replace('x', '×')}) saved in your custom style.`}
              </p>

              {isWarning && isNativeBridgeAvailable() && widget.exportedDataUrl && (
                <button
                  type="button"
                  disabled={isRetrying}
                  onClick={() => void handleRetryWidget()}
                  className="mt-3 flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-full border border-white/[0.14] bg-[#1d1d22] px-4 py-1.5 text-[12px] font-semibold text-white transition-colors hover:bg-[#26262c] disabled:opacity-50"
                >
                  <RefreshCw
                    className={`h-3.5 w-3.5 ${isRetrying ? 'animate-spin' : ''}`}
                    style={{ color: themeAccent.hex }}
                  />
                  <span>{isRetrying ? 'Checking…' : 'Retry widget pin'}</span>
                </button>
              )}

              <div className="mt-6 flex w-full flex-col gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('medium');
                    onClose();
                    onAddAnother();
                  }}
                  style={{
                    backgroundColor: themeAccent.hex,
                    color: themeAccent.onAccentHex,
                    boxShadow: themeAccent.glowShadow,
                  }}
                  className="flex h-[54px] w-full cursor-pointer items-center justify-center gap-2 rounded-[20px] text-[16px] font-bold transition-transform duration-150 ease-out active:scale-[0.97]"
                >
                  <Plus className="h-[18px] w-[18px]" strokeWidth={2.4} />
                  <span>Add another</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('light');
                    onClose();
                    onMainMenu();
                  }}
                  className="flex h-[50px] w-full cursor-pointer items-center justify-center gap-2 rounded-[18px] border border-white/[0.12] bg-[#1d1d22] text-[15px] font-bold text-white transition-transform duration-150 ease-out hover:bg-[#25252b] active:scale-[0.97]"
                >
                  <Home className="h-4 w-4" strokeWidth={2.2} />
                  <span>Main menu</span>
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
