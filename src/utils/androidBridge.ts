import {
  AppScanProgress,
  IconShape,
  InstalledApp,
  LauncherCalibrationConfig,
  LauncherScanResult,
  PinDispatchResult,
  PinOutcomeStatus,
  WidgetSize,
  WidgetType,
} from '../types';

interface AndroidBridgeInterface {
  getInstalledApps?: () => string;
  startInstalledAppsScan?: (forceRefresh?: boolean) => boolean | void;
  getInstalledAppsScanState?: () => string;
  scanActiveLauncher?: () => string;
  getLauncherWidgetConfig?: () => string;
  setLauncherWidgetConfig?: (configJson: string) => boolean | void;
  getBoundWidgetCount?: (kind: string) => number;
  returnPickedIcon?: (iconBase64: string) => boolean | void;
  pinShortcut?: (payloadJson: string) => boolean | void;
  pinShortcutWithStatus?: (payloadJson: string) => string;
  pinIconAsWidget?: (payloadJson: string) => boolean | void;
  pinIconAsWidgetWithStatus?: (payloadJson: string) => string;
  pinWidget?: (payloadJson: string) => boolean | void;
  pinWidgetWithStatus?: (payloadJson: string) => string;
  getBatteryInfo?: () => string;
  openAppSettings?: () => void;
  getAppUpdateInfo?: () => string;
  checkAndInstallUpdate?: () => boolean | void;
  applyPendingUpdate?: () => boolean | void;
  openExternalUrl?: (url: string) => boolean | void;
  setIconWidgetScale?: (scalePercent: number) => boolean | void;
  getIconWidgetScale?: () => number;
}

export interface NativeAppUpdateInfo {
  versionName: string;
  versionCode: number;
  activeSha: string;
  githubRepo: string;
  status: string;
  message: string;
  hasPendingReload: boolean;
  apkUrl: string;
}

interface NativeAppPayload {
  name?: string;
  packageName?: string;
  iconDataUrl?: string;
  iconBase64?: string;
}

const DEFAULT_CALIBRATION: LauncherCalibrationConfig = {
  iconScale: 90,
  innerPaddingDp: 4,
  verticalOffsetDp: 2,
  cornerRadiusDp: 0,
  showLabel: true,
  labelSizeSp: 11,
};

const WEB_CALIBRATION_KEY = 'glyph_launcher_calibration_v1';

function getAndroidBridge(): AndroidBridgeInterface | undefined {
  if (typeof window === 'undefined') return undefined;
  return (window as unknown as { Android?: AndroidBridgeInterface }).Android;
}

export function isNativeBridgeAvailable(): boolean {
  const bridge = getAndroidBridge();
  return Boolean(
    bridge?.getInstalledApps ||
      bridge?.pinShortcut ||
      bridge?.pinWidget ||
      bridge?.getAppUpdateInfo
  );
}

export function isIconPickerMode(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return new URLSearchParams(window.location.search).get('mode') === 'iconPicker';
  } catch {
    return false;
  }
}

export function completeIconPickerSelection(iconBase64: string): boolean {
  try {
    const bridge = getAndroidBridge();
    if (typeof bridge?.returnPickedIcon === 'function') {
      return bridge.returnPickedIcon(iconBase64) !== false;
    }
  } catch {
    // Ignore outside native wrapper
  }
  return false;
}

function normalizeIconDataUrl(item: NativeAppPayload): string | undefined {
  const raw = (item.iconDataUrl || item.iconBase64 || '').trim();
  if (!raw) return undefined;
  if (raw.startsWith('data:image/')) return raw;
  return `data:image/png;base64,${raw}`;
}

export function readNativeAndroidApps(): InstalledApp[] {
  try {
    const bridge = getAndroidBridge();
    if (typeof bridge?.getInstalledApps === 'function') {
      const raw = bridge.getInstalledApps();
      const parsed = JSON.parse(raw) as NativeAppPayload[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed
          .filter((item) => item && typeof item.name === 'string' && item.name.trim())
          .map((item, idx) => ({
            id: `native-${item.packageName || idx}`,
            name: item.name!.trim(),
            packageName: item.packageName || 'com.android.app',
            iconName: 'smartphone',
            iconDataUrl: normalizeIconDataUrl(item),
          }));
      }
    }
  } catch {
    // Fallback cleanly to built-in catalog when running in browser
  }
  return [];
}

