import { X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { useMotionSettings } from '../context/MotionSettingsContext';
import { PickedImage, ThemeAccent } from '../types';
import { triggerHaptic } from '../utils/haptics';
import {
  MONOGRAM_THEMES,
  MonogramFontStyle,
  MonogramTheme,
  renderMonogramToPickedImage,
} from '../utils/monogramExport';

interface MonogramSheetProps {
  isOpen: boolean;
  initialText: string;
  themeAccent: ThemeAccent;
  onClose: () => void;
  onConfirm: (image: PickedImage) => void;
}

export function MonogramSheet({
  isOpen,
  initialText,
  themeAccent,
  onClose,
  onConfirm,
}: MonogramSheetProps) {
  const { sheetTransition, durationScale } = useMotionSettings();
  const [monoText, setMonoText] = useState(initialText);
  const [monoFont, setMonoFont] = useState<MonogramFontStyle>('rounded');
  const [monoWeight, setMonoWeight] = useState<number>(800);
  const [monoSpacing, setMonoSpacing] = useState<number>(2);
  const [monoTheme, setMonoTheme] = useState<MonogramTheme>(MONOGRAM_THEMES[0]);

  useEffect(() => {
    if (isOpen) {
      setMonoText(initialText);
    }
  }, [isOpen, initialText]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const handleUseMonogram = () => {
    triggerHaptic('success');
    const rendered = renderMonogramToPickedImage({
      text: monoText,
      fontStyle: monoFont,
      weight: monoWeight,
      letterSpacing: monoSpacing,
      theme: monoTheme,
    });
    onConfirm(rendered);
    onClose();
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
            aria-labelledby="monogram-title"
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={sheetTransition}
            className="relative z-10 max-h-[90dvh] w-full max-w-[440px] overflow-y-auto rounded-t-[32px] border-t border-white/[0.1] bg-[#151517] px-6 pt-3.5 pb-8 shadow-[0_-20px_60px_rgba(0,0,0,0.75)] sm:rounded-[32px] sm:border"
          >
            <div className="mx-auto mb-4 h-[4px] w-10 rounded-full bg-white/20 sm:hidden" />

            <div className="mb-4 flex items-center justify-between">
              <h2
                id="monogram-title"
                className="text-[20px] font-bold tracking-[-0.02em] text-white"
              >
                Create monogram
              </h2>
              <button
                type="button"
                aria-label="Close monogram creator"
                onClick={onClose}
                className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-white/[0.08] text-zinc-300"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="my-4 flex justify-center">
              <div
                style={{
                  background: monoTheme.bgEnd
                    ? `linear-gradient(135deg, ${monoTheme.bg}, ${monoTheme.bgEnd})`
                    : monoTheme.bg,
                  color: monoTheme.fg,
                  fontFamily:
                    monoFont === 'serif'
                      ? 'Georgia, serif'
                      : monoFont === 'mono'
                      ? 'ui-monospace, monospace'
                      : 'var(--font-sans)',
                  fontWeight: monoWeight,
                  letterSpacing: `${monoSpacing}px`,
                }}
                className="flex h-[108px] w-[108px] items-center justify-center rounded-[28px] border border-white/[0.14] text-[40px] shadow-xl select-none"
              >
                {(monoText.trim() || 'G').slice(0, 3)}
              </div>
            </div>

            <input
              type="text"
              value={monoText}
              maxLength={3}
              onChange={(e) => setMonoText(e.target.value)}
              placeholder="IG, YT, 01..."
              aria-label="Monogram letters"
              className="h-[50px] w-full rounded-[16px] border border-white/[0.1] bg-[#1c1c20] px-4 text-center text-[18px] font-bold tracking-wider text-white focus:border-white/30 focus:outline-none"
            />

            <div className="mt-3.5 grid grid-cols-3 gap-1.5 rounded-[16px] bg-[#101012] p-1">
              {(['rounded', 'serif', 'mono'] as MonogramFontStyle[]).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => {
                    triggerHaptic('light');
                    setMonoFont(f);
                  }}
                  className={`h-9 cursor-pointer rounded-[12px] text-[13px] font-semibold capitalize transition-colors ${
                    monoFont === f ? 'bg-white text-[#0b0b0c]' : 'text-zinc-400'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>

            <div className="mt-3.5 flex items-center justify-between gap-3 px-1">
              <div className="flex flex-1 items-center gap-2">
                <span className="text-[12px] font-medium text-zinc-400">Spacing</span>
                <input
                  type="range"
                  min={-4}
                  max={16}
                  step={1}
                  value={monoSpacing}
                  style={{ accentColor: themeAccent.hex }}
                  onChange={(e) => setMonoSpacing(parseInt(e.target.value, 10))}
                  className="glyph-slider flex-1 cursor-pointer"
                />
              </div>
              <button
                type="button"
                onClick={() => {
                  triggerHaptic('light');
                  setMonoWeight((w) => (w === 800 ? 500 : 800));
                }}
                className="cursor-pointer rounded-full border border-white/[0.1] bg-[#1e1e22] px-3 py-1 text-[12px] font-semibold text-zinc-200"
              >
                {monoWeight === 800 ? 'Bold' : 'Medium'}
              </button>
            </div>

            <div className="no-scrollbar mt-4 flex items-center justify-center gap-2.5 overflow-x-auto py-1 sm:flex-wrap sm:overflow-visible">
              {MONOGRAM_THEMES.map((t) => {
                const selected = t.id === monoTheme.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    aria-label={`${t.label} monogram theme`}
                    onClick={() => {
                      triggerHaptic('light');
                      setMonoTheme(t);
                    }}
                    style={{
                      background: t.bgEnd
                        ? `linear-gradient(135deg, ${t.bg}, ${t.bgEnd})`
                        : t.bg,
                    }}
                    className={`h-7 w-7 shrink-0 cursor-pointer rounded-full border border-white/25 ${
                      selected ? 'ring-2 ring-white ring-offset-2 ring-offset-[#151517]' : 'opacity-70'
                    }`}
                  />
                );
              })}
            </div>

            <button
              type="button"
              onClick={handleUseMonogram}
              style={{
                backgroundColor: themeAccent.hex,
                color: themeAccent.onAccentHex,
              }}
              className="mt-5 flex h-[54px] w-full cursor-pointer items-center justify-center rounded-[20px] text-[16px] font-bold transition-transform duration-150 active:scale-[0.97]"
            >
              Use monogram
            </button>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
