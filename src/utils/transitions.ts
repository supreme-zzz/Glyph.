import { Transition, Variants } from 'motion/react';
import { getAnimationSpeed } from '../data/animations';
import { AnimationSpeedId, AnimationStyleId } from '../types';

export function getScreenVariants(
  style: AnimationStyleId,
  speed: AnimationSpeedId
): Variants {
  const scale = getAnimationSpeed(speed).durationScale;

  switch (style) {
    case 'bounce':
      return {
        enter: (direction: number) => ({
          opacity: 0,
          x: direction >= 0 ? 54 : -54,
          y: 26,
          scale: 0.84,
        }),
        center: {
          opacity: 1,
          x: 0,
          y: 0,
          scale: 1,
          transition: {
            type: 'spring',
            stiffness: Math.round(360 / scale),
            damping: 16,
            mass: 0.85,
          },
        },
        exit: (direction: number) => ({
          opacity: 0,
          x: direction >= 0 ? -36 : 36,
          scale: 0.9,
          transition: {
            duration: 0.18 * scale,
            ease: [0.22, 1, 0.36, 1],
          },
        }),
      };

    case 'zoom':
      return {
        enter: (direction: number) => ({
          opacity: 0,
          scale: direction >= 0 ? 0.78 : 1.18,
        }),
        center: {
          opacity: 1,
          scale: 1,
          transition: {
            duration: 0.34 * scale,
            ease: [0.16, 1, 0.3, 1],
          },
        },
        exit: (direction: number) => ({
          opacity: 0,
          scale: direction >= 0 ? 1.12 : 0.82,
          transition: {
            duration: 0.2 * scale,
            ease: [0.22, 1, 0.36, 1],
          },
        }),
      };

    case 'orbit':
      return {
        enter: (direction: number) => ({
          opacity: 0,
          y: direction >= 0 ? 52 : -52,
          rotate: direction >= 0 ? -4 : 4,
          scale: 0.9,
        }),
        center: {
          opacity: 1,
          y: 0,
          rotate: 0,
          scale: 1,
          transition: {
            duration: 0.38 * scale,
            ease: [0.22, 1, 0.36, 1],
          },
        },
        exit: (direction: number) => ({
          opacity: 0,
          y: direction >= 0 ? -34 : 34,
          rotate: direction >= 0 ? 3 : -3,
          scale: 0.94,
          transition: {
            duration: 0.2 * scale,
            ease: [0.22, 1, 0.36, 1],
          },
        }),
      };

    case 'minimal':
      return {
        enter: { opacity: 0 },
        center: {
          opacity: 1,
          transition: {
            duration: 0.14 * scale,
            ease: 'easeOut',
          },
        },
        exit: {
          opacity: 0,
          transition: {
            duration: 0.1 * scale,
            ease: 'easeIn',
          },
        },
      };

    case 'slide':
    default:
      return {
        enter: (direction: number) => ({
          opacity: 0,
          x: direction >= 0 ? 72 : -72,
        }),
        center: {
          opacity: 1,
          x: 0,
          transition: {
            duration: 0.32 * scale,
            ease: [0.22, 1, 0.36, 1],
          },
        },
        exit: (direction: number) => ({
          opacity: 0,
          x: direction >= 0 ? -48 : 48,
          transition: {
            duration: 0.2 * scale,
            ease: [0.22, 1, 0.36, 1],
          },
        }),
      };
  }
}

export function getElementInitial(style: AnimationStyleId, index = 0) {
  const step = index * 8;
  switch (style) {
    case 'bounce':
      return { opacity: 0, y: 24 + step, scale: 0.84, x: 0, rotate: 0 };
    case 'zoom':
      return { opacity: 0, scale: 0.76, y: 0, x: 0, rotate: 0 };
    case 'orbit':
      return { opacity: 0, y: 22 + step, x: index % 2 === 0 ? -24 : 24, rotate: index % 2 === 0 ? -5 : 5, scale: 0.92 };
    case 'minimal':
      return { opacity: 0, y: 0, x: 0, scale: 1, rotate: 0 };
    case 'slide':
    default:
      return { opacity: 0, x: 36 + step, y: 0, scale: 1, rotate: 0 };
  }
}

export function getElementAnimate(
  style: AnimationStyleId,
  speed: AnimationSpeedId,
  index = 0
) {
  const scale = getAnimationSpeed(speed).durationScale;
  const delay = style === 'minimal' ? 0 : index * 0.045 * scale;

  if (style === 'bounce') {
    return {
      opacity: 1,
      x: 0,
      y: 0,
      scale: 1,
      rotate: 0,
      transition: {
        type: 'spring' as const,
        stiffness: Math.round(380 / scale),
        damping: 14,
        mass: 0.8,
        delay,
      },
    };
  }

  if (style === 'minimal') {
    return {
      opacity: 1,
      x: 0,
      y: 0,
      scale: 1,
      rotate: 0,
      transition: {
        duration: 0.14 * scale,
        ease: 'easeOut' as const,
      },
    };
  }

  return {
    opacity: 1,
    x: 0,
    y: 0,
    scale: 1,
    rotate: 0,
    transition: {
      duration: 0.34 * scale,
      delay,
      ease: [0.16, 1, 0.3, 1] as [number, number, number, number],
    },
  };
}

export function getSheetTransition(
  style: AnimationStyleId,
  speed: AnimationSpeedId
): Transition {
  const scale = getAnimationSpeed(speed).durationScale;

  if (style === 'minimal') {
    return {
      duration: 0.16 * scale,
      ease: 'easeOut',
    };
  }

  if (style === 'bounce') {
    return {
      type: 'spring',
      stiffness: Math.round(420 / scale),
      damping: 18,
      mass: 0.85,
    };
  }

  if (style === 'zoom') {
    return {
      duration: 0.3 * scale,
      ease: [0.16, 1, 0.3, 1],
    };
  }

  return {
    type: 'spring',
    stiffness: Math.round(400 / scale),
    damping: 32,
    mass: 0.85,
  };
}

export const screenSlideVariants: Variants = getScreenVariants('slide', 'normal');
