import { ChevronDown, Grid2x2, List, Lock, Search, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { PointerEvent, useMemo, useRef, useState } from 'react';
import { InstalledApp } from '../types';
import { FluixPrefs, HomeItem } from '../utils/fluixDefaults';
import { LauncherAccent } from '../utils/launcherThemes';
import { AppIconTile } from './AppIconTile';

interface AppDrawerProps {
  isOpen: boolean;
  focusSearch?: boolean;
  apps: InstalledApp[];
  prefs: FluixPrefs;
  accent: LauncherAccent;
  onClose: () => void;
  onLaunchApp: (app: InstalledApp) => void;
  onStartDragFromDrawer: (app: InstalledApp, clientX: number, clientY: number) => void;
  onOpenItemActions: (item: HomeItem) => void;
  onToggleLayout: () => void;
  onOpenStealth: () => void;
}

export function AppDrawer({
  isOpen,
  focusSearch = false,
  apps,
  prefs,
  accent,
  onClose,
  onLaunchApp,
  onStartDragFromDrawer,
  onOpenItemActions,
  onToggleLayout,
  onOpenStealth,
}: AppDrawerProps) {
  const [query, setQuery] = useState('');
  const listHoldTimer = useRef<number | null>(null);

  // Exclude privatePackages strictly from A-Z drawer and search results
  const visibleApps = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...apps]
      .filter((app) => !prefs.privatePackages.includes(app.packageName))
      .sort((a, b) => a.name.localeCompare(b.name))
      .filter((app) => {
        if (!q) return true;
        return (
          app.name.toLowerCase().includes(q) ||
          app.packageName.toLowerCase().includes(q)
        );
      });
  }, [apps, prefs.privatePackages, query]);

  const toHomeItem = (app: InstalledApp): HomeItem => ({
    id: `drawer-${app.packageName}`,
    type: 'app',
    packageName: app.packageName,
    label: app.name,
    iconKey: 'sparkles',
    customTint: '',
    page: 0,
    row: 0,
    col: 0,
    colSpan: 1,
    rowSpan: 1,
    isDock: false,
    iconDataUrl: app.iconDataUrl,
  });

  const handleListPointerDown = (app: InstalledApp, e: PointerEvent<HTMLButtonElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (listHoldTimer.current !== null) window.clearTimeout(listHoldTimer.current);
    const cx = e.clientX;
    const cy = e.clientY;
    listHoldTimer.current = window.setTimeout(() => {
      onStartDragFromDrawer(app, cx, cy);
    }, 280);
  };

  const clearListHold = () => {
    if (listHoldTimer.current !== null) {
      window.clearTimeout(listHoldTimer.current);
      listHoldTimer.current = null;
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ y: '100%', opacity: 0.45 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: '100%', opacity: 0.35 }}
          transition={{ type: 'spring', stiffness: 360, damping: 34 }}
          className="fixed inset-0 z-30 flex flex-col bg-black/84 px-4 pt-4 pb-6 backdrop-blur-2xl"
        >
          <div className="mx-auto flex w-full max-w-[520px] items-center gap-2 pt-2">
            <div className="flex h-12 flex-1 items-center gap-2.5 rounded-[18px] border border-white/[0.18] bg-white/[0.06] px-3.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.14)]">
              <Search className="h-4 w-4 shrink-0 text-zinc-400" />
              <input
                type="text"
                autoFocus={focusSearch}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && visibleApps.length > 0) {
                    onLaunchApp(visibleApps[0]);
                  } else if (e.key === 'Escape') {
                    onClose();
                  }
                }}
                placeholder="Search A–Z apps..."
                className="w-full bg-transparent text-[14px] font-medium text-white placeholder:text-zinc-500 outline-none"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  className="cursor-pointer text-zinc-400 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            <button
              type="button"
              aria-label="Open Stealth Vault"
              onClick={onOpenStealth}
              className="flex h-12 w-12 shrink-0 cursor-pointer items-center justify-center rounded-[16px] border border-white/[0.16] bg-white/[0.05] text-zinc-200 hover:bg-white/[0.1]"
            >
              <Lock className="h-4 w-4" style={{ color: accent.hex }} />
            </button>

            <button
              type="button"
              aria-label="Toggle grid or list view"
              onClick={onToggleLayout}
              className="flex h-12 w-12 shrink-0 cursor-pointer items-center justify-center rounded-[16px] border border-white/[0.16] bg-white/[0.05] text-zinc-200 hover:bg-white/[0.1]"
            >
              {prefs.drawerLayout === 'grid' ? (
                <List className="h-4 w-4" />
              ) : (
                <Grid2x2 className="h-4 w-4" />
              )}
            </button>

            <button
              type="button"
              aria-label="Close app drawer"
              onClick={onClose}
              className="flex h-12 w-12 shrink-0 cursor-pointer items-center justify-center rounded-[16px] border border-white/[0.16] bg-white/[0.05] text-zinc-200 hover:bg-white/[0.1]"
            >
              <ChevronDown className="h-5 w-5" />
            </button>
          </div>

          <div className="mx-auto mt-2.5 flex w-full max-w-[520px] items-center justify-between px-1">
            <span className="text-[11px] font-medium text-zinc-400">
              Hold &amp; drag any app onto Home or Dock
            </span>
            <span className="font-mono text-[11px] text-zinc-500 tabular-nums">
              {visibleApps.length} apps
            </span>
          </div>

          <div className="no-scrollbar mx-auto mt-3 w-full max-w-[520px] flex-1 overflow-y-auto pb-8">
            {visibleApps.length === 0 ? (
              <div className="flex h-48 items-center justify-center text-[14px] text-zinc-500">
                No matching apps
              </div>
            ) : prefs.drawerLayout === 'grid' ? (
              <div
                style={{
                  gridTemplateColumns: `repeat(${Math.min(5, prefs.homeCols)}, minmax(0, 1fr))`,
                }}
                className="grid gap-x-2 gap-y-4 pt-1"
              >
                {visibleApps.map((app) => {
                  const item = toHomeItem(app);
                  return (
                    <div key={app.packageName} className="h-[80px]">
                      <AppIconTile
                        item={item}
                        resolvedApp={app}
                        appSizePercent={Math.min(125, prefs.appSizePercent)}
                        defaultShape={prefs.iconShape}
                        monoIcons={prefs.monoIcons}
                        glassIcons={prefs.glassIcons}
                        showLabel={prefs.showDrawerLabels}
                        accent={accent}
                        onTap={() => onLaunchApp(app)}
                        onStartDrag={(cx, cy) => onStartDragFromDrawer(app, cx, cy)}
                        onLongPressAction={() => onOpenItemActions(item)}
                      />
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="space-y-1.5">
                {visibleApps.map((app) => {
                  const item = toHomeItem(app);
                  return (
                    <div
                      key={app.packageName}
                      className="flex min-h-[54px] items-center justify-between rounded-[18px] border border-white/[0.1] bg-white/[0.04] px-3 py-1.5"
                    >
                      <button
                        type="button"
                        onPointerDown={(e) => handleListPointerDown(app, e)}
                        onPointerMove={clearListHold}
                        onPointerUp={clearListHold}
                        onPointerCancel={clearListHold}
                        onClick={() => onLaunchApp(app)}
                        className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 text-left"
                      >
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-[12px] border border-white/20 bg-white/[0.06]">
                          {app.iconDataUrl ? (
                            <img
                              src={app.iconDataUrl}
                              alt={app.name}
                              className={`h-full w-full object-cover ${
                                prefs.monoIcons ? 'grayscale contrast-110' : ''
                              }`}
                            />
                          ) : (
                            <span className="text-[12px] font-bold text-white">
                              {app.name.slice(0, 2).toUpperCase()}
                            </span>
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="truncate text-[14px] font-semibold text-white">
                            {app.name}
                          </div>
                          <div className="truncate font-mono text-[10px] text-zinc-500">
                            {app.packageName}
                          </div>
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenItemActions(item)}
                        className="cursor-pointer rounded-lg px-2.5 py-1 text-[11px] font-semibold text-zinc-400 hover:bg-white/[0.08] hover:text-white"
                      >
                        Edit
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
