import { Check, Sparkles, Wand2 } from 'lucide-react';
import { motion } from 'motion/react';
import { useState } from 'react';
import { useMotionSettings } from '../context/MotionSettingsContext';
import { CURATED_THEMES, THEME_VIBES } from '../data/themes';
import { GlyphTheme, ThemeAccent, ThemeVibe } from '../types';
import { triggerHaptic } from '../utils/haptics';
import { getElementAnimate, getElementInitial } from '../utils/transitions';
import { ScreenHeader } from './ScreenHeader';
import { ThemePhonePreview } from './ThemePhonePreview';

interface ThemesScreenProps {
  direction: number;
  themeAccent: ThemeAccent;
  activeThemeName?: string;
  onBack: () => void;
  onApplyTheme: (theme: GlyphTheme) => void;
  onRemixTheme: (theme: GlyphTheme) => void;
  onOpenCreate: () => void;
}

export function ThemesScreen({
  direction,
  themeAccent,
  activeThemeName,
  onBack,
  onApplyTheme,
  onRemixTheme,
  onOpenCreate,
}: ThemesScreenProps) {
  const { screenVariants, animationStyle, animationSpeed } = useMotionSettings();
  const [selectedVibe, setSelectedVibe] = useState<ThemeVibe | 'all'>('all');
  const [appliedId, setAppliedId] = useState<string | null>(null);

  const visibleThemes =
    selectedVibe === 'all'
      ? CURATED_THEMES
      : CURATED_THEMES.filter((t) => t.vibe === selectedVibe);

  const handleApply = (theme: GlyphTheme) => {
    triggerHaptic('success');
    onApplyTheme(theme);
    setAppliedId(theme.id);
    window.setTimeout(() => setAppliedId(null), 1800);
  };

  return (
    <motion.div
      custom={direction}
      variants={screenVariants}
      initial="enter"
      animate="center"
      exit="exit"
      className="relative z-10 mx-auto flex min-h-[100dvh] w-full max-w-[480px] md:max-w-[820px] flex-col px-5 pt-2 pb-10"
    >
      <ScreenHeader
        title="Themes"
        onBack={onBack}
        rightAction={
          <button
            type="button"
            onClick={() => {
              triggerHaptic('medium');
              onOpenCreate();
            }}
            style={{
              backgroundColor: themeAccent.hex,
              color: themeAccent.onAccentHex,
            }}
            className="flex h-11 cursor-pointer items-center gap-1.5 rounded-full px-4 text-[13px] font-bold whitespace-nowrap"
          >
            <Wand2 className="h-3.5 w-3.5 shrink-0" />
            <span>Create</span>
          </button>
        }
      />

      {/* Vibe Filters */}
      <div className="no-scrollbar mt-4 flex gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible">
        <button
          type="button"
          onClick={() => {
            triggerHaptic('light');
            setSelectedVibe('all');
          }}
          style={
            selectedVibe === 'all'
              ? { backgroundColor: themeAccent.hex, color: themeAccent.onAccentHex }
              : undefined
          }
          className={`h-9 shrink-0 cursor-pointer rounded-full px-4 text-[12px] font-bold whitespace-nowrap transition-colors ${
            selectedVibe === 'all'
              ? ''
              : 'border border-white/[0.08] bg-[#161618] text-zinc-300 hover:bg-[#1f1f24]'
          }`}
        >
          All setups
        </button>
        {THEME_VIBES.map((v) => {
          const active = selectedVibe === v.id;
          return (
            <button
              key={v.id}
              type="button"
              onClick={() => {
                triggerHaptic('light');
                setSelectedVibe(v.id);
              }}
              style={
                active
                  ? { backgroundColor: themeAccent.hex, color: themeAccent.onAccentHex }
                  : undefined
              }
              className={`h-9 shrink-0 cursor-pointer rounded-full px-4 text-[12px] font-bold whitespace-nowrap transition-colors ${
                active
                  ? ''
                  : 'border border-white/[0.08] bg-[#161618] text-zinc-300 hover:bg-[#1f1f24]'
              }`}
            >
              {v.label}
            </button>
          );
        })}
      </div>

      {/* Curated Themes Grid */}
      <motion.div
        initial={getElementInitial(animationStyle, 0)}
        animate={getElementAnimate(animationStyle, animationSpeed, 0)}
        className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-4"
      >
        {visibleThemes.map((theme) => {
          const isApplied = appliedId === theme.id || activeThemeName === theme.name;
          return (
            <div
              key={theme.id}
              className="flex flex-col justify-between rounded-[26px] border border-white/[0.09] bg-[#141416] p-4"
            >
              <div>
                <ThemePhonePreview theme={theme} compact />

                <div className="mt-3.5 px-1">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="truncate text-[17px] font-bold text-white">
                      {theme.name}
                    </h3>
                    <span className="shrink-0 text-[12px] font-medium capitalize text-zinc-400">
                      {theme.vibe}
                    </span>
                  </div>
                  <p className="mt-1 line-clamp-2 text-[13px] leading-relaxed text-zinc-400">
                    {theme.description}
                  </p>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('light');
                    onRemixTheme(theme);
                  }}
                  className="flex h-11 cursor-pointer items-center justify-center gap-1.5 rounded-[16px] border border-white/[0.1] bg-[#1c1c20] px-3 text-[13px] font-semibold whitespace-nowrap text-zinc-200 hover:bg-[#24242a]"
                >
                  <Wand2 className="h-3.5 w-3.5 shrink-0" />
                  <span>Remix</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleApply(theme)}
                  style={{
                    backgroundColor: themeAccent.hex,
                    color: themeAccent.onAccentHex,
                  }}
                  className="flex h-11 cursor-pointer items-center justify-center gap-1.5 rounded-[16px] px-3 text-[13px] font-bold whitespace-nowrap transition-transform active:scale-[0.97]"
                >
                  {isApplied ? (
                    <>
                      <Check className="h-4 w-4 shrink-0" strokeWidth={2.5} />
                      <span>Applied</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-3.5 w-3.5 shrink-0" />
                      <span>Apply</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          );
        })}
      </motion.div>
    </motion.div>
  );
}
