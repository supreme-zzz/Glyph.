import { ImagePlus } from 'lucide-react';
import { motion, useMotionValue, useSpring, useTransform } from 'motion/react';
import { PointerEvent, useRef } from 'react';
import { useMotionSettings } from '../context/MotionSettingsContext';
import { getContrastingTextHex } from '../data/themes';
import { IconShape, IconStyleConfig, InstalledApp } from '../types';
import { triggerHaptic } from '../utils/haptics';
import { getCssFilterString } from '../utils/iconExport';
import { AppGlyph } from './AppGlyph';

interface FloatingIconPreviewProps {
  imageSrc: string | null;
  imageVersion: number;
  styleConfig: IconStyleConfig;
  selectedApp: InstalledApp;
  onPickImage: () => void;
}

const SHAPE_RADIUS: Record<IconShape, string> = {
  squircle: '36px',
  circle: '9999px',
  square: '14px',
};

export function FloatingIconPreview({
  imageSrc,
  imageVersion,
  styleConfig,
  selectedApp,
  onPickImage,
}: FloatingIconPreviewProps) {
  const { animationStyle, durationScale } = useMotionSettings();
  const containerRef = useRef<HTMLButtonElement>(null);

  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);

  const springConfig = { stiffness: 300, damping: 24, mass: 0.6 };
  const rotateY = useSpring(useTransform(rawX, [-0.5, 0.5], [-15, 15]), springConfig);
  const rotateX = useSpring(useTransform(rawY, [-0.5, 0.5], [15, -15]), springConfig);

  const handlePointerMove = (e: PointerEvent<HTMLButtonElement>) => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    rawX.set(Math.max(-0.5, Math.min(0.5, nx)));
    rawY.set(Math.max(-0.5, Math.min(0.5, ny)));
  };

  const resetTilt = () => {
    rawX.set(0);
    rawY.set(0);
  };

  const { shape, filter, padding, plateColor, rimBorder } = styleConfig;
  const paddingPx = Math.round((padding / 100) * 150);
  const innerRadius =
    shape === 'circle'
      ? '9999px'
      : paddingPx > 0
      ? `${Math.max(8, 28 - paddingPx * 0.4)}px`
      : '0px';

  return (
    <div className="flex flex-col items-center">
      <div
        className={animationStyle === 'minimal' ? '' : 'animate-icon-float'}
        style={{
          perspective: 800,
          animationDuration:
            animationStyle === 'minimal'
              ? undefined
              : `${(4.2 * durationScale).toFixed(2)}s`,
        }}
      >
        <motion.div
          key={`${imageVersion}-${shape}`}
          initial={{ scale: 0.93 }}
          animate={{ scale: 1 }}
          transition={{ type: 'spring', stiffness: 440, damping: 22 }}
        >
          <motion.button
            ref={containerRef}
            type="button"
            aria-label="Tap to change icon image"
            onClick={() => {
              triggerHaptic('medium');
              onPickImage();
            }}
            onPointerMove={handlePointerMove}
            onPointerLeave={resetTilt}
            onPointerUp={resetTilt}
            onPointerCancel={resetTilt}
            whileTap={{ scale: 0.94 }}
            style={{
              rotateX,
              rotateY,
              transformStyle: 'preserve-3d',
              borderRadius: SHAPE_RADIUS[shape],
              backgroundColor: plateColor,
              padding: `${paddingPx}px`,
              willChange: 'transform',
            }}
            className={`group relative flex h-[150px] w-[150px] cursor-pointer items-center justify-center overflow-hidden shadow-[0_24px_48px_rgba(0,0,0,0.65)] transition-[border-radius,padding,background-color] duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 ${
              rimBorder
                ? getContrastingTextHex(plateColor) === '#0b0b0c'
                  ? 'border-[2px] border-black/25'
                  : 'border-[2px] border-white/45'
                : 'border border-white/[0.14]'
            }`}
          >
            {imageSrc ? (
              <div
                style={{ borderRadius: innerRadius }}
                className="h-full w-full overflow-hidden"
              >
                <img
                  src={imageSrc}
                  alt="Custom icon preview"
                  referrerPolicy="no-referrer"
                  style={{ filter: getCssFilterString(filter) }}
                  className="pointer-events-none h-full w-full select-none object-cover"
                />
              </div>
            ) : (
              <div className="pointer-events-none flex select-none flex-col items-center justify-center gap-2.5 text-zinc-200">
                <div className="flex h-14 w-14 items-center justify-center overflow-hidden rounded-2xl bg-white/[0.08] text-white">
                  {selectedApp.iconDataUrl ? (
                    <img
                      src={selectedApp.iconDataUrl}
                      alt={selectedApp.name}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <AppGlyph iconName={selectedApp.iconName} className="h-7 w-7" strokeWidth={1.8} />
                  )}
                </div>
                <span className="flex items-center gap-1.5 text-[12px] font-semibold tracking-[-0.01em] text-zinc-400">
                  <ImagePlus className="h-3.5 w-3.5" />
                  <span>Tap to pick</span>
                </span>
              </div>
            )}

            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 shadow-[inset_0_1px_1px_rgba(255,255,255,0.2)]"
              style={{ borderRadius: SHAPE_RADIUS[shape] }}
            />
          </motion.button>
        </motion.div>
      </div>
    </div>
  );
}
