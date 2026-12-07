import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { ThemeAccent } from '../types';

export type GlyphingPhase = 'idle' | 'glyphing' | 'glyphed';

interface GlyphingOverlayProps {
  phase: GlyphingPhase;
  themeAccent: ThemeAccent;
  iconPreviewSrc?: string | null;
  targetLabel?: string;
  statusNote?: string | null;
}

const LOADING_PHRASES = ['Glyphing...', 'Doodling...'];
const FULL_RING_RADIUS = 72;
const FULL_RING_CIRCUMFERENCE = 2 * Math.PI * FULL_RING_RADIUS;

export function GlyphingOverlay({
  phase,
  themeAccent,
  iconPreviewSrc,
  targetLabel,
  statusNote,
}: GlyphingOverlayProps) {
  const [phraseIndex, setPhraseIndex] = useState(0);

  useEffect(() => {
    if (phase !== 'glyphing') return;
    setPhraseIndex((prev) => (prev + 1) % LOADING_PHRASES.length);
  }, [phase]);

  const loadingText = LOADING_PHRASES[phraseIndex];

  return (
    <AnimatePresence>
      {phase !== 'idle' && (
        <motion.div
          role="status"
          aria-live="polite"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2, ease: 'easeOut' }}
          className="fixed inset-0 z-[70] flex flex-col items-center justify-center bg-black/82 px-6 backdrop-blur-md"
        >
          <motion.div
            initial={{ scale: 0.88, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.92, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 400, damping: 28 }}
            className="flex flex-col items-center text-center"
          >
            {/* Pure full-circle loader & dynamic checkmark stage */}
            <div className="relative flex h-[176px] w-[176px] items-center justify-center rounded-full bg-[#121215]/95 shadow-[0_28px_80px_rgba(0,0,0,0.88)] ring-1 ring-white/[0.1]">
              {/* Soft circular accent ambient halo */}
              <motion.div
                aria-hidden="true"
                animate={
                  phase === 'glyphed'
                    ? { scale: [0.96, 1.24, 1.06], opacity: [0.42, 0.58, 0.28] }
                    : { scale: [0.95, 1.08, 0.95], opacity: [0.24, 0.44, 0.24] }
                }
                transition={{
                  duration: phase === 'glyphed' ? 0.65 : 1.8,
                  repeat: phase === 'glyphed' ? 0 : Infinity,
                  ease: 'easeInOut',
                }}
                style={{ backgroundColor: themeAccent.hex }}
                className="pointer-events-none absolute inset-1 rounded-full blur-2xl"
              />

              {phase === 'glyphing' ? (
                <>
                  {/* Full 360-degree progress circle swept smoothly over ~2 seconds */}
                  <svg
                    viewBox="0 0 176 176"
                    className="h-full w-full -rotate-90"
                  >
                    <circle
                      cx="88"
                      cy="88"
                      r={FULL_RING_RADIUS}
                      fill="none"
                      stroke="rgba(255,255,255,0.09)"
                      strokeWidth="8"
                    />
                    <motion.circle
                      cx="88"
                      cy="88"
                      r={FULL_RING_RADIUS}
                      fill="none"
                      stroke={themeAccent.hex}
                      strokeWidth="8"
                      strokeLinecap="round"
                      strokeDasharray={FULL_RING_CIRCUMFERENCE}
                      initial={{ strokeDashoffset: FULL_RING_CIRCUMFERENCE }}
                      animate={{ strokeDashoffset: 0 }}
                      transition={{
                        duration: 1.95,
                        ease: [0.4, 0.05, 0.2, 1],
                      }}
                    />
                  </svg>

                  {/* Rotating inner accent orbital ring */}
                  <motion.svg
                    viewBox="0 0 176 176"
                    className="pointer-events-none absolute inset-0 h-full w-full"
                    animate={{ rotate: 360 }}
                    transition={{
                      duration: 1.35,
                      repeat: Infinity,
                      ease: 'linear',
                    }}
                  >
                    <circle
                      cx="88"
                      cy="88"
                      r="56"
                      fill="none"
                      stroke={themeAccent.hex}
                      strokeOpacity="0.32"
                      strokeWidth="3"
                      strokeDasharray="90 262"
                      strokeLinecap="round"
                    />
                  </motion.svg>

                  {/* Circular icon preview center */}
                  <motion.div
                    animate={{ scale: [0.95, 1.04, 0.95] }}
                    transition={{ duration: 1.3, repeat: Infinity, ease: 'easeInOut' }}
                    className="absolute flex h-[74px] w-[74px] items-center justify-center overflow-hidden rounded-full border border-white/[0.16] bg-[#1a1a1f] shadow-lg"
                  >
                    {iconPreviewSrc ? (
                      <img
                        src={iconPreviewSrc}
                        alt=""
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div
                        style={{ backgroundColor: themeAccent.hex }}
                        className="h-5 w-5 rounded-full"
                      />
                    )}
                  </motion.div>
                </>
              ) : (
                /* Glyphed! 1s dynamic circular check celebration */
                <div className="relative flex h-full w-full items-center justify-center">
                  <motion.span
                    aria-hidden="true"
                    initial={{ scale: 0.78, opacity: 0.85 }}
                    animate={{ scale: 1.32, opacity: 0 }}
                    transition={{ duration: 0.8, ease: 'easeOut' }}
                    style={{ borderColor: themeAccent.hex }}
                    className="pointer-events-none absolute inset-2 rounded-full border-[3.5px]"
                  />

                  <motion.div
                    initial={{ scale: 0.64, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ type: 'spring', stiffness: 420, damping: 24 }}
                    style={{
                      backgroundColor: themeAccent.hex,
                      boxShadow: themeAccent.glowShadow,
                    }}
                    className="flex h-[142px] w-[142px] items-center justify-center rounded-full"
                  >
                    <svg
                      viewBox="0 0 56 56"
                      fill="none"
                      className="h-16 w-16"
                    >
                      <motion.path
                        d="M14 29L23.5 38.5L42 19"
                        stroke={themeAccent.onAccentHex}
                        strokeWidth="5.4"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        initial={{ pathLength: 0 }}
                        animate={{ pathLength: 1 }}
                        transition={{
                          duration: 0.42,
                          delay: 0.08,
                          ease: [0.22, 1, 0.36, 1],
                        }}
                      />
                    </svg>
                  </motion.div>
                </div>
              )}
            </div>

            {/* Dynamic Status Copy floating cleanly under the circle */}
            <div className="mt-6 min-h-[52px] max-w-[260px]">
              <AnimatePresence mode="wait">
                {phase === 'glyphing' ? (
                  <motion.div
                    key="label-glyphing"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.18 }}
                  >
                    <p className="text-[22px] font-extrabold tracking-[-0.02em] text-white">
                      {loadingText}
                    </p>
                    {(statusNote || targetLabel) && (
                      <p className="mt-1 truncate text-[13px] font-medium text-zinc-400">
                        {statusNote || `Crafting ${targetLabel}`}
                      </p>
                    )}
                  </motion.div>
                ) : (
                  <motion.div
                    key="label-glyphed"
                    initial={{ opacity: 0, y: 8, scale: 0.94 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ type: 'spring', stiffness: 420, damping: 26 }}
                  >
                    <p className="text-[23px] font-extrabold tracking-[-0.02em] text-white">
                      Glyphed!
                    </p>
                    <p className="mt-1 text-[13px] font-semibold text-zinc-400">
                      Glyphed successfully!
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
