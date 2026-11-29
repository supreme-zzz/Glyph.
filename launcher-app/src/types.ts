export type LauncherBackgroundId = 'pure-void' | 'monolith' | 'blackhole' | 'obsidian';
export type LauncherMotionStyle = 'slide' | 'bounce' | 'zoom' | 'minimal';
export type LauncherMotionSpeed = 'slow' | 'normal' | 'fast' | 'turbo';
export type IconShape = 'squircle' | 'circle' | 'square';
export type IconFilter = 'original' | 'bw' | 'contrast' | 'invert';
export type WidgetKind = 'clock' | 'battery' | 'note' | 'calendar';

export interface InstalledApp {
  name: string;
  packageName: string;
  iconDataUrl?: string;
}

export interface CustomAppOverride {
  label?: string;
  iconDataUrl?: string;
  filter?: IconFilter;
  shape?: IconShape;
}

export type DesktopItem =
  | {
      id: string;
      kind: 'app';
      packageName: string;
      slot: number;
    }
  | {
      id: string;
      kind: 'folder';
      name: string;
      packageNames: string[];
      slot: number;
    }
  | {
      id: string;
      kind: 'widget';
      widgetKind: WidgetKind;
      slot: number;
      noteText?: string;
    };

export interface DesktopPage {
  id: string;
  items: DesktopItem[];
}

export interface LauncherSettings {
  background: LauncherBackgroundId;
  customPhotoWallpaper?: string;
  motionStyle: LauncherMotionStyle;
  motionSpeed: LauncherMotionSpeed;
  showParticles: boolean;
  showRays: boolean;
  showRipples: boolean;
  gridCols: 4 | 5;
  gridRows: 5 | 6;
  dockCount: 4 | 5 | 6;
  dockGlass: boolean;
  showSearchBar: boolean;
  showDesktopLabels: boolean;
  showDockLabels: boolean;
  showDrawerLabels: boolean;
  drawerColumns: 4 | 5;
  drawerLayout: 'grid' | 'list';
  iconShape: IconShape;
  monoIcons: boolean;
  glassIcons: boolean;
  iconSize: number; // 44..64
  swipeUpAction: 'drawer' | 'search';
  swipeDownAction: 'notifications' | 'search';
  doubleTapAction: 'search' | 'zen' | 'none';
  hiddenPackages: string[];
}

export interface LauncherState {
  pages: DesktopPage[];
  dock: string[];
  overrides: Record<string, CustomAppOverride>;
  settings: LauncherSettings;
}
