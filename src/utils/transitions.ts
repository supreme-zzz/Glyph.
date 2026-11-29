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
          x: direction >= 0 ? 36 : -36,
          y: 16,
          scale: 0.9,
        }),
        center: {
          opacity: 1,
          x: 0,
          y: 0,
          scale: 1,
          transition: {
            type: 'spring',
            stiffness: Math.round(420 / scale),
            damping: 18,
            mass: 0.78,
          },
        },
        exit: (direction: number) => ({
          opacity: 0,
          x: direction >= 0 ? -24 : 24,
          scale: 0.94,
          transition: {
            duration: 0.13 * scale,
            ease: [0.22, 1, 0.36, 1],
          },
        }),
      };

    case 'zoom':
      return {
        enter: (direction: number) => ({
          opacity: 0,
          scale: direction >= 0 ? 0.88 : 1.08,
        }),
        center: {
          opacity: 1,
          scale: 1,
          transition: {
            duration: 0.24 * scale,
            ease: [0.16, 1, 0.3, 1],
          },
        },
        exit: (direction: number) => ({
          opacity: 0,
          scale: direction >= 0 ? 1.05 : 0.9,
          transition: {
            duration: 0.13 * scale,
            ease: [0.22, 1, 0.36, 1],
          },
        }),
      };

    case 'orbit':
      return {
        enter: (direction: number) => ({
          opacity: 0,
          y: direction >= 0 ? 28 : -28,
          scale: 0.94,
        }),
        center: {
          opacity: 1,
          y: 0,
          scale: 1,
          transition: {
            duration: 0.26 * scale,
            ease: [0.22, 1, 0.36, 1],
          },
        },
        exit: (direction: number) => ({
          opacity: 0,
          y: direction >= 0 ? -20 : 20,
          scale: 0.96,
          transition: {
            duration: 0.13 * scale,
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
            duration: 0.12 * scale,
            ease: 'easeOut',
          },
        },
        exit: {
          opacity: 0,
          transition: {
            duration: 0.09 * scale,
            ease: 'easeIn',
          },
        },
      };

    case 'slide':
    default:
      return {
        enter: (direction: number) => ({
          opacity: 0,
          x: direction >= 0 ? 40 : -40,
        }),
        center: {
          opacity: 1,
          x: 0,
          transition: {
            duration: 0.22 * scale,
            ease: [0.22, 1, 0.36, 1],
          },
        },
        exit: (direction: number) => ({
          opacity: 0,
          x: direction >= 0 ? -28 : 28,
          transition: {
            duration: 0.13 * scale,
            ease: [0.22, 1, 0.36, 1],
          },
        }),
      };
  }
}

export function getElementInitial(style: AnimationStyleId, index = 0) {
  const step = Math.min(index, 4) * 5;
  switch (style) {
    case 'bounce':
      return { opacity: 0, y: 14 + step, scale: 0.9, x: 0, rotate: 0 };
    case 'zoom':
      return { opacity: 0, scale: 0.88, y: 0, x: 0, rotate: 0 };
    case 'orbit':
      return { opacity: 0, y: 12 + step, x: index % 2 === 0 ? -12 : 12, rotate: 0, scale: 0.95 };
    case 'minimal':
      return { opacity: 0, y: 0, x: 0, scale: 1, rotate: 0 };
    case 'slide':
    default:
      return { opacity: 0, x: 20 + step, y: 0, scale: 1, rotate: 0 };
  }
}

export function getElementAnimate(
  style: AnimationStyleId,
  speed: AnimationSpeedId,
  index = 0
) {
  const scale = getAnimationSpeed(speed).durationScale;
  const delay = style === 'minimal' ? 0 : Math.min(index, 4) * 0.028 * scale;

  if (style === 'bounce') {
    return {
      opacity: 1,
      x: 0,
      y: 0,
      scale: 1,
      rotate: 0,
      transition: {
        type: 'spring' as const,
        stiffness: Math.round(420 / scale),
        damping: 16,
        mass: 0.75,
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
        duration: 0.12 * scale,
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
      duration: 0.24 * scale,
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
