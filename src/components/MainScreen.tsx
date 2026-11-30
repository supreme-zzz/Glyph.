import {
  ChevronRight,
  ImagePlus,
  LayoutGrid,
  Rocket,
  Settings,
  Sparkles,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useMotionSettings } from '../context/MotionSettingsContext';
import { ThemeAccent } from '../types';
import { triggerHaptic } from '../utils/haptics';
import { getElementAnimate, getElementInitial } from '../utils/transitions';
import { PWAInstallButton } from './PWAInstallButton';

interface MainScreenProps {
  direction: number;
  themeAccent: ThemeAccent;
  savedIconsCount?: number;
  savedWidgetsCount?: number;
  savedThemesCount?: number;
  onOpenReplace: () => void;
  onOpenSettings: () => void;
  onOpenOthers: () => void;
  onOpenLaunch: () => void;
}

export function MainScreen({
  direction,
  themeAccent,
  savedIconsCount = 0,
  savedWidgetsCount = 0,
  savedThemesCount = 0,
  onOpenReplace,
  onOpenSettings,
  onOpenOthers,
  onOpenLaunch,
}: MainScreenProps) {
  const {
    screenVariants,
    durationScale,
    animationStyle,
    animationSpeed,
    replayCount,
  } = useMotionSettings();

  const tapTransition = {
    type: 'spring' as const,
    stiffness: Math.round(460 / durationScale),
    damping: animationStyle === 'bounce' ? 16 : 28,
  };

  const hasSavedItems =
    savedIconsCount > 0 || savedWidgetsCount > 0 || savedThemesCount > 0;

  return (
    <motion.main
      custom={direction}
      variants={screenVariants}
      initial="enter"
      animate="center"
      exit="exit"
      className="relative z-10 flex min-h-[100dvh] w-full flex-col items-center justify-center px-5 py-12"
    >
      <div className="fixed top-4 right-4 z-20">
        <PWAInstallButton
          accentHex={themeAccent.hex}
          onAccentHex={themeAccent.onAccentHex}
        />
      </div>

      <div
        key={replayCount}
        className="flex w-full max-w-[400px] md:max-w-[460px] flex-col items-center text-center"
      >
        {/* Brand visual anchor: floating Pure Void emblem with soft outline & ripple halo */}
        <motion.div
          initial={getElementInitial(animationStyle, 0)}
          animate={getElementAnimate(animationStyle, animationSpeed, 0)}
          className={
            animationStyle === 'minimal' ? 'relative mb-5' : 'animate-icon-float relative mb-5'
          }
          style={{
            animationDuration:
              animationStyle === 'minimal'
                ? undefined
                : `${(3.8 * durationScale).toFixed(2)}s`,
          }}
        >
          {animationStyle !== 'minimal' && (
            <span
              aria-hidden="true"
              className="animate-ripple-pulse pointer-events-none absolute -inset-4 rounded-[34px] border border-white/[0.13]"
              style={{ animationDuration: `${(6.4 * durationScale).toFixed(2)}s` }}
            />
          )}
          <div className="relative flex items-center gap-2.5 overflow-hidden rounded-[26px] border border-white/[0.2] bg-[#101013]/90 p-2.5 shadow-[0_22px_50px_rgba(0,0,0,0.75),inset_0_1px_0_rgba(255,255,255,0.18)]">
            {animationStyle !== 'minimal' && (
              <span
                aria-hidden="true"
                className="animate-button-shine pointer-events-none absolute inset-y-0 left-0 w-20"
                style={{
                  animationDuration: `${(4.2 * durationScale).toFixed(2)}s`,
                  background:
                    'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.16) 50%, transparent 100%)',
                }}
              />
            )}
            <div
              style={{
                backgroundColor: themeAccent.hex,
                color: themeAccent.onAccentHex,
                boxShadow: themeAccent.glowShadow,
              }}
              className="flex h-11 w-11 items-center justify-center rounded-[15px] border border-white/25 transition-colors duration-300"
            >
              <Sparkles className="h-5 w-5" strokeWidth={2.2} />
            </div>
            <div className="flex h-11 items-center gap-2.5 rounded-[15px] border border-white/[0.14] bg-white/[0.06] px-3.5 text-left">
              <div className="h-2.5 w-2.5 rounded-full border border-white/60 bg-white/85" />
              <div className="space-y-1.5">
                <div className="h-1.5 w-10 rounded-full bg-white/80" />
                <div className="h-1.5 w-6 rounded-full bg-white/30" />
              </div>
            </div>
          </div>
        </motion.div>

        <motion.h1
          initial={getElementInitial(animationStyle, 1)}
          animate={getElementAnimate(animationStyle, animationSpeed, 1)}
          className="text-[44px] font-extrabold tracking-[-0.035em] text-white leading-[1.05] text-balance"
        >
          Glyph
        </motion.h1>

        <motion.p
          initial={getElementInitial(animationStyle, 2)}
          animate={getElementAnimate(animationStyle, animationSpeed, 2)}
          className="mt-2 text-[15px] font-medium tracking-[-0.005em] text-zinc-400"
        >
          Custom icons, widgets & themes
        </motion.p>

        {/* Clean 3-Button Main Menu: Replace · Settings · Others */}
        <div className="mt-8 flex w-full flex-col gap-3">
          <motion.button
            type="button"
            initial={getElementInitial(animationStyle, 3)}
            animate={getElementAnimate(animationStyle, animationSpeed, 3)}
            whileTap={{ scale: animationStyle === 'bounce' ? 0.92 : 0.97 }}
            transition={tapTransition}
            onClick={() => {
              triggerHaptic('medium');
              onOpenReplace();
            }}
            style={{
              backgroundColor: themeAccent.hex,
              color: themeAccent.onAccentHex,
              boxShadow: `${themeAccent.glowShadow}, inset 0 1px 0 rgba(255,255,255,0.28)`,
            }}
            className="relative flex min-h-[76px] w-full cursor-pointer items-center justify-between overflow-hidden rounded-[24px] px-5 py-4 text-left transition-opacity duration-150 hover:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
          >
            {animationStyle !== 'minimal' && (
              <span
                aria-hidden="true"
                className="animate-button-shine pointer-events-none absolute inset-y-0 left-0 w-28"
                style={{
                  animationDuration: `${(3.4 * durationScale).toFixed(2)}s`,
                  background:
                    themeAccent.onAccentHex === '#0b0b0c'
                      ? 'linear-gradient(90deg, transparent 0%, rgba(0,0,0,0.08) 40%, rgba(255,255,255,0.7) 56%, transparent 100%)'
                      : 'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.32) 50%, transparent 100%)',
                }}
              />
            )}
            <div className="relative z-10 flex min-w-0 flex-1 items-center gap-3.5">
              <div
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[15px]"
                style={{
                  backgroundColor:
                    themeAccent.onAccentHex === '#0b0b0c'
                      ? 'rgba(11,11,12,0.1)'
                      : 'rgba(255,255,255,0.16)',
                }}
              >
                <ImagePlus className="h-5 w-5" strokeWidth={2.2} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="truncate text-[17px] font-bold tracking-[-0.015em]">
                  Replace
                </div>
                <div className="truncate text-[12px] font-semibold opacity-75">
                  App icons & batch packs
                </div>
              </div>
            </div>
            <ChevronRight className="h-5 w-5 shrink-0 opacity-75" strokeWidth={2.3} />
          </motion.button>

          <div className="grid grid-cols-2 gap-3">
            <motion.button
              type="button"
              initial={getElementInitial(animationStyle, 4)}
              animate={getElementAnimate(animationStyle, animationSpeed, 4)}
              whileTap={{ scale: animationStyle === 'bounce' ? 0.92 : 0.97 }}
              transition={tapTransition}
              onClick={() => {
                triggerHaptic('light');
                onOpenSettings();
              }}
              className="relative flex min-h-[96px] min-w-0 w-full cursor-pointer flex-col justify-between overflow-hidden rounded-[24px] border border-white/[0.16] bg-[#111114]/92 p-4 text-left text-white shadow-[0_14px_34px_rgba(0,0,0,0.48),inset_0_1px_0_rgba(255,255,255,0.14)] transition-colors hover:border-white/[0.26] hover:bg-[#16161a]/95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
            >
              {animationStyle !== 'minimal' && (
                <span
                  aria-hidden="true"
                  className="animate-button-shine pointer-events-none absolute inset-y-0 left-0 w-20"
                  style={{
                    animationDuration: `${(4.0 * durationScale).toFixed(2)}s`,
                    animationDelay: '0.6s',
                    background:
                      'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.12) 50%, transparent 100%)',
                  }}
                />
              )}
              <div className="relative z-10 flex w-full items-center justify-between">
                <Settings className="h-5 w-5 shrink-0 text-zinc-200" strokeWidth={2.1} />
                <ChevronRight className="h-4 w-4 shrink-0 text-zinc-500" strokeWidth={2.1} />
              </div>
              <div className="w-full min-w-0">
                <div className="truncate text-[16px] font-bold tracking-[-0.01em]">
                  Settings
                </div>
                <div className="truncate text-[11px] font-medium text-zinc-400">
                  Motion & look
                </div>
              </div>
            </motion.button>

            <motion.button
              type="button"
              initial={getElementInitial(animationStyle, 5)}
              animate={getElementAnimate(animationStyle, animationSpeed, 5)}
              whileTap={{ scale: animationStyle === 'bounce' ? 0.92 : 0.97 }}
              transition={tapTransition}
              onClick={() => {
                triggerHaptic('light');
                onOpenOthers();
              }}
              className="relative flex min-h-[96px] min-w-0 w-full cursor-pointer flex-col justify-between overflow-hidden rounded-[24px] border border-white/[0.16] bg-[#111114]/92 p-4 text-left text-white shadow-[0_14px_34px_rgba(0,0,0,0.48),inset_0_1px_0_rgba(255,255,255,0.14)] transition-colors hover:border-white/[0.26] hover:bg-[#16161a]/95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
            >
              {animationStyle !== 'minimal' && (
                <span
                  aria-hidden="true"
                  className="animate-button-shine pointer-events-none absolute inset-y-0 left-0 w-20"
                  style={{
                    animationDuration: `${(4.0 * durationScale).toFixed(2)}s`,
                    animationDelay: '1.1s',
                    background:
                      'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.12) 50%, transparent 100%)',
                  }}
                />
              )}
              <div className="relative z-10 flex w-full items-center justify-between">
                <LayoutGrid className="h-5 w-5 shrink-0 text-zinc-200" strokeWidth={2.1} />
                <ChevronRight className="h-4 w-4 shrink-0 text-zinc-500" strokeWidth={2.1} />
              </div>
              <div className="w-full min-w-0">
                <div className="truncate text-[16px] font-bold tracking-[-0.01em]">
                  Others
                </div>
                <div className="truncate text-[11px] font-medium text-zinc-400">
                  Themes · Widgets · More
                </div>
              </div>
            </motion.button>
          </div>

          <motion.button
            type="button"
            initial={getElementInitial(animationStyle, 6)}
            animate={getElementAnimate(animationStyle, animationSpeed, 6)}
            whileTap={{ scale: animationStyle === 'bounce' ? 0.92 : 0.97 }}
            transition={tapTransition}
            onClick={() => {
              triggerHaptic('light');
              onOpenLaunch();
            }}
            className="relative flex min-h-[64px] min-w-0 w-full cursor-pointer items-center justify-between overflow-hidden rounded-[22px] border border-white/[0.16] bg-[#111114]/92 px-5 py-3.5 text-left text-white shadow-[0_14px_34px_rgba(0,0,0,0.48),inset_0_1px_0_rgba(255,255,255,0.14)] transition-colors hover:border-white/[0.26] hover:bg-[#16161a]/95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
          >
            {animationStyle !== 'minimal' && (
              <span
                aria-hidden="true"
                className="animate-button-shine pointer-events-none absolute inset-y-0 left-0 w-24"
                style={{
                  animationDuration: `${(4.2 * durationScale).toFixed(2)}s`,
                  animationDelay: '1.6s',
                  background:
                    'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.11) 50%, transparent 100%)',
                }}
              />
            )}
            <div className="relative z-10 flex min-w-0 flex-1 items-center gap-3.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[13px] border border-white/[0.12] bg-white/[0.06]">
                <Rocket className="h-4.5 w-4.5 text-zinc-200" strokeWidth={2.1} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="truncate text-[16px] font-bold tracking-[-0.01em]">
                  Launch
                </div>
                <div className="truncate text-[11px] font-medium text-zinc-400">
                  Launcher hub
                </div>
              </div>
            </div>
            <ChevronRight className="h-4 w-4 shrink-0 text-zinc-500" strokeWidth={2.1} />
          </motion.button>
        </div>

        {hasSavedItems && (
          <motion.p
            initial={getElementInitial(animationStyle, 6)}
            animate={getElementAnimate(animationStyle, animationSpeed, 6)}
            className="mt-7 text-[12px] font-medium text-zinc-500 tabular-nums"
          >
            {savedIconsCount} {savedIconsCount === 1 ? 'icon' : 'icons'}
            <span aria-hidden="true"> · </span>
            {savedWidgetsCount} {savedWidgetsCount === 1 ? 'widget' : 'widgets'}
            <span aria-hidden="true"> · </span>
            {savedThemesCount} {savedThemesCount === 1 ? 'theme' : 'themes'} saved
          </motion.p>
        )}
      </div>
    </motion.main>
  );
}
