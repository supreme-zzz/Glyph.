import { RotateCcw, ShieldCheck, ZoomIn, ZoomOut } from 'lucide-react';
import { motion } from 'motion/react';
import { KeyboardEvent, PointerEvent, useCallback, useEffect, useRef, useState } from 'react';
import { useMotionSettings } from '../context/MotionSettingsContext';
import { PickedImage, ThemeAccent } from '../types';
import { triggerHaptic } from '../utils/haptics';
import { getElementAnimate, getElementInitial } from '../utils/transitions';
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
  const frameRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);

  const [frameSize, setFrameSize] = useState(320);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [showSafeZone, setShowSafeZone] = useState(true);
  const [naturalSize, setNaturalSize] = useState({
    width: pickedImage?.width || 512,
    height: pickedImage?.height || 512,
  });

  const dragState = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
  }>({
    active: false,
    startX: 0,
    startY: 0,
    originX: 0,
    originY: 0,
  });

  useEffect(() => {
    const el = frameRef.current;
    if (!el) return;

    const updateSize = () => {
      if (el.clientWidth > 0) {
        setFrameSize(el.clientWidth);
      }
    };

    updateSize();
    const observer = new ResizeObserver(updateSize);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    setZoom(1);
    setOffset({ x: 0, y: 0 });
    if (pickedImage) {
      setNaturalSize({
        width: pickedImage.width || 512,
        height: pickedImage.height || 512,
      });
    }
  }, [pickedImage]);

  const baseScale = Math.max(
    frameSize / Math.max(1, naturalSize.width),
    frameSize / Math.max(1, naturalSize.height)
  );
  const baseWidth = naturalSize.width * baseScale;
  const baseHeight = naturalSize.height * baseScale;

  const clampOffset = useCallback(
    (nextX: number, nextY: number, currentZoom: number) => {
      const renderedW = baseWidth * currentZoom;
      const renderedH = baseHeight * currentZoom;
      const maxOffsetX = Math.max(0, (renderedW - frameSize) / 2);
      const maxOffsetY = Math.max(0, (renderedH - frameSize) / 2);

      return {
        x: Math.max(-maxOffsetX, Math.min(maxOffsetX, nextX)),
        y: Math.max(-maxOffsetY, Math.min(maxOffsetY, nextY)),
      };
    },
    [baseWidth, baseHeight, frameSize]
  );

  const handleZoomChange = useCallback(
    (nextZoom: number) => {
      const clampedZoom = Math.max(1, Math.min(3, nextZoom));
      setZoom(clampedZoom);
      setOffset((prev) => clampOffset(prev.x, prev.y, clampedZoom));
    },
    [clampOffset]
  );

  // Non-passive wheel listener so mouse wheel zooms image instead of scrolling the page on PC
  const zoomRef = useRef(zoom);
  zoomRef.current = zoom;
  const zoomChangeRef = useRef(handleZoomChange);
  zoomChangeRef.current = handleZoomChange;

  useEffect(() => {
    const el = frameRef.current;
    if (!el) return;

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const delta = -e.deltaY * 0.002;
      zoomChangeRef.current(zoomRef.current + delta);
    };

    el.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      el.removeEventListener('wheel', onWheel);
    };
  }, [pickedImage]);

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    dragState.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      originX: offset.x,
      originY: offset.y,
    };
  };

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!dragState.current.active) return;
    const dx = e.clientX - dragState.current.startX;
    const dy = e.clientY - dragState.current.startY;
    setOffset(
      clampOffset(dragState.current.originX + dx, dragState.current.originY + dy, zoom)
    );
  };

  const handlePointerUp = () => {
    dragState.current.active = false;
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const step = e.shiftKey ? 16 : 6;
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      setOffset((p) => clampOffset(p.x - step, p.y, zoom));
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      setOffset((p) => clampOffset(p.x + step, p.y, zoom));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setOffset((p) => clampOffset(p.x, p.y - step, zoom));
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setOffset((p) => clampOffset(p.x, p.y + step, zoom));
    } else if (e.key === '+' || e.key === '=') {
      e.preventDefault();
      handleZoomChange(zoom + 0.15);
    } else if (e.key === '-') {
      e.preventDefault();
      handleZoomChange(zoom - 0.15);
    } else if (e.key === '0') {
      e.preventDefault();
      setZoom(1);
      setOffset({ x: 0, y: 0 });
    }
  };

  const handleResetCrop = () => {
    triggerHaptic('light');
    setZoom(1);
    setOffset({ x: 0, y: 0 });
  };

  const handleConfirmCrop = async () => {
    if (!pickedImage) {
      onCancel();
      return;
    }

    const outputSize = 512;
    const canvas = document.createElement('canvas');
    canvas.width = outputSize;
    canvas.height = outputSize;
    const ctx = canvas.getContext('2d');

    if (!ctx) {
      onConfirm(pickedImage.src);
      return;
    }

    try {
      let sourceImg = imgRef.current;
      if (!sourceImg || !sourceImg.complete || sourceImg.naturalWidth === 0) {
        sourceImg = await new Promise<HTMLImageElement>((resolve, reject) => {
          const img = new Image();
          img.onload = () => resolve(img);
          img.onerror = () => reject(new Error('Failed to load crop image'));
          img.src = pickedImage.src;
        });
      }

      const ratio = outputSize / Math.max(1, frameSize);
      const drawW = baseWidth * zoom * ratio;
      const drawH = baseHeight * zoom * ratio;
      const drawX = (outputSize - drawW) / 2 + offset.x * ratio;
      const drawY = (outputSize - drawH) / 2 + offset.y * ratio;

      ctx.clearRect(0, 0, outputSize, outputSize);
      ctx.drawImage(sourceImg, drawX, drawY, drawW, drawH);

      triggerHaptic('success');
      onConfirm(canvas.toDataURL('image/png'));
    } catch {
      triggerHaptic('success');
      onConfirm(pickedImage.src);
    }
  };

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
            className="w-full max-w-[320px]"
          >
            <div
              ref={frameRef}
              tabIndex={0}
              aria-label="Crop frame. Drag, use mouse wheel, or press arrow keys and +/- to adjust."
              onKeyDown={handleKeyDown}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              className="relative aspect-square w-full touch-none overflow-hidden rounded-[28px] border border-white/20 bg-[#141416] shadow-[0_24px_60px_rgba(0,0,0,0.65)] cursor-grab active:cursor-grabbing focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
            >
              <img
                ref={imgRef}
                src={pickedImage.src}
                alt="Selected photo to crop"
                referrerPolicy="no-referrer"
                draggable={false}
                onLoad={(e) => {
                  const target = e.currentTarget;
                  if (target.naturalWidth > 0 && target.naturalHeight > 0) {
                    setNaturalSize({
                      width: target.naturalWidth,
                      height: target.naturalHeight,
                    });
                  }
                }}
                style={{
                  width: `${baseWidth}px`,
                  height: `${baseHeight}px`,
                  maxWidth: 'none',
                  maxHeight: 'none',
                  transform: `translate3d(calc(-50% + ${offset.x}px), calc(-50% + ${offset.y}px), 0) scale(${zoom})`,
                  willChange: 'transform',
                }}
                className="pointer-events-none absolute top-1/2 left-1/2 block select-none"
              />

              {/* Rule-of-thirds crop guide */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3"
              >
                <div className="border-r border-b border-white/[0.12]" />
                <div className="border-r border-b border-white/[0.12]" />
                <div className="border-b border-white/[0.12]" />
                <div className="border-r border-b border-white/[0.12]" />
                <div className="border-r border-b border-white/[0.12]" />
                <div className="border-b border-white/[0.12]" />
                <div className="border-r border-white/[0.12]" />
                <div className="border-r border-white/[0.12]" />
                <div />
              </div>

              {/* Adaptive Android launcher circular safe-zone ring */}
              {showSafeZone && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 flex items-center justify-center"
                >
                  <div
                    className="h-[80%] w-[80%] rounded-full border border-dashed border-white/55 shadow-[0_0_0_999px_rgba(0,0,0,0.28)]"
                  />
                </div>
              )}
            </div>

            <div className="mt-5 flex items-center gap-2 px-1">
              <button
                type="button"
                aria-label="Zoom out"
                disabled={zoom <= 1}
                onClick={() => handleZoomChange(zoom - 0.15)}
                className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/[0.1] bg-[#161618] text-zinc-300 hover:text-white disabled:opacity-40"
              >
                <ZoomOut className="h-3.5 w-3.5" />
              </button>

              <input
                type="range"
                min={1}
                max={3}
                step={0.02}
                value={zoom}
                aria-label="Zoom image"
                style={{ accentColor: themeAccent.hex }}
                onChange={(e) => handleZoomChange(parseFloat(e.target.value))}
                className="glyph-slider w-full cursor-pointer"
              />

              <button
                type="button"
                aria-label="Zoom in"
                disabled={zoom >= 3}
                onClick={() => handleZoomChange(zoom + 0.15)}
                className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/[0.1] bg-[#161618] text-zinc-300 hover:text-white disabled:opacity-40"
              >
                <ZoomIn className="h-3.5 w-3.5" />
              </button>

              <button
                type="button"
                aria-label="Reset zoom and position"
                onClick={handleResetCrop}
                className="flex h-8 shrink-0 cursor-pointer items-center gap-1 rounded-full border border-white/[0.1] bg-[#161618] px-2.5 text-[11px] font-semibold tabular-nums text-zinc-300 hover:text-white"
              >
                <RotateCcw className="h-3 w-3" />
                <span>{zoom.toFixed(1)}×</span>
              </button>
            </div>

            <p className="mt-3 text-center text-[13px] font-medium text-zinc-400">
              {showSafeZone
                ? 'Drag or scroll to frame details inside the circular safe zone'
                : 'Drag, scroll wheel, or use arrow keys to frame your icon'}
            </p>
          </motion.div>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3 pt-2">
        <button
          type="button"
          onClick={() => {
            triggerHaptic('light');
            onCancel();
          }}
          className="flex h-[56px] cursor-pointer items-center justify-center rounded-[22px] border border-white/[0.1] bg-[#161618] text-[16px] font-bold text-white transition-transform duration-150 ease-out hover:bg-[#1e1e22] active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
        >
          Cancel
        </button>

        <button
          type="button"
          disabled={!pickedImage}
          onClick={() => {
            void handleConfirmCrop();
          }}
          style={{
            backgroundColor: themeAccent.hex,
            color: themeAccent.onAccentHex,
            boxShadow: themeAccent.glowShadow,
          }}
          className="flex h-[56px] cursor-pointer items-center justify-center rounded-[22px] text-[16px] font-bold transition-transform duration-150 ease-out active:scale-[0.97] disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
        >
          Use this
        </button>
      </div>
    </motion.div>
  );
}
