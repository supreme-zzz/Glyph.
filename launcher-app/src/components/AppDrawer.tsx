import { ChevronDown, Eye, Grid2x2, List, Search, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useMemo, useState } from 'react';
import { CustomAppOverride, InstalledApp, LauncherSettings } from '../types';
import { AppIconTile } from './AppIconTile';

interface AppDrawerProps {
  isOpen: boolean;
  focusSearch?: boolean;
  apps: InstalledApp[];
  overrides: Record<string, CustomAppOverride>;
  settings: LauncherSettings;
  onClose: () => void;
  onLaunchApp: (app: InstalledApp) => void;
  onLongPressApp: (app: InstalledApp) => void;
  onToggleLayout: () => void;
}

export function AppDrawer({
  isOpen,
  focusSearch = false,
  apps,
  overrides,
  settings,
  onClose,
  onLaunchApp,
  onLongPressApp,
  onToggleLayout,
}: AppDrawerProps) {
  const [query, setQuery] = useState('');
  const [showHidden, setShowHidden] = useState(false);

  const visibleApps = useMemo(() => {
    const q = query.trim().toLowerCase();
    return apps.filter((app) => {
      const hidden = settings.hiddenPackages.includes(app.packageName);
      if (hidden && !showHidden && !q) return false;
      if (!q) return true;
      const customLabel = overrides[app.packageName]?.label || '';
      return (
        app.name.toLowerCase().includes(q) ||
        customLabel.toLowerCase().includes(q) ||
        app.packageName.toLowerCase().includes(q)
      );
    });
  }, [apps, overrides, query, settings.hiddenPackages, showHidden]);

  const hiddenCount = settings.hiddenPackages.length;

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ y: '100%', opacity: 0.5 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: '100%', opacity: 0.4 }}
          transition={{ type: 'spring', stiffness: 360, damping: 34 }}
          className="fixed inset-0 z-30 flex flex-col bg-black/82 px-4 pt-4 pb-6 backdrop-blur-2xl"
        >
          {/* Top search & layout bar */}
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
                placeholder="Search apps..."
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
              aria-label="Toggle grid or list view"
              onClick={onToggleLayout}
              className="flex h-12 w-12 shrink-0 cursor-pointer items-center justify-center rounded-[16px] border border-white/[0.16] bg-white/[0.05] text-zinc-200 hover:bg-white/[0.1]"
            >
              {settings.drawerLayout === 'grid' ? (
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

          {hiddenCount > 0 && (
            <div className="mx-auto mt-2.5 flex w-full max-w-[520px] justify-end">
              <button
                type="button"
                onClick={() => setShowHidden((v) => !v)}
                className="flex cursor-pointer items-center gap-1.5 rounded-full border border-white/[0.14] bg-white/[0.04] px-3 py-1 text-[11px] font-semibold text-zinc-300 hover:text-white"
              >
                <Eye className="h-3 w-3" />
                <span>{showHidden ? 'Hide hidden apps' : `Show ${hiddenCount} hidden`}</span>
              </button>
            </div>
          )}

          {/* Apps Grid or List */}
          <div className="no-scrollbar mx-auto mt-4 w-full max-w-[520px] flex-1 overflow-y-auto pb-8">
            {visibleApps.length === 0 ? (
              <div className="flex h-48 items-center justify-center text-[14px] text-zinc-500">
                No matching apps
              </div>
            ) : settings.drawerLayout === 'grid' ? (
              <div
                style={{
                  gridTemplateColumns: `repeat(${settings.drawerColumns}, minmax(0, 1fr))`,
                }}
                className="grid gap-y-4 gap-x-2"
              >
                {visibleApps.map((app) => (
                  <AppIconTile
                    key={app.packageName}
                    app={app}
                    override={overrides[app.packageName]}
                    sizePx={settings.iconSize}
                    defaultShape={settings.iconShape}
                    monoIcons={settings.monoIcons}
                    glassIcons={settings.glassIcons}
                    showLabel={settings.showDrawerLabels}
                    onTap={() => onLaunchApp(app)}
                    onLongPress={() => onLongPressApp(app)}
                  />
                ))}
              </div>
            ) : (
              <div className="space-y-1.5">
                {visibleApps.map((app) => {
                  const ov = overrides[app.packageName];
                  return (
                    <div
                      key={app.packageName}
                      className="flex items-center justify-between rounded-[18px] border border-white/[0.1] bg-white/[0.04] px-3 py-2"
                    >
                      <button
                        type="button"
                        onClick={() => onLaunchApp(app)}
                        onContextMenu={(e) => {
                          e.preventDefault();
                          onLongPressApp(app);
                        }}
                        className="flex flex-1 cursor-pointer items-center gap-3 text-left"
                      >
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-[12px] border border-white/20 bg-white/[0.06]">
                          {ov?.iconDataUrl || app.iconDataUrl ? (
                            <img
                              src={ov?.iconDataUrl || app.iconDataUrl}
                              alt={app.name}
                              className={`h-full w-full object-cover ${
                                settings.monoIcons ? 'grayscale contrast-110' : ''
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
                            {ov?.label || app.name}
                          </div>
                          <div className="truncate font-mono text-[10px] text-zinc-500">
                            {app.packageName}
                          </div>
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => onLongPressApp(app)}
                        className="cursor-pointer rounded-lg px-2.5 py-1 text-[11px] font-semibold text-zinc-400 hover:bg-white/[0.08] hover:text-white"
                      >
                        Options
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
