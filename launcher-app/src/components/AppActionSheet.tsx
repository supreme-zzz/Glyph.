import { EyeOff, ImagePlus, Info, Pencil, Trash2, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { ChangeEvent, useEffect, useRef, useState } from 'react';
import { InstalledApp } from '../types';
import { HomeItem } from '../utils/fluixDefaults';
import { ACCEPTED_IMAGE_TYPES, readIconOrPhotoAsDataUrl } from '../utils/imageInput';
import { LAUNCHER_ACCENTS, LauncherAccent } from '../utils/launcherThemes';

interface AppActionSheetProps {
  item: HomeItem | null;
  resolvedApp?: InstalledApp;
  isPrivate: boolean;
  accent: LauncherAccent;
  onClose: () => void;
  onRemoveFromHome: () => void;
  onTogglePrivate: () => void;
  onAppInfo: () => void;
  onUninstall: () => void;
  onSavePatch: (patch: Partial<HomeItem>) => void;
}

export function AppActionSheet({
  item,
  resolvedApp,
  isPrivate,
  accent,
  onClose,
  onRemoveFromHome,
  onTogglePrivate,
  onAppInfo,
  onUninstall,
  onSavePatch,
}: AppActionSheetProps) {
  const [editing, setEditing] = useState(false);
  const [label, setLabel] = useState('');
  const [customTint, setCustomTint] = useState('');
  const [iconDataUrl, setIconDataUrl] = useState<string | undefined>(undefined);
  const [pickError, setPickError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (item) {
      setEditing(false);
      setLabel(item.label || resolvedApp?.name || '');
      setCustomTint(item.customTint || '');
      setIconDataUrl(item.iconDataUrl);
      setPickError(null);
    }
  }, [item, resolvedApp]);

  if (!item) return null;

  const handleFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      setPickError(null);
      const dataUrl = await readIconOrPhotoAsDataUrl(file);
      setIconDataUrl(dataUrl);
    } catch {
      setPickError('Could not load that image file.');
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-black/75 backdrop-blur-sm"
        />

        <motion.div
          initial={{ y: 40, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 40, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 420, damping: 32 }}
          className="relative z-10 w-full max-w-[400px] rounded-t-[28px] border border-white/[0.18] bg-[#0b0b0c]/95 p-5 shadow-[0_-20px_60px_rgba(0,0,0,0.85)] backdrop-blur-xl sm:rounded-[28px]"
        >
          <input
            ref={fileRef}
            type="file"
            accept={ACCEPTED_IMAGE_TYPES}
            onChange={(e) => void handleFile(e)}
            className="sr-only"
          />

          <div className="mb-4 flex items-center justify-between">
            <div className="min-w-0">
              <div className="truncate text-[17px] font-bold text-white">
                {item.label || resolvedApp?.name || 'Item'}
              </div>
              <div className="truncate font-mono text-[11px] text-zinc-500">
                {item.colSpan}×{item.rowSpan} · Hold &amp; drag to hover-place
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-white/[0.12] bg-white/[0.06] text-zinc-300 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {!editing ? (
            <div className="space-y-1.5">
              <button
                type="button"
                onClick={() => setEditing(true)}
                className="flex h-12 w-full cursor-pointer items-center gap-3 rounded-[16px] border border-white/[0.14] bg-white/[0.06] px-4 text-[14px] font-semibold text-white hover:bg-white/[0.11]"
              >
                <Pencil className="h-4 w-4" style={{ color: accent.hex }} />
                <span>Edit icon &amp; label</span>
              </button>

              {!item.id.startsWith('drawer-') && (
                <button
                  type="button"
                  onClick={() => {
                    onRemoveFromHome();
                    onClose();
                  }}
                  className="flex h-12 w-full cursor-pointer items-center gap-3 rounded-[16px] border border-white/[0.1] bg-white/[0.03] px-4 text-[14px] font-semibold text-zinc-200 hover:bg-white/[0.08]"
                >
                  <Trash2 className="h-4 w-4 text-zinc-300" />
                  <span>Remove from {item.isDock ? 'Dock' : 'Home screen'}</span>
                </button>
              )}

              {item.packageName && (
                <button
                  type="button"
                  onClick={() => {
                    onTogglePrivate();
                    onClose();
                  }}
                  className="flex h-12 w-full cursor-pointer items-center gap-3 rounded-[16px] border border-white/[0.1] bg-white/[0.03] px-4 text-[14px] font-semibold text-zinc-200 hover:bg-white/[0.08]"
                >
                  <EyeOff className="h-4 w-4 text-zinc-300" />
                  <span>{isPrivate ? 'Remove from Stealth' : 'Hide in Stealth'}</span>
                </button>
              )}

              {item.packageName && (
                <div className="grid grid-cols-2 gap-2 pt-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      onAppInfo();
                      onClose();
                    }}
                    className="flex h-11 cursor-pointer items-center justify-center gap-2 rounded-[14px] border border-white/[0.1] bg-white/[0.04] text-[13px] font-semibold text-zinc-200 hover:bg-white/[0.09]"
                  >
                    <Info className="h-4 w-4" />
                    <span>App info</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onUninstall();
                      onClose();
                    }}
                    className="flex h-11 cursor-pointer items-center justify-center gap-2 rounded-[14px] border border-white/[0.1] bg-white/[0.04] text-[13px] font-semibold text-zinc-200 hover:bg-white/[0.09]"
                  >
                    <Trash2 className="h-4 w-4" />
                    <span>Uninstall</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center gap-4">
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="flex h-16 w-16 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-[18px] border border-white/25 bg-white/[0.06]"
                >
                  {iconDataUrl || resolvedApp?.iconDataUrl ? (
                    <img
                      src={iconDataUrl || resolvedApp?.iconDataUrl}
                      alt={label}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <ImagePlus className="h-6 w-6 text-zinc-300" />
                  )}
                </button>
                <div className="flex-1 space-y-2">
                  <input
                    type="text"
                    value={label}
                    onChange={(e) => setLabel(e.target.value)}
                    placeholder="App label"
                    className="h-10 w-full rounded-[12px] border border-white/[0.16] bg-black px-3 text-[14px] font-medium text-white outline-none focus:border-white/40"
                  />
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    className="cursor-pointer text-[12px] font-semibold text-zinc-300 hover:text-white"
                  >
                    Pick custom icon image
                  </button>
                </div>
              </div>

              {pickError && <p className="text-[12px] text-rose-400">{pickError}</p>}

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setCustomTint('')}
                  className={`h-8 cursor-pointer rounded-[9px] border px-2.5 text-[11px] font-semibold ${
                    !customTint
                      ? 'border-white bg-white text-black'
                      : 'border-white/[0.1] bg-white/[0.04] text-zinc-300'
                  }`}
                >
                  Default
                </button>
                {LAUNCHER_ACCENTS.slice(1).map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    aria-label={`Tint ${a.label}`}
                    onClick={() => setCustomTint(a.hex)}
                    style={{ backgroundColor: a.hex }}
                    className={`h-7 w-7 cursor-pointer rounded-full ${
                      customTint === a.hex ? 'scale-110 ring-2 ring-white' : 'opacity-80'
                    }`}
                  />
                ))}
              </div>

              <button
                type="button"
                onClick={() => {
                  onSavePatch({ label, customTint, iconDataUrl });
                  onClose();
                }}
                style={{ backgroundColor: accent.hex, color: accent.onAccentHex }}
                className="flex h-11 w-full cursor-pointer items-center justify-center rounded-[14px] text-[14px] font-bold"
              >
                Save
              </button>
            </div>
          )}
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