export function hasAsyncNativeAppScanner(): boolean {
  const bridge = getAndroidBridge();
  return typeof bridge?.startInstalledAppsScan === 'function';
}

export function startNativeAppsScan(forceRefresh = false): boolean {
  try {
    const bridge = getAndroidBridge();
    if (typeof bridge?.startInstalledAppsScan === 'function') {
      return bridge.startInstalledAppsScan(forceRefresh) !== false;
    }
  } catch {
    // Ignore outside native wrapper
  }
  return false;
}

export function readNativeAppsScanState(): AppScanProgress | null {
  try {
    const bridge = getAndroidBridge();
    if (typeof bridge?.getInstalledAppsScanState === 'function') {
      const parsed = JSON.parse(bridge.getInstalledAppsScanState()) as Partial<AppScanProgress>;
      return {
        running: Boolean(parsed.running),
        done: Boolean(parsed.done),
        scanned: typeof parsed.scanned === 'number' ? parsed.scanned : 0,
        total: typeof parsed.total === 'number' ? parsed.total : 0,
        currentName: parsed.currentName || '',
        currentPkg: parsed.currentPkg || '',
        hasCache: Boolean(parsed.hasCache),
      };
    }
  } catch {
    // Ignore outside native wrapper
  }
  return null;
}

export function scanActiveLauncher(): LauncherScanResult | null {
  try {
    const bridge = getAndroidBridge();
    if (typeof bridge?.scanActiveLauncher === 'function') {
      const raw = bridge.scanActiveLauncher();
      const parsed = JSON.parse(raw) as Partial<LauncherScanResult>;
      return {
        packageName: parsed.packageName || '',
        label: parsed.label || 'Default Launcher',
        iconDataUrl: parsed.iconDataUrl || '',
        supportsPinShortcut: Boolean(parsed.supportsPinShortcut),
        shortcutRateLimited: Boolean(parsed.shortcutRateLimited),
        supportsPinWidget: Boolean(parsed.supportsPinWidget),
        supportsIconPicker: Boolean(parsed.supportsIconPicker),
        iconWidgetCount: typeof parsed.iconWidgetCount === 'number' ? parsed.iconWidgetCount : 0,
        customWidgetCount: typeof parsed.customWidgetCount === 'number' ? parsed.customWidgetCount : 0,
        cellMinWidthDp: typeof parsed.cellMinWidthDp === 'number' ? parsed.cellMinWidthDp : 0,
        cellMinHeightDp: typeof parsed.cellMinHeightDp === 'number' ? parsed.cellMinHeightDp : 0,
        cellMaxWidthDp: typeof parsed.cellMaxWidthDp === 'number' ? parsed.cellMaxWidthDp : 0,
        cellMaxHeightDp: typeof parsed.cellMaxHeightDp === 'number' ? parsed.cellMaxHeightDp : 0,
        recommendedMode: parsed.recommendedMode || 'icon_widget',
      };
    }
  } catch {
    // Ignore outside native wrapper
  }
  return null;
}

export function getLauncherCalibration(): LauncherCalibrationConfig {
  try {
    const bridge = getAndroidBridge();
    if (typeof bridge?.getLauncherWidgetConfig === 'function') {
      const parsed = JSON.parse(bridge.getLauncherWidgetConfig()) as Partial<LauncherCalibrationConfig>;
      return {
        iconScale: typeof parsed.iconScale === 'number' ? parsed.iconScale : 100,
        innerPaddingDp: typeof parsed.innerPaddingDp === 'number' ? parsed.innerPaddingDp : 0,
        verticalOffsetDp: typeof parsed.verticalOffsetDp === 'number' ? parsed.verticalOffsetDp : 0,
        cornerRadiusDp: typeof parsed.cornerRadiusDp === 'number' ? parsed.cornerRadiusDp : 0,
        showLabel: typeof parsed.showLabel === 'boolean' ? parsed.showLabel : true,
        labelSizeSp: typeof parsed.labelSizeSp === 'number' ? parsed.labelSizeSp : 11,
      };
    }
  } catch {
    // Fallback to web storage
  }
  try {
    const raw = localStorage.getItem(WEB_CALIBRATION_KEY);
    if (raw) {
      return { ...DEFAULT_CALIBRATION, ...(JSON.parse(raw) as Partial<LauncherCalibrationConfig>) };
    }
  } catch {
    // Ignore storage errors
  }
  return DEFAULT_CALIBRATION;
}

