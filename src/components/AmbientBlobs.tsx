import { useMotionSettings } from '../context/MotionSettingsContext';
import { WallpaperPreset } from '../data/wallpapers';
import { AnimationStyleId, ThemeAccent } from '../types';

interface AmbientBlobsProps {
  themeAccent: ThemeAccent;
  activeWallpaper: WallpaperPreset;
}

const STYLE_CLASS_MAP: Record<
  AnimationStyleId,
  { blobA: string; blobB: string; ring: string; baseA: number; baseB: number; baseRing: number }
> = {
  slide: {
    blobA: 'animate-blob-slow',
    blobB: 'animate-blob-reverse',
    ring: 'animate-blob-slow',
    baseA: 7.5,
    baseB: 8.5,
    baseRing: 7.5,
  },
  bounce: {
    blobA: 'animate-blob-bounce-a',
    blobB: 'animate-blob-bounce-b',
    ring: 'animate-blob-bounce-a',
    baseA: 4.4,
    baseB: 5.0,
    baseRing: 4.4,
  },
  zoom: {
    blobA: 'animate-blob-zoom-a',
    blobB: 'animate-blob-zoom-b',
    ring: 'animate-blob-zoom-a',
    baseA: 5.2,
    baseB: 5.8,
    baseRing: 5.0,
  },
  orbit: {
    blobA: 'animate-blob-orbit',
    blobB: 'animate-blob-orbit',
    ring: 'animate-ring-orbit',
    baseA: 6.4,
    baseB: 7.4,
    baseRing: 5.6,
  },
  minimal: {
    blobA: '',
    blobB: '',
    ring: '',
    baseA: 0,
    baseB: 0,
    baseRing: 0,
  },
};

interface AmbientParticle {
  id: string;
  left: string;
  top: string;
  sizePx: number;
  opacity: number;
  variant: 'a' | 'b';
  duration: number;
  delay: number;
}

const AMBIENT_PARTICLES: AmbientParticle[] = [
  { id: 'p1', left: '14%', top: '20%', sizePx: 2.5, opacity: 0.38, variant: 'a', duration: 9.6, delay: 0 },
  { id: 'p2', left: '30%', top: '72%', sizePx: 2, opacity: 0.28, variant: 'b', duration: 11.4, delay: 1.4 },
  { id: 'p3', left: '46%', top: '16%', sizePx: 2.5, opacity: 0.34, variant: 'a', duration: 10.6, delay: 2.3 },
  { id: 'p4', left: '72%', top: '32%', sizePx: 2, opacity: 0.32, variant: 'b', duration: 12.0, delay: 0.8 },
  { id: 'p5', left: '84%', top: '64%', sizePx: 2.5, opacity: 0.34, variant: 'a', duration: 10.0, delay: 2.1 },
  { id: 'p6', left: '20%', top: '48%', sizePx: 2, opacity: 0.26, variant: 'b', duration: 11.8, delay: 3.6 },
];

