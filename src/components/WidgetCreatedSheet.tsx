import { Check, Clipboard, Code2, Copy, Download, Plus } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { useMotionSettings } from '../context/MotionSettingsContext';
import { WallpaperPreset } from '../data/wallpapers';
import { getWidgetTemplateLabel } from '../data/widgets';
import { WidgetLiveState } from '../hooks/useWidgetLiveState';
import { ThemeAccent, WidgetConfig } from '../types';
import { KOTLIN_BRIDGE_SNIPPET } from '../utils/androidBridge';
import { triggerHaptic } from '../utils/haptics';
import { getElementAnimate, getElementInitial } from '../utils/transitions';
import { copyWidgetPngToClipboard, downloadWidgetPng } from '../utils/widgetExport';
import { WidgetRenderer } from './WidgetRenderer';

interface WidgetCreatedSheetProps {
  isOpen: boolean;
  widget: WidgetConfig;
  pinnedNatively: boolean;
  themeAccent: ThemeAccent;
  wallpaper: WallpaperPreset;
  liveState: WidgetLiveState;
  onAddAnother: () => void;
  onClose: () => void;
}

export function WidgetCreatedSheet({
  isOpen,
  widget,
  pinnedNatively,
  themeAccent,
  wallpaper,
  liveState,
  onAddAnother,
  onClose,
}: WidgetCreatedSheetProps) {
  const { sheetTransition, durationScale, animationStyle, animationSpeed } = useMotionSettings();
  const [showBridge, setShowBridge] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedPng, setCopiedPng] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const handleDownloadPng = async () => {
    triggerHaptic('light');
    await downloadWidgetPng(
      widget,
      themeAccent,
      wallpaper,
      liveState.batteryLevel,
      liveState.isCharging
    );
  };

  const handleCopyPng = async () => {
    triggerHaptic('light');
    const ok = await copyWidgetPngToClipboard(
      widget,
      themeAccent,
      wallpaper,
      liveState.batteryLevel,
      liveState.isCharging
    );
    if (ok) {
      setCopiedPng(true);
      window.setTimeout(() => setCopiedPng(false), 1800);
    }
  };

  const handleCopyBridge = async () => {
    triggerHaptic('light');
    try {
      await navigator.clipboard.writeText(KOTLIN_BRIDGE_SNIPPET);
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      // Ignore clipboard failures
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

              <div className="mb-2 flex items-center gap-1.5 text-[13px] font-semibold text-zinc-400">
                <Check
                  className="h-4 w-4"
                  style={{ color: themeAccent.hex }}
                  strokeWidth={2.5}
                />
                <span>
                  {pinnedNatively
                    ? 'Pinned to Android home screen'
                    : 'Saved to Others widget library'}
                </span>
              </div>

              <h2
                id="widget-created-title"
                className="text-[22px] font-bold tracking-[-0.02em] text-white"
              >
                Widget ready
              </h2>

              <p className="mt-1.5 max-w-[290px] text-[14px] leading-[1.45] text-zinc-400">
                {getWidgetTemplateLabel(widget.type)} ({widget.size.replace('x', '×')}) saved in your custom style.
              </p>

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

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      void handleDownloadPng();
                    }}
                    className="flex h-[48px] cursor-pointer items-center justify-center gap-1.5 rounded-[18px] border border-white/[0.1] bg-[#1e1e22] px-3 text-[13px] font-semibold text-white transition-transform duration-150 ease-out hover:bg-[#26262b] active:scale-[0.97]"
                  >
                    <Download className="h-4 w-4" />
                    <span>Save PNG</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      void handleCopyPng();
                    }}
                    className="flex h-[48px] cursor-pointer items-center justify-center gap-1.5 rounded-[18px] border border-white/[0.1] bg-[#1e1e22] px-3 text-[13px] font-semibold text-white transition-transform duration-150 ease-out hover:bg-[#26262b] active:scale-[0.97]"
                  >
                    {copiedPng ? (
                      <>
                        <Check className="h-4 w-4" style={{ color: themeAccent.hex }} />
                        <span>Copied PNG</span>
                      </>
                    ) : (
                      <>
                        <Clipboard className="h-4 w-4" />
                        <span>Copy PNG</span>
                      </>
                    )}
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('light');
                    onClose();
                  }}
                  className="flex h-[44px] w-full cursor-pointer items-center justify-center rounded-[16px] border border-white/[0.08] bg-[#141416] text-[14px] font-semibold text-zinc-300 transition-transform duration-150 ease-out hover:bg-[#1d1d21] active:scale-[0.97]"
                >
                  Done
                </button>

                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('light');
                    setShowBridge((v) => !v);
                  }}
                  className="mt-1 flex h-10 w-full cursor-pointer items-center justify-center gap-1.5 text-[13px] font-medium text-zinc-500 transition-colors hover:text-zinc-300"
                >
                  <Code2 className="h-3.5 w-3.5" />
                  <span>
                    {showBridge ? 'Hide Kotlin widget bridge' : 'Android widget bridge code'}
                  </span>
                </button>
              </div>

              {showBridge && (
                <div className="mt-3 w-full rounded-[18px] border border-white/[0.08] bg-[#0b0b0c] p-3.5 text-left">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-[12px] font-semibold text-zinc-300">
                      GlyphBridge.kt
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        void handleCopyBridge();
                      }}
                      className="flex cursor-pointer items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-white/20"
                    >
                      {copiedCode ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                      <span>{copiedCode ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>
                  <pre className="no-scrollbar max-h-40 overflow-auto font-mono text-[11px] leading-[1.45] text-zinc-400">
                    {KOTLIN_BRIDGE_SNIPPET}
                  </pre>
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