export function setLauncherCalibration(next: LauncherCalibrationConfig): boolean {
  try {
    localStorage.setItem(WEB_CALIBRATION_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors
  }
  try {
    const bridge = getAndroidBridge();
    if (typeof bridge?.setLauncherWidgetConfig === 'function') {
      return bridge.setLauncherWidgetConfig(JSON.stringify(next)) !== false;
    }
    if (typeof bridge?.setIconWidgetScale === 'function') {
      bridge.setIconWidgetScale(Math.max(50, Math.min(115, Math.round(next.iconScale))));
      return true;
    }
  } catch {
    // Ignore outside native wrapper
  }
  return false;
}

export function getNativeBoundWidgetCount(kind: 'icon' | 'widget'): number | null {
  try {
    const bridge = getAndroidBridge();
    if (typeof bridge?.getBoundWidgetCount === 'function') {
      const n = Number(bridge.getBoundWidgetCount(kind));
      return Number.isFinite(n) ? n : null;
    }
  } catch {
    // Ignore outside native wrapper
  }
  return null;
}

export function readNativeBatteryInfo(): { level: number; charging: boolean } | null {
  try {
    const bridge = getAndroidBridge();
    if (typeof bridge?.getBatteryInfo === 'function') {
      const parsed = JSON.parse(bridge.getBatteryInfo()) as {
        level?: number;
        charging?: boolean;
      };
      if (typeof parsed.level === 'number') {
        return {
          level: Math.max(0, Math.min(100, Math.round(parsed.level))),
          charging: Boolean(parsed.charging),
        };
      }
    }
  } catch {
    // Ignore when outside native bridge
  }
  return null;
}

export function pinNativeShortcutDetailed(payload: {
  packageName: string;
  label: string;
  iconBase64: string;
  shape: IconShape;
}): PinDispatchResult {
  try {
    const bridge = getAndroidBridge();
    if (typeof bridge?.pinShortcutWithStatus === 'function') {
      const parsed = JSON.parse(
        bridge.pinShortcutWithStatus(JSON.stringify(payload))
      ) as Partial<PinDispatchResult>;
      return {
        dispatched: Boolean(parsed.dispatched),
        supported: Boolean(parsed.supported),
        rateLimited: Boolean(parsed.rateLimited),
        reason: parsed.reason || '',
      };
    }
    if (typeof bridge?.pinShortcut === 'function') {
      const result = bridge.pinShortcut(JSON.stringify(payload)) !== false;
      return { dispatched: result, supported: result };
    }
  } catch {
    // Running outside native Android WebView wrapper
  }
  return { dispatched: false, supported: false };
}

export function pinNativeShortcut(payload: {
  packageName: string;
  label: string;
  iconBase64: string;
  shape: IconShape;
}): boolean {
  return pinNativeShortcutDetailed(payload).dispatched;
}

export interface NativeWidgetPinPayload {
  widgetId: string;
  type: WidgetType;
  size: WidgetSize;
  imageBase64: string;
  surface?: string;
  fontStyle?: string;
  corners?: string;
  padding?: number;
  rimBorder?: boolean;
  useAccentText?: boolean;
  clockMode?: 'digital' | 'analog';
  use24Hour?: boolean;
  showDate?: boolean;
  noteTitle?: string;
  noteBody?: string;
  countdownTitle?: string;
  countdownDate?: string;
  countdownMode?: 'until' | 'since';
  calendarShowWeek?: boolean;
  accentHex?: string;
  onAccentHex?: string;
  wallpaperBgHex?: string;
  wallpaperGlowHex?: string;
}

export function pinNativeWidgetDetailed(payload: NativeWidgetPinPayload): PinDispatchResult {
  try {
    const bridge = getAndroidBridge();
    if (typeof bridge?.pinWidgetWithStatus === 'function') {
      const parsed = JSON.parse(
        bridge.pinWidgetWithStatus(JSON.stringify(payload))
      ) as Partial<PinDispatchResult>;
      return {
        dispatched: Boolean(parsed.dispatched),
        supported: Boolean(parsed.supported),
        beforeCount: typeof parsed.beforeCount === 'number' ? parsed.beforeCount : undefined,
        reason: parsed.reason || '',
      };
    }
    if (typeof bridge?.pinWidget === 'function') {
      const result = bridge.pinWidget(JSON.stringify(payload)) !== false;
      return { dispatched: result, supported: result };
    }
  } catch {
    // Running outside native Android WebView wrapper
  }
  return { dispatched: false, supported: false };
}

export function pinNativeWidget(payload: NativeWidgetPinPayload): boolean {
  return pinNativeWidgetDetailed(payload).dispatched;
}

export function pinNativeIconWidgetDetailed(payload: {
  packageName: string;
  label: string;
  iconBase64: string;
}): PinDispatchResult {
  try {
    const bridge = getAndroidBridge();
    if (typeof bridge?.pinIconAsWidgetWithStatus === 'function') {
      const parsed = JSON.parse(
        bridge.pinIconAsWidgetWithStatus(JSON.stringify(payload))
      ) as Partial<PinDispatchResult>;
      return {
        dispatched: Boolean(parsed.dispatched),
        supported: Boolean(parsed.supported),
        beforeCount: typeof parsed.beforeCount === 'number' ? parsed.beforeCount : undefined,
        reason: parsed.reason || '',
      };
    }
    if (typeof bridge?.pinIconAsWidget === 'function') {
      const result = bridge.pinIconAsWidget(JSON.stringify(payload)) !== false;
      return { dispatched: result, supported: result };
    }
  } catch {
    // Ignore outside native wrapper
  }
  return { dispatched: false, supported: false };
}

export function pinNativeIconWidget(payload: {
  packageName: string;
  label: string;
  iconBase64: string;
}): boolean {
  return pinNativeIconWidgetDetailed(payload).dispatched;
}

export function hasDetailedNativePinApi(): boolean {
  const bridge = getAndroidBridge();
  return typeof bridge?.pinWidgetWithStatus === 'function';
}

export async function waitForLauncherPinOutcome(params: {
  kind: 'shortcut' | 'icon_widget' | 'widget';
  dispatch: PinDispatchResult;
}): Promise<{ status: PinOutcomeStatus; reason?: string }> {
  if (!isNativeBridgeAvailable()) {
    return { status: 'saved_only' };
  }

  const { kind, dispatch } = params;
  if (!dispatch.dispatched) {
    return {
      status: 'rejected',
      reason:
        dispatch.reason ||
        'Your active launcher declined or does not support this pin request.',
    };
  }

  const hasDetailedApi = hasDetailedNativePinApi();

  return new Promise<{ status: PinOutcomeStatus; reason?: string }>((resolve) => {
    let settled = false;
    let focusGraceTimer: number | null = null;
    let maxTimer: number | null = null;

    const cleanup = () => {
      if (focusGraceTimer !== null) window.clearTimeout(focusGraceTimer);
      if (maxTimer !== null) window.clearTimeout(maxTimer);
      window.removeEventListener('glyph-pin-confirmed', onConfirmed);
      window.removeEventListener('glyph-host-focus', onFocusReturned);
      window.removeEventListener('focus', onFocusReturned);
    };

    const finish = (result: { status: PinOutcomeStatus; reason?: string }) => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve(result);
    };

    const checkWidgetCount = (): boolean => {
      if (kind === 'shortcut') return false;
      const before = dispatch.beforeCount;
      if (typeof before !== 'number') return false;
      const after = getNativeBoundWidgetCount(kind === 'icon_widget' ? 'icon' : 'widget');
      return typeof after === 'number' && after > before;
    };

    const onConfirmed = () => {
      finish({ status: 'pinned' });
    };

    const resolveFallback = () => {
      if (checkWidgetCount()) {
        finish({ status: 'pinned' });
        return;
      }
      if (!hasDetailedApi) {
        finish({
          status: 'unconfirmed',
          reason:
            'Pin request sent. Update to the latest Glyph APK in Settings for live launcher pin verification.',
        });
        return;
      }
      if (kind === 'shortcut') {
        finish({
          status: 'unconfirmed',
          reason:
            'Sent to launcher. Many third-party launchers pin shortcuts without sending a confirmation signal—check your home screen.',
        });
      } else {
        finish({
          status: 'rejected',
          reason:
            'Launcher dismissed or blocked adding the widget. Long-press your home screen -> Widgets to add Glyph manually.',
        });
      }
    };

    const onFocusReturned = () => {
      if (checkWidgetCount()) {
        finish({ status: 'pinned' });
        return;
      }
      if (focusGraceTimer !== null) window.clearTimeout(focusGraceTimer);
      focusGraceTimer = window.setTimeout(resolveFallback, 650);
    };

    window.addEventListener('glyph-pin-confirmed', onConfirmed);
    window.addEventListener('glyph-host-focus', onFocusReturned);
    window.addEventListener('focus', onFocusReturned);

    // Don't stall 8.5s for shortcuts/legacy APKs if the launcher overlay doesn't steal focus
    const timeoutMs = kind === 'shortcut' || !hasDetailedApi ? 2600 : 7500;
    maxTimer = window.setTimeout(resolveFallback, timeoutMs);
  });
}

