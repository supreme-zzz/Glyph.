import { AlertCircle, Check, Home, LayoutGrid, Loader2, Plus, ShieldCheck } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { useMotionSettings } from '../context/MotionSettingsContext';
import {
  IconShape,
  IconStyleConfig,
  InstalledApp,
  PinOutcomeStatus,
  ThemeAccent,
} from '../types';
import {
  hasNativeIconWidgetScale,
  isNativeBridgeAvailable,
  openNativeAppSettings,
  pinNativeIconWidgetDetailed,
  pinNativeShortcutDetailed,
  waitForLauncherPinOutcome,
} from '../utils/androidBridge';
import { triggerHaptic } from '../utils/haptics';
import { renderWidgetScaledIconDataUrl } from '../utils/iconExport';
import { getElementAnimate, getElementInitial } from '../utils/transitions';
import { loadWidgetIconScale } from '../utils/watermarkStorage';
import { AppGlyph } from './AppGlyph';

interface ShortcutCreatedSheetProps {
  isOpen: boolean;
  imageSrc: string | null;
  exportedDataUrl: string | null;
  pinnedNatively: boolean;
  pinStatus?: PinOutcomeStatus;
  pinReason?: string;
  removeWatermark?: boolean;
  styleConfig: IconStyleConfig;
  themeAccent: ThemeAccent;
  shortcutName: string;
  selectedApp: InstalledApp;
  onAddAnother: () => void;
  onMainMenu: () => void;
  onClose: () => void;
}

const SHAPE_RADIUS: Record<IconShape, string> = {
  squircle: '20px',
  circle: '9999px',
  square: '8px',
};

export function ShortcutCreatedSheet({
  isOpen,
  imageSrc,
  exportedDataUrl,
  pinnedNatively,
  pinStatus,
  pinReason,
  removeWatermark = false,
  styleConfig,
  themeAccent,
  shortcutName,
  selectedApp,
  onAddAnother,
  onMainMenu,
  onClose,
}: ShortcutCreatedSheetProps) {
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

  const displayName = shortcutName.trim() || selectedApp.name;
  const resolvedStatus = liveStatus;
  const isRejected = resolvedStatus === 'rejected';
  const isUnconfirmed = resolvedStatus === 'unconfirmed';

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
      ? removeWatermark
        ? 'Pinned watermark-free to launcher'
        : 'Pinned to Android launcher'
      : resolvedStatus === 'rejected'
        ? 'Launcher declined pin'
        : resolvedStatus === 'unconfirmed'
          ? 'Sent to Android launcher'
          : 'Saved to Recent shortcuts';

  const titleText =
    resolvedStatus === 'rejected'
      ? 'Not added to home screen'
      : 'Shortcut ready';

  const handleRetryAlternative = async () => {
    const iconSrc = exportedDataUrl || imageSrc;
    if (!iconSrc || isRetrying) return;
    triggerHaptic('medium');
    setIsRetrying(true);
    try {
      if (removeWatermark) {
        const dispatch = pinNativeShortcutDetailed({
          packageName: selectedApp.packageName,
          label: displayName,
          iconBase64: iconSrc,
          shape: styleConfig.shape,
        });
        const outcome = await waitForLauncherPinOutcome({ kind: 'shortcut', dispatch });
        setLiveStatus(outcome.status);
        setLiveReason(outcome.reason || '');
        if (outcome.status === 'pinned') triggerHaptic('success');
      } else {
        const scaledSrc = hasNativeIconWidgetScale()
          ? iconSrc
          : await renderWidgetScaledIconDataUrl(iconSrc, loadWidgetIconScale());
        const dispatch = pinNativeIconWidgetDetailed({
          packageName: selectedApp.packageName,
          label: displayName,
          iconBase64: scaledSrc,
        });
        const outcome = await waitForLauncherPinOutcome({ kind: 'icon_widget', dispatch });
        setLiveStatus(outcome.status);
        setLiveReason(outcome.reason || '');
        if (outcome.status === 'pinned') triggerHaptic('success');
      }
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
            aria-labelledby="shortcut-created-title"
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={sheetTransition}
            className="no-scrollbar relative z-10 max-h-[86dvh] w-full max-w-[440px] overflow-y-auto rounded-t-[32px] border-t border-white/[0.1] bg-[#151517] px-6 pt-3.5 pb-8 shadow-[0_-20px_60px_rgba(0,0,0,0.75)] sm:rounded-[32px] sm:border"
          >
            <div className="mx-auto mb-6 h-[4px] w-10 rounded-full bg-white/20 sm:hidden" />

            <div className="flex flex-col items-center text-center">
              <motion.div
                initial={getElementInitial(animationStyle, 0)}
                animate={getElementAnimate(animationStyle, animationSpeed, 0)}
                className="mb-5 flex flex-col items-center rounded-[24px] border border-white/[0.08] bg-[#0b0b0c] px-8 py-5"
              >
                <div
                  style={{ borderRadius: SHAPE_RADIUS[styleConfig.shape] }}
                  className="flex h-[72px] w-[72px] items-center justify-center overflow-hidden border border-white/[0.14] bg-[#141416] shadow-[0_12px_24px_rgba(0,0,0,0.5)]"
                >
                  {exportedDataUrl || imageSrc ? (
                    <img
                      src={exportedDataUrl || imageSrc || ''}
                      alt={displayName}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <AppGlyph iconName={selectedApp.iconName} className="h-7 w-7 text-white" />
                  )}
                </div>
                <span className="mt-2.5 max-w-[120px] truncate text-[12px] font-medium text-zinc-200">
                  {displayName}
                </span>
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
                id="shortcut-created-title"
                className="text-[22px] font-bold tracking-[-0.02em] text-white"
              >
                {titleText}
              </h2>

              <p className="mt-1.5 max-w-[310px] text-[14px] leading-[1.45] text-zinc-400">
                {(isRejected || isUnconfirmed) && liveReason
                  ? liveReason
                  : `Custom ${styleConfig.shape} icon for ${selectedApp.name} is saved and ready.`}
              </p>

              {isNativeBridgeAvailable() && (
                <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
                  <button
                    type="button"
                    disabled={isRetrying}
                    onClick={() => void handleRetryAlternative()}
                    className="flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-full border border-white/[0.14] bg-[#1d1d22] px-3.5 py-1.5 text-[12px] font-semibold text-white transition-colors hover:bg-[#26262c] disabled:opacity-50"
                  >
                    {isRetrying ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" style={{ color: themeAccent.hex }} />
                    ) : (
                      <LayoutGrid className="h-3.5 w-3.5" style={{ color: themeAccent.hex }} />
                    )}
                    <span>
                      {removeWatermark
                        ? 'Try standard shortcut'
                        : 'Try 1×1 Widget (no watermark)'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic('light');
                      openNativeAppSettings();
                    }}
                    className="flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-full border border-white/[0.12] bg-[#18181c] px-3.5 py-1.5 text-[12px] font-semibold text-zinc-300 transition-colors hover:bg-[#222227]"
                  >
                    <ShieldCheck className="h-3.5 w-3.5" style={{ color: themeAccent.hex }} />
                    <span>Allow shortcut permission</span>
                  </button>
                </div>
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
