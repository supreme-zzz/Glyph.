import { ChevronLeft, ChevronRight, Lock, Plus, Search, Settings } from 'lucide-react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { PointerEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AmbientLayer } from './components/AmbientLayer';
import { AppActionSheet } from './components/AppActionSheet';
import { AppDrawer } from './components/AppDrawer';
import { AppIconTile } from './components/AppIconTile';
import { DesktopMenuSheet } from './components/DesktopMenuSheet';
import { DesktopWidgetCard } from './components/DesktopWidgetCard';
import { LauncherSettingsSheet } from './components/LauncherSettingsSheet';
import { StealthVaultSheet } from './components/StealthVaultSheet';
import { InstalledApp, WidgetKind } from './types';
import {
  FluixPrefs,
  HomeItem,
  canPlaceOnGrid,
  findNextAvailableSlot,
  loadFluixPrefs,
  saveFluixPrefs,
} from './utils/fluixDefaults';
import {
  expandSystemNotifications,
  isNativeLauncher,
  launchAppPackage,
  loadInstalledApps,
  openAppInfoScreen,
  openDefaultHomeChooser,
  uninstallAppPackage,
} from './utils/launcherBridge';
import { getLauncherAccent } from './utils/launcherThemes';

interface DragState {
  item: HomeItem;
  fromSource: 'desktop' | 'dock' | 'drawer';
  startX: number;
  startY: number;
  currentX: number;
  currentY: number;
  hasMoved: boolean;
}

interface HoverTarget {
  zone: 'desktop' | 'dock';
  row: number;
  col: number;
  dockIndex: number;
  valid: boolean;
}

