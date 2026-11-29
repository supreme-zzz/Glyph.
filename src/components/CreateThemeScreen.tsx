import {
  Check,
  Globe,
  ImagePlus,
  Layers,
  Palette,
  Sparkles,
  Upload,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { ChangeEvent, DragEvent, useCallback, useEffect, useId, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useMotionSettings } from '../context/MotionSettingsContext';
import { ANIMATION_SPEEDS, ANIMATION_STYLES } from '../data/animations';
import {
  COLOR_SCHEME_PRESETS,
  ColorSchemePreset,
  THEME_ACCENTS,
  THEME_VIBES,
  buildThemeAccent,
  harmonizeSchemeFromAccent,
} from '../data/themes';
import { WALLPAPER_PRESETS } from '../data/wallpapers';
import { WIDGET_CORNERS, WIDGET_FONTS, WIDGET_SURFACES } from '../data/widgets';
import {
  GlyphTheme,
  IconFilter,
  IconShape,
  ThemeAccent,
  ThemeAccentId,
  ThemeVibe,
  WallpaperMode,
} from '../types';
import { publishThemeToCommunity } from '../utils/communityApi';
import { triggerHaptic } from '../utils/haptics';
import {
  ACCEPTED_IMAGE_TYPES,
  extractImageFileFromDataTransfer,
  isEditableElement,
  readImageFileAsPickedImage,
} from '../utils/imageInput';
import { getElementAnimate, getElementInitial } from '../utils/transitions';
import { ScreenHeader } from './ScreenHeader';
import { ThemePhonePreview } from './ThemePhonePreview';

interface CreateThemeScreenProps {
  direction: number;
  initialTheme: GlyphTheme;
  themeAccent: ThemeAccent;
  onBack: () => void;
  onSaveTheme: (theme: GlyphTheme) => void;
  onMarkPublished: (
    localThemeId: string,
    docId: string,
    authorId: string,
    authorName: string
  ) => void;
  onApplyTheme: (theme: GlyphTheme) => void;
  onGoToSaved: () => void;
  onGoToCommunity: () => void;
}

const WALLPAPER_MODES: { id: WallpaperMode; label: string }[] = [
  { id: 'mesh', label: 'Gradient' },
  { id: 'photo', label: 'Photo' },
  { id: 'preset', label: 'Preset' },
];

const SHAPE_OPTIONS: { value: IconShape; label: string }[] = [
  { value: 'squircle', label: 'Squircle' },
  { value: 'circle', label: 'Circle' },
  { value: 'square', label: 'Square' },
];

const FILTER_OPTIONS: { value: IconFilter; label: string }[] = [
  { value: 'original', label: 'Original' },
  { value: 'bw', label: 'B&W' },
  { value: 'contrast', label: 'Contrast' },
  { value: 'invert', label: 'Invert' },
];

const WIDGET_PREVIEW_TYPES: {
  id: GlyphTheme['widgetType'];
  label: string;
}[] = [
  { id: 'clock', label: 'Clock' },
  { id: 'note', label: 'Note' },
  { id: 'battery', label: 'Battery' },
  { id: 'countdown', label: 'Countdown' },
  { id: 'calendar', label: 'Calendar' },
];

const MESH_PALETTES = [
  { name: 'Midnight Cobalt', base: '#070b14', g1: '#3b82f6', g2: '#1d4ed8' },
  { name: 'Emerald Dusk', base: '#050d0a', g1: '#10b981', g2: '#059669' },
  { name: 'Rose Velvet', base: '#12070c', g1: '#f43f5e', g2: '#fb7185' },
  { name: 'Amber Gold', base: '#0f0a05', g1: '#f59e0b', g2: '#d97706' },
  { name: 'Ultraviolet', base: '#0a0712', g1: '#8b5cf6', g2: '#ec4899' },
  { name: 'Pure Obsidian', base: '#09090b', g1: '#52525b', g2: '#27272a' },
];

async function compressPhotoForTheme(file: File): Promise<string> {
  const picked = await readImageFileAsPickedImage(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = () => reject(new Error('Could not read image'));
      i.src = picked.src;
    });

    const naturalW = img.naturalWidth || picked.width || 540;
    const naturalH = img.naturalHeight || picked.height || 960;
    const targetW = 540;
    const targetH = 960;
    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) return '';

    const imgRatio = naturalW / Math.max(1, naturalH);
    const boxRatio = targetW / targetH;
    let drawW = targetW;
    let drawH = targetH;
    if (imgRatio > boxRatio) {
      drawW = targetH * imgRatio;
    } else {
      drawH = targetW / imgRatio;
    }
    ctx.drawImage(img, (targetW - drawW) / 2, (targetH - drawH) / 2, drawW, drawH);

    let quality = 0.8;
    let dataUrl = canvas.toDataURL('image/jpeg', quality);
    while (dataUrl.length > 220000 && quality > 0.35) {
      quality -= 0.12;
      dataUrl = canvas.toDataURL('image/jpeg', quality);
    }
    return dataUrl;
  } finally {
    if (picked.src.startsWith('blob:')) {
      URL.revokeObjectURL(picked.src);
    }
  }
}

