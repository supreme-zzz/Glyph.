import { ShieldCheck } from 'lucide-react';
import { motion } from 'motion/react';
import { useState } from 'react';
import { useMotionSettings } from '../context/MotionSettingsContext';
import { PickedImage, ThemeAccent } from '../types';
import { triggerHaptic } from '../utils/haptics';
import { getElementAnimate, getElementInitial } from '../utils/transitions';
import { CropEditor } from './CropEditor';
import { ScreenHeader } from './ScreenHeader';

interface CropScreenProps {
  direction: number;
  pickedImage: PickedImage | null;
  themeAccent: ThemeAccent;
  onCancel: () => void;
  onConfirm: (croppedDataUrl: string) => void;
}

export function CropScreen({
  direction,
  pickedImage,
  themeAccent,
  onCancel,
  onConfirm,
}: CropScreenProps) {
  const { screenVariants, animationStyle, animationSpeed } = useMotionSettings();
  const [showSafeZone, setShowSafeZone] = useState(true);

  return (
    <motion.div
      custom={direction}
      variants={screenVariants}
      initial="enter"
      animate="center"
      exit="exit"
      className="relative z-10 mx-auto flex min-h-[100dvh] w-full max-w-[480px] flex-col px-5 pt-2 pb-8"
    >
      <ScreenHeader
        title="Crop image"
        onBack={onCancel}
        rightAction={
          <button
            type="button"
            onClick={() => {
              triggerHaptic('light');
              setShowSafeZone((v) => !v);
            }}
            style={
              showSafeZone
                ? {
                    borderColor: themeAccent.hex,
                    color: themeAccent.hex,
                  }
                : undefined
            }
            className={`flex h-9 cursor-pointer items-center gap-1.5 rounded-full border px-3 text-[12px] font-semibold transition-colors ${
              showSafeZone
                ? 'bg-white/[0.06]'
                : 'border-white/[0.1] bg-[#161618] text-zinc-400'
            }`}
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>Safe zone</span>
          </button>
        }
      />

      <div className="flex flex-1 flex-col items-center justify-center py-6">
        {!pickedImage ? (
          <div className="flex w-full max-w-[320px] flex-col items-center rounded-[28px] border border-white/[0.1] bg-[#151517] px-6 py-10 text-center">
            <p className="text-[15px] font-medium text-zinc-300">
              No image selected yet
            </p>
            <button
              type="button"
              onClick={onCancel}
              style={{
                backgroundColor: themeAccent.hex,
                color: themeAccent.onAccentHex,
              }}
              className="mt-5 flex h-[48px] w-full cursor-pointer items-center justify-center rounded-[18px] text-[15px] font-bold"
            >
              Choose from gallery
            </button>
          </div>
        ) : (
          <motion.div
            initial={getElementInitial(animationStyle, 0)}
            animate={getElementAnimate(animationStyle, animationSpeed, 0)}
            className="w-full"
          >
            <CropEditor
              pickedImage={pickedImage}
              themeAccent={themeAccent}
              showSafeZone={showSafeZone}
              onCancel={onCancel}
              onConfirm={onConfirm}
            />
          </motion.div>
        )}
      </div>
    </motion.div>
  );
}