export function AmbientBlobs({ themeAccent, activeWallpaper }: AmbientBlobsProps) {
  const { animationStyle, durationScale } = useMotionSettings();
  const isBlackhole = activeWallpaper.id === 'blackhole';
  const isMonolith = activeWallpaper.id === 'monolith-glass';
  const isMonoWallpaper =
    isBlackhole ||
    isMonolith ||
    activeWallpaper.id === 'pure-void' ||
    activeWallpaper.id === 'obsidian-mist' ||
    activeWallpaper.id === 'contour-arcs';
  const isPureMono = themeAccent.id === 'mono' || isMonoWallpaper;
  const isMinimal = animationStyle === 'minimal';
  const motionCfg = STYLE_CLASS_MAP[animationStyle] || STYLE_CLASS_MAP.slide;

  const blobPrimary = isPureMono ? 'rgba(255, 255, 255, 0.08)' : themeAccent.blobPrimary;
  const blobSecondary = isPureMono ? 'rgba(212, 212, 216, 0.045)' : themeAccent.blobSecondary;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 overflow-hidden bg-[#000000]"
      style={{
        background: activeWallpaper.previewCss,
        contain: 'strict',
        transform: 'translate3d(0, 0, 0)',
      }}
    >
      {/* Subtle monochrome depth vignette */}
      <div
        className="absolute inset-0"
        style={{
          background: isMonolith
            ? 'radial-gradient(circle at 50% 42%, rgba(0,0,0,0.08) 0%, rgba(0,0,0,0.58) 100%)'
            : 'radial-gradient(circle at 50% 45%, transparent 45%, rgba(0,0,0,0.42) 100%)',
        }}
      />

      <div className="absolute inset-0">
        {/* Soft grayscale diagonal light rays */}
        <div
          className={
            isMinimal
              ? 'absolute -top-[28%] right-[-10%] h-[115vh] w-[46vw] max-w-[360px] -rotate-[25deg] opacity-38'
              : 'animate-ray-drift absolute -top-[28%] right-[-10%] h-[115vh] w-[46vw] max-w-[360px]'
          }
          style={{
            animationDuration: isMinimal ? undefined : `${(14 * durationScale).toFixed(2)}s`,
            background: isPureMono
              ? 'linear-gradient(180deg, rgba(255,255,255,0.10) 0%, rgba(255,255,255,0.03) 48%, transparent 82%)'
              : 'linear-gradient(180deg, rgba(255,255,255,0.06) 0%, rgba(255,255,255,0.018) 48%, transparent 82%)',
          }}
        />
        <div
          className={
            isMinimal
              ? 'absolute -top-[34%] left-[12%] h-[105vh] w-[26vw] max-w-[220px] -rotate-[25deg] opacity-24'
              : 'animate-ray-drift absolute -top-[34%] left-[12%] h-[105vh] w-[26vw] max-w-[220px]'
          }
          style={{
            animationDuration: isMinimal ? undefined : `${(18 * durationScale).toFixed(2)}s`,
            animationDelay: isMinimal ? undefined : '-6s',
            background: isPureMono
              ? 'linear-gradient(180deg, rgba(255,255,255,0.065) 0%, rgba(255,255,255,0.015) 52%, transparent 84%)'
              : 'linear-gradient(180deg, rgba(255,255,255,0.038) 0%, rgba(255,255,255,0.01) 52%, transparent 84%)',
          }}
        />

        {/* Subtle expanding concentric grayscale ripple rings (2 lightweight GPU rings) */}
        {!isMinimal && (
          <div className="absolute inset-0 flex items-center justify-center">
            {[0, 1].map((ringIdx) => (
              <div
                key={ringIdx}
                className="animate-ripple-pulse absolute h-[320px] w-[320px] rounded-full border border-white/[0.1]"
                style={{
                  animationDuration: `${(8.4 * durationScale).toFixed(2)}s`,
                  animationDelay: `${(ringIdx * 4.2 * durationScale).toFixed(2)}s`,
                }}
              />
            ))}
          </div>
        )}

        {/* Dynamic Blackhole live event horizon + photon ring */}
        {isBlackhole && (
          <div className="absolute inset-0 flex items-center justify-center">
            <div
              className={`${motionCfg.ring} relative flex h-[280px] w-[280px] items-center justify-center rounded-full`}
              style={{
                animationDuration:
                  motionCfg.baseRing > 0
                    ? `${(motionCfg.baseRing * durationScale).toFixed(2)}s`
                    : undefined,
                boxShadow: `0 0 72px 16px ${blobPrimary}, 0 0 28px 3px rgba(255,255,255,0.22)`,
                background:
                  animationStyle === 'orbit'
                    ? 'conic-gradient(from 0deg, rgba(255,255,255,0.42), rgba(255,255,255,0.04) 40%, rgba(255,255,255,0.32) 70%, rgba(255,255,255,0.06) 100%)'
                    : 'radial-gradient(circle, #000000 62%, rgba(255,255,255,0.32) 66%, rgba(255,255,255,0.07) 76%, rgba(0,0,0,0) 100%)',
              }}
            >
              <div className="h-[186px] w-[186px] rounded-full bg-black shadow-[0_0_22px_rgba(255,255,255,0.26)]" />
            </div>
          </div>
        )}

        {/* Primary animated light blob */}
        <div
          className={`${motionCfg.blobA} absolute -top-36 -left-32 h-[500px] w-[500px] rounded-full`}
          style={{
            animationDuration:
              motionCfg.baseA > 0 ? `${(motionCfg.baseA * durationScale).toFixed(2)}s` : undefined,
            background: `radial-gradient(circle, ${blobPrimary} 0%, ${blobSecondary} 34%, rgba(0,0,0,0) 70%)`,
          }}
        />

        {/* Secondary animated light blob */}
        <div
          className={`${motionCfg.blobB} absolute top-[28%] -right-36 h-[520px] w-[520px] rounded-full`}
          style={{
            animationDuration:
              motionCfg.baseB > 0 ? `${(motionCfg.baseB * durationScale).toFixed(2)}s` : undefined,
            animationDirection: animationStyle === 'orbit' ? 'reverse' : undefined,
            background: `radial-gradient(circle, ${blobPrimary} 0%, ${blobSecondary} 34%, rgba(0,0,0,0) 70%)`,
          }}
        />

        {/* Slow floating monochrome micro-particles */}
        {AMBIENT_PARTICLES.map((p) => (
          <span
            key={p.id}
            className={
              isMinimal
                ? 'absolute rounded-full bg-white'
                : `${p.variant === 'a' ? 'animate-particle-a' : 'animate-particle-b'} absolute rounded-full bg-white`
            }
            style={{
              left: p.left,
              top: p.top,
              width: `${p.sizePx}px`,
              height: `${p.sizePx}px`,
              opacity: isMinimal ? p.opacity * 0.55 : p.opacity,
              animationDuration: isMinimal
                ? undefined
                : `${(p.duration * durationScale).toFixed(2)}s`,
              animationDelay: isMinimal ? undefined : `${p.delay}s`,
            }}
          />
        ))}
      </div>
    </div>
  );
}
