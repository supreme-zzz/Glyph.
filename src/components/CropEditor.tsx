import { RotateCcw, RotateCw, ShieldCheck, ZoomIn, ZoomOut } from 'lucide-react';
import { KeyboardEvent, PointerEvent, useCallback, useEffect, useRef, useState } from 'react';
import { PickedImage, ThemeAccent } from '../types';
import { triggerHaptic } from '../utils/haptics';

interface CropEditorProps {
  pickedImage: PickedImage;
  themeAccent: ThemeAccent;
  showSafeZone: boolean;
  onToggleSafeZone?: () => void;
  onCancel: () => void;
  onConfirm: (croppedDataUrl: string) => void;
  confirmLabel?: string;
}

export function CropEditor({
  pickedImage,
  themeAccent,
  showSafeZone,
  onToggleSafeZone,
  onCancel,
  onConfirm,
  confirmLabel = 'Use this',
}: CropEditorProps) {
  const frameRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);

  const [frameSize, setFrameSize] = useState(320);
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0); // 0, 90, 180, 270
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [naturalSize, setNaturalSize] = useState({
    width: pickedImage.width || 512,
    height: pickedImage.height || 512,
  });

  // Multi-pointer tracking for 1-finger pan + 2-finger pinch-to-zoom
  const pointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const gestureRef = useRef<{
    mode: 'none' | 'pan' | 'pinch';
    startX: number;
    startY: number;
    originX: number;
    originY: number;
    startDist: number;
    startZoom: number;
  }>({
    mode: 'none',
    startX: 0,
    startY: 0,
    originX: 0,
    originY: 0,
    startDist: 0,
    startZoom: 1,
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
    setRotation(0);
    setOffset({ x: 0, y: 0 });
    setNaturalSize({
      width: pickedImage.width || 512,
      height: pickedImage.height || 512,
    });
  }, [pickedImage]);

  const isQuarterTurn = rotation % 180 !== 0;
  const effectiveW = isQuarterTurn ? naturalSize.height : naturalSize.width;
  const effectiveH = isQuarterTurn ? naturalSize.width : naturalSize.height;

  const baseScale = Math.max(
    frameSize / Math.max(1, effectiveW),
    frameSize / Math.max(1, effectiveH)
  );
  const imgDisplayW = naturalSize.width * baseScale;
  const imgDisplayH = naturalSize.height * baseScale;
  const rotatedDisplayW = effectiveW * baseScale;
  const rotatedDisplayH = effectiveH * baseScale;

  const clampOffset = useCallback(
    (nextX: number, nextY: number, currentZoom: number) => {
      const renderedW = rotatedDisplayW * currentZoom;
      const renderedH = rotatedDisplayH * currentZoom;
      const maxOffsetX = Math.max(0, (renderedW - frameSize) / 2);
      const maxOffsetY = Math.max(0, (renderedH - frameSize) / 2);

      return {
        x: Math.max(-maxOffsetX, Math.min(maxOffsetX, nextX)),
        y: Math.max(-maxOffsetY, Math.min(maxOffsetY, nextY)),
      };
    },
    [rotatedDisplayW, rotatedDisplayH, frameSize]
  );

  const handleZoomChange = useCallback(
    (nextZoom: number) => {
      const clampedZoom = Math.max(1, Math.min(3, nextZoom));
      setZoom(clampedZoom);
      setOffset((prev) => clampOffset(prev.x, prev.y, clampedZoom));
    },
    [clampOffset]
  );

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

  const getPinchMetrics = () => {
    const pts = Array.from(pointersRef.current.values());
    if (pts.length < 2) return null;
    const dx = pts[1].x - pts[0].x;
    const dy = pts[1].y - pts[0].y;
    return {
      dist: Math.hypot(dx, dy),
      cx: (pts[0].x + pts[1].x) / 2,
      cy: (pts[0].y + pts[1].y) / 2,
    };
  };

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (pointersRef.current.size >= 2) {
      const pinch = getPinchMetrics();
      if (pinch) {
        gestureRef.current = {
          mode: 'pinch',
          startX: pinch.cx,
          startY: pinch.cy,
          originX: offset.x,
          originY: offset.y,
          startDist: Math.max(10, pinch.dist),
          startZoom: zoom,
        };
      }
    } else {
      gestureRef.current = {
        mode: 'pan',
        startX: e.clientX,
        startY: e.clientY,
        originX: offset.x,
        originY: offset.y,
        startDist: 0,
        startZoom: zoom,
      };
    }
  };

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!pointersRef.current.has(e.pointerId)) return;
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (pointersRef.current.size >= 2 && gestureRef.current.mode === 'pinch') {
      const pinch = getPinchMetrics();
      if (!pinch) return;
      const ratio = pinch.dist / Math.max(10, gestureRef.current.startDist);
      const nextZoom = Math.max(1, Math.min(3, gestureRef.current.startZoom * ratio));
      const dx = pinch.cx - gestureRef.current.startX;
      const dy = pinch.cy - gestureRef.current.startY;
      setZoom(nextZoom);
      setOffset(
        clampOffset(gestureRef.current.originX + dx, gestureRef.current.originY + dy, nextZoom)
      );
      return;
    }

    if (gestureRef.current.mode === 'pan') {
      const dx = e.clientX - gestureRef.current.startX;
      const dy = e.clientY - gestureRef.current.startY;
      setOffset(
        clampOffset(gestureRef.current.originX + dx, gestureRef.current.originY + dy, zoom)
      );
    }
  };

  const handlePointerUp = (e: PointerEvent<HTMLDivElement>) => {
    pointersRef.current.delete(e.pointerId);
    if (pointersRef.current.size === 1) {
      const [remaining] = Array.from(pointersRef.current.values());
      gestureRef.current = {
        mode: 'pan',
        startX: remaining.x,
        startY: remaining.y,
        originX: offset.x,
        originY: offset.y,
        startDist: 0,
        startZoom: zoom,
      };
    } else if (pointersRef.current.size === 0) {
      gestureRef.current.mode = 'none';
    }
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
      setRotation(0);
      setOffset({ x: 0, y: 0 });
    }
  };

  const handleRotate = () => {
    triggerHaptic('light');
    setRotation((prev) => (prev + 90) % 360);
    setOffset({ x: 0, y: 0 });
  };

  const handleResetCrop = () => {
    triggerHaptic('light');
    setZoom(1);
    setRotation(0);
    setOffset({ x: 0, y: 0 });
  };

  const handleConfirmCrop = async () => {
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
      const drawW = imgDisplayW * zoom * ratio;
      const drawH = imgDisplayH * zoom * ratio;
      const cx = outputSize / 2 + offset.x * ratio;
      const cy = outputSize / 2 + offset.y * ratio;

      ctx.clearRect(0, 0, outputSize, outputSize);
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate((rotation * Math.PI) / 180);
      ctx.drawImage(sourceImg, -drawW / 2, -drawH / 2, drawW, drawH);
      ctx.restore();

      triggerHaptic('success');
      onConfirm(canvas.toDataURL('image/png'));
    } catch {
      triggerHaptic('success');
      onConfirm(pickedImage.src);
    }
  };

  return (
    <div className="flex w-full flex-col items-center">
      <div className="w-full max-w-[320px]">
        <div
          ref={frameRef}
          tabIndex={0}
          aria-label="Crop frame. Drag, pinch, use mouse wheel, or press arrow keys and +/- to adjust."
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
              width: `${imgDisplayW}px`,
              height: `${imgDisplayH}px`,
              maxWidth: 'none',
              maxHeight: 'none',
              transform: `translate3d(calc(-50% + ${offset.x}px), calc(-50% + ${offset.y}px), 0) rotate(${rotation}deg) scale(${zoom})`,
              willChange: 'transform',
            }}
            className="pointer-events-none absolute top-1/2 left-1/2 block select-none"
          />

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

          {showSafeZone && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 flex items-center justify-center"
            >
              <div className="h-[80%] w-[80%] rounded-full border border-dashed border-white/55 shadow-[0_0_0_999px_rgba(0,0,0,0.28)]" />
            </div>
          )}
        </div>

        <div className="mt-4 flex items-center gap-2 px-0.5">
          <button
            type="button"
            aria-label="Zoom out"
            disabled={zoom <= 1}
            onClick={() => handleZoomChange(zoom - 0.15)}
            className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/[0.1] bg-[#161618] text-zinc-300 hover:text-white disabled:opacity-40"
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
            className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/[0.1] bg-[#161618] text-zinc-300 hover:text-white disabled:opacity-40"
          >
            <ZoomIn className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="mt-2.5 flex items-center justify-center gap-2">
          <button
            type="button"
            onClick={handleRotate}
            className="flex h-8 cursor-pointer items-center gap-1.5 rounded-full border border-white/[0.1] bg-[#161618] px-3 text-[11px] font-semibold text-zinc-200 hover:text-white"
          >
            <RotateCw className="h-3 w-3" />
            <span>Rotate</span>
          </button>

          {onToggleSafeZone && (
            <button
              type="button"
              onClick={() => {
                triggerHaptic('light');
                onToggleSafeZone();
              }}
              style={
                showSafeZone
                  ? { borderColor: themeAccent.hex, color: themeAccent.hex }
                  : undefined
              }
              className={`flex h-8 cursor-pointer items-center gap-1.5 rounded-full border px-3 text-[11px] font-semibold transition-colors ${
                showSafeZone
                  ? 'bg-white/[0.06]'
                  : 'border-white/[0.1] bg-[#161618] text-zinc-400'
              }`}
            >
              <ShieldCheck className="h-3 w-3" />
              <span>Safe zone</span>
            </button>
          )}

          <button
            type="button"
            aria-label="Reset zoom and position"
            onClick={handleResetCrop}
            className="flex h-8 cursor-pointer items-center gap-1 rounded-full border border-white/[0.1] bg-[#161618] px-3 text-[11px] font-semibold tabular-nums text-zinc-300 hover:text-white"
          >
            <RotateCcw className="h-3 w-3" />
            <span>{zoom.toFixed(1)}×</span>
          </button>
        </div>

        <p className="mt-2.5 text-center text-[12px] font-medium text-zinc-400">
          {showSafeZone
            ? 'Drag or pinch to frame details inside the safe zone'
            : 'Drag, pinch, or scroll to frame your icon'}
        </p>
      </div>

      <div className="mt-5 grid w-full max-w-[320px] grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => {
            triggerHaptic('light');
            onCancel();
          }}
          className="flex h-[52px] cursor-pointer items-center justify-center rounded-[20px] border border-white/[0.1] bg-[#161618] text-[15px] font-bold text-white transition-transform duration-150 ease-out hover:bg-[#1e1e22] active:scale-[0.97]"
        >
          Cancel
        </button>

        <button
          type="button"
          onClick={() => {
            void handleConfirmCrop();
          }}
          style={{
            backgroundColor: themeAccent.hex,
            color: themeAccent.onAccentHex,
            boxShadow: themeAccent.glowShadow,
          }}
          className="flex h-[52px] cursor-pointer items-center justify-center rounded-[20px] text-[15px] font-bold transition-transform duration-150 ease-out active:scale-[0.97]"
        >
          {confirmLabel}
        </button>
      </div>
    </div>
  );
}
