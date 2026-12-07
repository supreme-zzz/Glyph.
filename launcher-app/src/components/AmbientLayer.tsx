import { FluixPrefs } from '../utils/fluixDefaults';
import {
  getLauncherAccent,
  getLauncherWallpaper,
  getMotionDurationScale,
} from '../utils/launcherThemes';

interface AmbientLayerProps {
  prefs: FluixPrefs;
}

const STYLE_MAP = {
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
} as const;

const PARTICLES = [
  { id: 'p1', left: '16%', top: '22%', size: 2.5, opacity: 0.36, variant: 'a', dur: 10.2, delay: 0 },
  { id: 'p2', left: '34%', top: '72%', size: 2, opacity: 0.28, variant: 'b', dur: 11.8, delay: 1.4 },
  { id: 'p3', left: '72%', top: '26%', size: 2.5, opacity: 0.32, variant: 'a', dur: 10.8, delay: 2.0 },
  { id: 'p4', left: '80%', top: '66%', size: 2, opacity: 0.28, variant: 'b', dur: 12.2, delay: 0.8 },
];

export function AmbientLayer({ prefs }: AmbientLayerProps) {
  const accent = getLauncherAccent(prefs.accentId);
  const wallpaper = getLauncherWallpaper(prefs.backgroundId);
  const durationScale = getMotionDurationScale(prefs.motionSpeed);
  const isMinimal = prefs.motionStyle === 'minimal';
  const motionCfg = STYLE_MAP[prefs.motionStyle] || STYLE_MAP.slide;

  const isBlackhole = wallpaper.id === 'blackhole';
  const isPureMono =
    accent.id === 'mono' ||
    wallpaper.id === 'pure-void' ||
    wallpaper.id === 'blackhole' ||
    wallpaper.id === 'monolith-glass' ||
    wallpaper.id === 'obsidian-mist';

  const blobPrimary = isPureMono ? 'rgba(255,255,255,0.08)' : accent.blobPrimary;
  const blobSecondary = isPureMono ? 'rgba(212,212,216,0.04)' : accent.blobSecondary;

  const bgCss = prefs.customPhotoWallpaper
    ? `linear-gradient(to bottom, rgba(0,0,0,0.2), rgba(0,0,0,0.52)), url("${prefs.customPhotoWallpaper}") center / cover no-repeat, #000000`
    : wallpaper.previewCss;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 overflow-hidden bg-black transition-all duration-500"
      style={{ background: bgCss }}
    >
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

      {!isMinimal && (
        <div className="absolute inset-0 flex items-center justify-center">
          <div
            className="animate-ripple-pulse h-[280px] w-[280px] rounded-full border border-white/[0.1]"
            style={{ animationDuration: `${(7.8 * durationScale).toFixed(2)}s` }}
          />
        </div>
      )}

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
                'radial-gradient(circle, #000000 62%, rgba(255,255,255,0.32) 66%, rgba(255,255,255,0.07) 76%, rgba(0,0,0,0) 100%)',
            }}
          >
            <div className="h-[180px] w-[180px] rounded-full bg-black shadow-[0_0_20px_rgba(255,255,255,0.25)]" />
          </div>
        </div>
      )}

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
          background: `radial-gradient(circle, ${blobPrimary} 0%, ${blobSecondary} 34%, rgba(0,0,0,0) 68%)`,
        }}
      />

      {PARTICLES.map((p) => (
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
            width: `${p.size}px`,
            height: `${p.size}px`,
            opacity: isMinimal ? p.opacity * 0.55 : p.opacity,
            animationDuration: isMinimal ? undefined : `${(p.dur * durationScale).toFixed(2)}s`,
            animationDelay: isMinimal ? undefined : `${p.delay}s`,
          }}
        />
      ))}
    </div>
  );
}
