import { Sparkles, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useMemo, useState } from 'react';
import { useMotionSettings } from '../context/MotionSettingsContext';
import {
  GLYPH_PACKS,
  GLYPH_SYMBOLS,
  GlyphPackId,
  GlyphSymbol,
  PACK_COLOR_THEMES,
  PackColorTheme,
  buildSymbolSvgInner,
  findBestGlyphForApp,
  renderGlyphToPickedImage,
} from '../data/glyphLibrary';
import { PickedImage, ThemeAccent } from '../types';
import { triggerHaptic } from '../utils/haptics';

interface IconPackSheetProps {
  isOpen: boolean;
  themeAccent: ThemeAccent;
  targetAppName?: string;
  targetPackageName?: string;
  onClose: () => void;
  onPickImage: (image: PickedImage) => void;
  onFillPack?: (packId: GlyphPackId, theme: PackColorTheme) => Promise<void> | void;
  fillLabel?: string;
}

export function IconPackSheet({
  isOpen,
  themeAccent,
  targetAppName,
  targetPackageName,
  onClose,
  onPickImage,
  onFillPack,
  fillLabel,
}: IconPackSheetProps) {
  const { sheetTransition, durationScale } = useMotionSettings();
  const [activePackId, setActivePackId] = useState<GlyphPackId>('apps');
  const [packTheme, setPackTheme] = useState<PackColorTheme>(PACK_COLOR_THEMES[0]);
  const [isRendering, setIsRendering] = useState(false);

  const packSymbols = useMemo(
    () => GLYPH_SYMBOLS.filter((s) => s.pack === activePackId),
    [activePackId]
  );

  const matchedSymbol = useMemo(() => {
    if (!targetAppName) return null;
    return findBestGlyphForApp(
      { name: targetAppName, packageName: targetPackageName },
      GLYPH_SYMBOLS.filter((s) => s.pack === 'apps')
    );
  }, [targetAppName, targetPackageName]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const handleSelectSymbol = async (symbol: GlyphSymbol) => {
    if (isRendering) return;
    triggerHaptic('medium');
    setIsRendering(true);
    try {
      const rendered = await renderGlyphToPickedImage(symbol, packTheme);
      onPickImage(rendered);
      onClose();
    } finally {
      setIsRendering(false);
    }
  };

  const handleFillPack = async () => {
    if (!onFillPack || isRendering) return;
    triggerHaptic('success');
    setIsRendering(true);
    try {
      await onFillPack(activePackId, packTheme);
      onClose();
    } finally {
      setIsRendering(false);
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
            aria-labelledby="glyph-pack-title"
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={sheetTransition}
            className="relative z-10 flex max-h-[86dvh] w-full max-w-[480px] flex-col rounded-t-[32px] border-t border-white/[0.1] bg-[#151517] px-5 pt-3.5 pb-6 shadow-[0_-20px_60px_rgba(0,0,0,0.75)] sm:rounded-[32px] sm:border"
          >
            <div className="mx-auto mb-3.5 h-[4px] w-10 shrink-0 rounded-full bg-white/20 sm:hidden" />

            <div className="mb-3 flex items-center justify-between px-1">
              <div className="min-w-0 pr-2">
                <h2
                  id="glyph-pack-title"
                  className="text-[20px] font-bold tracking-[-0.02em] text-white"
                >
                  Icon packs
                </h2>
                <p className="truncate text-[13px] text-zinc-400">
                  {GLYPH_PACKS.find((p) => p.id === activePackId)?.description}
                </p>
              </div>

              <button
                type="button"
                aria-label="Close icon packs"
                onClick={() => {
                  triggerHaptic('light');
                  onClose();
                }}
                className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full bg-white/[0.08] text-zinc-300 transition-colors hover:bg-white/[0.14] hover:text-white"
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
                    className={`shrink-0 cursor-pointer rounded-full px-3.5 py-1.5 text-[13px] font-semibold whitespace-nowrap transition-colors ${
                      active ? '' : 'bg-white/[0.06] text-zinc-300 hover:bg-white/[0.1]'
                    }`}
                  >
                    {pack.name}
                  </button>
                );
              })}
            </div>

            {/* Color theme swatches */}
            <div className="no-scrollbar mb-3.5 flex shrink-0 items-center gap-2 overflow-x-auto px-0.5 py-1 sm:flex-wrap sm:overflow-visible">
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
                    className={`flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-2.5 py-1 text-[12px] font-semibold whitespace-nowrap transition-colors ${
                      selected
                        ? 'border-white bg-white/[0.12] text-white'
                        : 'border-white/[0.08] bg-[#1a1a1e] text-zinc-400'
                    }`}
                  >
                    <span
                      className="h-3.5 w-3.5 rounded-full border border-white/25"
                      style={{
                        background: t.bgEnd
                          ? `linear-gradient(135deg, ${t.bg}, ${t.bgEnd})`
                          : t.bg,
                      }}
                    />
                    <span>{t.name}</span>
                  </button>
                );
              })}
            </div>

            {/* Matched shortcut spotlight when picking for a specific app */}
            {matchedSymbol && activePackId === 'apps' && (
              <button
                type="button"
                disabled={isRendering}
                onClick={() => {
                  void handleSelectSymbol(matchedSymbol);
                }}
                style={{ borderColor: themeAccent.hex }}
                className="mb-3 flex shrink-0 cursor-pointer items-center justify-between gap-3 rounded-[18px] border bg-white/[0.04] px-3 py-2 text-left transition-colors hover:bg-white/[0.08] disabled:opacity-60"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <div
                    style={{
                      background: packTheme.bgEnd
                        ? `linear-gradient(135deg, ${packTheme.bg}, ${packTheme.bgEnd})`
                        : packTheme.bg,
                      color: packTheme.fg,
                    }}
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] border border-white/[0.12]"
                  >
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="none"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="h-6 w-6"
                      dangerouslySetInnerHTML={{
                        __html: buildSymbolSvgInner(
                          matchedSymbol,
                          packTheme.fg,
                          packTheme.secondary || 'rgba(255,255,255,0.24)',
                          packTheme.accent || '#fb7185'
                        ),
                      }}
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="truncate text-[13px] font-bold text-white">
                      {matchedSymbol.label}
                    </div>
                    <div className="truncate text-[11px] text-zinc-400">
                      Ready match for {targetAppName}
                    </div>
                  </div>
                </div>
                <span
                  style={{
                    backgroundColor: themeAccent.hex,
                    color: themeAccent.onAccentHex,
                  }}
                  className="shrink-0 rounded-full px-3 py-1 text-[11px] font-bold"
                >
                  Use
                </span>
              </button>
            )}

            {/* Icons Grid */}
            <div className="no-scrollbar grid flex-1 grid-cols-4 gap-3 overflow-y-auto py-1">
              {packSymbols.map((symbol) => {
                const secondary = packTheme.secondary || 'rgba(255,255,255,0.24)';
                const accent = packTheme.accent || '#fb7185';
                const inner = buildSymbolSvgInner(symbol, packTheme.fg, secondary, accent);
                const isCartoon = symbol.mode === 'cartoon';
                const isHighlighted = matchedSymbol?.id === symbol.id;
                return (
                  <button
                    key={symbol.id}
                    type="button"
                    disabled={isRendering}
                    onClick={() => {
                      void handleSelectSymbol(symbol);
                    }}
                    className="group flex cursor-pointer flex-col items-center gap-1.5 transition-transform duration-100 active:scale-90 disabled:opacity-60 focus-visible:outline-none"
                  >
                    <div
                      style={{
                        background: packTheme.bgEnd
                          ? `linear-gradient(135deg, ${packTheme.bg}, ${packTheme.bgEnd})`
                          : packTheme.bg,
                        color: packTheme.fg,
                        borderColor: isHighlighted ? themeAccent.hex : undefined,
                      }}
                      className={`flex h-[64px] w-[64px] items-center justify-center rounded-[18px] border transition-transform group-hover:scale-[1.03] ${
                        isHighlighted ? 'ring-2 ring-white/25' : 'border-white/[0.12]'
                      }`}
                    >
                      <svg
                        viewBox="0 0 24 24"
                        fill={symbol.mode === 'fill' ? 'currentColor' : 'none'}
                        stroke={symbol.mode === 'stroke' ? 'currentColor' : 'none'}
                        strokeWidth={1.85}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className={isCartoon ? 'h-9 w-9' : 'h-7 w-7'}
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

            {onFillPack && (
              <button
                type="button"
                disabled={isRendering}
                onClick={() => {
                  void handleFillPack();
                }}
                style={{
                  backgroundColor: themeAccent.hex,
                  color: themeAccent.onAccentHex,
                  boxShadow: themeAccent.glowShadow,
                }}
                className="mt-4 flex h-[50px] w-full shrink-0 cursor-pointer items-center justify-center gap-2 rounded-[18px] px-4 text-[14px] font-bold transition-transform duration-150 active:scale-[0.97] disabled:opacity-50"
              >
                <Sparkles className="h-4 w-4 shrink-0" strokeWidth={2.2} />
                <span className="truncate">
                  {isRendering
                    ? 'Applying pack…'
                    : fillLabel || `Fill empty with ${GLYPH_PACKS.find((p) => p.id === activePackId)?.name} pack`}
                </span>
              </button>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
