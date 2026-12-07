export type ScreenMode =
  | 'main'
  | 'appList'
  | 'galleryPrompt'
  | 'crop'
  | 'others'
  | 'batch'
  | 'widgets'
  | 'widgetEditor'
  | 'launch';

export type OthersTab = 'widgets' | 'saved';

export type ThemeVibe =
  | 'minimal'
  | 'neon'
  | 'editorial'
  | 'nature'
  | 'pastel'
  | 'mono';

export type WallpaperMode = 'preset' | 'mesh' | 'photo';

export interface CustomWallpaperConfig {
  mode: WallpaperMode;
  presetId: string;
  baseHex: string;
  glow1Hex: string;
  glow2Hex: string;
  photoDataUrl: string;
}

export type WidgetType =
  | 'clock'
  | 'photo'
  | 'note'
  | 'battery'
  | 'countdown'
  | 'calendar';

export type WidgetSize = '2x1' | '2x2' | '4x1' | '4x2';

export type WidgetSurface = 'matte' | 'oled' | 'chalk' | 'accent' | 'wallpaper';

export type WidgetFontStyle = 'rounded' | 'serif' | 'mono';

export type WidgetCornerStyle = 'squircle' | 'pill' | 'square';

export interface WidgetConfig {
  id: string;
  type: WidgetType;
  size: WidgetSize;
  surface: WidgetSurface;
  fontStyle: WidgetFontStyle;
  corners: WidgetCornerStyle;
  padding: number;
  rimBorder: boolean;
  useAccentText: boolean;
  clockMode: 'digital' | 'analog';
  use24Hour: boolean;
  showDate: boolean;
  photoSrc: string;
  photoCaption: string;
  noteTitle: string;
  noteBody: string;
  countdownTitle: string;
  countdownDate: string;
  countdownMode: 'until' | 'since';
  calendarShowWeek: boolean;
  createdAt: number;
  exportedDataUrl?: string;
}

export type IconShape = 'squircle' | 'circle' | 'square';

export type IconFilter = 'original' | 'bw' | 'contrast' | 'invert';

export type PlateColor = string;

export type ThemeAccentId =
  | 'mono'
  | 'cobalt'
  | 'emerald'
  | 'violet'
  | 'amber'
  | 'rose';

export type AnimationStyleId = 'slide' | 'bounce' | 'zoom' | 'orbit' | 'minimal';

export type AnimationSpeedId = 'slow' | 'normal' | 'fast' | 'turbo';

export interface ThemeAccent {
  id: ThemeAccentId | 'custom';
  label: string;
  hex: string;
  onAccentHex: string;
  blobPrimary: string;
  blobSecondary: string;
  glowShadow: string;
}

export interface GlyphTheme {
  id: string;
  name: string;
  description: string;
  vibe: ThemeVibe;
  wallpaper: CustomWallpaperConfig;
  accentId: ThemeAccentId | 'custom';
  accentHex: string;
  animationStyle: AnimationStyleId;
  animationSpeed: AnimationSpeedId;
  iconStyle: IconStyleConfig;
  widgetSurface: WidgetSurface;
  widgetFont: WidgetFontStyle;
  widgetCorners: WidgetCornerStyle;
  widgetType: 'clock' | 'note' | 'battery' | 'countdown' | 'calendar';
  widgetQuote: string;
  createdAt: number;
  updatedAt: number;
  isBuiltIn?: boolean;
  publishedDocId?: string;
  authorId?: string;
  authorName?: string;
  likesCount?: number;
  installsCount?: number;
}

export type AppIconName =
  | 'camera'
  | 'message'
  | 'phone'
  | 'compass'
  | 'music'
  | 'file-text'
  | 'clock'
  | 'image'
  | 'folder'
  | 'calendar'
  | 'calculator'
  | 'map-pin'
  | 'mail'
  | 'settings'
  | 'cloud'
  | 'play'
  | 'mic'
  | 'wallet'
  | 'globe'
  | 'book'
  | 'heart'
  | 'shopping-bag'
  | 'terminal'
  | 'radio'
  | 'flashlight'
  | 'scan'
  | 'download'
  | 'newspaper'
  | 'check-square'
  | 'users'
  | 'headphones'
  | 'tv'
  | 'gamepad'
  | 'shield'
  | 'bell'
  | 'video'
  | 'send'
  | 'share'
  | 'sparkles'
  | 'car'
  | 'credit-card'
  | 'bookmark'
  | 'hash'
  | 'at-sign'
  | 'film'
  | 'disc'
  | 'smartphone';

export interface InstalledApp {
  id: string;
  name: string;
  packageName: string;
  iconName: AppIconName;
  iconDataUrl?: string;
  isCustom?: boolean;
}

export interface PickedImage {
  src: string;
  width: number;
  height: number;
}

export interface IconStyleConfig {
  shape: IconShape;
  filter: IconFilter;
  padding: number;
  plateColor: PlateColor;
  rimBorder: boolean;
}

export interface StylePreset {
  id: string;
  name: string;
  style: IconStyleConfig;
  isBuiltIn?: boolean;
}

export interface SavedShortcut {
  id: string;
  app: InstalledApp;
  name: string;
  croppedImageSrc: string;
  exportedDataUrl: string;
  style: IconStyleConfig;
  createdAt: number;
}

export type LauncherPinMode =
  | 'icon_picker'
  | 'icon_widget'
  | 'pinned_shortcut'
  | 'manual_widget';

export interface LauncherScanResult {
  packageName: string;
  label: string;
  iconDataUrl: string;
  supportsPinShortcut: boolean;
  shortcutRateLimited: boolean;
  supportsPinWidget: boolean;
  supportsIconPicker: boolean;
  iconWidgetCount: number;
  customWidgetCount: number;
  cellMinWidthDp: number;
  cellMinHeightDp: number;
  cellMaxWidthDp: number;
  cellMaxHeightDp: number;
  recommendedMode: LauncherPinMode;
}

export interface LauncherCalibrationConfig {
  iconScale: number;
  innerPaddingDp: number;
  verticalOffsetDp: number;
  cornerRadiusDp: number;
  showLabel: boolean;
  labelSizeSp: number;
}

export interface AppScanProgress {
  running: boolean;
  done: boolean;
  scanned: number;
  total: number;
  currentName: string;
  currentPkg: string;
  hasCache?: boolean;
}

export type PinOutcomeStatus =
  | 'pinned'
  | 'rejected'
  | 'unconfirmed'
  | 'saved_only';

export interface PinDispatchResult {
  dispatched: boolean;
  supported: boolean;
  rateLimited?: boolean;
  beforeCount?: number;
  reason?: string;
}