export function CreateThemeScreen({
  direction,
  initialTheme,
  themeAccent,
  onBack,
  onSaveTheme,
  onMarkPublished,
  onApplyTheme,
  onGoToSaved,
  onGoToCommunity,
}: CreateThemeScreenProps) {
  const { screenVariants, animationStyle, animationSpeed, durationScale } = useMotionSettings();
  const { user, signInWithGoogle, isSigningIn } = useAuth();
  const photoInputId = useId();

  const [draft, setDraft] = useState<GlyphTheme>(initialTheme);
  const [sectionTab, setSectionTab] = useState<'wallpaper' | 'style' | 'widgets'>('wallpaper');
  const [savedDialogOpen, setSavedDialogOpen] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadSuccess, setUploadSuccess] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [isDraggingPhoto, setIsDraggingPhoto] = useState(false);
  const [appliedLive, setAppliedLive] = useState(false);

  const liveAccent = buildThemeAccent(draft.accentId, draft.accentHex);

  const updateDraft = (patch: Partial<GlyphTheme>) => {
    setDraft((prev) => ({ ...prev, ...patch, updatedAt: Date.now() }));
  };

  const applyColorSchemePreset = (preset: ColorSchemePreset) => {
    triggerHaptic('light');
    setDraft((prev) => ({
      ...prev,
      accentId: preset.accentId,
      accentHex: preset.accentHex,
      wallpaper: {
        ...prev.wallpaper,
        mode: prev.wallpaper.mode === 'photo' ? 'photo' : 'mesh',
        baseHex: preset.baseHex,
        glow1Hex: preset.glow1Hex,
        glow2Hex: preset.glow2Hex,
      },
      iconStyle: {
        ...prev.iconStyle,
        plateColor: preset.plateColor,
      },
      widgetSurface: preset.widgetSurface,
      updatedAt: Date.now(),
    }));
  };

  const syncWallpaperToAccent = (accentHex: string) => {
    triggerHaptic('light');
    const harmonized = harmonizeSchemeFromAccent(accentHex);
    setDraft((prev) => ({
      ...prev,
      wallpaper: {
        ...prev.wallpaper,
        mode: prev.wallpaper.mode === 'photo' ? 'photo' : 'mesh',
        ...harmonized,
      },
      updatedAt: Date.now(),
    }));
  };

  const processWallpaperFile = useCallback(async (file: File) => {
    setPhotoError(null);
    try {
      const dataUrl = await compressPhotoForTheme(file);
      if (!dataUrl) {
        setPhotoError('Could not process that image.');
        return;
      }
      triggerHaptic('success');
      setDraft((prev) => ({
        ...prev,
        updatedAt: Date.now(),
        wallpaper: {
          ...prev.wallpaper,
          mode: 'photo',
          photoDataUrl: dataUrl,
        },
      }));
    } catch {
      setPhotoError('Could not read that photo. Please try another file.');
    }
  }, []);

  const handlePhotoPick = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    await processWallpaperFile(file);
  };

  const handlePhotoDrop = (e: DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    setIsDraggingPhoto(false);
    const file = extractImageFileFromDataTransfer(e.dataTransfer);
    if (file) {
      void processWallpaperFile(file);
    } else {
      setPhotoError('Drop an image file (PNG, JPG, or WebP).');
    }
  };

  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      if (sectionTab !== 'wallpaper' || isEditableElement(e.target)) return;
      const file = extractImageFileFromDataTransfer(e.clipboardData);
      if (file) {
        e.preventDefault();
        void processWallpaperFile(file);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && savedDialogOpen) {
        setSavedDialogOpen(false);
      }
    };
    window.addEventListener('paste', onPaste);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('paste', onPaste);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [sectionTab, savedDialogOpen, processWallpaperFile]);

  const handleSave = () => {
    triggerHaptic('success');
    const finalTheme: GlyphTheme = {
      ...draft,
      name: draft.name.trim() || 'My Custom Theme',
      description: draft.description.trim(),
      widgetQuote: draft.widgetQuote.trim() || 'Stay sharp.',
      updatedAt: Date.now(),
    };
    setDraft(finalTheme);
    onSaveTheme(finalTheme);
    setUploadSuccess(false);
    setUploadError(null);
    setSavedDialogOpen(true);
  };

  const handlePublishNow = async () => {
    setUploadError(null);
    let activeUser = user;
    if (!activeUser) {
      activeUser = await signInWithGoogle();
      if (!activeUser) return;
    }

    setIsUploading(true);
    triggerHaptic('medium');
    try {
      const docId = await publishThemeToCommunity(draft, activeUser);
      onMarkPublished(
        draft.id,
        docId,
        activeUser.uid,
        activeUser.displayName || 'Creator'
      );
      setDraft((prev) => ({
        ...prev,
        publishedDocId: docId,
        authorId: activeUser.uid,
        authorName: activeUser.displayName || 'Creator',
      }));
      setUploadSuccess(true);
      triggerHaptic('success');
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : 'Upload failed. Please try again.'
      );
    } finally {
      setIsUploading(false);
    }
  };

  const plateColors = ['#000000', '#18181b', '#ffffff', liveAccent.hex];

  return (
    <>
      <motion.div
        custom={direction}
        variants={screenVariants}
        initial="enter"
        animate="center"
        exit="exit"
        className="relative z-10 mx-auto flex min-h-[100dvh] w-full max-w-[480px] md:max-w-[880px] flex-col px-5 pt-2 pb-8"
      >
        <ScreenHeader
          title={initialTheme.createdAt === initialTheme.updatedAt ? 'Create Theme' : 'Edit Theme'}
          onBack={onBack}
          rightAction={
            <button
              type="button"
              onClick={() => {
                triggerHaptic('light');
                onApplyTheme(draft);
                setAppliedLive(true);
                window.setTimeout(() => setAppliedLive(false), 1800);
              }}
              className="flex h-11 cursor-pointer items-center gap-1.5 rounded-full border border-white/[0.1] bg-[#18181b] px-4 text-[13px] font-semibold whitespace-nowrap text-zinc-200 transition-colors hover:bg-[#232329]"
            >
              {appliedLive ? (
                <Check className="h-3.5 w-3.5" style={{ color: liveAccent.hex }} strokeWidth={2.5} />
              ) : (
                <Sparkles className="h-3.5 w-3.5" style={{ color: liveAccent.hex }} />
              )}
              <span>{appliedLive ? 'Applied' : 'Preview Live'}</span>
            </button>
          }
        />

        <div className="mt-4 flex flex-1 flex-col md:grid md:grid-cols-[296px_1fr] md:items-start md:gap-8">
          {/* Live Phone Mockup */}
          <motion.div
            initial={getElementInitial(animationStyle, 0)}
            animate={getElementAnimate(animationStyle, animationSpeed, 0)}
            className="mb-5 flex flex-col items-center justify-center rounded-[28px] border border-white/[0.08] bg-[#141416]/85 p-5 md:sticky md:top-[84px]"
          >
            <ThemePhonePreview theme={draft} />
            <div className="mt-3 flex items-center gap-2 text-[12px] font-medium text-zinc-400">
              <span className="truncate max-w-[160px] font-semibold text-zinc-200">
                {draft.name.trim() || 'My Custom Theme'}
              </span>
              <span aria-hidden="true">·</span>
              <span className="capitalize">{draft.vibe}</span>
            </div>
          </motion.div>

          {/* Composer Controls */}
          <motion.div
            initial={getElementInitial(animationStyle, 1)}
            animate={getElementAnimate(animationStyle, animationSpeed, 1)}
            className="flex flex-1 flex-col gap-5"
          >
            {/* Theme Name & Vibe */}
            <section className="rounded-[22px] border border-white/[0.08] bg-[#141416] p-4 space-y-3.5">
              <div>
                <label
                  htmlFor="create-theme-name"
                  className="mb-1.5 block text-[12px] font-semibold text-zinc-400"
                >
                  Theme Name
                </label>
                <input
                  id="create-theme-name"
                  type="text"
                  maxLength={48}
                  value={draft.name}
                  placeholder="Midnight Cobalt"
                  onChange={(e) => updateDraft({ name: e.target.value })}
                  className="h-11 w-full rounded-[14px] border border-white/[0.1] bg-[#0b0b0c] px-3.5 text-[15px] font-semibold text-white placeholder:text-zinc-600 focus:border-white/30 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="create-theme-desc"
                  className="mb-1.5 block text-[12px] font-semibold text-zinc-400"
                >
                  Short Notes (optional)
                </label>
                <input
                  id="create-theme-desc"
                  type="text"
                  maxLength={140}
                  value={draft.description}
                  placeholder="Clean matte tiles with cobalt glow…"
                  onChange={(e) => updateDraft({ description: e.target.value })}
                  className="h-10 w-full rounded-[14px] border border-white/[0.09] bg-[#0b0b0c] px-3.5 text-[13px] text-zinc-200 placeholder:text-zinc-600 focus:border-white/30 focus:outline-none"
                />
              </div>

              <div>
                <span className="mb-2 block text-[12px] font-semibold text-zinc-400">Vibe</span>
                <div className="no-scrollbar flex gap-2 overflow-x-auto pb-0.5 sm:flex-wrap sm:overflow-visible">
                  {THEME_VIBES.map((v) => {
                    const active = draft.vibe === v.id;
                    return (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => {
                          triggerHaptic('light');
                          updateDraft({ vibe: v.id as ThemeVibe });
                        }}
                        style={
                          active
                            ? { backgroundColor: liveAccent.hex, color: liveAccent.onAccentHex }
                            : undefined
                        }
                        className={`h-9 shrink-0 cursor-pointer rounded-full px-3.5 text-[12px] font-semibold whitespace-nowrap transition-colors ${
                          active
                            ? ''
                            : 'border border-white/[0.08] bg-[#1a1a1d] text-zinc-300 hover:bg-[#232328]'
                        }`}
                      >
                        {v.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </section>

            {/* Studio Category Switcher */}
            <div className="grid grid-cols-3 gap-1 rounded-[18px] border border-white/[0.08] bg-[#141416] p-1">
              {[
                { id: 'wallpaper' as const, label: 'Wallpaper', icon: ImagePlus },
                { id: 'style' as const, label: 'Colors & Icons', icon: Palette },
                { id: 'widgets' as const, label: 'Widget & Motion', icon: Layers },
              ].map((tab) => {
                const Icon = tab.icon;
                const active = sectionTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      triggerHaptic('light');
                      setSectionTab(tab.id);
                    }}
                    style={
                      active
                        ? { backgroundColor: themeAccent.hex, color: themeAccent.onAccentHex }
                        : undefined
                    }
                    className={`flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-[14px] px-2 text-[12px] font-bold whitespace-nowrap transition-colors ${
                      active ? '' : 'text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Tab 1: Wallpaper Studio */}
            {sectionTab === 'wallpaper' && (
              <section className="rounded-[22px] border border-white/[0.08] bg-[#141416] p-4 space-y-4">
                <div className="grid grid-cols-3 gap-1 rounded-[14px] border border-white/[0.08] bg-[#0b0b0c] p-1">
                  {WALLPAPER_MODES.map((m) => {
                    const active = draft.wallpaper.mode === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => {
                          triggerHaptic('light');
                          updateDraft({
                            wallpaper: { ...draft.wallpaper, mode: m.id },
                          });
                        }}
                        className={`h-9 cursor-pointer rounded-[10px] text-[12px] font-bold transition-colors ${
                          active ? 'bg-white/[0.14] text-white' : 'text-zinc-400 hover:text-zinc-200'
                        }`}
                      >
                        {m.label}
                      </button>
                    );
                  })}
                </div>

                {draft.wallpaper.mode === 'mesh' && (
                  <div className="space-y-4">
                    <div>
                      <span className="mb-2 block text-[12px] font-semibold text-zinc-400">
                        Quick Mesh Palettes
                      </span>
                      <div className="grid grid-cols-3 gap-2">
                        {MESH_PALETTES.map((p) => (
                          <button
                            key={p.name}
                            type="button"
                            onClick={() => {
                              triggerHaptic('light');
                              updateDraft({
                                wallpaper: {
                                  ...draft.wallpaper,
                                  mode: 'mesh',
                                  baseHex: p.base,
                                  glow1Hex: p.g1,
                                  glow2Hex: p.g2,
                                },
                              });
                            }}
                            className="flex cursor-pointer items-center gap-2 rounded-[14px] border border-white/[0.08] bg-[#1a1a1d] px-2.5 py-2 text-left hover:border-white/25"
                          >
                            <span
                              style={{
                                background: `linear-gradient(135deg, ${p.g1}, ${p.g2})`,
                              }}
                              className="h-5 w-5 shrink-0 rounded-full border border-white/20"
                            />
                            <span className="truncate text-[11px] font-semibold text-zinc-200">
                              {p.name}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-3 border-t border-white/[0.07] pt-3.5">
                      {[
                        { key: 'baseHex' as const, label: 'Base BG' },
                        { key: 'glow1Hex' as const, label: 'Top Glow' },
                        { key: 'glow2Hex' as const, label: 'Bottom Glow' },
                      ].map((field) => (
                        <label
                          key={field.key}
                          className="flex cursor-pointer flex-col gap-1.5 rounded-[14px] border border-white/[0.08] bg-[#0b0b0c] p-2.5"
                        >
                          <span className="text-[11px] font-semibold text-zinc-400">
                            {field.label}
                          </span>
                          <div className="flex items-center gap-2">
                            <input
                              type="color"
                              value={draft.wallpaper[field.key]}
                              onChange={(e) =>
                                updateDraft({
                                  wallpaper: {
                                    ...draft.wallpaper,
                                    [field.key]: e.target.value,
                                  },
                                })
                              }
                              className="h-7 w-7 cursor-pointer rounded-md border-0 bg-transparent p-0"
                            />
                            <span className="font-mono text-[11px] text-zinc-300 uppercase">
                              {draft.wallpaper[field.key]}
                            </span>
                          </div>
                        </label>
                      ))}
                    </div>
                  </div>
                )}

                {draft.wallpaper.mode === 'photo' && (
                  <div className="space-y-3">
                    <input
                      id={photoInputId}
                      type="file"
                      accept={ACCEPTED_IMAGE_TYPES}
                      onChange={handlePhotoPick}
                      className="sr-only"
                    />
                    <label
                      htmlFor={photoInputId}
                      onDragOver={(e) => {
                        e.preventDefault();
                        setIsDraggingPhoto(true);
                      }}
                      onDragLeave={() => setIsDraggingPhoto(false)}
                      onDrop={handlePhotoDrop}
                      style={isDraggingPhoto ? { borderColor: liveAccent.hex } : undefined}
                      className={`flex min-h-[120px] cursor-pointer flex-col items-center justify-center rounded-[18px] border border-dashed bg-[#0b0b0c] p-5 text-center transition-colors hover:border-white/35 ${
                        isDraggingPhoto ? 'border-white/55 bg-[#15151a]' : 'border-white/[0.16]'
                      }`}
                    >
                      <ImagePlus className="mb-2 h-6 w-6 text-zinc-300" />
                      <span className="text-[14px] font-bold text-white">
                        {isDraggingPhoto
                          ? 'Drop photo here'
                          : draft.wallpaper.photoDataUrl
                          ? 'Change, drop, or paste photo'
                          : 'Pick, drop, or paste photo (Ctrl+V)'}
                      </span>
                      <span className="mt-1 text-[12px] text-zinc-500">
                        Automatically sized & compressed for Community uploads
                      </span>
                    </label>
                    {photoError && (
                      <p className="text-[12px] font-medium text-red-400">{photoError}</p>
                    )}
                  </div>
                )}

                {draft.wallpaper.mode === 'preset' && (
                  <div className="grid grid-cols-3 gap-2.5">
                    {WALLPAPER_PRESETS.map((wp) => {
                      const active = draft.wallpaper.presetId === wp.id;
                      return (
                        <button
                          key={wp.id}
                          type="button"
                          onClick={() => {
                            triggerHaptic('light');
                            updateDraft({
                              wallpaper: {
                                ...draft.wallpaper,
                                mode: 'preset',
                                presetId: wp.id,
                              },
                            });
                          }}
                          className="flex cursor-pointer flex-col text-left"
                        >
                          <div
                            style={{
                              background: wp.previewCss,
                              borderColor: active ? liveAccent.hex : undefined,
                            }}
                            className={`relative aspect-[9/14] w-full rounded-[14px] border ${
                              active ? 'ring-2 ring-white/25' : 'border-white/[0.12]'
                            }`}
                          >
                            {active && (
                              <span
                                style={{
                                  backgroundColor: liveAccent.hex,
                                  color: liveAccent.onAccentHex,
                                }}
                                className="absolute top-1.5 right-1.5 flex h-5 w-5 items-center justify-center rounded-full"
                              >
                                <Check className="h-3 w-3" strokeWidth={2.8} />
                              </span>
                            )}
                          </div>
                          <span className="mt-1 truncate text-[11px] font-semibold text-zinc-200">
                            {wp.name}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </section>
            )}

            {/* Tab 2: Colors & Icon Style */}
            {sectionTab === 'style' && (
              <section className="rounded-[22px] border border-white/[0.08] bg-[#141416] p-4 space-y-4">
                <div>
                  <div className="mb-2.5 flex items-center justify-between gap-2">
                    <span className="text-[12px] font-semibold text-zinc-300">
                      Color Scheme
                    </span>
                    <button
                      type="button"
                      onClick={() => syncWallpaperToAccent(liveAccent.hex)}
                      className="cursor-pointer rounded-full border border-white/[0.1] bg-[#1c1c21] px-2.5 py-1 text-[11px] font-semibold text-zinc-200 transition-colors hover:bg-[#27272e]"
                    >
                      Sync wallpaper to accent
                    </button>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {COLOR_SCHEME_PRESETS.map((preset) => {
                      const active =
                        draft.accentHex.toLowerCase() === preset.accentHex.toLowerCase() &&
                        draft.iconStyle.plateColor.toLowerCase() === preset.plateColor.toLowerCase() &&
                        draft.wallpaper.baseHex.toLowerCase() === preset.baseHex.toLowerCase();
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => applyColorSchemePreset(preset)}
                          style={active ? { borderColor: preset.accentHex } : undefined}
                          className={`flex cursor-pointer items-center gap-2 rounded-[14px] border px-2.5 py-2 text-left transition-colors ${
                            active
                              ? 'bg-white/[0.08]'
                              : 'border-white/[0.08] bg-[#1a1a1d] hover:border-white/25'
                          }`}
                        >
                          <span
                            style={{
                              background: `linear-gradient(135deg, ${preset.accentHex}, ${preset.glow2Hex})`,
                            }}
                            className="h-5 w-5 shrink-0 rounded-full border border-white/25"
                          />
                          <span className="truncate text-[11px] font-semibold text-zinc-200">
                            {preset.name}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="border-t border-white/[0.07] pt-3.5">
                  <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[12px] font-semibold text-zinc-300">
                      Theme Accent Color
                    </span>
                    <div className="flex items-center gap-2">
                      <label className="flex cursor-pointer items-center gap-1.5 rounded-[10px] border border-white/[0.1] bg-[#0b0b0c] px-2 py-1 text-[11px] font-semibold text-zinc-300">
                        <input
                          type="color"
                          aria-label="Custom accent color"
                          value={liveAccent.hex}
                          onChange={(e) =>
                            updateDraft({
                              accentId: 'custom',
                              accentHex: e.target.value,
                            })
                          }
                          className="h-5 w-5 cursor-pointer rounded border-0 bg-transparent p-0"
                        />
                        <span className="font-mono uppercase">{liveAccent.hex}</span>
                      </label>
                    </div>
                  </div>

                  <div className="grid grid-cols-6 gap-2">
                    {THEME_ACCENTS.map((acc) => {
                      const active =
                        draft.accentId === acc.id ||
                        draft.accentHex.toLowerCase() === acc.hex.toLowerCase();
                      return (
                        <button
                          key={acc.id}
                          type="button"
                          onClick={() => {
                            triggerHaptic('light');
                            updateDraft({
                              accentId: acc.id as ThemeAccentId,
                              accentHex: acc.hex,
                            });
                          }}
                          className="flex min-h-[44px] cursor-pointer flex-col items-center justify-center gap-1"
                        >
                          <div
                            style={{ backgroundColor: acc.hex }}
                            className={`flex h-8 w-8 items-center justify-center rounded-full ${
                              active
                                ? 'scale-110 ring-2 ring-white ring-offset-2 ring-offset-[#141416]'
                                : 'opacity-75 hover:opacity-100'
                            }`}
                          >
                            {active && (
                              <Check
                                className="h-3.5 w-3.5"
                                style={{ color: acc.onAccentHex }}
                                strokeWidth={2.8}
                              />
                            )}
                          </div>
                          <span className="text-[10px] text-zinc-400">{acc.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Icon Shape */}
                <div className="border-t border-white/[0.07] pt-3.5">
                  <span className="mb-2 block text-[12px] font-semibold text-zinc-400">
                    Icon Shape
                  </span>
                  <div className="grid grid-cols-3 gap-1 rounded-[14px] border border-white/[0.08] bg-[#0b0b0c] p-1">
                    {SHAPE_OPTIONS.map((opt) => {
                      const active = draft.iconStyle.shape === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => {
                            triggerHaptic('light');
                            updateDraft({
                              iconStyle: { ...draft.iconStyle, shape: opt.value },
                            });
                          }}
                          style={
                            active
                              ? { backgroundColor: liveAccent.hex, color: liveAccent.onAccentHex }
                              : undefined
                          }
                          className={`h-9 cursor-pointer rounded-[10px] text-[12px] font-bold ${
                            active ? '' : 'text-zinc-400 hover:text-zinc-200'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Icon Filter */}
                <div>
                  <span className="mb-2 block text-[12px] font-semibold text-zinc-400">
                    Icon Tone
                  </span>
                  <div className="grid grid-cols-4 gap-1 rounded-[14px] border border-white/[0.08] bg-[#0b0b0c] p-1">
                    {FILTER_OPTIONS.map((opt) => {
                      const active = draft.iconStyle.filter === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => {
                            triggerHaptic('light');
                            updateDraft({
                              iconStyle: { ...draft.iconStyle, filter: opt.value },
                            });
                          }}
                          style={
                            active
                              ? { backgroundColor: liveAccent.hex, color: liveAccent.onAccentHex }
                              : undefined
                          }
                          className={`h-8 cursor-pointer rounded-[10px] text-[12px] font-bold ${
                            active ? '' : 'text-zinc-400 hover:text-zinc-200'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Plate & Rim */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.07] pt-3.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[12px] font-semibold text-zinc-300">Plate</span>
                    {plateColors.map((hex) => {
                      const selected =
                        draft.iconStyle.plateColor.toLowerCase() === hex.toLowerCase();
                      return (
                        <button
                          key={hex}
                          type="button"
                          aria-label={`Plate color ${hex}`}
                          onClick={() => {
                            triggerHaptic('light');
                            updateDraft({
                              iconStyle: { ...draft.iconStyle, plateColor: hex },
                            });
                          }}
                          style={{ backgroundColor: hex }}
                          className={`h-6 w-6 cursor-pointer rounded-full border border-white/25 ${
                            selected
                              ? 'ring-2 ring-white ring-offset-2 ring-offset-[#141416]'
                              : 'opacity-70'
                          }`}
                        />
                      );
                    })}
                    <label
                      title="Custom plate color"
                      className="flex cursor-pointer items-center gap-1.5 rounded-full border border-white/[0.12] bg-[#0b0b0c] px-2 py-0.5 text-[11px] font-semibold text-zinc-300"
                    >
                      <input
                        type="color"
                        aria-label="Custom icon plate color"
                        value={draft.iconStyle.plateColor}
                        onChange={(e) =>
                          updateDraft({
                            iconStyle: { ...draft.iconStyle, plateColor: e.target.value },
                          })
                        }
                        className="h-4 w-4 cursor-pointer rounded border-0 bg-transparent p-0"
                      />
                      <span className="font-mono uppercase">{draft.iconStyle.plateColor}</span>
                    </label>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={draft.iconStyle.rimBorder}
                    onClick={() => {
                      triggerHaptic('light');
                      updateDraft({
                        iconStyle: {
                          ...draft.iconStyle,
                          rimBorder: !draft.iconStyle.rimBorder,
                        },
                      });
                    }}
                    className="flex cursor-pointer items-center gap-2"
                  >
                    <span className="text-[12px] font-semibold text-zinc-300">Rim border</span>
                    <div
                      style={
                        draft.iconStyle.rimBorder
                          ? { backgroundColor: liveAccent.hex }
                          : undefined
                      }
                      className={`flex h-6 w-10 items-center rounded-full p-0.5 transition-colors ${
                        draft.iconStyle.rimBorder ? '' : 'bg-white/15'
                      }`}
                    >
                      <div
                        className={`h-5 w-5 rounded-full transition-transform ${
                          draft.iconStyle.rimBorder
                            ? 'translate-x-4 bg-[#0b0b0c]'
                            : 'translate-x-0 bg-zinc-400'
                        }`}
                      />
                    </div>
                  </button>
                </div>
              </section>
            )}

            {/* Tab 3: Starter Widget & Motion */}
            {sectionTab === 'widgets' && (
              <section className="rounded-[22px] border border-white/[0.08] bg-[#141416] p-4 space-y-4">
                <div>
                  <span className="mb-2 block text-[12px] font-semibold text-zinc-400">
                    Featured Widget
                  </span>
                  <div className="no-scrollbar flex gap-2 overflow-x-auto pb-0.5 sm:flex-wrap sm:overflow-visible">
                    {WIDGET_PREVIEW_TYPES.map((w) => {
                      const active = draft.widgetType === w.id;
                      return (
                        <button
                          key={w.id}
                          type="button"
                          onClick={() => {
                            triggerHaptic('light');
                            updateDraft({ widgetType: w.id });
                          }}
                          style={
                            active
                              ? { backgroundColor: liveAccent.hex, color: liveAccent.onAccentHex }
                              : undefined
                          }
                          className={`h-9 shrink-0 cursor-pointer rounded-full px-3.5 text-[12px] font-semibold whitespace-nowrap ${
                            active
                              ? ''
                              : 'border border-white/[0.08] bg-[#1a1a1d] text-zinc-300'
                          }`}
                        >
                          {w.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="create-widget-quote"
                    className="mb-1.5 block text-[12px] font-semibold text-zinc-400"
                  >
                    Widget Quote / Label
                  </label>
                  <input
                    id="create-widget-quote"
                    type="text"
                    maxLength={48}
                    value={draft.widgetQuote}
                    placeholder="Stay sharp."
                    onChange={(e) => updateDraft({ widgetQuote: e.target.value })}
                    className="h-10 w-full rounded-[14px] border border-white/[0.09] bg-[#0b0b0c] px-3.5 text-[13px] font-medium text-white focus:border-white/30 focus:outline-none"
                  />
                </div>

                <div>
                  <span className="mb-2 block text-[12px] font-semibold text-zinc-400">
                    Widget Surface
                  </span>
                  <div className="grid grid-cols-5 gap-1 rounded-[14px] border border-white/[0.08] bg-[#0b0b0c] p-1">
                    {WIDGET_SURFACES.map((s) => {
                      const active = draft.widgetSurface === s.id;
                      return (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => {
                            triggerHaptic('light');
                            updateDraft({ widgetSurface: s.id });
                          }}
                          style={
                            active
                              ? { backgroundColor: liveAccent.hex, color: liveAccent.onAccentHex }
                              : undefined
                          }
                          className={`h-8 cursor-pointer rounded-[10px] text-[11px] font-bold ${
                            active ? '' : 'text-zinc-400 hover:text-zinc-200'
                          }`}
                        >
                          {s.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <span className="mb-1.5 block text-[12px] font-semibold text-zinc-400">
                      Widget Font
                    </span>
                    <div className="grid grid-cols-3 gap-1 rounded-[12px] border border-white/[0.08] bg-[#0b0b0c] p-1">
                      {WIDGET_FONTS.map((f) => (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => updateDraft({ widgetFont: f.id })}
                          className={`h-8 cursor-pointer rounded-[8px] text-[11px] font-semibold ${
                            draft.widgetFont === f.id
                              ? 'bg-white/[0.14] text-white'
                              : 'text-zinc-400'
                          }`}
                        >
                          {f.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <span className="mb-1.5 block text-[12px] font-semibold text-zinc-400">
                      Widget Corners
                    </span>
                    <div className="grid grid-cols-3 gap-1 rounded-[12px] border border-white/[0.08] bg-[#0b0b0c] p-1">
                      {WIDGET_CORNERS.map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => updateDraft({ widgetCorners: c.id })}
                          className={`h-8 cursor-pointer rounded-[8px] text-[11px] font-semibold ${
                            draft.widgetCorners === c.id
                              ? 'bg-white/[0.14] text-white'
                              : 'text-zinc-400'
                          }`}
                        >
                          {c.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="border-t border-white/[0.07] pt-3.5 space-y-3">
                  <div>
                    <span className="mb-2 block text-[12px] font-semibold text-zinc-400">
                      Motion Style
                    </span>
                    <div className="no-scrollbar flex gap-2 overflow-x-auto pb-0.5 sm:flex-wrap sm:overflow-visible">
                      {ANIMATION_STYLES.map((st) => {
                        const active = draft.animationStyle === st.id;
                        return (
                          <button
                            key={st.id}
                            type="button"
                            onClick={() => updateDraft({ animationStyle: st.id })}
                            style={
                              active
                                ? { backgroundColor: liveAccent.hex, color: liveAccent.onAccentHex }
                                : undefined
                            }
                            className={`h-8 shrink-0 cursor-pointer rounded-full px-3 text-[12px] font-semibold ${
                              active ? '' : 'border border-white/[0.08] bg-[#1a1a1d] text-zinc-300'
                            }`}
                          >
                            {st.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <span className="mb-2 block text-[12px] font-semibold text-zinc-400">
                      Motion Speed
                    </span>
                    <div className="grid grid-cols-4 gap-1 rounded-[12px] border border-white/[0.08] bg-[#0b0b0c] p-1">
                      {ANIMATION_SPEEDS.map((sp) => (
                        <button
                          key={sp.id}
                          type="button"
                          onClick={() => updateDraft({ animationSpeed: sp.id })}
                          className={`h-8 cursor-pointer rounded-[8px] text-[12px] font-bold tabular-nums ${
                            draft.animationSpeed === sp.id
                              ? 'bg-white/[0.14] text-white'
                              : 'text-zinc-400'
                          }`}
                        >
                          {sp.shortLabel}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </section>
            )}

            {/* Save CTA */}
            <div className="sticky bottom-0 -mx-5 mt-auto bg-gradient-to-t from-[#0b0b0c] via-[#0b0b0c]/95 to-transparent px-5 pt-4 pb-2 md:static md:mx-0 md:bg-none md:px-0 md:pt-2">
              <button
                type="button"
                onClick={handleSave}
                style={{
                  backgroundColor: liveAccent.hex,
                  color: liveAccent.onAccentHex,
                  boxShadow: liveAccent.glowShadow,
                }}
                className="flex h-[56px] w-full cursor-pointer items-center justify-center gap-2 rounded-[22px] px-6 text-[16px] font-bold transition-transform duration-150 active:scale-[0.97]"
              >
                <Check className="h-5 w-5" strokeWidth={2.5} />
                <span>Save to Others · Saved</span>
              </button>
            </div>
          </motion.div>
        </div>
      </motion.div>

      {/* Post-save Sheet: Go to Saved or Upload straight to Community */}
      <AnimatePresence>
        {savedDialogOpen && (
          <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSavedDialogOpen(false)}
              className="fixed inset-0 bg-black/60"
            />
            <motion.div
              initial={{ y: 40, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 40, opacity: 0 }}
              transition={{ duration: 0.2 * durationScale }}
              className="relative z-10 w-full max-w-[420px] rounded-t-[30px] border border-white/[0.12] bg-[#141416] p-6 sm:rounded-[30px]"
            >
              <div className="flex items-center gap-3">
                <div
                  style={{
                    backgroundColor: liveAccent.hex,
                    color: liveAccent.onAccentHex,
                  }}
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl"
                >
                  <Check className="h-5 w-5" strokeWidth={2.8} />
                </div>
                <div>
                  <h3 className="text-[19px] font-bold text-white">Saved to Others</h3>
                  <p className="text-[13px] text-zinc-400">
                    “{draft.name}” is now in Others → Saved.
                  </p>
                </div>
              </div>

              {uploadError && (
                <p className="mt-3 rounded-xl bg-red-500/15 px-3 py-2 text-[12px] text-red-300">
                  {uploadError}
                </p>
              )}

              <div className="mt-5 flex flex-col gap-2.5">
                {uploadSuccess ? (
                  <button
                    type="button"
                    onClick={() => {
                      setSavedDialogOpen(false);
                      onGoToCommunity();
                    }}
                    style={{
                      backgroundColor: liveAccent.hex,
                      color: liveAccent.onAccentHex,
                    }}
                    className="flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-[18px] text-[14px] font-bold"
                  >
                    <Globe className="h-4 w-4" />
                    <span>Uploaded! View in Community</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={isUploading || isSigningIn}
                    onClick={() => {
                      void handlePublishNow();
                    }}
                    style={{
                      backgroundColor: liveAccent.hex,
                      color: liveAccent.onAccentHex,
                    }}
                    className="flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-[18px] text-[14px] font-bold disabled:opacity-60"
                  >
                    <Upload className="h-4 w-4" />
                    <span>
                      {isSigningIn
                        ? 'Signing in…'
                        : isUploading
                        ? 'Uploading…'
                        : draft.publishedDocId
                        ? 'Update in Community'
                        : user
                        ? 'Upload to Community'
                        : 'Sign in & Upload to Community'}
                    </span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    onApplyTheme(draft);
                    setSavedDialogOpen(false);
                    onGoToSaved();
                  }}
                  className="flex h-12 w-full cursor-pointer items-center justify-center rounded-[18px] border border-white/[0.1] bg-[#1c1c20] text-[14px] font-semibold text-white hover:bg-[#242429]"
                >
                  Apply & Open Saved
                </button>

                <button
                  type="button"
                  onClick={() => setSavedDialogOpen(false)}
                  className="flex h-10 w-full cursor-pointer items-center justify-center text-[13px] font-medium text-zinc-400 hover:text-white"
                >
                  Keep editing
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
