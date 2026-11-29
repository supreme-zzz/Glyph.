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
    baseA: 8.5,
    baseB: 9.5,
    baseRing: 8.5,
  },
  bounce: {
    blobA: 'animate-blob-bounce-a',
    blobB: 'animate-blob-bounce-b',
    ring: 'animate-blob-bounce-a',
    baseA: 4.8,
    baseB: 5.4,
    baseRing: 4.8,
  },
  zoom: {
    blobA: 'animate-blob-zoom-a',
    blobB: 'animate-blob-zoom-b',
    ring: 'animate-blob-zoom-a',
    baseA: 5.6,
    baseB: 6.2,
    baseRing: 5.4,
  },
  orbit: {
    blobA: 'animate-blob-orbit',
    blobB: 'animate-blob-orbit',
    ring: 'animate-ring-orbit',
    baseA: 7.0,
    baseB: 8.0,
    baseRing: 6.2,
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
  { id: 'p1', left: '16%', top: '22%', sizePx: 2.5, opacity: 0.36, variant: 'a', duration: 10.2, delay: 0 },
  { id: 'p2', left: '34%', top: '72%', sizePx: 2, opacity: 0.28, variant: 'b', duration: 11.8, delay: 1.4 },
  { id: 'p3', left: '72%', top: '26%', sizePx: 2.5, opacity: 0.32, variant: 'a', duration: 10.8, delay: 2.0 },
  { id: 'p4', left: '80%', top: '66%', sizePx: 2, opacity: 0.28, variant: 'b', duration: 12.2, delay: 0.8 },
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
  const blobSecondary = isPureMono ? 'rgba(212, 212, 216, 0.04)' : themeAccent.blobSecondary;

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
            ? 'radial-gradient(circle at 50% 42%, rgba(0,0,0,0.06) 0%, rgba(0,0,0,0.58) 100%)'
            : 'radial-gradient(circle at 50% 45%, transparent 45%, rgba(0,0,0,0.44) 100%)',
        }}
      />

      <div className="absolute inset-0">
        {/* Lightweight transform-only diagonal light ray */}
        <div
          className={
            isMinimal
              ? 'absolute -top-[28%] right-[-8%] h-[110vh] w-[42vw] max-w-[320px] -rotate-[25deg] opacity-38'
              : 'animate-ray-drift absolute -top-[28%] right-[-8%] h-[110vh] w-[42vw] max-w-[320px]'
          }
          style={{
            animationDuration: isMinimal ? undefined : `${(15 * durationScale).toFixed(2)}s`,
            background: isPureMono
              ? 'linear-gradient(180deg, rgba(255,255,255,0.095) 0%, rgba(255,255,255,0.025) 48%, transparent 82%)'
              : 'linear-gradient(180deg, rgba(255,255,255,0.055) 0%, rgba(255,255,255,0.015) 48%, transparent 82%)',
          }}
        />

        {/* Monolith Glass dynamic floating prism + light sheen animation */}
        {isMonolith && (
          <div className="absolute inset-0 flex items-center justify-center">
            <div
              className={
                isMinimal
                  ? 'relative h-[340px] w-[210px] rounded-[36px] border border-white/[0.16] bg-white/[0.025]'
                  : 'animate-monolith-float relative h-[340px] w-[210px] overflow-hidden rounded-[36px] border border-white/[0.18] bg-white/[0.028]'
              }
              style={{
                animationDuration: isMinimal
                  ? undefined
                  : `${(7.5 * durationScale).toFixed(2)}s`,
                boxShadow:
                  '0 24px 64px rgba(0,0,0,0.55), inset 0 1px 0 rgba(255,255,255,0.22)',
              }}
            >
              {!isMinimal && (
                <div
                  className="animate-monolith-sheen absolute inset-y-0 left-0 w-[60%]"
                  style={{
                    animationDuration: `${(6.4 * durationScale).toFixed(2)}s`,
                    background:
                      'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.09) 50%, transparent 100%)',
                  }}
                />
              )}
              <div className="absolute inset-4 rounded-[26px] border border-white/[0.07]" />
            </div>
          </div>
        )}

        {/* Single crisp concentric ripple ring for low GPU overdraw */}
        {!isMinimal && (
          <div className="absolute inset-0 flex items-center justify-center">
            <div
              className="animate-ripple-pulse h-[280px] w-[280px] rounded-full border border-white/[0.1]"
              style={{
                animationDuration: `${(7.8 * durationScale).toFixed(2)}s`,
              }}
            />
          </div>
        )}

        {/* Dynamic Blackhole live event horizon + photon ring */}
        {isBlackhole && (
          <div className="absolute inset-0 flex items-center justify-center">
            <div
              className={`${motionCfg.ring} relative flex h-[270px] w-[270px] items-center justify-center rounded-full`}
              style={{
                animationDuration:
                  motionCfg.baseRing > 0
                    ? `${(motionCfg.baseRing * durationScale).toFixed(2)}s`
                    : undefined,
                boxShadow: `0 0 60px 14px ${blobPrimary}, 0 0 24px 3px rgba(255,255,255,0.22)`,
                background:
                  animationStyle === 'orbit'
                    ? 'conic-gradient(from 0deg, rgba(255,255,255,0.42), rgba(255,255,255,0.04) 40%, rgba(255,255,255,0.32) 70%, rgba(255,255,255,0.06) 100%)'
                    : 'radial-gradient(circle, #000000 62%, rgba(255,255,255,0.32) 66%, rgba(255,255,255,0.07) 76%, rgba(0,0,0,0) 100%)',
              }}
            >
              <div className="h-[180px] w-[180px] rounded-full bg-black shadow-[0_0_20px_rgba(255,255,255,0.25)]" />
            </div>
          </div>
        )}

        {/* Compact GPU-light animated blobs */}
        <div
          className={`${motionCfg.blobA} absolute -top-24 -left-24 h-[360px] w-[360px] rounded-full`}
          style={{
            animationDuration:
              motionCfg.baseA > 0 ? `${(motionCfg.baseA * durationScale).toFixed(2)}s` : undefined,
            background: `radial-gradient(circle, ${blobPrimary} 0%, ${blobSecondary} 34%, rgba(0,0,0,0) 68%)`,
          }}
        />

        <div
          className={`${motionCfg.blobB} absolute top-[34%] -right-24 h-[380px] w-[380px] rounded-full`}
          style={{
            animationDuration:
              motionCfg.baseB > 0 ? `${(motionCfg.baseB * durationScale).toFixed(2)}s` : undefined,
            animationDirection: animationStyle === 'orbit' ? 'reverse' : undefined,
            background: `radial-gradient(circle, ${blobPrimary} 0%, ${blobSecondary} 34%, rgba(0,0,0,0) 68%)`,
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
