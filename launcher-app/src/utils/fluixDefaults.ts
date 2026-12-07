import { InstalledApp } from '../types';
import { LauncherAccentId, LauncherMotionSpeed, LauncherMotionStyle } from './launcherThemes';

export type HomeItemType = 'app' | 'shortcut' | 'widget' | 'folder';

export interface HomeItem {
  id: string;
  type: HomeItemType;
  packageName: string;
  label: string;
  iconKey: string;
  customTint: string;
  page: number;
  row: number;
  col: number;
  colSpan: number;
  rowSpan: number;
  isDock: boolean;
  iconDataUrl?: string;
  widgetKind?: 'clock' | 'battery' | 'calendar' | 'note';
  noteText?: string;
}

export interface FluixPrefs {
  homeCols: number;
  homeRows: number;
  appSizePercent: number;
  invisibleDock: boolean;
  dockEnabled: boolean;
  shortcutPinningEnabled: boolean;
  privatePackages: string[];
  homeItems: HomeItem[];
  backgroundId: string;
  customPhotoWallpaper?: string;
  accentId: LauncherAccentId;
  motionStyle: LauncherMotionStyle;
  motionSpeed: LauncherMotionSpeed;
  showSearchBar: boolean;
  showDesktopLabels: boolean;
  showDockLabels: boolean;
  showDrawerLabels: boolean;
  drawerLayout: 'grid' | 'list';
  iconShape: 'squircle' | 'circle' | 'square';
  monoIcons: boolean;
  glassIcons: boolean;
  stealthNotificationEnabled: boolean;
}

export const MIN_APP_SIZE_PERCENT = 85;
export const MAX_APP_SIZE_PERCENT = 200;
export const DEFAULT_APP_SIZE_PERCENT = 100;
export const STEALTH_PASSWORD = 'Script';
export const STEALTH_BIOMETRIC_TOKEN = 'Print';

const STORAGE_KEY = 'fluix_launcher_prefs_v2';

function pickInitialDock(apps: InstalledApp[]): HomeItem[] {
  const hints = ['dialer', 'phone', 'messaging', 'message', 'chrome', 'browser', 'camera'];
  const picked: InstalledApp[] = [];
  for (const h of hints) {
    const found = apps.find(
      (a) =>
        !picked.some((p) => p.packageName === a.packageName) &&
        (a.packageName.toLowerCase().includes(h) || a.name.toLowerCase().includes(h))
    );
    if (found) picked.push(found);
    if (picked.length >= 4) break;
  }
  for (const app of apps) {
    if (picked.length >= 4) break;
    if (!picked.some((p) => p.packageName === app.packageName)) picked.push(app);
  }
  return picked.map((app, col) => ({
    id: `dock-${app.packageName}-${col}`,
    type: 'app',
    packageName: app.packageName,
    label: app.name,
    iconKey: 'sparkles',
    customTint: '',
    page: 0,
    row: 0,
    col,
    colSpan: 1,
    rowSpan: 1,
    isDock: true,
  }));
}

export function createDefaultHomeItems(apps: InstalledApp[]): HomeItem[] {
  const dock = pickInitialDock(apps);
  const dockPkgs = new Set(dock.map((d) => d.packageName));
  const remaining = apps.filter((a) => !dockPkgs.has(a.packageName));

  const gridApps: HomeItem[] = remaining.slice(0, 10).map((app, idx) => ({
    id: `home-app-${app.packageName}-${idx}`,
    type: 'app',
    packageName: app.packageName,
    label: app.name,
    iconKey: 'sparkles',
    customTint: '',
    page: 0,
    row: 2 + Math.floor(idx / 5),
    col: idx % 5,
    colSpan: 1,
    rowSpan: 1,
    isDock: false,
  }));

  return [
    {
      id: 'w-clock-1',
      type: 'widget',
      packageName: '',
      label: 'Clock',
      iconKey: 'clock',
      customTint: '',
      page: 0,
      row: 0,
      col: 0,
      colSpan: 5,
      rowSpan: 2,
      isDock: false,
      widgetKind: 'clock',
    },
    ...gridApps,
    ...dock,
  ];
}

