import { Check, Home, ImagePlus, Lock, RefreshCw, Sparkles, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { ChangeEvent, useEffect, useRef, useState } from 'react';
import { IconShape } from '../types';
import {
  FluixPrefs,
  MAX_APP_SIZE_PERCENT,
  MIN_APP_SIZE_PERCENT,
} from '../utils/fluixDefaults';
import { ACCEPTED_IMAGE_TYPES, readIconOrPhotoAsDataUrl } from '../utils/imageInput';
import {
  LauncherUpdateInfo,
  checkLauncherUpdate,
  isNativeLauncher,
  openDefaultHomeChooser,
  readUpdateInfo,
  reloadLauncherUpdate,
} from '../utils/launcherBridge';
import {
  LAUNCHER_ACCENTS,
  LAUNCHER_MOTION_SPEEDS,
  LAUNCHER_MOTION_STYLES,
  LAUNCHER_WALLPAPERS,
  LauncherAccent,
} from '../utils/launcherThemes';

interface LauncherSettingsSheetProps {
  isOpen: boolean;
  initialTab?: 'home' | 'look' | 'system';
  prefs: FluixPrefs;
  accent: LauncherAccent;
  onUpdatePrefs: (patch: Partial<FluixPrefs>) => void;
  onOpenStealth: () => void;
  onClose: () => void;
}

export function LauncherSettingsSheet({
  isOpen,
  initialTab = 'home',
  prefs,
  accent,
  onUpdatePrefs,
  onOpenStealth,
  onClose,
}: LauncherSettingsSheetProps) {
  const [tab, setTab] = useState<'home' | 'look' | 'system'>(initialTab);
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

  const handlePhotoWallpaper = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const dataUrl = await readIconOrPhotoAsDataUrl(file);
      onUpdatePrefs({ customPhotoWallpaper: dataUrl });
    } catch {
      // Ignore failed decode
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
                <p className="text-[12px] text-zinc-400">Fluix layout, accent, Stealth &amp; updates</p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-white/[0.12] bg-white/[0.06] text-zinc-300 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mb-4 grid grid-cols-3 gap-1 rounded-[14px] border border-white/[0.1] bg-black p-1">
              {(
                [
                  ['home', 'Layout & Size'],
                  ['look', 'Look & Motion'],
                  ['system', 'Stealth & Updates'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setTab(id)}
                  style={
                    tab === id ? { backgroundColor: accent.hex, color: accent.onAccentHex } : undefined
                  }
                  className={`h-9 cursor-pointer rounded-[10px] text-[12px] font-bold transition-colors ${
                    tab === id ? '' : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="no-scrollbar flex-1 space-y-4 overflow-y-auto pr-0.5">
              {tab === 'home' && (
                <>
                  {/* App Size (85% to 200%) */}
                  <section className="space-y-3 rounded-[18px] border border-white/[0.1] bg-white/[0.03] p-4">
                    <div className="flex items-center justify-between">
                      <span className="text-[13px] font-semibold text-white">App Size</span>
                      <span
                        style={{ color: accent.hex }}
                        className="font-mono text-[13px] font-bold tabular-nums"
                      >
                        {prefs.appSizePercent}%
                      </span>
                    </div>

                    <input
                      type="range"
                      min={MIN_APP_SIZE_PERCENT}
                      max={MAX_APP_SIZE_PERCENT}
                      step={1}
                      value={prefs.appSizePercent}
                      style={{ accentColor: accent.hex }}
                      onChange={(e) =>
                        onUpdatePrefs({ appSizePercent: parseInt(e.target.value, 10) })
                      }
                      className="glyph-slider w-full cursor-pointer"
                    />

                    <div className="grid grid-cols-4 gap-1.5">
                      {[85, 100, 140, 200].map((v) => (
                        <button
                          key={v}
                          type="button"
                          onClick={() => onUpdatePrefs({ appSizePercent: v })}
                          style={
                            prefs.appSizePercent === v
                              ? { backgroundColor: accent.hex, color: accent.onAccentHex }
                              : undefined
                          }
                          className={`h-8 cursor-pointer rounded-[10px] text-[12px] font-bold tabular-nums ${
                            prefs.appSizePercent === v
                              ? ''
                              : 'border border-white/[0.1] bg-white/[0.04] text-zinc-300'
                          }`}
                        >
                          {v}%
                        </button>
                      ))}
                    </div>
                  </section>

                  <section className="space-y-3 rounded-[18px] border border-white/[0.1] bg-white/[0.03] p-4">
                    <div className="text-[12px] font-bold uppercase tracking-wider text-zinc-400">
                      Home Grid
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <div className="mb-1 text-[11px] text-zinc-400">Columns</div>
                        <div className="grid grid-cols-3 gap-1">
                          {[4, 5, 6].map((c) => (
                            <button
                              key={c}
                              type="button"
                              onClick={() => onUpdatePrefs({ homeCols: c })}
                              style={
                                prefs.homeCols === c
                                  ? { backgroundColor: accent.hex, color: accent.onAccentHex }
                                  : undefined
                              }
                              className={`h-8 cursor-pointer rounded-[10px] text-[12px] font-bold ${
                                prefs.homeCols === c
                                  ? ''
                                  : 'border border-white/[0.1] text-zinc-300'
                              }`}
                            >
                              {c}
                            </button>
                          ))}
                        </div>
                      </div>
                      <div>
                        <div className="mb-1 text-[11px] text-zinc-400">Rows</div>
                        <div className="grid grid-cols-3 gap-1">
                          {[5, 6, 7].map((r) => (
                            <button
                              key={r}
                              type="button"
                              onClick={() => onUpdatePrefs({ homeRows: r })}
                              style={
                                prefs.homeRows === r
                                  ? { backgroundColor: accent.hex, color: accent.onAccentHex }
                                  : undefined
                              }
                              className={`h-8 cursor-pointer rounded-[10px] text-[12px] font-bold ${
                                prefs.homeRows === r
                                  ? ''
                                  : 'border border-white/[0.1] text-zinc-300'
                              }`}
                            >
                              {r}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  </section>

                  <section className="space-y-2.5 rounded-[18px] border border-white/[0.1] bg-white/[0.03] p-4">
                    {(
                      [
                        ['dockEnabled', 'Symmetrical Dock'],
                        ['invisibleDock', 'Invisible Dock (No fill or outline)'],
                        ['shortcutPinningEnabled', 'Shortcut Pinning Receiver'],
                        ['showSearchBar', 'Top search & Stealth bar'],
                        ['showDesktopLabels', 'Desktop labels'],
                        ['showDockLabels', 'Dock labels'],
                        ['glassIcons', 'Glassmorphic outlines'],
                        ['monoIcons', 'Monochrome icon filter'],
                      ] as const
                    ).map(([key, label]) => {
                      const active = prefs[key];
                      return (
                        <button
                          key={key}
                          type="button"
                          onClick={() => onUpdatePrefs({ [key]: !active })}
                          className="flex min-h-[38px] w-full cursor-pointer items-center justify-between text-left text-[13px] text-zinc-200"
                        >
                          <span>{label}</span>
                          <span
                            style={
                              active
                                ? { backgroundColor: accent.hex, color: accent.onAccentHex }
                                : undefined
                            }
                            className={`rounded-[9px] px-2.5 py-0.5 text-[11px] font-bold ${
                              active ? '' : 'bg-white/10 text-zinc-400'
                            }`}
                          >
                            {active ? 'On' : 'Off'}
                          </span>
                        </button>
                      );
                    })}

                    <div className="grid grid-cols-3 gap-1.5 pt-1">
                      {(['squircle', 'circle', 'square'] as IconShape[]).map((shape) => (
                        <button
                          key={shape}
                          type="button"
                          onClick={() => onUpdatePrefs({ iconShape: shape })}
                          style={
                            prefs.iconShape === shape
                              ? { backgroundColor: accent.hex, color: accent.onAccentHex }
                              : undefined
                          }
                          className={`h-9 cursor-pointer rounded-[10px] text-[12px] font-semibold capitalize ${
                            prefs.iconShape === shape
                              ? ''
                              : 'border border-white/[0.1] text-zinc-300'
                          }`}
                        >
                          {shape}
                        </button>
                      ))}
                    </div>
                  </section>
                </>
              )}

              {tab === 'look' && (
                <>
                  <section className="space-y-3 rounded-[18px] border border-white/[0.1] bg-white/[0.03] p-4">
                    <div className="flex items-center justify-between">
                      <span className="text-[13px] font-semibold text-white">UI Accent</span>
                      <span className="text-[12px] text-zinc-400">{accent.label}</span>
                    </div>
                    <div className="grid grid-cols-6 gap-2">
                      {LAUNCHER_ACCENTS.map((a) => {
                        const selected = a.id === prefs.accentId;
                        return (
                          <button
                            key={a.id}
                            type="button"
                            onClick={() => onUpdatePrefs({ accentId: a.id })}
                            className="flex min-h-[44px] cursor-pointer flex-col items-center justify-center gap-1"
                          >
                            <div
                              style={{ backgroundColor: a.hex }}
                              className={`flex h-9 w-9 items-center justify-center rounded-full ${
                                selected
                                  ? 'scale-110 ring-2 ring-white ring-offset-2 ring-offset-[#0a0a0b]'
                                  : 'opacity-75 hover:opacity-100'
                              }`}
                            >
                              {selected && (
                                <Check className="h-4 w-4" style={{ color: a.onAccentHex }} strokeWidth={2.8} />
                              )}
                            </div>
                            <span className="text-[10.5px] text-zinc-400">{a.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </section>

                  <section className="space-y-3 rounded-[18px] border border-white/[0.1] bg-white/[0.03] p-4">
                    <div className="text-[13px] font-semibold text-white">Backgrounds</div>
                    <div className="grid grid-cols-3 gap-2">
                      {LAUNCHER_WALLPAPERS.map((wp) => {
                        const active = !prefs.customPhotoWallpaper && prefs.backgroundId === wp.id;
                        return (
                          <button
                            key={wp.id}
                            type="button"
                            onClick={() =>
                              onUpdatePrefs({ backgroundId: wp.id, customPhotoWallpaper: undefined })
                            }
                            className="flex cursor-pointer flex-col text-left"
                          >
                            <div
                              style={{
                                background: wp.previewCss,
                                borderColor: active ? accent.hex : undefined,
                              }}
                              className={`relative aspect-[9/14] w-full rounded-[14px] border ${
                                active ? 'ring-2 ring-white/25' : 'border-white/[0.12]'
                              }`}
                            />
                            <span className="mt-1 truncate text-[11px] font-semibold text-white">
                              {wp.name}
                            </span>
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

                  <section className="space-y-3 rounded-[18px] border border-white/[0.1] bg-white/[0.03] p-4">
                    <div className="flex items-center justify-between">
                      <span className="text-[13px] font-semibold text-white">Animation &amp; Speed</span>
                      <Sparkles className="h-4 w-4" style={{ color: accent.hex }} />
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {LAUNCHER_MOTION_STYLES.map((st) => (
                        <button
                          key={st.id}
                          type="button"
                          onClick={() => onUpdatePrefs({ motionStyle: st.id })}
                          style={
                            prefs.motionStyle === st.id
                              ? { backgroundColor: accent.hex, color: accent.onAccentHex }
                              : undefined
                          }
                          className={`h-9 cursor-pointer rounded-[12px] px-3.5 text-[12px] font-semibold ${
                            prefs.motionStyle === st.id
                              ? ''
                              : 'border border-white/[0.1] bg-white/[0.04] text-zinc-300'
                          }`}
                        >
                          {st.label}
                        </button>
                      ))}
                    </div>

                    <div className="grid grid-cols-4 gap-1 rounded-[14px] border border-white/[0.08] bg-black p-1">
                      {LAUNCHER_MOTION_SPEEDS.map((sp) => (
                        <button
                          key={sp.id}
                          type="button"
                          onClick={() => onUpdatePrefs({ motionSpeed: sp.id })}
                          style={
                            prefs.motionSpeed === sp.id
                              ? { backgroundColor: accent.hex, color: accent.onAccentHex }
                              : undefined
                          }
                          className={`h-8 cursor-pointer rounded-[10px] text-[12px] font-bold tabular-nums ${
                            prefs.motionSpeed === sp.id ? '' : 'text-zinc-400'
                          }`}
                        >
                          {sp.shortLabel}
                        </button>
                      ))}
                    </div>
                  </section>
                </>
              )}

              {tab === 'system' && (
                <section className="space-y-3">
                  <div className="flex items-center justify-between rounded-[18px] border border-white/[0.12] bg-white/[0.03] p-4">
                    <div>
                      <div className="text-[13px] font-semibold text-white">Stealth Vault</div>
                      <div className="text-[11.5px] text-zinc-400">
                        {prefs.privatePackages.length} private apps hidden
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenStealth();
                      }}
                      style={{ backgroundColor: accent.hex, color: accent.onAccentHex }}
                      className="flex h-10 cursor-pointer items-center gap-1.5 rounded-[12px] px-3.5 text-[12.5px] font-bold"
                    >
                      <Lock className="h-3.5 w-3.5" />
                      <span>Open Stealth</span>
                    </button>
                  </div>

                  {isNative && (
                    <button
                      type="button"
                      onClick={() => openDefaultHomeChooser()}
                      style={{ backgroundColor: accent.hex, color: accent.onAccentHex }}
                      className="flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-[16px] text-[14px] font-bold"
                    >
                      <Home className="h-4 w-4" />
                      <span>Set Fluix as Default Home App</span>
                    </button>
                  )}

                  <div className="rounded-[18px] border border-white/[0.12] bg-white/[0.03] p-4">
                    <div className="flex items-center justify-between text-[12px]">
                      <span className="font-semibold text-white">In-App Self-Updater</span>
                      {updateInfo && (
                        <span className="font-mono text-zinc-400">
                          v{updateInfo.versionName} · {updateInfo.activeSha}
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-[12px] text-zinc-400">
                      {updateInfo?.message ||
                        'Checks releases & downloads updated launcher web bundles inside the app.'}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {updateInfo?.hasPendingReload ? (
                        <button
                          type="button"
                          onClick={() => reloadLauncherUpdate()}
                          style={{ backgroundColor: accent.hex, color: accent.onAccentHex }}
                          className="flex h-10 cursor-pointer items-center gap-1.5 rounded-[12px] px-3.5 text-[12px] font-bold"
                        >
                          <RefreshCw className="h-3.5 w-3.5" />
                          <span>Reload to update</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            checkLauncherUpdate();
                            if (isNative) setUpdateInfo(readUpdateInfo());
                          }}
                          className="flex h-10 cursor-pointer items-center gap-1.5 rounded-[12px] border border-white/[0.14] bg-white/[0.06] px-3.5 text-[12px] font-semibold text-white"
                        >
                          <RefreshCw className="h-3.5 w-3.5" />
                          <span>Check &amp; install in-app</span>
                        </button>
                      )}
                    </div>
                  </div>
                </section>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
