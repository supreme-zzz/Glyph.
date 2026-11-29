import { InstalledApp } from '../types';

interface VoidLauncherAndroidBridge {
  getInstalledApps?: () => string;
  launchApp?: (packageName: string) => boolean;
  openAppInfo?: (packageName: string) => boolean;
  uninstallApp?: (packageName: string) => boolean;
  expandNotifications?: () => boolean;
  openDefaultLauncherSettings?: () => boolean;
  openWallpaperPicker?: () => boolean;
  setSystemWallpaper?: (dataUrl: string) => boolean;
  openSystemSettings?: () => boolean;
  getBatteryInfo?: () => string;
  getAppUpdateInfo?: () => string;
  checkAndInstallUpdate?: () => boolean;
  applyPendingUpdate?: () => boolean;
}

export interface LauncherUpdateInfo {
  versionName: string;
  versionCode: number;
  activeSha: string;
  githubRepo: string;
  status: string;
  message: string;
  hasPendingReload: boolean;
  apkUrl: string;
}

const DEMO_APPS: InstalledApp[] = [
  { name: 'Phone', packageName: 'com.android.dialer' },
  { name: 'Messages', packageName: 'com.google.android.apps.messaging' },
  { name: 'Browser', packageName: 'com.android.chrome' },
  { name: 'Camera', packageName: 'com.android.camera' },
  { name: 'Photos', packageName: 'com.google.android.apps.photos' },
  { name: 'Music', packageName: 'com.spotify.music' },
  { name: 'YouTube', packageName: 'com.google.android.youtube' },
  { name: 'Instagram', packageName: 'com.instagram.android' },
  { name: 'WhatsApp', packageName: 'com.whatsapp' },
  { name: 'Telegram', packageName: 'org.telegram.messenger' },
  { name: 'Clock', packageName: 'com.google.android.deskclock' },
  { name: 'Calendar', packageName: 'com.google.android.calendar' },
  { name: 'Notes', packageName: 'com.google.android.keep' },
  { name: 'Maps', packageName: 'com.google.android.apps.maps' },
  { name: 'Files', packageName: 'com.google.android.documentsui' },
  { name: 'Settings', packageName: 'com.android.settings' },
  { name: 'Play Store', packageName: 'com.android.vending' },
  { name: 'Calculator', packageName: 'com.google.android.calculator' },
  { name: 'Mail', packageName: 'com.google.android.gm' },
  { name: 'Glyph', packageName: 'com.glyph.studio' },
];

function getBridge(): VoidLauncherAndroidBridge | undefined {
  if (typeof window === 'undefined') return undefined;
  return (window as unknown as { FluixLauncher?: VoidLauncherAndroidBridge }).FluixLauncher;
}

export function isNativeLauncher(): boolean {
  return Boolean(getBridge()?.getInstalledApps);
}

export function loadInstalledApps(): InstalledApp[] {
  const bridge = getBridge();
  try {
    if (typeof bridge?.getInstalledApps === 'function') {
      const parsed = JSON.parse(bridge.getInstalledApps()) as InstalledApp[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed.filter((a) => a?.name && a?.packageName);
      }
    }
  } catch {
    // Fallback to demo catalog when previewing on web
  }
  return DEMO_APPS;
}

export function launchAppPackage(packageName: string): boolean {
  const bridge = getBridge();
  if (typeof bridge?.launchApp === 'function') {
    return bridge.launchApp(packageName);
  }
  return false;
}

export function openAppInfoScreen(packageName: string): void {
  getBridge()?.openAppInfo?.(packageName);
}

export function uninstallAppPackage(packageName: string): void {
  getBridge()?.uninstallApp?.(packageName);
}

export function expandSystemNotifications(): boolean {
  return Boolean(getBridge()?.expandNotifications?.());
}

export function openDefaultHomeChooser(): boolean {
  return Boolean(getBridge()?.openDefaultLauncherSettings?.());
}

export function openSystemWallpaperChooser(): boolean {
  return Boolean(getBridge()?.openWallpaperPicker?.());
}

export function openAndroidSettings(): boolean {
  return Boolean(getBridge()?.openSystemSettings?.());
}

export function readBatteryInfo(): { level: number; charging: boolean } {
  try {
    const raw = getBridge()?.getBatteryInfo?.();
    if (raw) {
      const parsed = JSON.parse(raw) as { level?: number; charging?: boolean };
      if (typeof parsed.level === 'number') {
        return { level: parsed.level, charging: Boolean(parsed.charging) };
      }
    }
  } catch {
    // Ignore outside native bridge
  }
  return { level: 88, charging: false };
}

export function readUpdateInfo(): LauncherUpdateInfo | null {
  try {
    const raw = getBridge()?.getAppUpdateInfo?.();
    if (!raw) return null;
    const p = JSON.parse(raw) as Partial<LauncherUpdateInfo>;
    return {
      versionName: p.versionName || '1.0.0',
      versionCode: p.versionCode || 1,
      activeSha: p.activeSha || 'local',
      githubRepo: p.githubRepo || '',
      status: p.status || 'idle',
      message: p.message || '',
      hasPendingReload: Boolean(p.hasPendingReload),
      apkUrl: p.apkUrl || '',
    };
  } catch {
    return null;
  }
}

export function checkLauncherUpdate(): void {
  getBridge()?.checkAndInstallUpdate?.();
}

export function reloadLauncherUpdate(): void {
  getBridge()?.applyPendingUpdate?.();
}