export function getDefaultFluixPrefs(apps: InstalledApp[]): FluixPrefs {
  return {
    homeCols: 5,
    homeRows: 6,
    appSizePercent: DEFAULT_APP_SIZE_PERCENT,
    invisibleDock: false,
    dockEnabled: true,
    shortcutPinningEnabled: true,
    privatePackages: [],
    homeItems: createDefaultHomeItems(apps),
    backgroundId: 'pure-void',
    accentId: 'mono',
    motionStyle: 'slide',
    motionSpeed: 'normal',
    showSearchBar: true,
    showDesktopLabels: true,
    showDockLabels: false,
    showDrawerLabels: true,
    drawerLayout: 'grid',
    iconShape: 'squircle',
    monoIcons: false,
    glassIcons: true,
    stealthNotificationEnabled: true,
  };
}

function getNativePrefsBridge() {
  if (typeof window === 'undefined') return undefined;
  return (
    window as unknown as {
      FluixLauncher?: {
        getPrefsJson?: () => string;
        savePrefsJson?: (json: string) => boolean;
      };
    }
  ).FluixLauncher;
}

export function loadFluixPrefs(apps: InstalledApp[]): FluixPrefs {
  const defaults = getDefaultFluixPrefs(apps);
  try {
    const nativeRaw = getNativePrefsBridge()?.getPrefsJson?.();
    const localRaw = localStorage.getItem(STORAGE_KEY);
    const raw = nativeRaw && nativeRaw.length > 2 ? nativeRaw : localRaw;
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<FluixPrefs>;
      const hasItems = Array.isArray(parsed.homeItems) && parsed.homeItems.length > 0;
      return {
        ...defaults,
        ...parsed,
        homeCols: Math.max(4, Math.min(6, Math.round(parsed.homeCols ?? defaults.homeCols))),
        homeRows: Math.max(4, Math.min(8, Math.round(parsed.homeRows ?? defaults.homeRows))),
        appSizePercent: Math.max(
          MIN_APP_SIZE_PERCENT,
          Math.min(MAX_APP_SIZE_PERCENT, Math.round(parsed.appSizePercent ?? defaults.appSizePercent))
        ),
        privatePackages: Array.isArray(parsed.privatePackages) ? parsed.privatePackages : [],
        homeItems: hasItems ? (parsed.homeItems as HomeItem[]) : defaults.homeItems,
      };
    }
  } catch {
    // Fall back to defaults cleanly
  }
  return defaults;
}

export function saveFluixPrefs(prefs: FluixPrefs): void {
  const serialized = JSON.stringify(prefs);
  try {
    localStorage.setItem(STORAGE_KEY, serialized);
  } catch {
    // Ignore quota issues
  }
  try {
    getNativePrefsBridge()?.savePrefsJson?.(serialized);
  } catch {
    // Ignore bridge unavailability
  }
}

export function canPlaceOnGrid(
  items: HomeItem[],
  page: number,
  row: number,
  col: number,
  colSpan: number,
  rowSpan: number,
  homeCols: number,
  homeRows: number,
  ignoreId?: string
): boolean {
  if (row < 0 || col < 0 || col + colSpan > homeCols || row + rowSpan > homeRows) {
    return false;
  }
  return !items.some((ex) => {
    if (ex.isDock || ex.page !== page || ex.id === ignoreId) return false;
    const overlapX = col < ex.col + ex.colSpan && col + colSpan > ex.col;
    const overlapY = row < ex.row + ex.rowSpan && row + rowSpan > ex.row;
    return overlapX && overlapY;
  });
}

export function findNextAvailableSlot(
  items: HomeItem[],
  colSpan: number,
  rowSpan: number,
  homeCols: number,
  homeRows: number,
  preferredPage = 0
): { page: number; row: number; col: number } {
  const sCols = Math.max(1, Math.min(homeCols, colSpan));
  const sRows = Math.max(1, Math.min(homeRows, rowSpan));
  const maxP = Math.max(preferredPage, ...items.filter((i) => !i.isDock).map((i) => i.page), 0);

  for (let p = preferredPage; p <= maxP + 1; p++) {
    for (let r = 0; r <= homeRows - sRows; r++) {
      for (let c = 0; c <= homeCols - sCols; c++) {
        if (canPlaceOnGrid(items, p, r, c, sCols, sRows, homeCols, homeRows)) {
          return { page: p, row: r, col: c };
        }
      }
    }
  }
  return { page: maxP + 1, row: 0, col: 0 };
}
