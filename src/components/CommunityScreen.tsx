import {
  BookmarkPlus,
  Check,
  Download,
  Heart,
  LogIn,
  LogOut,
  Search,
  Sparkles,
  Trash2,
  Upload,
  Wand2,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useMotionSettings } from '../context/MotionSettingsContext';
import { THEME_VIBES } from '../data/themes';
import { renderWallpaperPng, wallpaperConfigToPreset } from '../data/wallpapers';
import { GlyphTheme, ThemeAccent, ThemeVibe } from '../types';
import {
  deleteCommunityTheme,
  fetchCommunityThemesOnce,
  fetchUserLikedThemeIds,
  publishThemeToCommunity,
  recordThemeInstall,
  subscribeCommunityThemes,
  toggleLikeCommunityTheme,
} from '../utils/communityApi';
import { triggerHaptic } from '../utils/haptics';
import { getElementAnimate, getElementInitial } from '../utils/transitions';
import { ScreenHeader } from './ScreenHeader';
import { ThemePhonePreview } from './ThemePhonePreview';

interface CommunityScreenProps {
  direction: number;
  themeAccent: ThemeAccent;
  savedThemes: GlyphTheme[];
  onBack: () => void;
  onApplyTheme: (theme: GlyphTheme) => void;
  onSaveCopyToOthers: (theme: GlyphTheme) => void;
  onMarkPublished: (
    localThemeId: string,
    docId: string,
    authorId: string,
    authorName: string
  ) => void;
  onOpenCreate: () => void;
}

type SortMode = 'newest' | 'liked' | 'installed';

