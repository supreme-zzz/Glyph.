import { LauncherMotionSpeed, LauncherSettings } from '../types';

interface AmbientLayerProps {
  settings: LauncherSettings;
}

const SPEED_SCALE: Record<LauncherMotionSpeed, number> = {
  slow: 1.85,
  normal: 1.0,
  fast: 0.56,
  turbo: 0.3,
};

const PARTICLES = [
  { id: 'p1', left: '14%', top: '18%', size: 2.5, opacity: 0.42, variant: 'a', dur: 9.4, delay: 0 },
  { id: 'p2', left: '29%', top: '70%', size: 2, opacity: 0.28, variant: 'b', dur: 11.2, delay: 1.2 },
  { id: 'p3', left: '46%', top: '15%', size: 3, opacity: 0.36, variant: 'a', dur: 10.4, delay: 2.1 },
  { id: 'p4', left: '68%', top: '30%', size: 2, opacity: 0.34, variant: 'b', dur: 12.0, delay: 0.7 },
  { id: 'p5', left: '84%', top: '22%', size: 2.5, opacity: 0.38, variant: 'a', dur: 9.8, delay: 3.0 },
  { id: 'p6', left: '20%', top: '46%', size: 2, opacity: 0.24, variant: 'b', dur: 11.8, delay: 3.8 },
  { id: 'p7', left: '78%', top: '64%', size: 3, opacity: 0.3, variant: 'a', dur: 10.2, delay: 1.8 },
  { id: 'p8', left: '54%', top: '82%', size: 2, opacity: 0.24, variant: 'b', dur: 12.6, delay: 2.6 },
  { id: 'p9', left: '89%', top: '76%', size: 2.5, opacity: 0.28, variant: 'a', dur: 9.5, delay: 0.5 },
  { id: 'p10', left: '37%', top: '55%', size: 2, opacity: 0.22, variant: 'b', dur: 11.0, delay: 3.4 },
];

export function AmbientLayer({ settings }: AmbientLayerProps) {
  const scale = SPEED_SCALE[settings.motionSpeed] ?? 1.0;
  const isMinimal = settings.motionStyle === 'minimal';

  let backgroundCss =
    'radial-gradient(circle at 50% 42%, rgba(255,255,255,0.055) 0%, rgba(7,7,8,1) 62%, #000000 100%)';

  if (settings.customPhotoWallpaper) {
    backgroundCss = `linear-gradient(to bottom, rgba(0,0,0,0.22), rgba(0,0,0,0.55)), url("${settings.customPhotoWallpaper}") center / cover no-repeat, #000000`;
  } else if (settings.background === 'blackhole') {
    backgroundCss =
      'radial-gradient(circle at 50% 45%, #000000 0%, #000000 18%, rgba(255,255,255,0.42) 21.5%, rgba(255,255,255,0.12) 28%, rgba(255,255,255,0.03) 44%, #050506 68%, #000000 100%)';
  } else if (settings.background === 'obsidian') {
    backgroundCss =
      'radial-gradient(circle at 22% 24%, rgba(255,255,255,0.14) 0%, transparent 50%), radial-gradient(circle at 78% 76%, rgba(255,255,255,0.08) 0%, transparent 55%), #060607';
  } else if (settings.background === 'monolith') {
    backgroundCss =
      'radial-gradient(circle at 50% 45%, rgba(255,255,255,0.08) 0%, transparent 56%), repeating-radial-gradient(circle at 50% 48%, rgba(255,255,255,0.04) 0px, rgba(255,255,255,0.04) 1px, transparent 1px, transparent 34px), #000000';
  }

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 overflow-hidden bg-black transition-all duration-500"
      style={{ background: backgroundCss }}
    >
      {/* Fluid drifting ambient grayscale blobs */}
      <div
        className={isMinimal ? 'absolute -top-36 -left-32 h-[520px] w-[520px] rounded-full' : 'animate-blob-slow absolute -top-36 -left-32 h-[520px] w-[520px] rounded-full'}
        style={{
          animationDuration: isMinimal ? undefined : `${(7.5 * scale).toFixed(2)}s`,
          background:
            'radial-gradient(circle, rgba(255,255,255,0.075) 0%, rgba(212,212,216,0.035) 36%, rgba(0,0,0,0) 70%)',
        }}
      />
      <div
        className={isMinimal ? 'absolute top-[28%] -right-36 h-[540px] w-[540px] rounded-full' : 'animate-blob-reverse absolute top-[28%] -right-36 h-[540px] w-[540px] rounded-full'}
        style={{
          animationDuration: isMinimal ? undefined : `${(8.5 * scale).toFixed(2)}s`,
          background:
            'radial-gradient(circle, rgba(255,255,255,0.065) 0%, rgba(161,161,170,0.03) 36%, rgba(0,0,0,0) 70%)',
        }}
      />

      {/* Soft grayscale diagonal light rays */}
      {settings.showRays && (
        <>
          <div
            className={
              isMinimal
                ? 'absolute -top-[28%] right-[-10%] h-[120vh] w-[46vw] max-w-[360px] -rotate-[25deg] opacity-35'
                : 'animate-ray-drift absolute -top-[28%] right-[-10%] h-[120vh] w-[46vw] max-w-[360px]'
            }
            style={{
              animationDuration: isMinimal ? undefined : `${(14 * scale).toFixed(2)}s`,
              background:
                'linear-gradient(180deg, rgba(255,255,255,0.11) 0%, rgba(255,255,255,0.03) 48%, transparent 82%)',
            }}
          />
          <div
            className={
              isMinimal
                ? 'absolute -top-[34%] left-[12%] h-[110vh] w-[26vw] max-w-[220px] -rotate-[25deg] opacity-20'
                : 'animate-ray-drift absolute -top-[34%] left-[12%] h-[110vh] w-[26vw] max-w-[220px]'
            }
            style={{
              animationDuration: isMinimal ? undefined : `${(18 * scale).toFixed(2)}s`,
              animationDelay: isMinimal ? undefined : '-6s',
              background:
                'linear-gradient(180deg, rgba(255,255,255,0.07) 0%, rgba(255,255,255,0.015) 52%, transparent 84%)',
            }}
          />
        </>
      )}

      {/* Concentric expanding grayscale ripples */}
      {settings.showRipples && !isMinimal && (
        <div className="absolute inset-0 flex items-center justify-center">
          {[0, 1, 2].map((idx) => (
            <div
              key={idx}
              className="animate-ripple-pulse absolute h-[320px] w-[320px] rounded-full border border-white/[0.1]"
              style={{
                animationDuration: `${(8.4 * scale).toFixed(2)}s`,
                animationDelay: `${(idx * 2.8 * scale).toFixed(2)}s`,
              }}
            />
          ))}
        </div>
      )}

      {/* Slow floating monochrome micro-particles */}
      {settings.showParticles &&
        PARTICLES.map((p) => (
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
              opacity: isMinimal ? p.opacity * 0.5 : p.opacity,
              animationDuration: isMinimal ? undefined : `${(p.dur * scale).toFixed(2)}s`,
              animationDelay: isMinimal ? undefined : `${p.delay}s`,
            }}
          />
        ))}
    </div>
  );
}
