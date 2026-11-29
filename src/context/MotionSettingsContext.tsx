import { ReactNode, createContext, useContext, useMemo } from 'react';
import { Transition, Variants } from 'motion/react';
import { getAnimationSpeed } from '../data/animations';
import { AnimationSpeedId, AnimationStyleId } from '../types';
import { getScreenVariants, getSheetTransition } from '../utils/transitions';

interface MotionSettingsContextValue {
  animationStyle: AnimationStyleId;
  animationSpeed: AnimationSpeedId;
  durationScale: number;
  replayCount: number;
  screenVariants: Variants;
  sheetTransition: Transition;
}

const MotionSettingsContext = createContext<MotionSettingsContextValue>({
  animationStyle: 'slide',
  animationSpeed: 'normal',
  durationScale: 1,
  replayCount: 0,
  screenVariants: getScreenVariants('slide', 'normal'),
  sheetTransition: getSheetTransition('slide', 'normal'),
});

export function MotionSettingsProvider({
  animationStyle,
  animationSpeed,
  replayCount,
  children,
}: {
  animationStyle: AnimationStyleId;
  animationSpeed: AnimationSpeedId;
  replayCount: number;
  children: ReactNode;
}) {
  const value = useMemo<MotionSettingsContextValue>(() => {
    const durationScale = getAnimationSpeed(animationSpeed).durationScale;
    return {
      animationStyle,
      animationSpeed,
      durationScale,
      replayCount,
      screenVariants: getScreenVariants(animationStyle, animationSpeed),
      sheetTransition: getSheetTransition(animationStyle, animationSpeed),
    };
  }, [animationStyle, animationSpeed, replayCount]);

  return (
    <MotionSettingsContext.Provider value={value}>
      {children}
    </MotionSettingsContext.Provider>
  );
}

export function useMotionSettings() {
  return useContext(MotionSettingsContext);
}