export function hasNativeIconWidgetScale(): boolean {
  try {
    const bridge = getAndroidBridge();
    return typeof bridge?.setIconWidgetScale === 'function';
  } catch {
    return false;
  }
}

export function getNativeIconWidgetScale(): number | null {
  try {
    const bridge = getAndroidBridge();
    if (typeof bridge?.getIconWidgetScale === 'function') {
      const value = Number(bridge.getIconWidgetScale());
      if (Number.isFinite(value)) {
        return Math.max(50, Math.min(130, Math.round(value)));
      }
    }
  } catch {
    // Ignore outside native wrapper
  }
  return null;
}

export function setNativeIconWidgetScale(scalePercent: number): boolean {
  try {
    const bridge = getAndroidBridge();
    if (typeof bridge?.setIconWidgetScale === 'function') {
      bridge.setIconWidgetScale(Math.max(50, Math.min(130, Math.round(scalePercent))));
      return true;
    }
  } catch {
    // Ignore outside native wrapper
  }
  return false;
}

export function openNativeAppSettings(): boolean {
  try {
    const bridge = getAndroidBridge();
    if (typeof bridge?.openAppSettings === 'function') {
      bridge.openAppSettings();
      return true;
    }
  } catch {
    // Ignore outside native wrapper
  }
  return false;
}

