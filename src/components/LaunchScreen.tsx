import { Home, Rocket } from 'lucide-react';
import { motion } from 'motion/react';
import { useMotionSettings } from '../context/MotionSettingsContext';
import { ThemeAccent } from '../types';
import { triggerHaptic } from '../utils/haptics';
import { getElementAnimate, getElementInitial } from '../utils/transitions';
import { ScreenHeader } from './ScreenHeader';

interface LaunchScreenProps {
  direction: number;
  themeAccent: ThemeAccent;
  onBack: () => void;
  onMainMenu: () => void;
}

export function LaunchScreen({
  direction,
  themeAccent,
  onBack,
  onMainMenu,
}: LaunchScreenProps) {
  const { screenVariants, animationStyle, animationSpeed } = useMotionSettings();

  return (
    <motion.div
      custom={direction}
      variants={screenVariants}
      initial="enter"
      animate="center"
      exit="exit"
      className="relative z-10 mx-auto flex min-h-[100dvh] w-full max-w-[480px] flex-col px-5 pt-2 pb-8"
    >
      <ScreenHeader title="Launch" onBack={onBack} />

      <div className="flex flex-1 flex-col items-center justify-center text-center">
        <motion.div
          initial={getElementInitial(animationStyle, 0)}
          animate={getElementAnimate(animationStyle, animationSpeed, 0)}
          className="mb-5 flex h-16 w-16 items-center justify-center rounded-[22px] border border-white/[0.14] bg-[#141418] shadow-[0_18px_40px_rgba(0,0,0,0.65)]"
        >
          <Rocket className="h-7 w-7" style={{ color: themeAccent.hex }} strokeWidth={2} />
        </motion.div>

        <motion.h2
          initial={getElementInitial(animationStyle, 1)}
          animate={getElementAnimate(animationStyle, animationSpeed, 1)}
          className="text-[22px] font-extrabold tracking-[-0.025em] text-white"
        >
          Nothing here yet
        </motion.h2>

        <motion.p
          initial={getElementInitial(animationStyle, 2)}
          animate={getElementAnimate(animationStyle, animationSpeed, 2)}
          className="mt-2 max-w-[270px] text-[14px] leading-relaxed text-zinc-400"
        >
          Your launcher hub will live here soon.
        </motion.p>

        <motion.button
          type="button"
          initial={getElementInitial(animationStyle, 3)}
          animate={getElementAnimate(animationStyle, animationSpeed, 3)}
          whileTap={{ scale: 0.96 }}
          onClick={() => {
            triggerHaptic('light');
            onMainMenu();
          }}
          className="mt-7 flex h-[50px] cursor-pointer items-center justify-center gap-2 rounded-[20px] border border-white/[0.12] bg-[#18181c] px-6 text-[14px] font-bold text-white transition-colors hover:bg-[#222227]"
        >
          <Home className="h-4 w-4 shrink-0" strokeWidth={2.2} />
          <span>Main menu</span>
        </motion.button>
      </div>
    </motion.div>
  );
}
