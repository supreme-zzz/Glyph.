import { Grid2x2, ImagePlus, Type, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { ChangeEvent, DragEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  GLYPH_PACKS,
  GLYPH_SYMBOLS,
  GlyphPackId,
  GlyphSymbol,
  PACK_COLOR_THEMES,
  PackColorTheme,
  buildSymbolSvgInner,
  renderGlyphToPickedImage,
} from '../data/glyphLibrary';
import { InstalledApp, PickedImage, ThemeAccent } from '../types';
import { triggerHaptic } from '../utils/haptics';
import {
  ACCEPTED_IMAGE_TYPES,
  extractImageFileFromDataTransfer,
  isEditableElement,
  readImageFileAsPickedImage,
} from '../utils/imageInput';
import { useMotionSettings } from '../context/MotionSettingsContext';
import {
  MONOGRAM_THEMES,
  MonogramFontStyle,
  MonogramTheme,
  renderMonogramToPickedImage,
} from '../utils/monogramExport';
import { getElementAnimate, getElementInitial } from '../utils/transitions';
import { AppGlyph } from './AppGlyph';
import { ScreenHeader } from './ScreenHeader';

interface GalleryPromptScreenProps {
  direction: number;
  selectedApp: InstalledApp;
  themeAccent: ThemeAccent;
  onBack: () => void;
  onImagePicked: (image: PickedImage) => void;
}

function defaultInitials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    return (words[0][0] + words[1][0]).toUpperCase();
  }
  return name.trim().slice(0, 2).toUpperCase() || 'G';
}