export function readNativeAppUpdateInfo(): NativeAppUpdateInfo | null {
  try {
    const bridge = getAndroidBridge();
    if (typeof bridge?.getAppUpdateInfo === 'function') {
      const parsed = JSON.parse(bridge.getAppUpdateInfo()) as Partial<NativeAppUpdateInfo>;
      return {
        versionName: parsed.versionName || '1.0.0',
        versionCode: parsed.versionCode || 1,
        activeSha: parsed.activeSha || 'local',
        githubRepo: parsed.githubRepo || '',
        status: parsed.status || 'idle',
        message: parsed.message || '',
        hasPendingReload: Boolean(parsed.hasPendingReload),
        apkUrl: parsed.apkUrl || '',
      };
    }
  } catch {
    // Ignore outside native wrapper
  }
  return null;
}

export function triggerNativeUpdateCheck(): boolean {
  try {
    const bridge = getAndroidBridge();
    if (typeof bridge?.checkAndInstallUpdate === 'function') {
      bridge.checkAndInstallUpdate();
      return true;
    }
  } catch {
    // Ignore outside native wrapper
  }
  return false;
}

export function applyNativePendingUpdate(): boolean {
  try {
    const bridge = getAndroidBridge();
    if (typeof bridge?.applyPendingUpdate === 'function') {
      bridge.applyPendingUpdate();
      return true;
    }
  } catch {
    // Ignore outside native wrapper
  }
  return false;
}

export function openNativeExternalUrl(url: string): boolean {
  try {
    const bridge = getAndroidBridge();
    if (typeof bridge?.openExternalUrl === 'function') {
      bridge.openExternalUrl(url);
      return true;
    }
  } catch {
    // Ignore outside native wrapper
  }
  if (typeof window !== 'undefined' && url) {
    window.open(url, '_blank', 'noopener,noreferrer');
    return true;
  }
  return false;
}

export const KOTLIN_BRIDGE_SNIPPET = `// See android/app/src/main/java/com/glyph/studio/GlyphBridge.kt`;