export default function App() {
  const [apps, setApps] = useState<InstalledApp[]>(() => loadInstalledApps());
  const [prefs, setPrefs] = useState<FluixPrefs>(() => loadFluixPrefs(apps));
  const [pageIdx, setPageIdx] = useState(0);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerFocusSearch, setDrawerFocusSearch] = useState(false);
  const [desktopMenuOpen, setDesktopMenuOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsTab, setSettingsTab] = useState<'home' | 'look' | 'system'>('home');
  const [actionItem, setActionItem] = useState<HomeItem | null>(null);
  const [stealthOpen, setStealthOpen] = useState(false);
  const [stealthUnlocked, setStealthUnlocked] = useState(false);
  const [launchToast, setLaunchToast] = useState<string | null>(null);

  const [dragState, setDragState] = useState<DragState | null>(null);
  const [hoverTarget, setHoverTarget] = useState<HoverTarget | null>(null);

  const gridRef = useRef<HTMLDivElement>(null);
  const dockRef = useRef<HTMLDivElement>(null);
  const gestureStart = useRef<{ x: number; y: number } | null>(null);
  const desktopHoldTimer = useRef<number | null>(null);

  const accent = useMemo(() => getLauncherAccent(prefs.accentId), [prefs.accentId]);

  const appsByPkg = useMemo(() => {
    const map: Record<string, InstalledApp> = {};
    for (const a of apps) map[a.packageName] = a;
    return map;
  }, [apps]);

  const updatePrefs = useCallback((patch: Partial<FluixPrefs>) => {
    setPrefs((prev) => {
      const next = { ...prev, ...patch };
      saveFluixPrefs(next);
      return next;
    });
  }, []);

  const refreshApps = useCallback(() => {
    const latest = loadInstalledApps();
    if (latest.length > 0) setApps(latest);
  }, []);

  // Listen to native lifecycle & incoming ACTION_PIN_SHORTCUT broadcasts
  useEffect(() => {
    const onHome = () => {
      setDrawerOpen(false);
      setDesktopMenuOpen(false);
      setSettingsOpen(false);
      setActionItem(null);
      setStealthOpen(false);
      setPageIdx(0);
    };
    const onBack = () => {
      if (actionItem) setActionItem(null);
      else if (settingsOpen) setSettingsOpen(false);
      else if (stealthOpen) setStealthOpen(false);
      else if (desktopMenuOpen) setDesktopMenuOpen(false);
      else if (drawerOpen) setDrawerOpen(false);
      else if (pageIdx !== 0) setPageIdx(0);
    };
    const onShortcutPinned = (e: Event) => {
      const ce = e as CustomEvent<Partial<HomeItem>>;
      if (ce.detail) {
        setPrefs(() => loadFluixPrefs(apps));
        setLaunchToast(`Pinned ${ce.detail.label || 'Shortcut'}`);
        window.setTimeout(() => setLaunchToast(null), 1800);
      }
    };
    window.addEventListener('launcher:home', onHome);
    window.addEventListener('launcher:back', onBack);
    window.addEventListener('launcher:resume', refreshApps);
    window.addEventListener('launcher:pin-shortcut', onShortcutPinned);
    return () => {
      window.removeEventListener('launcher:home', onHome);
      window.removeEventListener('launcher:back', onBack);
      window.removeEventListener('launcher:resume', refreshApps);
      window.removeEventListener('launcher:pin-shortcut', onShortcutPinned);
    };
  }, [actionItem, apps, desktopMenuOpen, drawerOpen, pageIdx, refreshApps, settingsOpen, stealthOpen]);

  const desktopItems = useMemo(
    () => prefs.homeItems.filter((i) => !i.isDock && i.page === pageIdx),
    [prefs.homeItems, pageIdx]
  );

  const dockItems = useMemo(
    () => prefs.homeItems.filter((i) => i.isDock).sort((a, b) => a.col - b.col),
    [prefs.homeItems]
  );

  const totalPages = useMemo(
    () => Math.max(1, ...prefs.homeItems.filter((i) => !i.isDock).map((i) => i.page + 1)),
    [prefs.homeItems]
  );

  const computeHoverTarget = useCallback(
    (clientX: number, clientY: number, drag: DragState): HoverTarget | null => {
      const dockEl = dockRef.current;
      if (prefs.dockEnabled && dockEl && drag.item.colSpan === 1 && drag.item.rowSpan === 1) {
        const dRect = dockEl.getBoundingClientRect();
        if (
          clientX >= dRect.left - 12 &&
          clientX <= dRect.right + 12 &&
          clientY >= dRect.top - 16 &&
          clientY <= dRect.bottom + 20
        ) {
          const count = dockItems.length;
          const relX = Math.max(0, Math.min(1, (clientX - dRect.left) / Math.max(1, dRect.width)));
          const dockIndex = Math.min(count, Math.max(0, Math.round(relX * count)));
          return {
            zone: 'dock',
            row: 0,
            col: dockIndex,
            dockIndex,
            valid: dockItems.length < 6 || drag.fromSource === 'dock',
          };
        }
      }

      const gridEl = gridRef.current;
      if (gridEl) {
        const gRect = gridEl.getBoundingClientRect();
        if (
          clientX >= gRect.left &&
          clientX <= gRect.right &&
          clientY >= gRect.top &&
          clientY <= gRect.bottom
        ) {
          const cellW = gRect.width / prefs.homeCols;
          const cellH = gRect.height / prefs.homeRows;
          const rawCol = Math.floor((clientX - gRect.left) / cellW);
          const rawRow = Math.floor((clientY - gRect.top) / cellH);
          const targetCol = Math.max(0, Math.min(prefs.homeCols - drag.item.colSpan, rawCol));
          const targetRow = Math.max(0, Math.min(prefs.homeRows - drag.item.rowSpan, rawRow));
          const valid = canPlaceOnGrid(
            prefs.homeItems,
            pageIdx,
            targetRow,
            targetCol,
            drag.item.colSpan,
            drag.item.rowSpan,
            prefs.homeCols,
            prefs.homeRows,
            drag.item.id
          );
          return { zone: 'desktop', row: targetRow, col: targetCol, dockIndex: 0, valid };
        }
      }
      return null;
    },
    [dockItems.length, pageIdx, prefs.dockEnabled, prefs.homeCols, prefs.homeItems, prefs.homeRows]
  );

  useEffect(() => {
    if (!dragState) return;

    const onMove = (e: globalThis.PointerEvent) => {
      const dx = Math.abs(e.clientX - dragState.startX);
      const dy = Math.abs(e.clientY - dragState.startY);
      const moved = dragState.hasMoved || dx > 8 || dy > 8;
      const next: DragState = {
        ...dragState,
        currentX: e.clientX,
        currentY: e.clientY,
        hasMoved: moved,
      };
      setDragState(next);
      if (moved) {
        setHoverTarget(computeHoverTarget(e.clientX, e.clientY, next));
      }
    };

    const onUp = () => {
      if (!dragState.hasMoved && dragState.fromSource !== 'drawer') {
        setActionItem(dragState.item);
        setDragState(null);
        setHoverTarget(null);
        return;
      }

      if (hoverTarget && hoverTarget.valid) {
        setPrefs((prev) => {
          const filtered = prev.homeItems.filter((i) => i.id !== dragState.item.id);
          if (hoverTarget.zone === 'dock') {
            const currentDock = filtered.filter((i) => i.isDock).sort((a, b) => a.col - b.col);
            const dropped: HomeItem = {
              ...dragState.item,
              id:
                dragState.fromSource === 'drawer'
                  ? `dock-${dragState.item.packageName}-${Date.now()}`
                  : dragState.item.id,
              isDock: true,
              row: 0,
              colSpan: 1,
              rowSpan: 1,
            };
            currentDock.splice(Math.min(currentDock.length, hoverTarget.dockIndex), 0, dropped);
            const nextDock = currentDock.map((d, i) => ({ ...d, col: i }));
            const next = {
              ...prev,
              homeItems: [...filtered.filter((i) => !i.isDock), ...nextDock],
            };
            saveFluixPrefs(next);
            return next;
          }

          const placed: HomeItem = {
            ...dragState.item,
            id:
              dragState.fromSource === 'drawer'
                ? `home-${dragState.item.packageName}-${Date.now()}`
                : dragState.item.id,
            isDock: false,
            page: pageIdx,
            row: hoverTarget.row,
            col: hoverTarget.col,
          };
          const next = { ...prev, homeItems: [...filtered, placed] };
          saveFluixPrefs(next);
          return next;
        });
      }

      setDragState(null);
      setHoverTarget(null);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  }, [computeHoverTarget, dragState, hoverTarget, pageIdx]);

  const handleLaunch = useCallback((pkg: string, label: string) => {
    const ok = launchAppPackage(pkg);
    if (!ok && !isNativeLauncher()) {
      setLaunchToast(`Launch ${label}`);
      window.setTimeout(() => setLaunchToast(null), 1500);
    }
  }, []);

  const handleTogglePrivate = useCallback((packageName: string) => {
    setPrefs((prev) => {
      const exists = prev.privatePackages.includes(packageName);
      const nextPrivate = exists
        ? prev.privatePackages.filter((p) => p !== packageName)
        : [...prev.privatePackages, packageName];
      const next: FluixPrefs = {
        ...prev,
        privatePackages: nextPrivate,
        homeItems: exists
          ? prev.homeItems
          : prev.homeItems.filter((i) => i.packageName !== packageName),
      };
      saveFluixPrefs(next);
      return next;
    });
  }, []);

  const clearDesktopHold = () => {
    if (desktopHoldTimer.current !== null) {
      window.clearTimeout(desktopHoldTimer.current);
      desktopHoldTimer.current = null;
    }
  };

  const handleDesktopPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget) return;
    gestureStart.current = { x: e.clientX, y: e.clientY };
    clearDesktopHold();
    desktopHoldTimer.current = window.setTimeout(() => {
      setDesktopMenuOpen(true);
    }, 450);
  };

  const handleDesktopPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    clearDesktopHold();
    if (!gestureStart.current) return;
    const dx = e.clientX - gestureStart.current.x;
    const dy = e.clientY - gestureStart.current.y;
    gestureStart.current = null;

    if (dy < -65 && Math.abs(dx) < 80) {
      setDrawerFocusSearch(false);
      setDrawerOpen(true);
    } else if (dy > 75 && Math.abs(dx) < 80) {
      if (!expandSystemNotifications()) {
        setStealthOpen(true);
      }
    }
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative flex h-[100dvh] w-full flex-col overflow-hidden bg-black text-white select-none">
        <AmbientLayer prefs={prefs} />

        <div className="relative z-10 mx-auto flex h-full w-full max-w-[460px] flex-col px-3.5 pt-3 pb-4">
          {prefs.showSearchBar && (
            <div className="mb-2 flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setDrawerFocusSearch(true);
                  setDrawerOpen(true);
                }}
                className="flex h-11 flex-1 cursor-pointer items-center justify-between rounded-[18px] border border-white/[0.16] bg-white/[0.045] px-3.5 text-left backdrop-blur-xl"
              >
                <div className="flex items-center gap-2.5 text-zinc-400">
                  <Search className="h-4 w-4" style={{ color: accent.hex }} />
                  <span className="text-[13px] font-medium">Search apps…</span>
                </div>
                <span className="font-mono text-[10px] font-semibold text-zinc-500">A–Z</span>
              </button>

              <button
                type="button"
                aria-label="Open Stealth Vault"
                onClick={() => setStealthOpen(true)}
                className="flex h-11 cursor-pointer items-center gap-1.5 rounded-[16px] border border-white/[0.14] bg-white/[0.05] px-3 text-[12px] font-semibold text-white backdrop-blur-xl"
              >
                <Lock className="h-3.5 w-3.5" style={{ color: accent.hex }} />
                <span>Stealth</span>
              </button>

              <button
                type="button"
                aria-label="Launcher Settings"
                onClick={() => {
                  setSettingsTab('home');
                  setSettingsOpen(true);
                }}
                className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-[16px] border border-white/[0.14] bg-white/[0.05] text-white backdrop-blur-xl"
              >
                <Settings className="h-4 w-4" style={{ color: accent.hex }} />
              </button>
            </div>
          )}

          {/* Home Grid */}
          <div
            ref={gridRef}
            onPointerDown={handleDesktopPointerDown}
            onPointerMove={() => clearDesktopHold()}
            onPointerUp={handleDesktopPointerUp}
            style={{
              gridTemplateColumns: `repeat(${prefs.homeCols}, minmax(0, 1fr))`,
              gridTemplateRows: `repeat(${prefs.homeRows}, minmax(0, 1fr))`,
            }}
            className="relative grid min-h-0 flex-1 gap-1.5 overflow-visible"
          >
            {dragState?.hasMoved && hoverTarget?.zone === 'desktop' && (
              <div
                style={{
                  gridColumn: `${hoverTarget.col + 1} / span ${dragState.item.colSpan}`,
                  gridRow: `${hoverTarget.row + 1} / span ${dragState.item.rowSpan}`,
                  borderColor: hoverTarget.valid ? accent.hex : '#f43f5e',
                  backgroundColor: hoverTarget.valid ? `${accent.hex}22` : 'rgba(244,63,94,0.16)',
                }}
                className="pointer-events-none z-20 rounded-[18px] border-2 border-dashed"
              />
            )}

            {desktopItems.map((item) => {
              const app = appsByPkg[item.packageName];
              const isDragged = dragState?.item.id === item.id;
              return (
                <div
                  key={item.id}
                  style={{
                    gridColumn: `${item.col + 1} / span ${item.colSpan}`,
                    gridRow: `${item.row + 1} / span ${item.rowSpan}`,
                  }}
                  className="relative flex min-h-0 min-w-0 items-center justify-center overflow-visible"
                >
                  {item.type === 'widget' ? (
                    <DesktopWidgetCard
                      kind={(item.widgetKind || 'clock') as WidgetKind}
                      accent={accent}
                      noteText={item.noteText}
                      isDragging={isDragged}
                      onStartDrag={(cx, cy) =>
                        setDragState({
                          item,
                          fromSource: 'desktop',
                          startX: cx,
                          startY: cy,
                          currentX: cx,
                          currentY: cy,
                          hasMoved: false,
                        })
                      }
                      onUpdateNote={(txt) =>
                        updatePrefs({
                          homeItems: prefs.homeItems.map((i) =>
                            i.id === item.id ? { ...i, noteText: txt } : i
                          ),
                        })
                      }
                      onRemove={() =>
                        updatePrefs({
                          homeItems: prefs.homeItems.filter((i) => i.id !== item.id),
                        })
                      }
                    />
                  ) : (
                    <AppIconTile
                      item={item}
                      resolvedApp={app}
                      appSizePercent={prefs.appSizePercent}
                      defaultShape={prefs.iconShape}
                      monoIcons={prefs.monoIcons}
                      glassIcons={prefs.glassIcons}
                      showLabel={prefs.showDesktopLabels}
                      accent={accent}
                      isDragging={isDragged}
                      onTap={() => handleLaunch(item.packageName, item.label)}
                      onStartDrag={(cx, cy) =>
                        setDragState({
                          item,
                          fromSource: 'desktop',
                          startX: cx,
                          startY: cy,
                          currentX: cx,
                          currentY: cy,
                          hasMoved: false,
                        })
                      }
                      onLongPressAction={() => setActionItem(item)}
                    />
                  )}
                </div>
              );
            })}
          </div>

          {/* Page bar */}
          <div className="mt-1.5 flex shrink-0 items-center justify-between px-2">
            <button
              type="button"
              disabled={pageIdx === 0}
              onClick={() => setPageIdx((p) => Math.max(0, p - 1))}
              className="flex h-8 w-8 cursor-pointer items-center justify-center text-zinc-400 disabled:opacity-25"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            <div className="flex items-center gap-2">
              {Array.from({ length: totalPages }).map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setPageIdx(idx)}
                  style={{
                    backgroundColor: idx === pageIdx ? accent.hex : 'rgba(255,255,255,0.28)',
                  }}
                  className={`h-1.5 cursor-pointer rounded-full ${
                    idx === pageIdx ? 'w-5' : 'w-1.5'
                  }`}
                />
              ))}
              <button
                type="button"
                onClick={() => {
                  setDrawerFocusSearch(false);
                  setDrawerOpen(true);
                }}
                className="ml-1 flex h-7 cursor-pointer items-center gap-1 rounded-full border border-white/[0.12] bg-white/[0.04] px-2.5 text-[10.5px] font-semibold text-zinc-300"
              >
                <Plus className="h-3 w-3" />
                <span>Apps</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => setPageIdx((p) => p + 1)}
              className="flex h-8 w-8 cursor-pointer items-center justify-center text-zinc-400"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          {/* Symmetrical Invisible-Capable Dock */}
          {prefs.dockEnabled && (
            <div className="mt-1.5 shrink-0 px-1">
              <div
                ref={dockRef}
                className={`relative mx-auto flex min-h-[72px] w-full items-center justify-center gap-2 px-3 py-2 transition-all duration-200 ${
                  prefs.invisibleDock
                    ? 'border-0 bg-transparent shadow-none'
                    : 'rounded-[26px] border border-white/[0.16] bg-white/[0.05] shadow-[0_18px_40px_rgba(0,0,0,0.55),inset_0_1px_0_rgba(255,255,255,0.16)] backdrop-blur-2xl'
                } ${dragState?.hasMoved && hoverTarget?.zone === 'dock' ? 'ring-2 ring-white/40' : ''}`}
              >
                {dockItems.map((dockItem) => {
                  const app = appsByPkg[dockItem.packageName];
                  return (
                    <div
                      key={dockItem.id}
                      className="flex flex-1 max-w-[74px] items-center justify-center overflow-visible"
                    >
                      <AppIconTile
                        item={dockItem}
                        resolvedApp={app}
                        appSizePercent={prefs.appSizePercent}
                        defaultShape={prefs.iconShape}
                        monoIcons={prefs.monoIcons}
                        glassIcons={prefs.glassIcons}
                        showLabel={prefs.showDockLabels}
                        accent={accent}
                        isDragging={dragState?.item.id === dockItem.id}
                        onTap={() => handleLaunch(dockItem.packageName, dockItem.label)}
                        onStartDrag={(cx, cy) =>
                          setDragState({
                            item: dockItem,
                            fromSource: 'dock',
                            startX: cx,
                            startY: cy,
                            currentX: cx,
                            currentY: cy,
                            hasMoved: false,
                          })
                        }
                        onLongPressAction={() => setActionItem(dockItem)}
                      />
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Drag Ghost */}
        {dragState?.hasMoved && (
          <div
            style={{
              left: dragState.currentX,
              top: dragState.currentY,
              transform: 'translate(-50%, -50%) scale(1.08)',
            }}
            className="pointer-events-none fixed z-50 h-16 w-16"
          >
            <AppIconTile
              item={dragState.item}
              resolvedApp={appsByPkg[dragState.item.packageName]}
              appSizePercent={Math.min(130, prefs.appSizePercent)}
              defaultShape={prefs.iconShape}
              monoIcons={prefs.monoIcons}
              glassIcons={prefs.glassIcons}
              showLabel={false}
              accent={accent}
              onTap={() => {}}
              onStartDrag={() => {}}
              onLongPressAction={() => {}}
            />
          </div>
        )}

        <AnimatePresence>
          {launchToast && (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 12 }}
              className="pointer-events-none fixed top-14 left-1/2 z-50 -translate-x-1/2 rounded-[14px] border border-white/[0.16] bg-[#121216]/92 px-3.5 py-2 text-[12px] font-semibold text-white backdrop-blur-xl"
            >
              {launchToast}
            </motion.div>
          )}
        </AnimatePresence>

        <AppDrawer
          isOpen={drawerOpen}
          focusSearch={drawerFocusSearch}
          apps={apps}
          prefs={prefs}
          accent={accent}
          onClose={() => setDrawerOpen(false)}
          onLaunchApp={(app) => {
            setDrawerOpen(false);
            handleLaunch(app.packageName, app.name);
          }}
          onStartDragFromDrawer={(app, cx, cy) => {
            setDrawerOpen(false);
            setDragState({
              item: {
                id: `drawer-${app.packageName}-${Date.now()}`,
                type: 'app',
                packageName: app.packageName,
                label: app.name,
                iconKey: 'sparkles',
                customTint: '',
                page: pageIdx,
                row: 0,
                col: 0,
                colSpan: 1,
                rowSpan: 1,
                isDock: false,
                iconDataUrl: app.iconDataUrl,
              },
              fromSource: 'drawer',
              startX: cx,
              startY: cy,
              currentX: cx,
              currentY: cy,
              hasMoved: true,
            });
          }}
          onOpenItemActions={(item) => setActionItem(item)}
          onToggleLayout={() =>
            updatePrefs({ drawerLayout: prefs.drawerLayout === 'grid' ? 'list' : 'grid' })
          }
          onOpenStealth={() => {
            setDrawerOpen(false);
            setStealthOpen(true);
          }}
        />

        <DesktopMenuSheet
          isOpen={desktopMenuOpen}
          canDeletePage={pageIdx > 0}
          isNative={isNativeLauncher()}
          onClose={() => setDesktopMenuOpen(false)}
          onAddWidget={(kind) => {
            const colSpan = kind === 'clock' ? Math.min(prefs.homeCols, 4) : 2;
            const rowSpan = kind === 'clock' ? 2 : 1;
            const slot = findNextAvailableSlot(
              prefs.homeItems,
              colSpan,
              rowSpan,
              prefs.homeCols,
              prefs.homeRows,
              pageIdx
            );
            updatePrefs({
              homeItems: [
                ...prefs.homeItems,
                {
                  id: `w-${kind}-${Date.now()}`,
                  type: 'widget',
                  packageName: '',
                  label: kind,
                  iconKey: kind,
                  customTint: '',
                  page: slot.page,
                  row: slot.row,
                  col: slot.col,
                  colSpan,
                  rowSpan,
                  isDock: false,
                  widgetKind: kind,
                },
              ],
            });
          }}
          onOpenAppDrawer={() => {
            setDrawerFocusSearch(false);
            setDrawerOpen(true);
          }}
          onAddPage={() => setPageIdx(totalPages)}
          onDeletePage={() => {
            updatePrefs({
              homeItems: prefs.homeItems.filter((i) => i.isDock || i.page !== pageIdx),
            });
            setPageIdx((p) => Math.max(0, p - 1));
          }}
          onOpenSettings={(t) => {
            setSettingsTab(t === 'look' ? 'look' : 'home');
            setSettingsOpen(true);
          }}
          onSetDefaultHome={() => openDefaultHomeChooser()}
        />

        <AppActionSheet
          item={actionItem}
          resolvedApp={actionItem ? appsByPkg[actionItem.packageName] : undefined}
          isPrivate={actionItem ? prefs.privatePackages.includes(actionItem.packageName) : false}
          accent={accent}
          onClose={() => setActionItem(null)}
          onRemoveFromHome={() => {
            if (actionItem) {
              updatePrefs({
                homeItems: prefs.homeItems.filter((i) => i.id !== actionItem.id),
              });
            }
          }}
          onTogglePrivate={() => {
            if (actionItem?.packageName) handleTogglePrivate(actionItem.packageName);
          }}
          onAppInfo={() => {
            if (actionItem?.packageName) openAppInfoScreen(actionItem.packageName);
          }}
          onUninstall={() => {
            if (actionItem?.packageName) uninstallAppPackage(actionItem.packageName);
          }}
          onSavePatch={(patch) => {
            if (!actionItem) return;
            updatePrefs({
              homeItems: prefs.homeItems.map((i) =>
                i.id === actionItem.id ? { ...i, ...patch } : i
              ),
            });
          }}
        />

        <StealthVaultSheet
          isOpen={stealthOpen}
          isUnlocked={stealthUnlocked}
          apps={apps}
          prefs={prefs}
          accent={accent}
          onUnlock={() => setStealthUnlocked(true)}
          onLock={() => setStealthUnlocked(false)}
          onTogglePrivate={handleTogglePrivate}
          onLaunchApp={(app) => {
            setStealthOpen(false);
            handleLaunch(app.packageName, app.name);
          }}
          onClose={() => setStealthOpen(false)}
        />

        <LauncherSettingsSheet
          isOpen={settingsOpen}
          initialTab={settingsTab}
          prefs={prefs}
          accent={accent}
          onUpdatePrefs={updatePrefs}
          onOpenStealth={() => setStealthOpen(true)}
          onClose={() => setSettingsOpen(false)}
        />
      </div>
    </MotionConfig>
  );
}