export function GalleryPromptScreen({
  direction,
  selectedApp,
  themeAccent,
  onBack,
  onImagePicked,
}: GalleryPromptScreenProps) {
  const { screenVariants, sheetTransition, durationScale, animationStyle, animationSpeed } =
    useMotionSettings();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Icon Packs Drawer state
  const [isGlyphPackOpen, setIsGlyphPackOpen] = useState(false);
  const [activePackId, setActivePackId] = useState<GlyphPackId>('minimal');
  const [packTheme, setPackTheme] = useState<PackColorTheme>(PACK_COLOR_THEMES[0]);

  // Monogram Studio Drawer state
  const [isMonogramOpen, setIsMonogramOpen] = useState(false);
  const [monoText, setMonoText] = useState(() => defaultInitials(selectedApp.name));
  const [monoFont, setMonoFont] = useState<MonogramFontStyle>('rounded');
  const [monoWeight, setMonoWeight] = useState<number>(800);
  const [monoSpacing, setMonoSpacing] = useState<number>(2);
  const [monoTheme, setMonoTheme] = useState<MonogramTheme>(MONOGRAM_THEMES[0]);

  const packSymbols = useMemo(
    () => GLYPH_SYMBOLS.filter((s) => s.pack === activePackId),
    [activePackId]
  );

  const processFile = useCallback(
    async (file: File) => {
      setErrorMsg(null);
      setIsLoading(true);
      try {
        const loaded = await readImageFileAsPickedImage(file);
        triggerHaptic('success');
        onImagePicked(loaded);
      } catch {
        setErrorMsg('Could not open that image. Please try a PNG, JPG, WebP, or SVG file.');
      } finally {
        setIsLoading(false);
      }
    },
    [onImagePicked]
  );

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    await processFile(file);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = extractImageFileFromDataTransfer(e.dataTransfer);
    if (file) {
      void processFile(file);
    } else {
      setErrorMsg('Drop an image file (PNG, JPG, WebP, or SVG).');
    }
  };

  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      if (isEditableElement(e.target)) return;
      const file = extractImageFileFromDataTransfer(e.clipboardData);
      if (file) {
        e.preventDefault();
        void processFile(file);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isGlyphPackOpen) setIsGlyphPackOpen(false);
        else if (isMonogramOpen) setIsMonogramOpen(false);
      }
    };
    window.addEventListener('paste', onPaste);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('paste', onPaste);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isGlyphPackOpen, isMonogramOpen, processFile]);

  const handlePickGlyphSymbol = async (symbol: GlyphSymbol) => {
    triggerHaptic('medium');
    setIsLoading(true);
    try {
      const rendered = await renderGlyphToPickedImage(symbol, packTheme);
      setIsGlyphPackOpen(false);
      onImagePicked(rendered);
    } finally {
      setIsLoading(false);
    }
  };

  const handleUseMonogram = () => {
    triggerHaptic('success');
    const rendered = renderMonogramToPickedImage({
      text: monoText,
      fontStyle: monoFont,
      weight: monoWeight,
      letterSpacing: monoSpacing,
      theme: monoTheme,
    });
    setIsMonogramOpen(false);
    onImagePicked(rendered);
  };

  return (
    <>
      <motion.div
        custom={direction}
        variants={screenVariants}
        initial="enter"
        animate="center"
        exit="exit"
        className="relative z-10 mx-auto flex min-h-[100dvh] w-full max-w-[480px] flex-col px-5 pt-2 pb-8"
      >
        <input
          ref={fileInputRef}
          type="file"
          accept={ACCEPTED_IMAGE_TYPES}
          onChange={handleFileChange}
          className="sr-only"
        />

        <ScreenHeader title="Replace icon" onBack={onBack} />

        <div className="flex flex-1 items-center justify-center py-8">
          <motion.div
            initial={getElementInitial(animationStyle, 0)}
            animate={getElementAnimate(animationStyle, animationSpeed, 0)}
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            style={isDragging ? { borderColor: themeAccent.hex } : undefined}
            className={`flex w-full flex-col items-center rounded-[32px] border bg-[#151517] px-7 py-9 text-center shadow-[0_24px_60px_rgba(0,0,0,0.55)] transition-colors ${
              isDragging ? 'border-white/50 bg-[#1b1b20]' : 'border-white/[0.1]'
            }`}
          >
            <div className="mb-5 flex h-[76px] w-[76px] items-center justify-center overflow-hidden rounded-[24px] border border-white/[0.12] bg-gradient-to-b from-[#242428] to-[#141417] text-white shadow-[0_12px_28px_rgba(0,0,0,0.45)]">
              {selectedApp.iconDataUrl ? (
                <img
                  src={selectedApp.iconDataUrl}
                  alt={selectedApp.name}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              ) : (
                <AppGlyph iconName={selectedApp.iconName} className="h-8 w-8" strokeWidth={1.8} />
              )}
            </div>

            <h2 className="text-[24px] font-bold tracking-[-0.02em] text-white">
              {isDragging ? 'Drop image here' : 'Pick an image'}
            </h2>

            <p className="mt-2 max-w-[280px] text-[15px] leading-[1.5] text-zinc-400">
              Choose, drop, or paste (<kbd className="rounded bg-white/10 px-1.5 py-0.5 text-[11px] font-semibold text-zinc-200">Ctrl+V</kbd>) the image for{' '}
              <span className="font-semibold text-zinc-200">{selectedApp.name}</span>
            </p>

            {errorMsg && (
              <p className="mt-4 text-[13px] font-medium text-red-300">
                {errorMsg}
              </p>
            )}

            <div className="mt-7 flex w-full flex-col gap-2.5">
              <button
                type="button"
                disabled={isLoading}
                onClick={() => {
                  triggerHaptic('medium');
                  fileInputRef.current?.click();
                }}
                style={{
                  backgroundColor: themeAccent.hex,
                  color: themeAccent.onAccentHex,
                  boxShadow: themeAccent.glowShadow,
                }}
                className="flex h-[56px] w-full cursor-pointer items-center justify-center gap-2.5 rounded-[22px] px-6 text-[16px] font-bold tracking-[-0.01em] transition-transform duration-150 ease-out active:scale-[0.97] disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
              >
                <ImagePlus className="h-[19px] w-[19px] shrink-0" strokeWidth={2.2} />
                <span className="whitespace-nowrap">
                  {isLoading ? 'Loading image…' : 'Choose from gallery'}
                </span>
              </button>

              <button
                type="button"
                disabled={isLoading}
                onClick={() => {
                  triggerHaptic('light');
                  setIsGlyphPackOpen(true);
                }}
                className="flex h-[50px] w-full cursor-pointer items-center justify-center gap-2.5 rounded-[19px] border border-white/[0.1] bg-[#1e1e22] px-6 text-[15px] font-semibold tracking-[-0.01em] text-zinc-100 transition-transform duration-150 ease-out hover:bg-[#25252a] active:scale-[0.97] disabled:opacity-60"
              >
                <Grid2x2 className="h-[18px] w-[18px] shrink-0 text-zinc-300" strokeWidth={2} />
                <span className="whitespace-nowrap">Browse icon packs (4)</span>
              </button>

              <button
                type="button"
                disabled={isLoading}
                onClick={() => {
                  triggerHaptic('light');
                  setMonoText(defaultInitials(selectedApp.name));
                  setIsMonogramOpen(true);
                }}
                className="flex h-[50px] w-full cursor-pointer items-center justify-center gap-2.5 rounded-[19px] border border-white/[0.08] bg-[#18181c] px-6 text-[15px] font-semibold tracking-[-0.01em] text-zinc-200 transition-transform duration-150 ease-out hover:bg-[#212126] active:scale-[0.97] disabled:opacity-60"
              >
                <Type className="h-[18px] w-[18px] shrink-0 text-zinc-300" strokeWidth={2} />
                <span className="whitespace-nowrap">Create monogram</span>
              </button>
            </div>
          </motion.div>
        </div>
      </motion.div>

      {/* Multi-Pack & Multi-Color Icon Packs Sheet */}
      <AnimatePresence>
        {isGlyphPackOpen && (
          <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 * durationScale }}
              onClick={() => {
                triggerHaptic('light');
                setIsGlyphPackOpen(false);
              }}
              className="fixed inset-0 bg-black/75"
            />

            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="glyph-pack-title"
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={sheetTransition}
              className="relative z-10 flex max-h-[85dvh] w-full max-w-[460px] flex-col rounded-t-[32px] border-t border-white/[0.1] bg-[#151517] px-5 pt-3.5 pb-7 shadow-[0_-20px_60px_rgba(0,0,0,0.75)] sm:rounded-[32px] sm:border"
            >
              <div className="mx-auto mb-4 h-[4px] w-10 shrink-0 rounded-full bg-white/20 sm:hidden" />

              <div className="mb-3.5 flex items-center justify-between px-1">
                <div>
                  <h2
                    id="glyph-pack-title"
                    className="text-[20px] font-bold tracking-[-0.02em] text-white"
                  >
                    Icon packs
                  </h2>
                  <p className="text-[13px] text-zinc-400">
                    {GLYPH_PACKS.find((p) => p.id === activePackId)?.description}
                  </p>
                </div>

                <button
                  type="button"
                  aria-label="Close icon packs"
                  onClick={() => {
                    triggerHaptic('light');
                    setIsGlyphPackOpen(false);
                  }}
                  className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-white/[0.08] text-zinc-300 transition-colors hover:bg-white/[0.14] hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Pack tabs */}
              <div className="no-scrollbar mb-3 flex shrink-0 gap-1.5 overflow-x-auto pb-0.5 sm:flex-wrap sm:overflow-visible">
                {GLYPH_PACKS.map((pack) => {
                  const active = pack.id === activePackId;
                  return (
                    <button
                      key={pack.id}
                      type="button"
                      onClick={() => {
                        triggerHaptic('light');
                        setActivePackId(pack.id);
                      }}
                      style={
                        active
                          ? { backgroundColor: themeAccent.hex, color: themeAccent.onAccentHex }
                          : undefined
                      }
                      className={`shrink-0 cursor-pointer rounded-full px-3.5 py-1.5 text-[13px] font-semibold transition-colors ${
                        active ? '' : 'bg-white/[0.06] text-zinc-300 hover:bg-white/[0.1]'
                      }`}
                    >
                      {pack.name}
                    </button>
                  );
                })}
              </div>

              {/* Color theme swatches */}
              <div className="no-scrollbar mb-4 flex shrink-0 items-center gap-2 overflow-x-auto px-0.5 py-1 sm:flex-wrap sm:overflow-visible">
                {PACK_COLOR_THEMES.map((t) => {
                  const selected = t.id === packTheme.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => {
                        triggerHaptic('light');
                        setPackTheme(t);
                      }}
                      className={`flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-2.5 py-1 text-[12px] font-semibold transition-colors ${
                        selected
                          ? 'border-white bg-white/[0.12] text-white'
                          : 'border-white/[0.08] bg-[#1a1a1e] text-zinc-400'
                      }`}
                    >
                      <span
                        className="h-3.5 w-3.5 rounded-full border border-white/25"
                        style={{
                          background: t.bgEnd
                            ? `linear-gradient(135deg, ${t.fg}, ${t.bgEnd})`
                            : t.bg,
                        }}
                      />
                      <span>{t.name}</span>
                    </button>
                  );
                })}
              </div>

              <div className="no-scrollbar grid flex-1 grid-cols-4 gap-3 overflow-y-auto py-1">
                {packSymbols.map((symbol) => {
                  const secondary = packTheme.secondary || 'rgba(255,255,255,0.24)';
                  const inner = buildSymbolSvgInner(symbol, packTheme.fg, secondary);
                  return (
                    <button
                      key={symbol.id}
                      type="button"
                      onClick={() => void handlePickGlyphSymbol(symbol)}
                      className="group flex cursor-pointer flex-col items-center gap-1.5 transition-transform duration-100 active:scale-90 focus-visible:outline-none"
                    >
                      <div
                        style={{
                          background: packTheme.bgEnd
                            ? `linear-gradient(135deg, ${packTheme.bg}, ${packTheme.bgEnd})`
                            : packTheme.bg,
                          color: packTheme.fg,
                        }}
                        className="flex h-[64px] w-[64px] items-center justify-center rounded-[18px] border border-white/[0.12] transition-transform group-hover:scale-[1.03]"
                      >
                        <svg
                          viewBox="0 0 24 24"
                          fill={symbol.mode === 'fill' ? 'currentColor' : 'none'}
                          stroke={symbol.mode === 'stroke' ? 'currentColor' : 'none'}
                          strokeWidth={1.85}
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          className="h-6 w-6"
                          dangerouslySetInnerHTML={{ __html: inner }}
                        />
                      </div>
                      <span className="w-full truncate text-center text-[11px] font-medium text-zinc-400 group-hover:text-white">
                        {symbol.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Typographic Monogram Creator Sheet */}
      <AnimatePresence>
        {isMonogramOpen && (
          <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 * durationScale }}
              onClick={() => {
                triggerHaptic('light');
                setIsMonogramOpen(false);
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
                  onClick={() => setIsMonogramOpen(false)}
                  className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-white/[0.08] text-zinc-300"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Live monogram preview */}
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

              {/* Letters input */}
              <input
                type="text"
                value={monoText}
                maxLength={3}
                onChange={(e) => setMonoText(e.target.value)}
                placeholder="IG, YT, 01..."
                aria-label="Monogram letters"
                className="h-[50px] w-full rounded-[16px] border border-white/[0.1] bg-[#1c1c20] px-4 text-center text-[18px] font-bold tracking-wider text-white focus:border-white/30 focus:outline-none"
              />

              {/* Font & Weight */}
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

              {/* Spacing slider + Weight toggle */}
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

              {/* Color swatches */}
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
    </>
  );
}
