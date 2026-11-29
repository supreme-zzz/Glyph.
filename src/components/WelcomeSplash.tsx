import { Sparkles } from 'lucide-react';
import { motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { ThemeAccent } from '../types';

interface WelcomeSplashProps {
  themeAccent: ThemeAccent;
  hideWatermark?: boolean;
  onFinish: () => void;
}

const SPLASH_SUBTITLES = [
  'made by supreme-zzz',
  'Glyph Studio',
  'Glyphed',
] as const;

export function WelcomeSplash({
  themeAccent,
  hideWatermark = false,
  onFinish,
}: WelcomeSplashProps) {
  const [subtitle] = useState<string>(
    () => SPLASH_SUBTITLES[Math.floor(Math.random() * SPLASH_SUBTITLES.length)]
  );

  useEffect(() => {
    const timer = window.setTimeout(onFinish, 3500);
    return () => window.clearTimeout(timer);
  }, [onFinish]);

  return (
    <motion.div
      role="status"
      aria-label="Loading Glyph"
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.02 }}
      transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
      onClick={onFinish}
      className="fixed inset-0 z-50 flex cursor-pointer flex-col items-center justify-center overflow-hidden bg-black px-6 text-center select-none"
    >
      {/* Lightweight radial vignette & expanding Pure Void pulse */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 46%, rgba(255,255,255,0.08) 0%, rgba(255,255,255,0.015) 36%, rgba(0,0,0,0) 70%)',
        }}
      />

      <motion.div
        aria-hidden="true"
        initial={{ scale: 0.65, opacity: 0.45 }}
        animate={{ scale: 1.75, opacity: 0 }}
        transition={{ duration: 1.6, ease: [0.16, 1, 0.3, 1] }}
        className="pointer-events-none absolute h-44 w-44 rounded-full border border-white/25"
      />

      {/* Center Emblem */}
      <motion.div
        initial={{ opacity: 0, scale: 0.8, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
        className="relative mb-6 flex items-center gap-2.5 rounded-[26px] border border-white/[0.2] bg-[#111114] p-2.5 shadow-[0_20px_50px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(255,255,255,0.18)]"
      >
        <div
          style={{
            backgroundColor: themeAccent.hex,
            color: themeAccent.onAccentHex,
            boxShadow: themeAccent.glowShadow,
          }}
          className="flex h-12 w-12 items-center justify-center rounded-[15px] border border-white/25"
        >
          <Sparkles className="h-5 w-5" strokeWidth={2.2} />
        </div>
        <div className="flex h-12 items-center gap-2.5 rounded-[15px] border border-white/[0.14] bg-white/[0.06] px-4 text-left">
          <div className="h-2.5 w-2.5 rounded-full bg-white/90" />
          <div className="space-y-1.5">
            <div className="h-1.5 w-11 rounded-full bg-white/85" />
            <div className="h-1.5 w-7 rounded-full bg-white/30" />
          </div>
        </div>
      </motion.div>

      {/* Title */}
      <motion.h1
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.16, ease: [0.16, 1, 0.3, 1] }}
        className="text-[28px] font-extrabold tracking-[-0.03em] text-white"
      >
        Welcome to Glyph
      </motion.h1>

      {!hideWatermark && (
        <motion.p
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.28, ease: [0.16, 1, 0.3, 1] }}
          className="mt-1.5 text-[13px] font-medium tracking-[0.01em] text-zinc-400"
        >
          {subtitle}
        </motion.p>
      )}

      {/* GPU-only progress sweep bar (~3.3s) */}
      <div className="mt-7 h-[3px] w-44 overflow-hidden rounded-full bg-white/[0.1]">
        <motion.div
          initial={{ scaleX: 0 }}
          animate={{ scaleX: 1 }}
          transition={{ duration: 3.25, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
          className="h-full w-full origin-left rounded-full"
          style={{ backgroundColor: themeAccent.hex }}
        />
      </div>
    </motion.div>
  );
}
