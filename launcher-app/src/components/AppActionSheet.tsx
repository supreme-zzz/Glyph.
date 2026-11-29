import {
  EyeOff,
  FolderPlus,
  ImagePlus,
  Info,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { ChangeEvent, useRef, useState } from 'react';
import { CustomAppOverride, IconFilter, IconShape, InstalledApp } from '../types';
import { ACCEPTED_IMAGE_TYPES, readIconOrPhotoAsDataUrl } from '../utils/imageInput';

interface AppActionSheetProps {
  app: InstalledApp | null;
  source: 'desktop' | 'dock' | 'drawer';
  override?: CustomAppOverride;
  isHidden: boolean;
  onClose: () => void;
  onAddToHome: () => void;
  onRemoveFromHome: () => void;
  onAddToFolder: () => void;
  onToggleHidden: () => void;
  onAppInfo: () => void;
  onUninstall: () => void;
  onSaveOverride: (next: CustomAppOverride | null) => void;
}

export function AppActionSheet({
  app,
  source,
  override,
  isHidden,
  onClose,
  onAddToHome,
  onRemoveFromHome,
  onAddToFolder,
  onToggleHidden,
  onAppInfo,
  onUninstall,
  onSaveOverride,
}: AppActionSheetProps) {
  const [editing, setEditing] = useState(false);
  const [label, setLabel] = useState('');
  const [iconDataUrl, setIconDataUrl] = useState<string | undefined>(undefined);
  const [filter, setFilter] = useState<IconFilter>('bw');
  const [shape, setShape] = useState<IconShape>('squircle');
  const [pickError, setPickError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  if (!app) return null;

  const openEditor = () => {
    setLabel(override?.label ?? app.name);
    setIconDataUrl(override?.iconDataUrl);
    setFilter(override?.filter ?? 'bw');
    setShape(override?.shape ?? 'squircle');
    setPickError(null);
    setEditing(true);
  };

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
          onClick={() => {
            setEditing(false);
            onClose();
          }}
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
                {override?.label ?? app.name}
              </div>
              <div className="truncate font-mono text-[11px] text-zinc-500">
                {app.packageName}
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setEditing(false);
                onClose();
              }}
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-white/[0.12] bg-white/[0.06] text-zinc-300 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {!editing ? (
            <div className="space-y-1.5">
              <button
                type="button"
                onClick={openEditor}
                className="flex h-12 w-full cursor-pointer items-center gap-3 rounded-[16px] border border-white/[0.14] bg-white/[0.06] px-4 text-[14px] font-semibold text-white hover:bg-white/[0.11]"
              >
                <Pencil className="h-4 w-4 text-zinc-300" />
                <span>Edit icon & label</span>
              </button>

              {source === 'drawer' ? (
                <button
                  type="button"
                  onClick={() => {
                    onAddToHome();
                    onClose();
                  }}
                  className="flex h-12 w-full cursor-pointer items-center gap-3 rounded-[16px] border border-white/[0.1] bg-white/[0.03] px-4 text-[14px] font-semibold text-zinc-200 hover:bg-white/[0.08]"
                >
                  <Plus className="h-4 w-4 text-zinc-300" />
                  <span>Add to Home screen</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    onRemoveFromHome();
                    onClose();
                  }}
                  className="flex h-12 w-full cursor-pointer items-center gap-3 rounded-[16px] border border-white/[0.1] bg-white/[0.03] px-4 text-[14px] font-semibold text-zinc-200 hover:bg-white/[0.08]"
                >
                  <Trash2 className="h-4 w-4 text-zinc-300" />
                  <span>Remove from {source === 'dock' ? 'Dock' : 'Home screen'}</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  onAddToFolder();
                  onClose();
                }}
                className="flex h-12 w-full cursor-pointer items-center gap-3 rounded-[16px] border border-white/[0.1] bg-white/[0.03] px-4 text-[14px] font-semibold text-zinc-200 hover:bg-white/[0.08]"
              >
                <FolderPlus className="h-4 w-4 text-zinc-300" />
                <span>Add to folder</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onToggleHidden();
                  onClose();
                }}
                className="flex h-12 w-full cursor-pointer items-center gap-3 rounded-[16px] border border-white/[0.1] bg-white/[0.03] px-4 text-[14px] font-semibold text-zinc-200 hover:bg-white/[0.08]"
              >
                <EyeOff className="h-4 w-4 text-zinc-300" />
                <span>{isHidden ? 'Unhide in drawer' : 'Hide from drawer'}</span>
              </button>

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
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center gap-4">
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="flex h-16 w-16 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-[18px] border border-white/25 bg-white/[0.06]"
                >
                  {iconDataUrl || app.iconDataUrl ? (
                    <img
                      src={iconDataUrl || app.iconDataUrl}
                      alt={app.name}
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
                    placeholder="App label (leave blank to hide)"
                    className="h-10 w-full rounded-[12px] border border-white/[0.16] bg-black px-3 text-[14px] font-medium text-white outline-none focus:border-white/40"
                  />
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    className="text-[12px] font-semibold text-zinc-300 underline-offset-2 hover:text-white hover:underline"
                  >
                    Pick custom icon image (PNG/SVG/HEIC/ICO)
                  </button>
                </div>
              </div>

              {pickError && <p className="text-[12px] text-red-300">{pickError}</p>}

              <div className="grid grid-cols-4 gap-1.5">
                {(['bw', 'contrast', 'invert', 'original'] as IconFilter[]).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setFilter(f)}
                    className={`h-9 cursor-pointer rounded-[10px] border text-[12px] font-semibold uppercase ${
                      filter === f
                        ? 'border-white bg-white text-black'
                        : 'border-white/[0.1] bg-white/[0.04] text-zinc-300'
                    }`}
                  >
                    {f === 'bw' ? 'Mono' : f}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-3 gap-1.5">
                {(['squircle', 'circle', 'square'] as IconShape[]).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setShape(s)}
                    className={`h-9 cursor-pointer rounded-[10px] border text-[12px] font-semibold capitalize ${
                      shape === s
                        ? 'border-white bg-white text-black'
                        : 'border-white/[0.1] bg-white/[0.04] text-zinc-300'
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    onSaveOverride(null);
                    setEditing(false);
                    onClose();
                  }}
                  className="flex h-11 cursor-pointer items-center justify-center gap-1.5 rounded-[14px] border border-white/[0.14] bg-white/[0.05] text-[13px] font-semibold text-zinc-300 hover:text-white"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Reset</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onSaveOverride({
                      label,
                      iconDataUrl,
                      filter,
                      shape,
                    });
                    setEditing(false);
                    onClose();
                  }}
                  className="flex h-11 cursor-pointer items-center justify-center rounded-[14px] bg-white text-[14px] font-bold text-black"
                >
                  Save
                </button>
              </div>
            </div>
          )}
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
