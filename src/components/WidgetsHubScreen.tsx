import {
  BookmarkPlus,
  Check,
  Copy,
  Globe,
  Home,
  Layers,
  Palette,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
  Upload,
  Wand2,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useMotionSettings } from '../context/MotionSettingsContext';
import { WallpaperPreset } from '../data/wallpapers';
import { WIDGET_TEMPLATES, getWidgetTemplateLabel } from '../data/widgets';
import { useWidgetLiveState } from '../hooks/useWidgetLiveState';
import {
  GlyphTheme,
  OthersTab,
  SavedShortcut,
  ThemeAccent,
  WidgetConfig,
  WidgetType,
} from '../types';
import { publishThemeToCommunity } from '../utils/communityApi';
import { triggerHaptic } from '../utils/haptics';
import { getElementAnimate, getElementInitial } from '../utils/transitions';
import { ScreenHeader } from './ScreenHeader';
import { ThemePhonePreview } from './ThemePhonePreview';
import { WidgetRenderer, WidgetTypeIcon } from './WidgetRenderer';

interface WidgetsHubScreenProps {
  direction: number;
  activeTab: OthersTab;
  savedWidgets: WidgetConfig[];
  savedShortcuts: SavedShortcut[];
  savedThemes: GlyphTheme[];
  themeAccent: ThemeAccent;
  activeWallpaper: WallpaperPreset;
  onChangeTab: (tab: OthersTab) => void;
  onBack: () => void;
  onMainMenu: () => void;
  onCreateWidget: (type: WidgetType) => void;
  onEditWidget: (widget: WidgetConfig) => void;
  onDuplicateWidget: (widget: WidgetConfig) => void;
  onDeleteWidget: (id: string) => void;
  onSelectSavedShortcut: (shortcut: SavedShortcut) => void;
  onOpenThemes: () => void;
  onCreateTheme: () => void;
  onCaptureCurrentAsTheme: () => void;
  onEditTheme: (theme: GlyphTheme) => void;
  onApplyTheme: (theme: GlyphTheme) => void;
  onDeleteTheme: (id: string) => void;
  onMarkPublished: (
    localThemeId: string,
    docId: string,
    authorId: string,
    authorName: string
  ) => void;
  onOpenCommunity: () => void;
}

