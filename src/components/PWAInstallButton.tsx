import { Download, Share } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';
import { triggerHaptic } from '../utils/haptics';

interface PWAInstallButtonProps {
  accentHex: string;
  onAccentHex: string;
}

export function PWAInstallButton({
  accentHex,
  onAccentHex,
}: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const isOnline = useOnlineStatus();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  useEffect(() => {
    if (!showIOSGuide) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowIOSGuide(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showIOSGuide]);

  return (
    <>
      {!isOnline && (
        <div className="fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-full border border-white/15 bg-[#18181b] px-3.5 py-1.5 text-[12px] font-semibold text-zinc-200 shadow-lg">
          <span className="h-2 w-2 rounded-full bg-amber-400" />
          <span>Offline ready</span>
        </div>
      )}

      {!isInstalled && isInstallable && (
        <button
          type="button"
          onClick={() => {
            triggerHaptic('medium');
            void install();
          }}
          style={{ backgroundColor: accentHex, color: onAccentHex }}
          className="flex h-9 cursor-pointer items-center gap-1.5 rounded-full px-3.5 text-[12px] font-bold shadow-sm transition-transform duration-150 active:scale-95"
        >
          <Download className="h-3.5 w-3.5" strokeWidth={2.3} />
          <span className="whitespace-nowrap">Install App</span>
        </button>
      )}

      {!isInstalled && !isInstallable && isIOS && (
        <button
          type="button"
          onClick={() => {
            triggerHaptic('light');
            setShowIOSGuide(true);
          }}
          className="flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-white/[0.12] bg-[#18181b] px-3 text-[12px] font-semibold text-zinc-200 transition-transform duration-150 active:scale-95"
        >
          <Share className="h-3.5 w-3.5" />
          <span className="whitespace-nowrap">Install</span>
        </button>
      )}

      <AnimatePresence>
        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowIOSGuide(false)}
              className="fixed inset-0 bg-black/75"
            />
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', stiffness: 420, damping: 36 }}
              className="relative z-10 w-full max-w-[440px] rounded-t-[32px] border-t border-white/[0.1] bg-[#151517] px-6 pt-4 pb-8 sm:rounded-[32px] sm:border"
            >
              <div className="mx-auto mb-5 h-1 w-10 rounded-full bg-white/20 sm:hidden" />
              <h3 className="text-[20px] font-bold text-white">Install Glyph</h3>
              <p className="mt-2 text-[14px] leading-[1.55] text-zinc-400">
                1. Tap the <strong className="text-white">Share</strong> button in Safari.
                <br />
                2. Tap <strong className="text-white">Add to Home Screen</strong> for full-screen offline use.
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-6 flex h-12 w-full cursor-pointer items-center justify-center rounded-[18px] bg-white text-[15px] font-bold text-[#0b0b0c]"
              >
                Got it
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
