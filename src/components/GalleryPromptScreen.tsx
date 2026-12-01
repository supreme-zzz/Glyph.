import { Grid2x2, ImagePlus, Type } from 'lucide-react';
import { motion } from 'motion/react';
import { ChangeEvent, DragEvent, useCallback, useEffect, useRef, useState } from 'react';
import { useMotionSettings } from '../context/MotionSettingsContext';
import { GLYPH_PACKS } from '../data/glyphLibrary';
import { InstalledApp, PickedImage, ThemeAccent } from '../types';
import { triggerHaptic } from '../utils/haptics';
import {
  ACCEPTED_IMAGE_TYPES,
  extractImageFileFromDataTransfer,
  isEditableElement,
  readImageFileAsPickedImage,
} from '../utils/imageInput';
import { getElementAnimate, getElementInitial } from '../utils/transitions';
import { AppGlyph } from './AppGlyph';
import { IconPackSheet } from './IconPackSheet';
import { MonogramSheet } from './MonogramSheet';
import { ScreenHeader } from './ScreenHeader';

interface GalleryPromptScreenProps {
  direction: number;
  selectedApp: InstalledApp;
  themeAccent: ThemeAccent;
  onBack: () => void;
  onImagePicked: (image: PickedImage) => void;
}

function defaultInitials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    return (words[0][0] + words[1][0]).toUpperCase();
  }
  return name.trim().slice(0, 2).toUpperCase() || 'G';
}

