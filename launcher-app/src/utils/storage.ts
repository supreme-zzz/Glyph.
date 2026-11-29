import { InstalledApp, LauncherSettings, LauncherState } from '../types';

const STORAGE_KEY = 'void_launcher_state_v1';

export const DEFAULT_SETTINGS: LauncherSettings = {
  background: 'pure-void',
  motionStyle: 'slide',
  motionSpeed: 'normal',
  showParticles: true,
  showRays: true,
  showRipples: true,
  gridCols: 4,
  gridRows: 5,
  dockCount: 4,
  dockGlass: true,
  showSearchBar: true,
  showDesktopLabels: true,
  showDockLabels: false,
  showDrawerLabels: true,
  drawerColumns: 4,
  drawerLayout: 'grid',
  iconShape: 'squircle',
  monoIcons: true,
  glassIcons: true,
  iconSize: 54,
  swipeUpAction: 'drawer',
  swipeDownAction: 'notifications',
  doubleTapAction: 'search',
  hiddenPackages: [],
};

function pickInitialDock(apps: InstalledApp[]): string[] {
  const preferred = [
    'dialer',
    'phone',
    'messaging',
    'message',
    'chrome',
    'browser',
    'camera',
  ];
  const chosen: string[] = [];
  for (const hint of preferred) {
    const match = apps.find(
      (a) =>
        !chosen.includes(a.packageName) &&
        (a.packageName.toLowerCase().includes(hint) || a.name.toLowerCase().includes(hint))
    );
    if (match) chosen.push(match.packageName);
    if (chosen.length >= 4) break;
  }
  for (const app of apps) {
    if (chosen.length >= 4) break;
    if (!chosen.includes(app.packageName)) chosen.push(app.packageName);
  }
  return chosen;
}

export function createInitialState(apps: InstalledApp[]): LauncherState {
  const dock = pickInitialDock(apps);
  const remaining = apps.filter((a) => !dock.includes(a.packageName));
  const items = [
    {
      id: 'w-clock-1',
      kind: 'widget' as const,
      widgetKind: 'clock' as const,
      slot: 0,
    },
    ...remaining.slice(0, 8).map((app, idx) => ({
      id: `app-${app.packageName}-${idx}`,
      kind: 'app' as const,
      packageName: app.packageName,
      slot: 8 + idx,
    })),
  ];

  return {
    pages: [{ id: 'page-1', items }],
    dock,
    overrides: {},
    settings: { ...DEFAULT_SETTINGS },
  };
}

export function loadLauncherState(apps: InstalledApp[]): LauncherState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<LauncherState>;
      if (parsed && Array.isArray(parsed.pages) && parsed.pages.length > 0) {
        return {
          pages: parsed.pages,
          dock: Array.isArray(parsed.dock) ? parsed.dock : pickInitialDock(apps),
          overrides: parsed.overrides || {},
          settings: { ...DEFAULT_SETTINGS, ...(parsed.settings || {}) },
        };
      }
    }
  } catch {
    // Ignore storage issues
  }
  return createInitialState(apps);
}

export function saveLauncherState(state: LauncherState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota errors
  }
}

export function exportLauncherBackup(state: LauncherState): void {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `void-launcher-backup-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}