export function CommunityScreen({
  direction,
  themeAccent,
  savedThemes,
  onBack,
  onApplyTheme,
  onSaveCopyToOthers,
  onMarkPublished,
  onOpenCreate,
}: CommunityScreenProps) {
  const { screenVariants, animationStyle, animationSpeed, durationScale } = useMotionSettings();
  const { user, authReady, isSigningIn, authError, signInWithGoogle, signOut } = useAuth();

  const [themes, setThemes] = useState<GlyphTheme[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [likedIds, setLikedIds] = useState<Set<string>>(new Set());

  const [searchQuery, setSearchQuery] = useState('');
  const [vibeFilter, setVibeFilter] = useState<ThemeVibe | 'all'>('all');
  const [sortMode, setSortMode] = useState<SortMode>('newest');

  const [selectedTheme, setSelectedTheme] = useState<GlyphTheme | null>(null);
  const [uploadSheetOpen, setUploadSheetOpen] = useState(false);
  const [uploadingThemeId, setUploadingThemeId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [appliedThemeId, setAppliedThemeId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    if (!uploadSheetOpen && !selectedTheme) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (uploadSheetOpen) setUploadSheetOpen(false);
        else if (selectedTheme) setSelectedTheme(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [uploadSheetOpen, selectedTheme]);

  // Load community themes: real-time listener when authenticated & ready, public fetch otherwise
  useEffect(() => {
    if (!authReady) return;
    setLoading(true);
    setLoadError(null);

    if (user) {
      const unsub = subscribeCommunityThemes(
        (items) => {
          setThemes(items);
          setLoading(false);
        },
        (err) => {
          setLoadError(err.message);
          setLoading(false);
        }
      );
      return unsub;
    }

    let cancelled = false;
    fetchCommunityThemesOnce()
      .then((items) => {
        if (!cancelled) {
          setThemes(items);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setLoadError(err instanceof Error ? err.message : 'Could not load Community.');
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [authReady, user]);

  // Fetch which displayed themes the signed-in user liked
  useEffect(() => {
    if (!user || themes.length === 0) {
      setLikedIds(new Set());
      return;
    }
    let cancelled = false;
    fetchUserLikedThemeIds(
      themes.map((t) => t.id),
      user.uid
    ).then((set) => {
      if (!cancelled) setLikedIds(set);
    });
    return () => {
      cancelled = true;
    };
  }, [user, themes]);

  const filteredThemes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = themes.filter((t) => {
      if (vibeFilter !== 'all' && t.vibe !== vibeFilter) return false;
      if (!q) return true;
      return (
        t.name.toLowerCase().includes(q) ||
        t.authorName?.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q)
      );
    });

    if (sortMode === 'liked') {
      return [...list].sort((a, b) => (b.likesCount || 0) - (a.likesCount || 0));
    }
    if (sortMode === 'installed') {
      return [...list].sort((a, b) => (b.installsCount || 0) - (a.installsCount || 0));
    }
    return [...list].sort((a, b) => b.createdAt - a.createdAt);
  }, [themes, searchQuery, vibeFilter, sortMode]);

  const handleLike = async (theme: GlyphTheme) => {
    setActionError(null);
    let activeUser = user;
    if (!activeUser) {
      activeUser = await signInWithGoogle();
      if (!activeUser) return;
    }
    const currentlyLiked = likedIds.has(theme.id);
    triggerHaptic('light');

    // Optimistic UI update
    setLikedIds((prev) => {
      const next = new Set(prev);
      if (currentlyLiked) next.delete(theme.id);
      else next.add(theme.id);
      return next;
    });
    setThemes((prev) =>
      prev.map((item) =>
        item.id === theme.id
          ? {
              ...item,
              likesCount: Math.max(0, (item.likesCount || 0) + (currentlyLiked ? -1 : 1)),
            }
          : item
      )
    );

    try {
      await toggleLikeCommunityTheme(theme.id, activeUser.uid, currentlyLiked);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not update like.');
    }
  };

  const handleApply = (theme: GlyphTheme) => {
    triggerHaptic('success');
    onApplyTheme(theme);
    setAppliedThemeId(theme.id);
    window.setTimeout(() => setAppliedThemeId(null), 1800);

    if (user?.emailVerified) {
      void recordThemeInstall(theme.id).catch(() => {
        // Non-blocking telemetry update
      });
    }
  };

  const handleSaveCopy = (theme: GlyphTheme) => {
    triggerHaptic('medium');
    onSaveCopyToOthers({
      ...theme,
      id: `theme-copy-${Date.now()}`,
      publishedDocId: undefined,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });
    setCopiedId(theme.id);
    window.setTimeout(() => setCopiedId(null), 1800);
  };

  const handleUploadSavedTheme = async (localTheme: GlyphTheme) => {
    setActionError(null);
    let activeUser = user;
    if (!activeUser) {
      activeUser = await signInWithGoogle();
      if (!activeUser) return;
    }

    setUploadingThemeId(localTheme.id);
    triggerHaptic('medium');
    try {
      const docId = await publishThemeToCommunity(localTheme, activeUser);
      onMarkPublished(
        localTheme.id,
        docId,
        activeUser.uid,
        activeUser.displayName || 'Creator'
      );
      setUploadSheetOpen(false);
      triggerHaptic('success');
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not upload theme.');
    } finally {
      setUploadingThemeId(null);
    }
  };

  const handleDeleteOwnTheme = async (theme: GlyphTheme) => {
    if (!user || theme.authorId !== user.uid) return;
    triggerHaptic('medium');
    try {
      await deleteCommunityTheme(theme.id);
      setSelectedTheme(null);
      setThemes((prev) => prev.filter((t) => t.id !== theme.id));
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not delete theme.');
    }
  };

  return (
    <>
      <motion.div
        custom={direction}
        variants={screenVariants}
        initial="enter"
        animate="center"
        exit="exit"
        className="relative z-10 mx-auto flex min-h-[100dvh] w-full max-w-[480px] md:max-w-[860px] flex-col px-5 pt-2 pb-10"
      >
        <ScreenHeader
          title="Community"
          onBack={onBack}
          rightAction={
            <button
              type="button"
              onClick={() => {
                triggerHaptic('medium');
                setActionError(null);
                setUploadSheetOpen(true);
              }}
              style={{
                backgroundColor: themeAccent.hex,
                color: themeAccent.onAccentHex,
              }}
              className="flex h-11 cursor-pointer items-center gap-1.5 rounded-full px-4 text-[13px] font-bold whitespace-nowrap"
            >
              <Upload className="h-3.5 w-3.5 shrink-0" />
              <span>Upload</span>
            </button>
          }
        />

        {/* Account & Search Controls */}
        <div className="mt-4 flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-[18px] border border-white/[0.08] bg-[#141416] px-4 py-2.5">
            {user ? (
              <>
                <div className="min-w-0">
                  <div className="truncate text-[13px] font-bold text-white">
                    {user.displayName || 'Creator'}
                  </div>
                  <div className="text-[11px] text-zinc-400">
                    Signed in · Ready to upload & like themes
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('light');
                    void signOut();
                  }}
                  className="flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-white/[0.1] bg-[#1d1d21] px-3 text-[12px] font-semibold text-zinc-300 hover:text-white"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>Sign out</span>
                </button>
              </>
            ) : (
              <>
                <div className="text-[12px] text-zinc-400">
                  Sign in with Google to upload your saved themes or like setups.
                </div>
                <button
                  type="button"
                  disabled={isSigningIn}
                  onClick={() => {
                    triggerHaptic('light');
                    void signInWithGoogle();
                  }}
                  className="flex h-9 cursor-pointer items-center gap-1.5 rounded-full bg-white px-3.5 text-[12px] font-bold text-[#0b0b0c] disabled:opacity-60"
                >
                  <LogIn className="h-3.5 w-3.5" />
                  <span>{isSigningIn ? 'Signing in…' : 'Sign in'}</span>
                </button>
              </>
            )}
          </div>

          {(authError || actionError || loadError) && (
            <div className="rounded-[16px] border border-red-500/25 bg-red-500/10 px-4 py-2.5 text-[12px] text-red-300">
              {authError || actionError || loadError}
            </div>
          )}

          {/* Search + Sort */}
          <div className="flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-zinc-500" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search community themes or creators…"
                className="h-11 w-full rounded-[16px] border border-white/[0.09] bg-[#141416] pr-3.5 pl-10 text-[14px] text-white placeholder:text-zinc-500 focus:border-white/30 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-3 gap-1 rounded-[16px] border border-white/[0.08] bg-[#141416] p-1">
              {[
                { id: 'newest' as const, label: 'Newest' },
                { id: 'liked' as const, label: 'Top' },
                { id: 'installed' as const, label: 'Popular' },
              ].map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setSortMode(s.id)}
                  className={`h-9 cursor-pointer rounded-[12px] px-3 text-[12px] font-bold whitespace-nowrap transition-colors ${
                    sortMode === s.id
                      ? 'bg-white/[0.14] text-white'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          {/* Vibe Filter Strip */}
          <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible">
            <button
              type="button"
              onClick={() => setVibeFilter('all')}
              style={
                vibeFilter === 'all'
                  ? { backgroundColor: themeAccent.hex, color: themeAccent.onAccentHex }
                  : undefined
              }
              className={`h-8 shrink-0 cursor-pointer rounded-full px-3.5 text-[12px] font-bold ${
                vibeFilter === 'all'
                  ? ''
                  : 'border border-white/[0.08] bg-[#161618] text-zinc-300'
              }`}
            >
              All
            </button>
            {THEME_VIBES.map((v) => (
              <button
                key={v.id}
                type="button"
                onClick={() => setVibeFilter(v.id)}
                style={
                  vibeFilter === v.id
                    ? { backgroundColor: themeAccent.hex, color: themeAccent.onAccentHex }
                    : undefined
                }
                className={`h-8 shrink-0 cursor-pointer rounded-full px-3.5 text-[12px] font-bold ${
                  vibeFilter === v.id
                    ? ''
                    : 'border border-white/[0.08] bg-[#161618] text-zinc-300'
                }`}
              >
                {v.label}
              </button>
            ))}
          </div>
        </div>

        {/* Feed */}
        <motion.div
          initial={getElementInitial(animationStyle, 0)}
          animate={getElementAnimate(animationStyle, animationSpeed, 0)}
          className="mt-5 flex-1"
        >
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {[0, 1, 2].map((idx) => (
                <div
                  key={idx}
                  className="h-[340px] rounded-[26px] border border-white/[0.06] bg-[#141416] p-4 opacity-60"
                />
              ))}
            </div>
          ) : filteredThemes.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-[28px] border border-dashed border-white/[0.12] bg-[#121214]/85 px-6 py-14 text-center">
              <div
                style={{
                  backgroundColor: themeAccent.hex,
                  color: themeAccent.onAccentHex,
                }}
                className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl"
              >
                <Upload className="h-5 w-5" />
              </div>
              <h3 className="text-[17px] font-bold text-white">
                {themes.length === 0 ? 'Be the first to share a theme' : 'No matching themes'}
              </h3>
              <p className="mt-1.5 max-w-[280px] text-[13px] text-zinc-400">
                Create a custom setup in Create, save it to Others → Saved, and upload it here for everyone.
              </p>
              <button
                type="button"
                onClick={() => {
                  if (savedThemes.length > 0) {
                    setUploadSheetOpen(true);
                  } else {
                    onOpenCreate();
                  }
                }}
                style={{
                  backgroundColor: themeAccent.hex,
                  color: themeAccent.onAccentHex,
                }}
                className="mt-5 flex h-11 cursor-pointer items-center gap-2 rounded-[16px] px-5 text-[13px] font-bold"
              >
                <Wand2 className="h-4 w-4" />
                <span>
                  {savedThemes.length > 0 ? 'Upload from Saved' : 'Create your first theme'}
                </span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredThemes.map((item) => {
                const isLiked = likedIds.has(item.id);
                const isApplied = appliedThemeId === item.id;
                return (
                  <div
                    key={item.id}
                    className="flex flex-col justify-between rounded-[26px] border border-white/[0.09] bg-[#141416] p-4"
                  >
                    <div>
                      <button
                        type="button"
                        onClick={() => setSelectedTheme(item)}
                        className="w-full cursor-pointer text-left transition-transform active:scale-[0.98]"
                      >
                        <ThemePhonePreview theme={item} compact />
                      </button>

                      <div className="mt-3 px-1">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="truncate text-[16px] font-bold text-white">
                            {item.name}
                          </h3>
                          <span className="shrink-0 text-[12px] text-zinc-400 capitalize">
                            {item.vibe}
                          </span>
                        </div>
                        <div className="mt-0.5 flex items-center gap-1.5 text-[12px] text-zinc-400 tabular-nums">
                          <span className="truncate max-w-[110px]">
                            by {item.authorName || 'Creator'}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{item.likesCount || 0} likes</span>
                          <span aria-hidden="true">·</span>
                          <span>{item.installsCount || 0} uses</span>
                        </div>
                      </div>
                    </div>

                    <div className="mt-3.5 flex items-center gap-2">
                      <button
                        type="button"
                        aria-label={isLiked ? 'Unlike theme' : 'Like theme'}
                        onClick={() => {
                          void handleLike(item);
                        }}
                        className={`flex h-11 min-w-[44px] cursor-pointer items-center justify-center gap-1 rounded-[15px] border px-3 text-[13px] font-semibold tabular-nums transition-colors ${
                          isLiked
                            ? 'border-rose-400/40 bg-rose-500/15 text-rose-300'
                            : 'border-white/[0.09] bg-[#1b1b1f] text-zinc-300 hover:text-white'
                        }`}
                      >
                        <Heart
                          className="h-4 w-4 shrink-0"
                          fill={isLiked ? 'currentColor' : 'none'}
                        />
                        <span>{item.likesCount || 0}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleApply(item)}
                        style={{
                          backgroundColor: themeAccent.hex,
                          color: themeAccent.onAccentHex,
                        }}
                        className="flex h-11 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-[15px] px-3 text-[13px] font-bold whitespace-nowrap transition-transform active:scale-[0.97]"
                      >
                        {isApplied ? (
                          <>
                            <Check className="h-4 w-4 shrink-0" strokeWidth={2.5} />
                            <span>Applied</span>
                          </>
                        ) : (
                          <>
                            <Sparkles className="h-3.5 w-3.5 shrink-0" />
                            <span>Apply</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </motion.div>
      </motion.div>

      {/* Upload from Saved Picker Sheet */}
      <AnimatePresence>
        {uploadSheetOpen && (
          <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setUploadSheetOpen(false)}
              className="fixed inset-0 bg-black/65"
            />
            <motion.div
              initial={{ y: 40, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 40, opacity: 0 }}
              transition={{ duration: 0.2 * durationScale }}
              className="relative z-10 flex max-h-[82dvh] w-full max-w-[440px] flex-col rounded-t-[30px] border border-white/[0.12] bg-[#141416] p-5 sm:rounded-[30px]"
            >
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h3 className="text-[19px] font-bold text-white">Upload to Community</h3>
                  <p className="text-[12px] text-zinc-400">
                    Pick a theme from Others → Saved to share
                  </p>
                </div>
                <button
                  type="button"
                  aria-label="Close upload dialog"
                  onClick={() => setUploadSheetOpen(false)}
                  className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-white/[0.08] text-zinc-300"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {savedThemes.length === 0 ? (
                <div className="rounded-[22px] border border-dashed border-white/[0.12] bg-[#0e0e10] p-6 text-center">
                  <p className="text-[14px] font-semibold text-zinc-200">
                    No created themes in Saved yet
                  </p>
                  <p className="mt-1 text-[12px] text-zinc-500">
                    Create your own custom wallpaper, icon look, and widget setup first.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setUploadSheetOpen(false);
                      onOpenCreate();
                    }}
                    style={{
                      backgroundColor: themeAccent.hex,
                      color: themeAccent.onAccentHex,
                    }}
                    className="mt-4 inline-flex h-11 cursor-pointer items-center gap-2 rounded-[16px] px-5 text-[13px] font-bold"
                  >
                    <Wand2 className="h-4 w-4" />
                    <span>Open Create Studio</span>
                  </button>
                </div>
              ) : (
                <div className="no-scrollbar flex-1 space-y-2.5 overflow-y-auto pr-0.5">
                  {savedThemes.map((st) => {
                    const isBusy = uploadingThemeId === st.id;
                    return (
                      <div
                        key={st.id}
                        className="flex items-center justify-between gap-3 rounded-[20px] border border-white/[0.09] bg-[#1a1a1d] p-3"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-[14px] font-bold text-white">
                            {st.name}
                          </div>
                          <div className="text-[12px] text-zinc-400 capitalize">
                            {st.vibe}
                            <span aria-hidden="true"> · </span>
                            {st.publishedDocId ? 'Published (tap to update)' : 'Saved locally'}
                          </div>
                        </div>

                        <button
                          type="button"
                          disabled={Boolean(uploadingThemeId) || isSigningIn}
                          onClick={() => {
                            void handleUploadSavedTheme(st);
                          }}
                          style={{
                            backgroundColor: themeAccent.hex,
                            color: themeAccent.onAccentHex,
                          }}
                          className="flex h-10 shrink-0 cursor-pointer items-center gap-1.5 rounded-[14px] px-3.5 text-[12px] font-bold whitespace-nowrap disabled:opacity-60"
                        >
                          <Upload className="h-3.5 w-3.5" />
                          <span>
                            {isBusy
                              ? 'Uploading…'
                              : st.publishedDocId
                              ? 'Update'
                              : 'Upload'}
                          </span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Theme Preview Modal */}
      <AnimatePresence>
        {selectedTheme && (
          <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedTheme(null)}
              className="fixed inset-0 bg-black/70"
            />
            <motion.div
              initial={{ y: 40, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 40, opacity: 0 }}
              transition={{ duration: 0.2 * durationScale }}
              className="relative z-10 flex max-h-[90dvh] w-full max-w-[440px] flex-col overflow-y-auto rounded-t-[30px] border border-white/[0.12] bg-[#141416] p-6 sm:rounded-[30px]"
            >
              <div className="mb-4 flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="truncate text-[20px] font-bold text-white">
                    {selectedTheme.name}
                  </h3>
                  <p className="text-[12px] text-zinc-400">
                    by {selectedTheme.authorName || 'Creator'}
                    <span aria-hidden="true"> · </span>
                    <span className="capitalize">{selectedTheme.vibe}</span>
                    <span aria-hidden="true"> · </span>
                    <span className="capitalize">{selectedTheme.animationStyle}</span>
                  </p>
                </div>
                <button
                  type="button"
                  aria-label="Close preview"
                  onClick={() => setSelectedTheme(null)}
                  className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full bg-white/[0.08] text-zinc-300"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="flex justify-center">
                <ThemePhonePreview theme={selectedTheme} />
              </div>

              {selectedTheme.description && (
                <p className="mt-4 text-center text-[13px] text-zinc-300">
                  {selectedTheme.description}
                </p>
              )}

              <div className="mt-5 flex flex-col gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    handleApply(selectedTheme);
                    setSelectedTheme(null);
                  }}
                  style={{
                    backgroundColor: themeAccent.hex,
                    color: themeAccent.onAccentHex,
                  }}
                  className="flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-[18px] text-[15px] font-bold"
                >
                  <Sparkles className="h-4 w-4" />
                  <span>Apply Theme</span>
                </button>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => handleSaveCopy(selectedTheme)}
                    className="flex h-11 cursor-pointer items-center justify-center gap-1.5 rounded-[16px] border border-white/[0.1] bg-[#1d1d22] px-3 text-[13px] font-semibold text-white"
                  >
                    <BookmarkPlus className="h-4 w-4" />
                    <span>{copiedId === selectedTheme.id ? 'Saved!' : 'Save to Others'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic('light');
                      const wp = wallpaperConfigToPreset(
                        selectedTheme.wallpaper,
                        selectedTheme.name
                      );
                      void renderWallpaperPng(wp, selectedTheme.name);
                    }}
                    className="flex h-11 cursor-pointer items-center justify-center gap-1.5 rounded-[16px] border border-white/[0.1] bg-[#1d1d22] px-3 text-[13px] font-semibold text-white"
                  >
                    <Download className="h-4 w-4" />
                    <span>Wallpaper PNG</span>
                  </button>
                </div>

                {user && selectedTheme.authorId === user.uid && (
                  <button
                    type="button"
                    onClick={() => {
                      void handleDeleteOwnTheme(selectedTheme);
                    }}
                    className="mt-1 flex h-11 w-full cursor-pointer items-center justify-center gap-1.5 rounded-[16px] border border-red-500/25 bg-red-500/10 text-[13px] font-semibold text-red-300 hover:bg-red-500/20"
                  >
                    <Trash2 className="h-4 w-4" />
                    <span>Remove from Community</span>
                  </button>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