export function WidgetsHubScreen({
  direction,
  activeTab,
  savedWidgets,
  savedShortcuts,
  savedThemes,
  themeAccent,
  activeWallpaper,
  onChangeTab,
  onBack,
  onMainMenu,
  onCreateWidget,
  onEditWidget,
  onDuplicateWidget,
  onDeleteWidget,
  onSelectSavedShortcut,
  onOpenThemes,
  onCreateTheme,
  onCaptureCurrentAsTheme,
  onEditTheme,
  onApplyTheme,
  onDeleteTheme,
  onMarkPublished,
  onOpenCommunity,
}: WidgetsHubScreenProps) {
  const { screenVariants, animationStyle, animationSpeed } = useMotionSettings();
  const { user, signInWithGoogle, isSigningIn } = useAuth();
  const liveState = useWidgetLiveState();

  const [uploadingId, setUploadingId] = useState<string | null>(null);
  const [appliedId, setAppliedId] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const totalSavedCount = savedThemes.length + savedShortcuts.length + savedWidgets.length;

  const handleUploadTheme = async (theme: GlyphTheme) => {
    setUploadError(null);
    let activeUser = user;
    if (!activeUser) {
      activeUser = await signInWithGoogle();
      if (!activeUser) return;
    }

    setUploadingId(theme.id);
    triggerHaptic('medium');
    try {
      const docId = await publishThemeToCommunity(theme, activeUser);
      onMarkPublished(
        theme.id,
        docId,
        activeUser.uid,
        activeUser.displayName || 'Creator'
      );
      triggerHaptic('success');
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : 'Could not upload theme to Community.'
      );
    } finally {
      setUploadingId(null);
    }
  };

  return (
    <motion.div
      custom={direction}
      variants={screenVariants}
      initial="enter"
      animate="center"
      exit="exit"
      className="relative z-10 mx-auto flex min-h-[100dvh] w-full max-w-[480px] md:max-w-[780px] flex-col overflow-x-hidden px-4 sm:px-5 pt-2 pb-10"
    >
      <ScreenHeader
        title="Others"
        onBack={onBack}
        rightAction={
          activeTab === 'saved' ? (
            <button
              type="button"
              onClick={() => {
                triggerHaptic('medium');
                onCreateTheme();
              }}
              style={{
                backgroundColor: themeAccent.hex,
                color: themeAccent.onAccentHex,
              }}
              className="flex h-10 cursor-pointer items-center gap-1.5 rounded-full px-3.5 text-[12px] font-bold whitespace-nowrap"
            >
              <Wand2 className="h-3.5 w-3.5 shrink-0" />
              <span>Create Theme</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                triggerHaptic('light');
                onMainMenu();
              }}
              className="flex h-10 cursor-pointer items-center gap-1.5 rounded-full border border-white/[0.12] bg-[#18181b] px-3.5 text-[12px] font-semibold whitespace-nowrap text-zinc-200 transition-colors hover:bg-[#222226]"
            >
              <Home className="h-3.5 w-3.5 shrink-0" />
              <span>Main menu</span>
            </button>
          )
        }
      />

      {/* Quick destinations moved from Main Menu: Themes · Create · Community */}
      <div className="mt-4 grid w-full grid-cols-3 gap-2">
        <button
          type="button"
          onClick={() => {
            triggerHaptic('light');
            onOpenThemes();
          }}
          className="flex min-w-0 w-full cursor-pointer flex-col items-start justify-between gap-2 overflow-hidden rounded-[20px] border border-white/[0.12] bg-[#141417] p-3 text-left transition-transform duration-150 hover:border-white/[0.24] hover:bg-[#19191d] active:scale-[0.96]"
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[12px] border border-white/[0.12] bg-white/[0.06] text-white">
            <Palette className="h-4 w-4" strokeWidth={2.1} />
          </div>
          <div className="w-full min-w-0">
            <div className="truncate text-[13px] font-bold text-white">Themes</div>
            <div className="truncate text-[11px] font-medium text-zinc-400">
              Curated setups
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => {
            triggerHaptic('medium');
            onCreateTheme();
          }}
          className="flex min-w-0 w-full cursor-pointer flex-col items-start justify-between gap-2 overflow-hidden rounded-[20px] border border-white/[0.12] bg-[#141417] p-3 text-left transition-transform duration-150 hover:border-white/[0.24] hover:bg-[#19191d] active:scale-[0.96]"
        >
          <div
            style={{
              backgroundColor: themeAccent.hex,
              color: themeAccent.onAccentHex,
            }}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[12px]"
          >
            <Wand2 className="h-4 w-4" strokeWidth={2.2} />
          </div>
          <div className="w-full min-w-0">
            <div className="truncate text-[13px] font-bold text-white">Create</div>
            <div className="truncate text-[11px] font-medium text-zinc-400">
              Build a theme
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => {
            triggerHaptic('light');
            onOpenCommunity();
          }}
          className="flex min-w-0 w-full cursor-pointer flex-col items-start justify-between gap-2 overflow-hidden rounded-[20px] border border-white/[0.12] bg-[#141417] p-3 text-left transition-transform duration-150 hover:border-white/[0.24] hover:bg-[#19191d] active:scale-[0.96]"
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[12px] border border-white/[0.12] bg-white/[0.06] text-white">
            <Globe className="h-4 w-4" strokeWidth={2.1} />
          </div>
          <div className="w-full min-w-0">
            <div className="truncate text-[13px] font-bold text-white">Community</div>
            <div className="truncate text-[11px] font-medium text-zinc-400">
              Upload & browse
            </div>
          </div>
        </button>
      </div>

      {/* Segmented Hub Tabs: Widgets | Saved */}
      <div className="mt-3.5 grid w-full grid-cols-2 gap-1 rounded-[18px] border border-white/[0.08] bg-[#141416] p-1">
        <button
          type="button"
          onClick={() => {
            triggerHaptic('light');
            onChangeTab('widgets');
          }}
          style={
            activeTab === 'widgets'
              ? { backgroundColor: themeAccent.hex, color: themeAccent.onAccentHex }
              : undefined
          }
          className={`flex h-10 min-w-0 cursor-pointer items-center justify-center gap-1.5 rounded-[14px] px-2 text-[13px] font-bold transition-colors ${
            activeTab === 'widgets' ? '' : 'text-zinc-400 hover:text-zinc-200'
          }`}
        >
          <Layers className="h-4 w-4 shrink-0" />
          <span className="truncate">Widgets</span>
        </button>

        <button
          type="button"
          onClick={() => {
            triggerHaptic('light');
            onChangeTab('saved');
          }}
          style={
            activeTab === 'saved'
              ? { backgroundColor: themeAccent.hex, color: themeAccent.onAccentHex }
              : undefined
          }
          className={`flex h-10 min-w-0 cursor-pointer items-center justify-center gap-1.5 rounded-[14px] px-2 text-[13px] font-bold transition-colors ${
            activeTab === 'saved' ? '' : 'text-zinc-400 hover:text-zinc-200'
          }`}
        >
          <BookmarkPlus className="h-4 w-4 shrink-0" />
          <span className="truncate">Saved ({totalSavedCount})</span>
        </button>
      </div>

      {activeTab === 'widgets' ? (
        <div className="mt-5 flex flex-1 flex-col gap-7">
          {/* Create widget templates */}
          <motion.section
            initial={getElementInitial(animationStyle, 0)}
            animate={getElementAnimate(animationStyle, animationSpeed, 0)}
          >
            <div className="mb-3 flex items-center justify-between px-1">
              <h2 className="text-[14px] font-bold tracking-[-0.01em] text-zinc-300">
                Create a widget
              </h2>
              <span className="text-[12px] text-zinc-500 tabular-nums">
                {WIDGET_TEMPLATES.length} types
              </span>
            </div>

            <div className="grid w-full grid-cols-2 md:grid-cols-3 gap-2.5 sm:gap-3">
              {WIDGET_TEMPLATES.map((tpl) => (
                <button
                  key={tpl.type}
                  type="button"
                  onClick={() => {
                    triggerHaptic('medium');
                    onCreateWidget(tpl.type);
                  }}
                  className="group flex min-h-[72px] min-w-0 w-full cursor-pointer items-center gap-2.5 sm:gap-3 overflow-hidden rounded-[22px] border border-white/[0.09] bg-[#151517] p-3 sm:p-3.5 text-left transition-transform duration-150 hover:border-white/[0.2] hover:bg-[#1b1b1e] active:scale-[0.96]"
                >
                  <div
                    style={{
                      backgroundColor: themeAccent.hex,
                      color: themeAccent.onAccentHex,
                    }}
                    className="flex h-10 w-10 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-[14px] shadow-sm transition-transform group-hover:scale-105"
                  >
                    <WidgetTypeIcon type={tpl.type} className="h-5 w-5" />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[14px] sm:text-[15px] font-bold text-white">
                      {tpl.label}
                    </div>
                    <div className="truncate text-[11px] sm:text-[12px] font-medium text-zinc-400">
                      {tpl.subtitle}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </motion.section>

          {/* Saved widgets library */}
          <motion.section
            initial={getElementInitial(animationStyle, 1)}
            animate={getElementAnimate(animationStyle, animationSpeed, 1)}
            className="flex flex-1 flex-col border-t border-white/[0.07] pt-6"
          >
            <div className="mb-3.5 flex items-center justify-between px-1">
              <h2 className="text-[14px] font-bold tracking-[-0.01em] text-zinc-300">
                Your widgets
              </h2>
              <span className="text-[12px] text-zinc-500 tabular-nums">
                {savedWidgets.length} saved
              </span>
            </div>

            {savedWidgets.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center rounded-[28px] border border-dashed border-white/[0.12] bg-[#121214]/80 px-6 py-10 text-center">
                <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border border-white/[0.08] bg-[#1a1a1d] text-zinc-300">
                  <Plus className="h-5 w-5" />
                </div>
                <p className="text-[15px] font-semibold text-zinc-200">
                  No widgets saved yet
                </p>
                <p className="mt-1 max-w-[240px] text-[13px] text-zinc-500">
                  Pick any template above to design a widget that matches your icons.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {savedWidgets.map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-col justify-between rounded-[26px] border border-white/[0.09] bg-[#151517] p-4"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        triggerHaptic('light');
                        onEditWidget(item);
                      }}
                      className="flex min-h-[132px] w-full cursor-pointer items-center justify-center rounded-[18px] bg-[#0b0b0c] p-4 transition-transform duration-150 active:scale-[0.98]"
                    >
                      <div className="w-full max-w-[230px]">
                        <WidgetRenderer
                          widget={item}
                          themeAccent={themeAccent}
                          wallpaper={activeWallpaper}
                          liveState={liveState}
                          compact
                        />
                      </div>
                    </button>

                    <div className="mt-3 flex items-center justify-between px-1">
                      <div className="min-w-0">
                        <div className="truncate text-[15px] font-bold text-white">
                          {getWidgetTemplateLabel(item.type)}
                        </div>
                        <div className="text-[12px] font-medium text-zinc-400 capitalize">
                          {item.size.replace('x', '×')}
                          <span aria-hidden="true"> · </span>
                          {item.surface}
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          aria-label="Duplicate widget"
                          onClick={() => {
                            triggerHaptic('light');
                            onDuplicateWidget(item);
                          }}
                          className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-white/[0.06] text-zinc-300 hover:bg-white/[0.12] hover:text-white"
                        >
                          <Copy className="h-4 w-4" />
                        </button>

                        <button
                          type="button"
                          aria-label="Delete widget"
                          onClick={() => {
                            triggerHaptic('light');
                            onDeleteWidget(item.id);
                          }}
                          className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-white/[0.06] text-zinc-400 hover:bg-red-500/20 hover:text-red-300"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </motion.section>

          <div className="sticky bottom-0 -mx-4 sm:-mx-5 bg-gradient-to-t from-[#0b0b0c] via-[#0b0b0c]/95 to-transparent px-4 sm:px-5 pt-4 pb-2">
            <button
              type="button"
              onClick={() => {
                triggerHaptic('light');
                onMainMenu();
              }}
              className="flex h-[52px] w-full cursor-pointer items-center justify-center gap-2 rounded-[20px] border border-white/[0.12] bg-[#18181c] px-6 text-[15px] font-bold text-white transition-transform duration-150 hover:bg-[#222227] active:scale-[0.97]"
            >
              <Home className="h-4 w-4 shrink-0" strokeWidth={2.2} />
              <span>Main menu</span>
            </button>
          </div>
        </div>
      ) : (
        /* SAVED TAB inside Others */
        <div className="mt-5 flex flex-1 flex-col gap-7">
          {uploadError && (
            <div className="rounded-[16px] border border-red-500/25 bg-red-500/10 px-4 py-2.5 text-[12px] text-red-300">
              {uploadError}
            </div>
          )}

          {/* My Created Themes */}
          <motion.section
            initial={getElementInitial(animationStyle, 0)}
            animate={getElementAnimate(animationStyle, animationSpeed, 0)}
          >
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 px-1">
              <div>
                <h2 className="text-[15px] font-bold text-white">Saved Themes</h2>
                <p className="text-[12px] text-zinc-400">
                  Themes you created — upload any of them to Community
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('light');
                    onCaptureCurrentAsTheme();
                  }}
                  className="flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-white/[0.1] bg-[#18181b] px-3 text-[12px] font-semibold text-zinc-200 hover:bg-[#222227]"
                >
                  <BookmarkPlus className="h-3.5 w-3.5" />
                  <span>Save current</span>
                </button>
              </div>
            </div>

            {savedThemes.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-[28px] border border-dashed border-white/[0.12] bg-[#121214]/85 px-6 py-10 text-center">
                <div
                  style={{
                    backgroundColor: themeAccent.hex,
                    color: themeAccent.onAccentHex,
                  }}
                  className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl"
                >
                  <Wand2 className="h-5 w-5" />
                </div>
                <p className="text-[15px] font-bold text-white">No saved themes yet</p>
                <p className="mt-1 max-w-[260px] text-[13px] text-zinc-400">
                  Build your own wallpaper, colors, icons & widgets in Create, then upload it to Community.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('medium');
                    onCreateTheme();
                  }}
                  style={{
                    backgroundColor: themeAccent.hex,
                    color: themeAccent.onAccentHex,
                  }}
                  className="mt-4 flex h-11 cursor-pointer items-center gap-2 rounded-[16px] px-5 text-[13px] font-bold"
                >
                  <Plus className="h-4 w-4" />
                  <span>Create a theme</span>
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {savedThemes.map((t) => {
                  const isBusy = uploadingId === t.id;
                  const isApplied = appliedId === t.id;
                  return (
                    <div
                      key={t.id}
                      className="flex min-w-0 flex-col justify-between overflow-hidden rounded-[26px] border border-white/[0.09] bg-[#151517] p-4"
                    >
                      <div className="min-w-0">
                        <ThemePhonePreview theme={t} compact />

                        <div className="mt-3 min-w-0 px-1">
                          <div className="flex items-center justify-between gap-2">
                            <h3 className="min-w-0 truncate text-[16px] font-bold text-white">
                              {t.name}
                            </h3>
                            <span className="shrink-0 text-[12px] text-zinc-400 capitalize">
                              {t.vibe}
                            </span>
                          </div>
                          <div className="mt-0.5 truncate text-[12px] text-zinc-400">
                            {t.publishedDocId ? 'Published in Community' : 'Saved locally'}
                            <span aria-hidden="true"> · </span>
                            <span className="capitalize">{t.animationStyle}</span>
                          </div>
                        </div>
                      </div>

                      <div className="mt-3.5 min-w-0 space-y-2">
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              triggerHaptic('success');
                              onApplyTheme(t);
                              setAppliedId(t.id);
                              window.setTimeout(() => setAppliedId(null), 1800);
                            }}
                            className="flex h-10 min-w-0 cursor-pointer items-center justify-center gap-1.5 overflow-hidden rounded-[14px] border border-white/[0.1] bg-[#1d1d22] px-2.5 text-[12px] font-bold text-white hover:bg-[#25252b]"
                          >
                            {isApplied ? (
                              <>
                                <Check className="h-3.5 w-3.5 shrink-0" strokeWidth={2.6} />
                                <span className="truncate">Applied</span>
                              </>
                            ) : (
                              <>
                                <Sparkles className="h-3.5 w-3.5 shrink-0" />
                                <span className="truncate">Apply</span>
                              </>
                            )}
                          </button>

                          <button
                            type="button"
                            disabled={isBusy || isSigningIn}
                            onClick={() => {
                              void handleUploadTheme(t);
                            }}
                            style={{
                              backgroundColor: themeAccent.hex,
                              color: themeAccent.onAccentHex,
                            }}
                            className="flex h-10 min-w-0 cursor-pointer items-center justify-center gap-1.5 overflow-hidden rounded-[14px] px-2.5 text-[12px] font-bold disabled:opacity-60"
                          >
                            {t.publishedDocId ? (
                              <>
                                <Globe className="h-3.5 w-3.5 shrink-0" />
                                <span className="truncate">{isBusy ? 'Updating…' : 'Update Live'}</span>
                              </>
                            ) : (
                              <>
                                <Upload className="h-3.5 w-3.5 shrink-0" />
                                <span className="truncate">{isBusy ? 'Uploading…' : 'Upload'}</span>
                              </>
                            )}
                          </button>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-1 pt-1">
                          <button
                            type="button"
                            onClick={() => {
                              triggerHaptic('light');
                              onEditTheme(t);
                            }}
                            className="flex h-9 min-w-0 cursor-pointer items-center gap-1.5 px-2 text-[12px] font-semibold text-zinc-300 hover:text-white"
                          >
                            <Pencil className="h-3.5 w-3.5 shrink-0" />
                            <span className="truncate">Edit theme</span>
                          </button>

                          <div className="flex shrink-0 items-center gap-1">
                            {t.publishedDocId && (
                              <button
                                type="button"
                                onClick={onOpenCommunity}
                                className="flex h-9 cursor-pointer items-center gap-1 px-2 text-[12px] font-semibold text-zinc-300 hover:text-white"
                              >
                                <Globe className="h-3.5 w-3.5 shrink-0" />
                                <span>View</span>
                              </button>
                            )}
                            <button
                              type="button"
                              aria-label="Delete saved theme"
                              onClick={() => {
                                triggerHaptic('light');
                                onDeleteTheme(t.id);
                              }}
                              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-zinc-400 hover:bg-red-500/15 hover:text-red-300"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </motion.section>

          {/* Saved Icons */}
          <motion.section
            initial={getElementInitial(animationStyle, 1)}
            animate={getElementAnimate(animationStyle, animationSpeed, 1)}
            className="border-t border-white/[0.07] pt-5"
          >
            <div className="mb-3 flex items-center justify-between px-1">
              <h2 className="text-[14px] font-bold text-zinc-300">Saved Icons</h2>
              <span className="text-[12px] text-zinc-500 tabular-nums">
                {savedShortcuts.length} icons
              </span>
            </div>

            {savedShortcuts.length === 0 ? (
              <p className="rounded-[20px] border border-white/[0.07] bg-[#141416] px-4 py-5 text-center text-[13px] text-zinc-500">
                Icons you customize in Replace appear here automatically.
              </p>
            ) : (
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-3">
                {savedShortcuts.map((shortcut) => (
                  <button
                    key={shortcut.id}
                    type="button"
                    onClick={() => {
                      triggerHaptic('light');
                      onSelectSavedShortcut(shortcut);
                    }}
                    className="flex min-w-0 cursor-pointer flex-col items-center gap-1.5 overflow-hidden rounded-[18px] border border-white/[0.08] bg-[#151517] p-3 text-center transition-transform active:scale-95"
                  >
                    <img
                      src={shortcut.exportedDataUrl || shortcut.croppedImageSrc}
                      alt={shortcut.name}
                      referrerPolicy="no-referrer"
                      className="h-12 w-12 shrink-0 rounded-[12px] object-cover"
                    />
                    <span className="w-full truncate text-[12px] font-semibold text-zinc-200">
                      {shortcut.name}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </motion.section>
        </div>
      )}
    </motion.div>
  );
}
