import { Download, Home, ImagePlus, RefreshCw, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { ChangeEvent, useEffect, useRef, useState } from 'react';
import {
  IconShape,
  LauncherBackgroundId,
  LauncherMotionSpeed,
  LauncherMotionStyle,
  LauncherSettings,
  LauncherState,
} from '../types';
import { ACCEPTED_IMAGE_TYPES, readIconOrPhotoAsDataUrl } from '../utils/imageInput';
import {
  LauncherUpdateInfo,
  checkLauncherUpdate,
  isNativeLauncher,
  openDefaultHomeChooser,
  readUpdateInfo,
  reloadLauncherUpdate,
} from '../utils/launcherBridge';
import { exportLauncherBackup } from '../utils/storage';

interface LauncherSettingsSheetProps {
  isOpen: boolean;
  initialTab?: 'home' | 'look' | 'gestures' | 'system';
  state: LauncherState;
  onUpdateSettings: (patch: Partial<LauncherSettings>) => void;
  onClose: () => void;
}

export function LauncherSettingsSheet({
  isOpen,
  initialTab = 'home',
  state,
  onUpdateSettings,
  onClose,
}: LauncherSettingsSheetProps) {
  const [tab, setTab] = useState<'home' | 'look' | 'gestures' | 'system'>(initialTab);
  const isNative = isNativeLauncher();
  const [updateInfo, setUpdateInfo] = useState<LauncherUpdateInfo | null>(() =>
    isNative ? readUpdateInfo() : null
  );
  const bgFileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setTab(initialTab);
      if (isNative) setUpdateInfo(readUpdateInfo());
    }
  }, [isOpen, initialTab, isNative]);

  useEffect(() => {
    if (
      !isOpen ||
      !isNative ||
      (updateInfo?.status !== 'checking' && updateInfo?.status !== 'downloading')
    ) {
      return;
    }
    const id = window.setInterval(() => setUpdateInfo(readUpdateInfo()), 600);
    return () => window.clearInterval(id);
  }, [isOpen, isNative, updateInfo?.status]);

  const s = state.settings;

  const handlePhotoWallpaper = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const dataUrl = await readIconOrPhotoAsDataUrl(file);
      onUpdateSettings({ customPhotoWallpaper: dataUrl });
    } catch {
      // Ignore failed photo decode
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/75 backdrop-blur-sm"
          />

          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', stiffness: 400, damping: 34 }}
            className="relative z-10 flex max-h-[88dvh] w-full max-w-[480px] flex-col rounded-t-[30px] border border-white/[0.18] bg-[#0a0a0b]/95 px-5 pt-4 pb-6 shadow-[0_-20px_60px_rgba(0,0,0,0.85)] backdrop-blur-2xl sm:rounded-[30px]"
          >
            <input
              ref={bgFileRef}
              type="file"
              accept={ACCEPTED_IMAGE_TYPES}
              onChange={(e) => void handlePhotoWallpaper(e)}
              className="sr-only"
            />

            <div className="mb-3 flex items-center justify-between">
              <div>
                <h2 className="text-[20px] font-bold text-white">Launcher Settings</h2>
                <p className="text-[12px] text-zinc-400">Nova-style Fluix desktop & gestures</p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-white/[0.12] bg-white/[0.06] text-zinc-300 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mb-4 grid grid-cols-4 gap-1 rounded-[14px] border border-white/[0.1] bg-black p-1">
              {(['home', 'look', 'gestures', 'system'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTab(t)}
                  className={`h-8 cursor-pointer rounded-[10px] text-[12px] font-bold capitalize transition-colors ${
                    tab === t ? 'bg-white text-black' : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>

            <div className="no-scrollbar flex-1 space-y-4 overflow-y-auto pr-0.5">
              {tab === 'home' && (
                <>
                  <section className="rounded-[18px] border border-white/[0.1] bg-white/[0.03] p-3.5 space-y-3">
                    <div className="text-[12px] font-bold uppercase tracking-wider text-zinc-400">
                      Desktop Grid
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <div className="mb-1 text-[11px] text-zinc-400">Columns</div>
                        <div className="grid grid-cols-2 gap-1">
                          {([4, 5] as const).map((cols) => (
                            <button
                              key={cols}
                              type="button"
                              onClick={() => onUpdateSettings({ gridCols: cols })}
                              className={`h-8 cursor-pointer rounded-[10px] border text-[12px] font-bold ${
                                s.gridCols === cols
                                  ? 'border-white bg-white text-black'
                                  : 'border-white/[0.1] text-zinc-300'
                              }`}
                            >
                              {cols}
                            </button>
                          ))}
                        </div>
                      </div>
                      <div>
                        <div className="mb-1 text-[11px] text-zinc-400">Rows</div>
                        <div className="grid grid-cols-2 gap-1">
                          {([5, 6] as const).map((rows) => (
                            <button
                              key={rows}
                              type="button"
                              onClick={() => onUpdateSettings({ gridRows: rows })}
                              className={`h-8 cursor-pointer rounded-[10px] border text-[12px] font-bold ${
                                s.gridRows === rows
                                  ? 'border-white bg-white text-black'
                                  : 'border-white/[0.1] text-zinc-300'
                              }`}
                            >
                              {rows}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div>
                      <div className="mb-1 flex justify-between text-[12px]">
                        <span className="text-zinc-300">Icon size</span>
                        <span className="font-mono text-zinc-400">{s.iconSize}px</span>
                      </div>
                      <input
                        type="range"
                        min={44}
                        max={64}
                        step={2}
                        value={s.iconSize}
                        onChange={(e) =>
                          onUpdateSettings({ iconSize: parseInt(e.target.value, 10) })
                        }
                        className="w-full accent-white"
                      />
                    </div>
                  </section>

                  <section className="rounded-[18px] border border-white/[0.1] bg-white/[0.03] p-3.5 space-y-2.5">
                    <div className="text-[12px] font-bold uppercase tracking-wider text-zinc-400">
                      Dock & Drawer
                    </div>
                    <div className="flex items-center justify-between text-[13px]">
                      <span className="text-zinc-200">Dock icons</span>
                      <div className="flex gap-1">
                        {([4, 5, 6] as const).map((n) => (
                          <button
                            key={n}
                            type="button"
                            onClick={() => onUpdateSettings({ dockCount: n })}
                            className={`h-7 w-9 cursor-pointer rounded-[8px] border text-[12px] font-bold ${
                              s.dockCount === n
                                ? 'border-white bg-white text-black'
                                : 'border-white/[0.1] text-zinc-300'
                            }`}
                          >
                            {n}
                          </button>
                        ))}
                      </div>
                    </div>

                    {(
                      [
                        ['showSearchBar', 'Top search bar'],
                        ['showDesktopLabels', 'Desktop app labels'],
                        ['showDockLabels', 'Dock labels'],
                        ['showDrawerLabels', 'App drawer labels'],
                        ['dockGlass', 'Glass dock container'],
                      ] as const
                    ).map(([key, label]) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => onUpdateSettings({ [key]: !s[key] })}
                        className="flex w-full cursor-pointer items-center justify-between py-1 text-left text-[13px] text-zinc-200"
                      >
                        <span>{label}</span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                            s[key] ? 'bg-white text-black' : 'bg-white/10 text-zinc-400'
                          }`}
                        >
                          {s[key] ? 'On' : 'Off'}
                        </span>
                      </button>
                    ))}
                  </section>
                </>
              )}

              {tab === 'look' && (
                <>
                  <section className="rounded-[18px] border border-white/[0.1] bg-white/[0.03] p-3.5 space-y-3">
                    <div className="text-[12px] font-bold uppercase tracking-wider text-zinc-400">
                      Fluix Background
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      {(
                        [
                          ['pure-void', 'Pure Void'],
                          ['monolith', 'Monolith'],
                          ['blackhole', 'Blackhole'],
                          ['obsidian', 'Obsidian'],
                        ] as [LauncherBackgroundId, string][]
                      ).map(([id, label]) => {
                        const active = !s.customPhotoWallpaper && s.background === id;
                        return (
                          <button
                            key={id}
                            type="button"
                            onClick={() =>
                              onUpdateSettings({ background: id, customPhotoWallpaper: undefined })
                            }
                            className={`h-10 cursor-pointer rounded-[12px] border text-[13px] font-semibold ${
                              active
                                ? 'border-white bg-white text-black'
                                : 'border-white/[0.12] bg-black/50 text-zinc-300'
                            }`}
                          >
                            {label}
                          </button>
                        );
                      })}
                    </div>

                    <button
                      type="button"
                      onClick={() => bgFileRef.current?.click()}
                      className="flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-[12px] border border-dashed border-white/25 text-[13px] font-semibold text-zinc-200 hover:bg-white/[0.06]"
                    >
                      <ImagePlus className="h-4 w-4" />
                      <span>Use custom photo wallpaper</span>
                    </button>
                  </section>

                  <section className="rounded-[18px] border border-white/[0.1] bg-white/[0.03] p-3.5 space-y-3">
                    <div className="text-[12px] font-bold uppercase tracking-wider text-zinc-400">
                      Motion & Speed
                    </div>
                    <div className="grid grid-cols-4 gap-1.5">
                      {(
                        [
                          ['slide', 'Fluid'],
                          ['bounce', 'Bounce'],
                          ['zoom', 'Zoom'],
                          ['minimal', 'Minimal'],
                        ] as [LauncherMotionStyle, string][]
                      ).map(([id, label]) => (
                        <button
                          key={id}
                          type="button"
                          onClick={() => onUpdateSettings({ motionStyle: id })}
                          className={`h-9 cursor-pointer rounded-[10px] border text-[12px] font-semibold ${
                            s.motionStyle === id
                              ? 'border-white bg-white text-black'
                              : 'border-white/[0.1] text-zinc-300'
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>

                    <div className="grid grid-cols-4 gap-1.5">
                      {(
                        [
                          ['slow', '0.5×'],
                          ['normal', '1×'],
                          ['fast', '1.5×'],
                          ['turbo', '2×'],
                        ] as [LauncherMotionSpeed, string][]
                      ).map(([id, label]) => (
                        <button
                          key={id}
                          type="button"
                          onClick={() => onUpdateSettings({ motionSpeed: id })}
                          className={`h-9 cursor-pointer rounded-[10px] border text-[12px] font-bold ${
                            s.motionSpeed === id
                              ? 'border-white bg-white text-black'
                              : 'border-white/[0.1] text-zinc-300'
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>

                    {(
                      [
                        ['showParticles', 'Floating grayscale particles'],
                        ['showRays', 'Soft ambient light rays'],
                        ['showRipples', 'Concentric ripple rings'],
                        ['monoIcons', 'Monochrome B&W app icons'],
                        ['glassIcons', 'Glassmorphic outlines'],
                      ] as const
                    ).map(([key, label]) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => onUpdateSettings({ [key]: !s[key] })}
                        className="flex w-full cursor-pointer items-center justify-between py-1 text-left text-[13px] text-zinc-200"
                      >
                        <span>{label}</span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                            s[key] ? 'bg-white text-black' : 'bg-white/10 text-zinc-400'
                          }`}
                        >
                          {s[key] ? 'On' : 'Off'}
                        </span>
                      </button>
                    ))}

                    <div className="grid grid-cols-3 gap-1.5 pt-1">
                      {(['squircle', 'circle', 'square'] as IconShape[]).map((shape) => (
                        <button
                          key={shape}
                          type="button"
                          onClick={() => onUpdateSettings({ iconShape: shape })}
                          className={`h-9 cursor-pointer rounded-[10px] border text-[12px] font-semibold capitalize ${
                            s.iconShape === shape
                              ? 'border-white bg-white text-black'
                              : 'border-white/[0.1] text-zinc-300'
                          }`}
                        >
                          {shape}
                        </button>
                      ))}
                    </div>
                  </section>
                </>
              )}

              {tab === 'gestures' && (
                <section className="rounded-[18px] border border-white/[0.1] bg-white/[0.03] p-4 space-y-4">
                  <div>
                    <div className="mb-1.5 text-[13px] font-semibold text-white">Swipe down</div>
                    <div className="grid grid-cols-2 gap-2">
                      {(['notifications', 'search'] as const).map((act) => (
                        <button
                          key={act}
                          type="button"
                          onClick={() => onUpdateSettings({ swipeDownAction: act })}
                          className={`h-10 cursor-pointer rounded-[12px] border text-[13px] font-semibold capitalize ${
                            s.swipeDownAction === act
                              ? 'border-white bg-white text-black'
                              : 'border-white/[0.1] text-zinc-300'
                          }`}
                        >
                          {act}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="mb-1.5 text-[13px] font-semibold text-white">Double tap</div>
                    <div className="grid grid-cols-3 gap-2">
                      {(['search', 'zen', 'none'] as const).map((act) => (
                        <button
                          key={act}
                          type="button"
                          onClick={() => onUpdateSettings({ doubleTapAction: act })}
                          className={`h-10 cursor-pointer rounded-[12px] border text-[13px] font-semibold capitalize ${
                            s.doubleTapAction === act
                              ? 'border-white bg-white text-black'
                              : 'border-white/[0.1] text-zinc-300'
                          }`}
                        >
                          {act === 'zen' ? 'Zen mode' : act}
                        </button>
                      ))}
                    </div>
                  </div>
                </section>
              )}

              {tab === 'system' && (
                <section className="space-y-3">
                  {isNative && (
                    <button
                      type="button"
                      onClick={() => openDefaultHomeChooser()}
                      className="flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-[16px] bg-white text-[14px] font-bold text-black"
                    >
                      <Home className="h-4 w-4" />
                      <span>Set Fluix as Default Home App</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => exportLauncherBackup(state)}
                    className="flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-[14px] border border-white/[0.14] bg-white/[0.05] text-[13px] font-semibold text-white hover:bg-white/[0.1]"
                  >
                    <Download className="h-4 w-4" />
                    <span>Export layout backup (.json)</span>
                  </button>

                  {isNative && updateInfo && (
                    <div className="rounded-[18px] border border-white/[0.12] bg-white/[0.03] p-3.5">
                      <div className="flex items-center justify-between text-[12px]">
                        <span className="font-semibold text-white">Launcher updates</span>
                        <span className="font-mono text-zinc-400">
                          v{updateInfo.versionName} · {updateInfo.activeSha}
                        </span>
                      </div>
                      <p className="mt-1 text-[12px] text-zinc-400">
                        {updateInfo.message || 'Automatic OTA updates enabled.'}
                      </p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        {updateInfo.hasPendingReload ? (
                          <button
                            type="button"
                            onClick={() => reloadLauncherUpdate()}
                            className="flex h-9 cursor-pointer items-center gap-1.5 rounded-[10px] bg-white px-3.5 text-[12px] font-bold text-black"
                          >
                            <RefreshCw className="h-3.5 w-3.5" />
                            <span>Reload to update</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              checkLauncherUpdate();
                              setUpdateInfo(readUpdateInfo());
                            }}
                            className="flex h-9 cursor-pointer items-center gap-1.5 rounded-[10px] border border-white/[0.14] bg-white/[0.06] px-3.5 text-[12px] font-semibold text-white"
                          >
                            <RefreshCw className="h-3.5 w-3.5" />
                            <span>Check for updates</span>
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </section>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
