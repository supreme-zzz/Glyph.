import { IconShape, InstalledApp, WidgetSize, WidgetType } from '../types';

interface AndroidBridgeInterface {
  getInstalledApps?: () => string;
  pinShortcut?: (payloadJson: string) => boolean | void;
  pinIconAsWidget?: (payloadJson: string) => boolean | void;
  pinWidget?: (payloadJson: string) => boolean | void;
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

export function pinNativeShortcut(payload: {
  packageName: string;
  label: string;
  iconBase64: string;
  shape: IconShape;
}): boolean {
  try {
    const bridge = getAndroidBridge();
    if (typeof bridge?.pinShortcut === 'function') {
      const result = bridge.pinShortcut(JSON.stringify(payload));
      return result !== false;
    }
  } catch {
    // Running outside native Android WebView wrapper
  }
  return false;
}

export function pinNativeWidget(payload: {
  widgetId: string;
  type: WidgetType;
  size: WidgetSize;
  imageBase64: string;
}): boolean {
  try {
    const bridge = getAndroidBridge();
    if (typeof bridge?.pinWidget === 'function') {
      const result = bridge.pinWidget(JSON.stringify(payload));
      return result !== false;
    }
  } catch {
    // Running outside native Android WebView wrapper
  }
  return false;
}

export function pinNativeIconWidget(payload: {
  packageName: string;
  label: string;
  iconBase64: string;
}): boolean {
  try {
    const bridge = getAndroidBridge();
    if (typeof bridge?.pinIconAsWidget === 'function') {
      const result = bridge.pinIconAsWidget(JSON.stringify(payload));
      return result !== false;
    }
  } catch {
    // Ignore outside native wrapper
  }
  return false;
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
        return Math.max(50, Math.min(115, Math.round(value)));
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
      bridge.setIconWidgetScale(Math.max(50, Math.min(115, Math.round(scalePercent))));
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

export const KOTLIN_BRIDGE_SNIPPET = `class GlyphBridge(private val context: Context) {
  private fun drawableToBase64(drawable: Drawable): String {
    val size = 96
    val bitmap = Bitmap.createBitmap(size, size, Bitmap.Config.ARGB_8888)
    val canvas = Canvas(bitmap)
    drawable.setBounds(0, 0, size, size)
    drawable.draw(canvas)
    val out = ByteArrayOutputStream()
    bitmap.compress(Bitmap.CompressFormat.PNG, 90, out)
    return "data:image/png;base64," + Base64.encodeToString(out.toByteArray(), Base64.NO_WRAP)
  }

  @JavascriptInterface
  fun getInstalledApps(): String {
    val pm = context.packageManager
    val intent = Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER)
    val apps = pm.queryIntentActivities(intent, 0).map {
      mapOf(
        "name" to it.loadLabel(pm).toString(),
        "packageName" to it.activityInfo.packageName,
        "iconDataUrl" to drawableToBase64(it.loadIcon(pm))
      )
    }
    return JSONArray(apps).toString()
  }

  @JavascriptInterface
  fun getBatteryInfo(): String {
    val bm = context.getSystemService(Context.BATTERY_SERVICE) as BatteryManager
    val level = bm.getIntProperty(BatteryManager.BATTERY_PROPERTY_CAPACITY)
    val charging = bm.isCharging
    return JSONObject(mapOf("level" to level, "charging" to charging)).toString()
  }

  @JavascriptInterface
  fun pinShortcut(payloadJson: String): Boolean {
    val json = JSONObject(payloadJson)
    val pkg = json.getString("packageName")
    val label = json.getString("label")
    val b64 = json.getString("iconBase64").substringAfter("base64,")
    val bytes = Base64.decode(b64, Base64.DEFAULT)
    val bitmap = BitmapFactory.decodeByteArray(bytes, 0, bytes.size)
    val launch = context.packageManager.getLaunchIntentForPackage(pkg) ?: return false
    val shortcut = ShortcutInfoCompat.Builder(context, "$pkg-$label")
      .setShortLabel(label)
      .setIcon(IconCompat.createWithBitmap(bitmap))
      .setIntent(launch)
      .build()
    return ShortcutManagerCompat.requestPinShortcut(context, shortcut, null)
  }

  @JavascriptInterface
  fun pinWidget(payloadJson: String): Boolean {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return false
    val mgr = AppWidgetManager.getInstance(context)
    if (!mgr.isRequestPinAppWidgetSupported) return false
    val json = JSONObject(payloadJson)
    // Save widget config & bitmap to SharedPreferences for GlyphWidgetProvider
    context.getSharedPreferences("glyph_widgets", Context.MODE_PRIVATE)
      .edit().putString("latest_widget", payloadJson).apply()
    val provider = ComponentName(context, GlyphWidgetProvider::class.java)
    return mgr.requestPinAppWidget(provider, null, null)
  }
}`;
