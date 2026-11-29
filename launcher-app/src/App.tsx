import { Grid2x2, Search, Settings } from 'lucide-react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { PointerEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AmbientLayer } from './components/AmbientLayer';
import { AppActionSheet } from './components/AppActionSheet';
import { AppDrawer } from './components/AppDrawer';
import { AppIconTile } from './components/AppIconTile';
import { DesktopMenuSheet } from './components/DesktopMenuSheet';
import { DesktopWidgetCard } from './components/DesktopWidgetCard';
import { FolderModal } from './components/FolderModal';
import { LauncherSettingsSheet } from './components/LauncherSettingsSheet';
import {
  CustomAppOverride,
  DesktopItem,
  InstalledApp,
  LauncherSettings,
  LauncherState,
  WidgetKind,
} from './types';
import {
  expandSystemNotifications,
  isNativeLauncher,
  launchAppPackage,
  loadInstalledApps,
  openAppInfoScreen,
  openDefaultHomeChooser,
  uninstallAppPackage,
} from './utils/launcherBridge';
import { loadLauncherState, saveLauncherState } from './utils/storage';

interface ActionTarget {
  app: InstalledApp;
  source: 'desktop' | 'dock' | 'drawer';
  pageIndex?: number;
  itemId?: string;
}

export default function App() {
  const [apps, setApps] = useState<InstalledApp[]>(() => loadInstalledApps());
  const [state, setState] = useState<LauncherState>(() => loadLauncherState(apps));
  const [pageIdx, setPageIdx] = useState(0);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerFocusSearch, setDrawerFocusSearch] = useState(false);
  const [desktopMenuOpen, setDesktopMenuOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsTab, setSettingsTab] = useState<'home' | 'look' | 'gestures' | 'system'>('home');
  const [openFolderId, setOpenFolderId] = useState<string | null>(null);
  const [actionTarget, setActionTarget] = useState<ActionTarget | null>(null);
  const [zenMode, setZenMode] = useState(false);
  const [launchToast, setLaunchToast] = useState<string | null>(null);

  const gestureStart = useRef<{ x: number; y: number; time: number } | null>(null);
  const desktopHoldTimer = useRef<number | null>(null);
  const lastEmptyTap = useRef<number>(0);

  useEffect(() => {
    saveLauncherState(state);
  }, [state]);

  const appsByPkg = useMemo(() => {
    const map: Record<string, InstalledApp> = {};
    for (const a of apps) map[a.packageName] = a;
    return map;
  }, [apps]);

  const refreshApps = useCallback(() => {
    const latest = loadInstalledApps();
    if (latest.length > 0) setApps(latest);
  }, []);

  useEffect(() => {
    const onHome = () => {
      setDrawerOpen(false);
      setDesktopMenuOpen(false);
      setSettingsOpen(false);
      setOpenFolderId(null);
      setActionTarget(null);
      setZenMode(false);
      setPageIdx(0);
    };
    const onBack = () => {
      if (actionTarget) setActionTarget(null);
      else if (settingsOpen) setSettingsOpen(false);
      else if (desktopMenuOpen) setDesktopMenuOpen(false);
      else if (openFolderId) setOpenFolderId(null);
      else if (drawerOpen) setDrawerOpen(false);
      else if (zenMode) setZenMode(false);
      else if (pageIdx !== 0) setPageIdx(0);
    };
    window.addEventListener('launcher:home', onHome);
    window.addEventListener('launcher:back', onBack);
    window.addEventListener('launcher:resume', refreshApps);
    return () => {
      window.removeEventListener('launcher:home', onHome);
      window.removeEventListener('launcher:back', onBack);
      window.removeEventListener('launcher:resume', refreshApps);
    };
  }, [actionTarget, settingsOpen, desktopMenuOpen, openFolderId, drawerOpen, zenMode, pageIdx, refreshApps]);

  const safePageIdx = Math.min(pageIdx, Math.max(0, state.pages.length - 1));
  const currentPage = state.pages[safePageIdx];
  const totalSlots = state.settings.gridCols * state.settings.gridRows;

  const findNextFreeSlot = useCallback(
    (items: DesktopItem[], span = 1): number => {
      const occupied = new Set<number>();
      for (const item of items) {
        if (item.kind === 'widget') {
          for (let i = 0; i < state.settings.gridCols * 2; i++) {
            occupied.add(item.slot + i);
          }
        } else {
          occupied.add(item.slot);
        }
      }
      for (let s = 0; s <= totalSlots - span; s++) {
        let free = true;
        for (let k = 0; k < span; k++) {
          if (occupied.has(s + k)) {
            free = false;
            break;
          }
        }
        if (free) return s;
      }
      return items.length;
    },
    [state.settings.gridCols, totalSlots]
  );

  const handleLaunchApp = useCallback((app: InstalledApp) => {
    const launched = launchAppPackage(app.packageName);
    if (!launched && !isNativeLauncher()) {
      setLaunchToast(`Launch ${app.name}`);
      window.setTimeout(() => setLaunchToast(null), 1400);
    }
  }, []);

  const handleUpdateSettings = useCallback((patch: Partial<LauncherSettings>) => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
    }));
  }, []);

  const handleAddAppToHome = useCallback(
    (app: InstalledApp) => {
      setState((prev) => {
        const pages = [...prev.pages];
        const target = pages[safePageIdx];
        const nextSlot = findNextFreeSlot(target.items, 1);
        pages[safePageIdx] = {
          ...target,
          items: [
            ...target.items,
            {
              id: `app-${app.packageName}-${Date.now()}`,
              kind: 'app',
              packageName: app.packageName,
              slot: nextSlot,
            },
          ],
        };
        return { ...prev, pages };
      });
    },
    [safePageIdx, findNextFreeSlot]
  );

  const handleAddWidget = useCallback(
    (kind: WidgetKind) => {
      setState((prev) => {
        const pages = [...prev.pages];
        const target = pages[safePageIdx];
        const nextSlot = findNextFreeSlot(target.items, prev.settings.gridCols);
        pages[safePageIdx] = {
          ...target,
          items: [
            ...target.items,
            {
              id: `w-${kind}-${Date.now()}`,
              kind: 'widget',
              widgetKind: kind,
              slot: nextSlot,
              noteText: kind === 'note' ? 'Pure focus.' : undefined,
            },
          ],
        };
        return { ...prev, pages };
      });
    },
    [safePageIdx, findNextFreeSlot]
  );

  const handleAddToFolder = useCallback(
    (packageName: string) => {
      setState((prev) => {
        const pages = [...prev.pages];
        const target = pages[safePageIdx];
        const existingFolder = target.items.find((i) => i.kind === 'folder');
        if (existingFolder && existingFolder.kind === 'folder') {
          if (existingFolder.packageNames.includes(packageName)) return prev;
          pages[safePageIdx] = {
            ...target,
            items: target.items.map((item) =>
              item.id === existingFolder.id && item.kind === 'folder'
                ? { ...item, packageNames: [...item.packageNames, packageName] }
                : item
            ),
          };
          return { ...prev, pages };
        }

        const slot = findNextFreeSlot(target.items, 1);
        pages[safePageIdx] = {
          ...target,
          items: [
            ...target.items,
            {
              id: `folder-${Date.now()}`,
              kind: 'folder',
              name: 'Folder',
              packageNames: [packageName],
              slot,
            },
          ],
        };
        return { ...prev, pages };
      });
    },
    [safePageIdx, findNextFreeSlot]
  );

  const clearDesktopHold = () => {
    if (desktopHoldTimer.current !== null) {
      window.clearTimeout(desktopHoldTimer.current);
      desktopHoldTimer.current = null;
    }
  };

  const handleDesktopPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget) return;
    gestureStart.current = { x: e.clientX, y: e.clientY, time: Date.now() };
    clearDesktopHold();
    desktopHoldTimer.current = window.setTimeout(() => {
      setDesktopMenuOpen(true);
    }, 480);
  };

  const handleDesktopPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!gestureStart.current) return;
    const dx = Math.abs(e.clientX - gestureStart.current.x);
    const dy = Math.abs(e.clientY - gestureStart.current.y);
    if (dx > 10 || dy > 10) clearDesktopHold();
  };

  const handleDesktopPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    clearDesktopHold();
    const start = gestureStart.current;
    gestureStart.current = null;
    if (!start) return;

    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    const absX = Math.abs(dx);
    const absY = Math.abs(dy);

    if (absY > 56 && absY > absX) {
      if (dy < 0) {
        setDrawerFocusSearch(state.settings.swipeUpAction === 'search');
        setDrawerOpen(true);
      } else {
        if (state.settings.swipeDownAction === 'notifications') {
          const ok = expandSystemNotifications();
          if (!ok) {
            setDrawerFocusSearch(true);
            setDrawerOpen(true);
          }
        } else {
          setDrawerFocusSearch(true);
          setDrawerOpen(true);
        }
      }
      return;
    }

    if (absX > 52 && absX > absY) {
      if (dx < 0 && safePageIdx < state.pages.length - 1) {
        setPageIdx((p) => p + 1);
      } else if (dx > 0 && safePageIdx > 0) {
        setPageIdx((p) => p - 1);
      }
      return;
    }

    if (absX < 8 && absY < 8 && e.target === e.currentTarget) {
      const now = Date.now();
      if (now - lastEmptyTap.current < 280) {
        lastEmptyTap.current = 0;
        if (state.settings.doubleTapAction === 'search') {
          setDrawerFocusSearch(true);
          setDrawerOpen(true);
        } else if (state.settings.doubleTapAction === 'zen') {
          setZenMode((z) => !z);
        }
      } else {
        lastEmptyTap.current = now;
      }
    }
  };

  const openFolderItem = useMemo(() => {
    if (!openFolderId) return null;
    for (const p of state.pages) {
      const found = p.items.find((i) => i.id === openFolderId && i.kind === 'folder');
      if (found && found.kind === 'folder') return found;
    }
    return null;
  }, [openFolderId, state.pages]);

  const dockApps = state.dock
    .slice(0, state.settings.dockCount)
    .map((pkg) => appsByPkg[pkg])
    .filter((a): a is InstalledApp => Boolean(a));

  const widgets = currentPage.items.filter(
    (i): i is Extract<DesktopItem, { kind: 'widget' }> => i.kind === 'widget'
  );
  const desktopTiles = currentPage.items.filter((i) => i.kind !== 'widget');

  return (
    <MotionConfig reducedMotion="user">
      <div
        onContextMenu={(e) => {
          if (e.target === e.currentTarget) {
            e.preventDefault();
            setDesktopMenuOpen(true);
          }
        }}
        className="relative flex h-[100dvh] w-full flex-col overflow-hidden bg-black text-white"
      >
        <AmbientLayer settings={state.settings} />

        {/* Desktop Canvas */}
        <div
          onPointerDown={handleDesktopPointerDown}
          onPointerMove={handleDesktopPointerMove}
          onPointerUp={handleDesktopPointerUp}
          onPointerCancel={clearDesktopHold}
          className="relative z-10 mx-auto flex w-full max-w-[540px] flex-1 flex-col justify-between px-4 pt-6 pb-4"
        >
          {/* Nova-style Search Pill Bar */}
          {!zenMode && state.settings.showSearchBar && (
            <div className="mb-3 flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setDrawerFocusSearch(true);
                  setDrawerOpen(true);
                }}
                className="flex h-11 flex-1 cursor-pointer items-center gap-2.5 rounded-full border border-white/[0.18] bg-white/[0.05] px-4 text-left text-[13px] font-medium text-zinc-400 shadow-[inset_0_1px_0_rgba(255,255,255,0.14)] backdrop-blur-xl transition-colors hover:border-white/[0.28] hover:text-zinc-200"
              >
                <Search className="h-4 w-4 text-zinc-300" />
                <span>Search apps...</span>
              </button>
              <button
                type="button"
                aria-label="Launcher settings"
                onClick={() => {
                  setSettingsTab('home');
                  setSettingsOpen(true);
                }}
                className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-white/[0.18] bg-white/[0.05] text-zinc-300 shadow-[inset_0_1px_0_rgba(255,255,255,0.14)] backdrop-blur-xl hover:text-white"
              >
                <Settings className="h-4 w-4" />
              </button>
            </div>
          )}

          {/* Active Page Widgets & App Grid */}
          {!zenMode ? (
            <motion.div
              key={currentPage.id}
              initial={
                state.settings.motionStyle === 'minimal'
                  ? false
                  : { opacity: 0.75, scale: state.settings.motionStyle === 'zoom' ? 0.96 : 1, x: 14 }
              }
              animate={{ opacity: 1, scale: 1, x: 0 }}
              transition={{ type: 'spring', stiffness: 360, damping: 32 }}
              className="flex flex-1 flex-col gap-3 overflow-hidden"
            >
              {widgets.length > 0 && (
                <div className="space-y-2.5">
                  {widgets.map((w) => (
                    <DesktopWidgetCard
                      key={w.id}
                      kind={w.widgetKind}
                      noteText={w.noteText}
                      onUpdateNote={(nextText) =>
                        setState((prev) => ({
                          ...prev,
                          pages: prev.pages.map((p, idx) =>
                            idx === safePageIdx
                              ? {
                                  ...p,
                                  items: p.items.map((it) =>
                                    it.id === w.id && it.kind === 'widget'
                                      ? { ...it, noteText: nextText }
                                      : it
                                  ),
                                }
                              : p
                          ),
                        }))
                      }
                      onRemove={() =>
                        setState((prev) => ({
                          ...prev,
                          pages: prev.pages.map((p, idx) =>
                            idx === safePageIdx
                              ? { ...p, items: p.items.filter((it) => it.id !== w.id) }
                              : p
                          ),
                        }))
                      }
                    />
                  ))}
                </div>
              )}

              <div
                style={{
                  gridTemplateColumns: `repeat(${state.settings.gridCols}, minmax(0, 1fr))`,
                }}
                className="grid content-start gap-y-3 gap-x-2 pt-1"
              >
                {desktopTiles.map((item) => {
                  if (item.kind === 'folder') {
                    const fApps = item.packageNames
                      .map((pkg) => appsByPkg[pkg])
                      .filter((a): a is InstalledApp => Boolean(a));
                    return (
                      <AppIconTile
                        key={item.id}
                        folderName={item.name}
                        folderApps={fApps}
                        overridesMap={state.overrides}
                        sizePx={state.settings.iconSize}
                        defaultShape={state.settings.iconShape}
                        monoIcons={state.settings.monoIcons}
                        glassIcons={state.settings.glassIcons}
                        showLabel={state.settings.showDesktopLabels}
                        onTap={() => setOpenFolderId(item.id)}
                        onLongPress={() => setOpenFolderId(item.id)}
                      />
                    );
                  }
                  if (item.kind === 'app') {
                    const app = appsByPkg[item.packageName];
                    if (!app) return null;
                    return (
                      <AppIconTile
                        key={item.id}
                        app={app}
                        override={state.overrides[app.packageName]}
                        sizePx={state.settings.iconSize}
                        defaultShape={state.settings.iconShape}
                        monoIcons={state.settings.monoIcons}
                        glassIcons={state.settings.glassIcons}
                        showLabel={state.settings.showDesktopLabels}
                        onTap={() => handleLaunchApp(app)}
                        onLongPress={() =>
                          setActionTarget({
                            app,
                            source: 'desktop',
                            pageIndex: safePageIdx,
                            itemId: item.id,
                          })
                        }
                      />
                    );
                  }
                  return null;
                })}
              </div>
            </motion.div>
          ) : (
            <div className="flex flex-1 items-center justify-center">
              <button
                type="button"
                onClick={() => setZenMode(false)}
                className="cursor-pointer rounded-full border border-white/[0.14] bg-white/[0.04] px-4 py-1.5 text-[12px] text-zinc-400"
              >
                Double-tap or tap to exit Zen
              </button>
            </div>
          )}

          {/* Page Indicator + Swipe-up Drawer Cue + Persistent Nova Dock */}
          {!zenMode && (
            <div className="mt-2 space-y-2.5">
              <div className="flex items-center justify-center gap-2">
                {state.pages.map((p, idx) => (
                  <button
                    key={p.id}
                    type="button"
                    aria-label={`Page ${idx + 1}`}
                    onClick={() => setPageIdx(idx)}
                    className={`h-1.5 cursor-pointer rounded-full transition-all ${
                      idx === safePageIdx ? 'w-5 bg-white' : 'w-1.5 bg-white/30'
                    }`}
                  />
                ))}
                <button
                  type="button"
                  aria-label="Open app drawer"
                  onClick={() => {
                    setDrawerFocusSearch(false);
                    setDrawerOpen(true);
                  }}
                  className="ml-2 flex cursor-pointer items-center gap-1 rounded-full border border-white/[0.14] bg-white/[0.04] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-300 hover:text-white"
                >
                  <Grid2x2 className="h-3 w-3" />
                  <span>Apps</span>
                </button>
              </div>

              <div
                style={{
                  gridTemplateColumns: `repeat(${Math.max(1, dockApps.length)}, minmax(0, 1fr))`,
                }}
                className={`grid items-center gap-2 px-2 py-2 ${
                  state.settings.dockGlass
                    ? 'rounded-[26px] border border-white/[0.18] bg-white/[0.05] shadow-[0_18px_44px_rgba(0,0,0,0.75),inset_0_1px_0_rgba(255,255,255,0.16)] backdrop-blur-xl'
                    : ''
                }`}
              >
                {dockApps.map((app) => (
                  <AppIconTile
                    key={app.packageName}
                    app={app}
                    override={state.overrides[app.packageName]}
                    sizePx={state.settings.iconSize}
                    defaultShape={state.settings.iconShape}
                    monoIcons={state.settings.monoIcons}
                    glassIcons={state.settings.glassIcons}
                    showLabel={state.settings.showDockLabels}
                    onTap={() => handleLaunchApp(app)}
                    onLongPress={() => setActionTarget({ app, source: 'dock' })}
                  />
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Browser preview toast */}
        {launchToast && (
          <div className="pointer-events-none fixed top-5 left-1/2 z-50 -translate-x-1/2 rounded-full border border-white/25 bg-black/90 px-4 py-1.5 text-[12px] font-semibold text-white shadow-xl">
            {launchToast}
          </div>
        )}

        <AppDrawer
          isOpen={drawerOpen}
          focusSearch={drawerFocusSearch}
          apps={apps}
          overrides={state.overrides}
          settings={state.settings}
          onClose={() => setDrawerOpen(false)}
          onLaunchApp={(app) => {
            handleLaunchApp(app);
            setDrawerOpen(false);
          }}
          onLongPressApp={(app) => setActionTarget({ app, source: 'drawer' })}
          onToggleLayout={() =>
            handleUpdateSettings({
              drawerLayout: state.settings.drawerLayout === 'grid' ? 'list' : 'grid',
            })
          }
        />

        <FolderModal
          folder={openFolderItem}
          appsByPkg={appsByPkg}
          overrides={state.overrides}
          settings={state.settings}
          onClose={() => setOpenFolderId(null)}
          onRename={(nextName) => {
            if (!openFolderId) return;
            setState((prev) => ({
              ...prev,
              pages: prev.pages.map((p) => ({
                ...p,
                items: p.items.map((it) =>
                  it.id === openFolderId && it.kind === 'folder'
                    ? { ...it, name: nextName }
                    : it
                ),
              })),
            }));
          }}
          onLaunchApp={handleLaunchApp}
          onRemoveApp={(pkg) => {
            if (!openFolderId) return;
            setState((prev) => ({
              ...prev,
              pages: prev.pages.map((p) => ({
                ...p,
                items: p.items.map((it) =>
                  it.id === openFolderId && it.kind === 'folder'
                    ? { ...it, packageNames: it.packageNames.filter((x) => x !== pkg) }
                    : it
                ),
              })),
            }));
          }}
          onDeleteFolder={() => {
            if (!openFolderId) return;
            setState((prev) => ({
              ...prev,
              pages: prev.pages.map((p) => ({
                ...p,
                items: p.items.filter((it) => it.id !== openFolderId),
              })),
            }));
          }}
        />

        <DesktopMenuSheet
          isOpen={desktopMenuOpen}
          canDeletePage={state.pages.length > 1}
          isNative={isNativeLauncher()}
          onClose={() => setDesktopMenuOpen(false)}
          onAddWidget={handleAddWidget}
          onOpenAppDrawer={() => {
            setDrawerFocusSearch(false);
            setDrawerOpen(true);
          }}
          onAddPage={() => {
            setState((prev) => ({
              ...prev,
              pages: [...prev.pages, { id: `page-${Date.now()}`, items: [] }],
            }));
            setPageIdx(state.pages.length);
          }}
          onDeletePage={() => {
            if (state.pages.length <= 1) return;
            setState((prev) => ({
              ...prev,
              pages: prev.pages.filter((_, idx) => idx !== safePageIdx),
            }));
            setPageIdx(Math.max(0, safePageIdx - 1));
          }}
          onOpenSettings={(tab) => {
            setSettingsTab(tab || 'home');
            setSettingsOpen(true);
          }}
          onSetDefaultHome={() => openDefaultHomeChooser()}
        />

        <LauncherSettingsSheet
          isOpen={settingsOpen}
          initialTab={settingsTab}
          state={state}
          onUpdateSettings={handleUpdateSettings}
          onClose={() => setSettingsOpen(false)}
        />

        <AppActionSheet
          app={actionTarget?.app ?? null}
          source={actionTarget?.source ?? 'drawer'}
          override={actionTarget ? state.overrides[actionTarget.app.packageName] : undefined}
          isHidden={
            actionTarget
              ? state.settings.hiddenPackages.includes(actionTarget.app.packageName)
              : false
          }
          onClose={() => setActionTarget(null)}
          onAddToHome={() => {
            if (actionTarget) handleAddAppToHome(actionTarget.app);
          }}
          onRemoveFromHome={() => {
            if (!actionTarget) return;
            if (actionTarget.source === 'dock') {
              setState((prev) => ({
                ...prev,
                dock: prev.dock.filter((p) => p !== actionTarget.app.packageName),
              }));
            } else if (actionTarget.itemId) {
              setState((prev) => ({
                ...prev,
                pages: prev.pages.map((p) => ({
                  ...p,
                  items: p.items.filter((it) => it.id !== actionTarget.itemId),
                })),
              }));
            }
          }}
          onAddToFolder={() => {
            if (actionTarget) handleAddToFolder(actionTarget.app.packageName);
          }}
          onToggleHidden={() => {
            if (!actionTarget) return;
            const pkg = actionTarget.app.packageName;
            setState((prev) => {
              const hidden = prev.settings.hiddenPackages.includes(pkg)
                ? prev.settings.hiddenPackages.filter((p) => p !== pkg)
                : [...prev.settings.hiddenPackages, pkg];
              return { ...prev, settings: { ...prev.settings, hiddenPackages: hidden } };
            });
          }}
          onAppInfo={() => {
            if (actionTarget) openAppInfoScreen(actionTarget.app.packageName);
          }}
          onUninstall={() => {
            if (actionTarget) uninstallAppPackage(actionTarget.app.packageName);
          }}
          onSaveOverride={(next: CustomAppOverride | null) => {
            if (!actionTarget) return;
            const pkg = actionTarget.app.packageName;
            setState((prev) => {
              const nextOverrides = { ...prev.overrides };
              if (next === null) delete nextOverrides[pkg];
              else nextOverrides[pkg] = next;
              return { ...prev, overrides: nextOverrides };
            });
          }}
        />
      </div>
    </MotionConfig>
  );
}