export function GalleryPromptScreen({
  direction,
  selectedApp,
  themeAccent,
  onBack,
  onImagePicked,
}: GalleryPromptScreenProps) {
  const { screenVariants, animationStyle, animationSpeed } = useMotionSettings();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [isGlyphPackOpen, setIsGlyphPackOpen] = useState(false);
  const [isMonogramOpen, setIsMonogramOpen] = useState(false);

  const processFile = useCallback(
    async (file: File) => {
      setErrorMsg(null);
      setIsLoading(true);
      try {
        const loaded = await readImageFileAsPickedImage(file);
        triggerHaptic('success');
        onImagePicked(loaded);
      } catch {
        setErrorMsg('Could not open that image. Please try a PNG, JPG, WebP, or SVG file.');
      } finally {
        setIsLoading(false);
      }
    },
    [onImagePicked]
  );

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    await processFile(file);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = extractImageFileFromDataTransfer(e.dataTransfer);
    if (file) {
      void processFile(file);
    } else {
      setErrorMsg('Drop an image file (PNG, JPG, WebP, or SVG).');
    }
  };

  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      if (isEditableElement(e.target)) return;
      const file = extractImageFileFromDataTransfer(e.clipboardData);
      if (file) {
        e.preventDefault();
        void processFile(file);
      }
    };
    window.addEventListener('paste', onPaste);
    return () => {
      window.removeEventListener('paste', onPaste);
    };
  }, [processFile]);

  return (
    <>
      <motion.div
        custom={direction}
        variants={screenVariants}
        initial="enter"
        animate="center"
        exit="exit"
        className="relative z-10 mx-auto flex min-h-[100dvh] w-full max-w-[480px] flex-col px-5 pt-2 pb-8"
      >
        <input
          ref={fileInputRef}
          type="file"
          accept={ACCEPTED_IMAGE_TYPES}
          onChange={handleFileChange}
          className="sr-only"
        />

        <ScreenHeader title="Replace icon" onBack={onBack} />

        <div className="flex flex-1 items-center justify-center py-8">
          <motion.div
            initial={getElementInitial(animationStyle, 0)}
            animate={getElementAnimate(animationStyle, animationSpeed, 0)}
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            style={isDragging ? { borderColor: themeAccent.hex } : undefined}
            className={`flex w-full flex-col items-center rounded-[32px] border bg-[#151517] px-7 py-9 text-center shadow-[0_24px_60px_rgba(0,0,0,0.55)] transition-colors ${
              isDragging ? 'border-white/50 bg-[#1b1b20]' : 'border-white/[0.1]'
            }`}
          >
            <div className="mb-5 flex h-[76px] w-[76px] items-center justify-center overflow-hidden rounded-[24px] border border-white/[0.12] bg-gradient-to-b from-[#242428] to-[#141417] text-white shadow-[0_12px_28px_rgba(0,0,0,0.45)]">
              {selectedApp.iconDataUrl ? (
                <img
                  src={selectedApp.iconDataUrl}
                  alt={selectedApp.name}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              ) : (
                <AppGlyph iconName={selectedApp.iconName} className="h-8 w-8" strokeWidth={1.8} />
              )}
            </div>

            <h2 className="text-[24px] font-bold tracking-[-0.02em] text-white">
              {isDragging ? 'Drop image here' : 'Pick an image'}
            </h2>

            <p className="mt-2 max-w-[280px] text-[15px] leading-[1.5] text-zinc-400">
              Choose, drop, or paste (<kbd className="rounded bg-white/10 px-1.5 py-0.5 text-[11px] font-semibold text-zinc-200">Ctrl+V</kbd>) the image for{' '}
              <span className="font-semibold text-zinc-200">{selectedApp.name}</span>
            </p>

            {errorMsg && (
              <p className="mt-4 text-[13px] font-medium text-red-300">
                {errorMsg}
              </p>
            )}

            <div className="mt-7 flex w-full flex-col gap-2.5">
              <button
                type="button"
                disabled={isLoading}
                onClick={() => {
                  triggerHaptic('medium');
                  fileInputRef.current?.click();
                }}
                style={{
                  backgroundColor: themeAccent.hex,
                  color: themeAccent.onAccentHex,
                  boxShadow: themeAccent.glowShadow,
                }}
                className="flex h-[56px] w-full cursor-pointer items-center justify-center gap-2.5 rounded-[22px] px-6 text-[16px] font-bold tracking-[-0.01em] transition-transform duration-150 ease-out active:scale-[0.97] disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
              >
                <ImagePlus className="h-[19px] w-[19px] shrink-0" strokeWidth={2.2} />
                <span className="whitespace-nowrap">
                  {isLoading ? 'Loading image…' : 'Choose from gallery'}
                </span>
              </button>

              <button
                type="button"
                disabled={isLoading}
                onClick={() => {
                  triggerHaptic('light');
                  setIsGlyphPackOpen(true);
                }}
                className="flex h-[50px] w-full cursor-pointer items-center justify-center gap-2.5 rounded-[19px] border border-white/[0.1] bg-[#1e1e22] px-6 text-[15px] font-semibold tracking-[-0.01em] text-zinc-100 transition-transform duration-150 ease-out hover:bg-[#25252a] active:scale-[0.97] disabled:opacity-60"
              >
                <Grid2x2 className="h-[18px] w-[18px] shrink-0 text-zinc-300" strokeWidth={2} />
                <span className="whitespace-nowrap">
                  Browse icon packs ({GLYPH_PACKS.length})
                </span>
              </button>

              <button
                type="button"
                disabled={isLoading}
                onClick={() => {
                  triggerHaptic('light');
                  setIsMonogramOpen(true);
                }}
                className="flex h-[50px] w-full cursor-pointer items-center justify-center gap-2.5 rounded-[19px] border border-white/[0.08] bg-[#18181c] px-6 text-[15px] font-semibold tracking-[-0.01em] text-zinc-200 transition-transform duration-150 ease-out hover:bg-[#212126] active:scale-[0.97] disabled:opacity-60"
              >
                <Type className="h-[18px] w-[18px] shrink-0 text-zinc-300" strokeWidth={2} />
                <span className="whitespace-nowrap">Create monogram</span>
              </button>
            </div>
          </motion.div>
        </div>
      </motion.div>

      <IconPackSheet
        isOpen={isGlyphPackOpen}
        themeAccent={themeAccent}
        targetAppName={selectedApp.name}
        targetPackageName={selectedApp.packageName}
        onClose={() => setIsGlyphPackOpen(false)}
        onPickImage={onImagePicked}
      />

      <MonogramSheet
        isOpen={isMonogramOpen}
        initialText={defaultInitials(selectedApp.name)}
        themeAccent={themeAccent}
        onClose={() => setIsMonogramOpen(false)}
        onConfirm={onImagePicked}
      />
    </>
  );
}
