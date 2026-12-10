package com.glyph.studio

import android.app.Activity
import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.content.pm.ShortcutManager
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Canvas
import android.graphics.drawable.Drawable
import android.net.Uri
import android.os.BatteryManager
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.provider.Settings
import android.util.Base64
import android.webkit.JavascriptInterface
import android.webkit.WebView
import android.widget.Toast
import androidx.core.content.FileProvider
import androidx.core.content.pm.ShortcutInfoCompat
import androidx.core.content.pm.ShortcutManagerCompat
import androidx.core.graphics.drawable.IconCompat
import org.json.JSONArray
import org.json.JSONObject
import java.util.concurrent.CountDownLatch
import java.util.concurrent.TimeUnit
import java.util.concurrent.atomic.AtomicReference
import java.io.BufferedInputStream
import java.io.ByteArrayOutputStream
import java.io.File
import java.io.FileOutputStream
import java.net.HttpURLConnection
import java.net.URL
import java.util.zip.ZipInputStream

class GlyphBridge(
    private val context: Context,
    private val webViewProvider: () -> WebView? = { null }
) {

    init {
        activeWebViewProvider = webViewProvider
    }

    private val mainHandler = Handler(Looper.getMainLooper())
    private val updatePrefs by lazy {
        context.getSharedPreferences("glyph_ota_prefs", Context.MODE_PRIVATE)
    }

    companion object {
        @Volatile
        private var activeWebViewProvider: (() -> WebView?)? = null
        private val companionHandler = Handler(Looper.getMainLooper())

        fun notifyPinConfirmed(label: String) {
            companionHandler.post {
                val escaped = JSONObject.quote(label)
                activeWebViewProvider?.invoke()?.evaluateJavascript(
                    "window.dispatchEvent(new CustomEvent('glyph-pin-confirmed',{detail:{label:$escaped}}));",
                    null
                )
            }
        }

        fun notifyHostFocused() {
            companionHandler.post {
                activeWebViewProvider?.invoke()?.evaluateJavascript(
                    "window.dispatchEvent(new CustomEvent('glyph-host-focus'));",
                    null
                )
            }
        }

        fun notifyUpdateStateChanged() {
            companionHandler.post {
                activeWebViewProvider?.invoke()?.evaluateJavascript(
                    "window.dispatchEvent(new CustomEvent('glyph-update-status'));",
                    null
                )
            }
        }
    }

    @Volatile
    private var updateStatus: String = "idle"

    @Volatile
    private var updateMessage: String = ""

    @Volatile
    private var hasPendingReload: Boolean = false

    @Volatile
    private var apkUpdateUrl: String = ""

    @Volatile
    private var apkUpdateVersionName: String = ""

    @Volatile
    private var isUpdateTaskRunning: Boolean = false

    @Volatile
    private var scanRunning: Boolean = false

    @Volatile
    private var scanDone: Boolean = false

    @Volatile
    private var scanTotal: Int = 0

    @Volatile
    private var scanCompleted: Int = 0

    @Volatile
    private var scanCurrentName: String = ""

    @Volatile
    private var scanCurrentPkg: String = ""

    @Volatile
    private var cachedAppsJson: String = ""

    private fun <T> runOnMainSync(timeoutMs: Long = 2000L, block: () -> T): T? {
        if (Looper.myLooper() == Looper.getMainLooper()) {
            return try {
                block()
            } catch (_: Exception) {
                null
            }
        }
        val ref = AtomicReference<T?>(null)
        val latch = CountDownLatch(1)
        mainHandler.post {
            try {
                ref.set(block())
            } catch (_: Exception) {
                ref.set(null)
            } finally {
                latch.countDown()
            }
        }
        latch.await(timeoutMs, TimeUnit.MILLISECONDS)
        return ref.get()
    }

    private fun drawableToBase64(drawable: Drawable, size: Int = 96): String {
        val bitmap = Bitmap.createBitmap(size, size, Bitmap.Config.ARGB_8888)
        val canvas = Canvas(bitmap)
        drawable.setBounds(0, 0, size, size)
        drawable.draw(canvas)
        val out = ByteArrayOutputStream()
        bitmap.compress(Bitmap.CompressFormat.PNG, 92, out)
        bitmap.recycle()
        return "data:image/png;base64," + Base64.encodeToString(out.toByteArray(), Base64.NO_WRAP)
    }

    private fun scaleBitmap(source: Bitmap, maxEdge: Int): Bitmap {
        val w = source.width
        val h = source.height
        if (w <= maxEdge && h <= maxEdge) return source
        val scale = minOf(maxEdge.toFloat() / w, maxEdge.toFloat() / h)
        val targetW = maxOf(1, (w * scale).toInt())
        val targetH = maxOf(1, (h * scale).toInt())
        val scaled = Bitmap.createScaledBitmap(source, targetW, targetH, true)
        if (scaled !== source) {
            source.recycle()
        }
        return scaled
    }

    private fun activeBundleSha(): String {
        val otaSha = updatePrefs.getString("ota_sha", "") ?: ""
        val otaIndex = File(context.filesDir, "web_ota/index.html")
        return if (otaSha.isNotBlank() && otaIndex.isFile) otaSha else BuildConfig.BUILD_SHA
    }

    private fun openHttpWithRedirects(
        urlStr: String,
        connectTimeoutMs: Int = 12000,
        readTimeoutMs: Int = 20000
    ): HttpURLConnection {
        var currentUrl = urlStr
        var redirects = 0
        while (redirects < 8) {
            val url = URL(currentUrl)
            val conn = (url.openConnection() as HttpURLConnection).apply {
                connectTimeout = connectTimeoutMs
                readTimeout = readTimeoutMs
                instanceFollowRedirects = false
                useCaches = false
                setRequestProperty("User-Agent", "GlyphStudio-Android/${BuildConfig.VERSION_NAME}")
                setRequestProperty("Cache-Control", "no-cache")
            }
            val code = conn.responseCode
            if (code in listOf(301, 302, 303, 307, 308)) {
                val location = conn.getHeaderField("Location")
                conn.disconnect()
                if (location.isNullOrBlank()) {
                    throw IllegalStateException("Redirect missing location header")
                }
                currentUrl = URL(url, location).toString()
                redirects++
                continue
            }
            return conn
        }
        throw IllegalStateException("Too many HTTP redirects")
    }

    private fun publishUpdateState(status: String, message: String) {
        updateStatus = status
        updateMessage = message
        notifyUpdateStateChanged()
    }

    fun checkForOtaUpdateAsync(silent: Boolean) {
        val repo = BuildConfig.GITHUB_REPO.trim()
        if (repo.isBlank()) {
            if (!silent) {
                publishUpdateState("unavailable", "Built locally (no GitHub repo configured)")
            }
            return
        }
        if (isUpdateTaskRunning) return

        isUpdateTaskRunning = true
        publishUpdateState("checking", "Checking $repo for updates...")

        Thread {
            try {
                val ts = System.currentTimeMillis()
                val versionUrl = "https://github.com/$repo/releases/download/latest/version.json?t=$ts"
                val conn = openHttpWithRedirects(versionUrl, 12000, 15000)
                val code = try {
                    conn.responseCode
                } catch (e: Exception) {
                    conn.disconnect()
                    throw e
                }

                if (code !in 200..299) {
                    conn.disconnect()
                    if (silent) {
                        publishUpdateState("idle", "")
                    } else {
                        val hint = if (code == 404) {
                            "Release 'latest' not found on $repo (check Actions built & repo is Public)"
                        } else {
                            "Update check failed (HTTP $code)"
                        }
                        publishUpdateState("error", hint)
                    }
                    return@Thread
                }

                val body = try {
                    conn.inputStream.bufferedReader().use { it.readText() }
                } finally {
                    conn.disconnect()
                }

                val meta = JSONObject(body)
                val remoteSha = meta.optString("sha", "").trim()
                val remoteVersionName = meta.optString("versionName", "").trim()
                val minNativeCode = meta.optInt("minNativeCode", 1)
                val remoteNativeCode = meta.optInt("nativeCode", BuildConfig.VERSION_CODE)

                if (remoteNativeCode > BuildConfig.VERSION_CODE) {
                    apkUpdateUrl = "https://github.com/$repo/releases/download/latest/Glyph-Studio.apk"
                    apkUpdateVersionName = remoteVersionName
                } else {
                    apkUpdateUrl = ""
                    apkUpdateVersionName = ""
                }

                if (remoteSha.isBlank() || remoteSha == activeBundleSha()) {
                    if (hasPendingReload) {
                        publishUpdateState("ready", "Update ready — tap Reload to apply")
                    } else if (remoteNativeCode > BuildConfig.VERSION_CODE) {
                        publishUpdateState(
                            "up_to_date",
                            "Web up to date (${activeBundleSha()}) — new APK $remoteVersionName ready for native fixes"
                        )
                    } else {
                        publishUpdateState("up_to_date", "Up to date (${BuildConfig.VERSION_NAME} · ${activeBundleSha()})")
                    }
                    return@Thread
                }

                if (minNativeCode > BuildConfig.VERSION_CODE) {
                    apkUpdateUrl = "https://github.com/$repo/releases/download/latest/Glyph-Studio.apk"
                    publishUpdateState(
                        "apk_required",
                        "New APK $remoteVersionName is required — tap Get latest APK"
                    )
                    return@Thread
                }

                publishUpdateState("downloading", "Downloading update ($remoteSha)...")

                val bundleUrl = "https://github.com/$repo/releases/download/latest/glyph-web-bundle.zip?t=$ts"
                val zipConn = openHttpWithRedirects(bundleUrl, 15000, 35000)
                val zipCode = try {
                    zipConn.responseCode
                } catch (e: Exception) {
                    zipConn.disconnect()
                    throw e
                }

                if (zipCode !in 200..299) {
                    zipConn.disconnect()
                    if (silent) {
                        publishUpdateState("idle", "")
                    } else {
                        publishUpdateState("error", "Could not download update bundle (HTTP $zipCode)")
                    }
                    return@Thread
                }

                val stagingDir = File(context.filesDir, "web_ota_staging")
                if (stagingDir.exists()) stagingDir.deleteRecursively()
                stagingDir.mkdirs()
                val stagingCanonical = stagingDir.canonicalPath

                try {
                    ZipInputStream(BufferedInputStream(zipConn.inputStream)).use { zis ->
                        var entry = zis.nextEntry
                        val buffer = ByteArray(8192)
                        while (entry != null) {
                            val cleanName = entry.name
                                .replace('\\', '/')
                                .removePrefix("./")
                                .trimStart('/')
                            if (cleanName.isNotEmpty() && cleanName != ".") {
                                val outFile = File(stagingDir, cleanName)
                                val outCanonical = outFile.canonicalPath
                                if (outCanonical != stagingCanonical &&
                                    !outCanonical.startsWith(stagingCanonical + File.separator)
                                ) {
                                    throw SecurityException("Invalid zip entry: $cleanName")
                                }
                                if (entry.isDirectory) {
                                    outFile.mkdirs()
                                } else {
                                    outFile.parentFile?.mkdirs()
                                    FileOutputStream(outFile).use { fos ->
                                        var count = zis.read(buffer)
                                        while (count != -1) {
                                            fos.write(buffer, 0, count)
                                            count = zis.read(buffer)
                                        }
                                    }
                                }
                            }
                            zis.closeEntry()
                            entry = zis.nextEntry
                        }
                    }
                } finally {
                    zipConn.disconnect()
                }

                if (!File(stagingDir, "index.html").isFile) {
                    stagingDir.deleteRecursively()
                    publishUpdateState("error", "Update bundle missing index.html")
                    return@Thread
                }

                val liveOtaDir = File(context.filesDir, "web_ota")
                val backupDir = File(context.filesDir, "web_ota_backup")
                if (backupDir.exists()) backupDir.deleteRecursively()
                if (liveOtaDir.exists() && !liveOtaDir.renameTo(backupDir)) {
                    liveOtaDir.deleteRecursively()
                }
                if (!stagingDir.renameTo(liveOtaDir)) {
                    val copied = stagingDir.copyRecursively(liveOtaDir, overwrite = true)
                    stagingDir.deleteRecursively()
                    if (!copied) {
                        if (backupDir.exists()) backupDir.renameTo(liveOtaDir)
                        publishUpdateState("error", "Could not install update files")
                        return@Thread
                    }
                }
                if (backupDir.exists()) backupDir.deleteRecursively()

                updatePrefs.edit().putString("ota_sha", remoteSha).apply()
                hasPendingReload = true
                val readyMsg = if (apkUpdateUrl.isNotBlank()) {
                    "Web update $remoteSha ready — also tap Get latest APK ($apkUpdateVersionName) for native icon fixes"
                } else {
                    "Update $remoteSha ready — tap Reload to apply"
                }
                publishUpdateState("ready", readyMsg)
            } catch (e: Exception) {
                if (silent) {
                    publishUpdateState("idle", "")
                } else {
                    publishUpdateState("error", e.message ?: "Update check failed")
                }
            } finally {
                isUpdateTaskRunning = false
            }
        }.start()
    }

    @JavascriptInterface
    fun getAppUpdateInfo(): String {
        return JSONObject().apply {
            put("versionName", BuildConfig.VERSION_NAME)
            put("versionCode", BuildConfig.VERSION_CODE)
            put("activeSha", activeBundleSha())
            put("githubRepo", BuildConfig.GITHUB_REPO)
            put("status", updateStatus)
            put("message", updateMessage)
            put("hasPendingReload", hasPendingReload)
            put("apkUrl", apkUpdateUrl)
        }.toString()
    }

    @JavascriptInterface
    fun checkAndInstallUpdate(): Boolean {
        checkForOtaUpdateAsync(silent = false)
        return true
    }

    @JavascriptInterface
    fun applyPendingUpdate(): Boolean {
        hasPendingReload = false
        val postReloadMsg = if (apkUpdateUrl.isNotBlank()) {
            "Web updated (${activeBundleSha()}) — tap Get latest APK ($apkUpdateVersionName) for native fixes"
        } else {
            "Updated to ${activeBundleSha()}!"
        }
        publishUpdateState("up_to_date", postReloadMsg)
        mainHandler.post {
            webViewProvider()?.apply {
                clearCache(true)
                loadUrl("https://appassets.androidplatform.net/index.html?ota=${System.currentTimeMillis()}")
            }
        }
        return true
    }

    @JavascriptInterface
    fun openExternalUrl(url: String): Boolean {
        if (url.isBlank()) return false
        mainHandler.post {
            try {
                val intent = Intent(Intent.ACTION_VIEW, Uri.parse(url)).apply {
                    addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                }
                context.startActivity(intent)
            } catch (_: Exception) {
                Toast.makeText(context, "Could not open link in browser", Toast.LENGTH_SHORT).show()
            }
        }
        return true
    }

    private fun notifyAppScanProgress() {
        companionHandler.post {
            val payload = JSONObject().apply {
                put("running", scanRunning)
                put("done", scanDone)
                put("scanned", scanCompleted)
                put("total", scanTotal)
                put("currentName", scanCurrentName)
                put("currentPkg", scanCurrentPkg)
            }.toString()
            activeWebViewProvider?.invoke()?.evaluateJavascript(
                "window.dispatchEvent(new CustomEvent('glyph-app-scan',{detail:$payload}));",
                null
            )
        }
    }

    @JavascriptInterface
    fun startInstalledAppsScan(forceRefresh: Boolean = false): Boolean {
        if (scanRunning) return true
        if (!forceRefresh && scanDone && cachedAppsJson.isNotBlank()) {
            notifyAppScanProgress()
            return true
        }

        scanRunning = true
        scanDone = false
        scanCompleted = 0
        scanTotal = 0
        scanCurrentName = ""
        scanCurrentPkg = ""

        Thread {
            try {
                val pm = context.packageManager
                val intent = Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER)
                val resolved = pm.queryIntentActivities(intent, 0)
                    .filter {
                        val pkg = it.activityInfo?.packageName
                        pkg != null && pkg != context.packageName
                    }
                    .distinctBy { it.activityInfo?.packageName }

                scanTotal = resolved.size
                notifyAppScanProgress()

                data class AppEntry(val name: String, val packageName: String, val iconDataUrl: String)

                val entries = mutableListOf<AppEntry>()
                for ((index, info) in resolved.withIndex()) {
                    try {
                        val pkg = info.activityInfo?.packageName ?: continue
                        val label = info.loadLabel(pm).toString().trim()
                        if (label.isEmpty()) continue
                        scanCurrentName = label
                        scanCurrentPkg = pkg
                        val icon = drawableToBase64(info.loadIcon(pm), 96)
                        entries.add(AppEntry(label, pkg, icon))
                    } catch (_: Exception) {
                        // Skip unreadable package
                    } finally {
                        scanCompleted = index + 1
                        if (scanCompleted == scanTotal || scanCompleted % 4 == 0) {
                            notifyAppScanProgress()
                        }
                    }
                }

                val sorted = entries.sortedBy { it.name.lowercase() }
                val array = JSONArray()
                for (entry in sorted) {
                    val obj = JSONObject()
                    obj.put("name", entry.name)
                    obj.put("packageName", entry.packageName)
                    obj.put("iconDataUrl", entry.iconDataUrl)
                    array.put(obj)
                }
                cachedAppsJson = array.toString()
            } finally {
                scanRunning = false
                scanDone = true
                notifyAppScanProgress()
            }
        }.start()

        return true
    }

    @JavascriptInterface
    fun getInstalledAppsScanState(): String {
        return JSONObject().apply {
            put("running", scanRunning)
            put("done", scanDone)
            put("scanned", scanCompleted)
            put("total", scanTotal)
            put("currentName", scanCurrentName)
            put("currentPkg", scanCurrentPkg)
            put("hasCache", cachedAppsJson.isNotBlank())
        }.toString()
    }

    @JavascriptInterface
    fun getInstalledApps(): String {
        if (cachedAppsJson.isNotBlank()) {
            return cachedAppsJson
        }
        val pm = context.packageManager
        val intent = Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER)
        val resolved = pm.queryIntentActivities(intent, 0)
            .filter {
                val pkg = it.activityInfo?.packageName
                pkg != null && pkg != context.packageName
            }
            .distinctBy { it.activityInfo?.packageName }

        data class AppEntry(val name: String, val packageName: String, val iconDataUrl: String)

        val entries = resolved.mapNotNull { info ->
            try {
                val pkg = info.activityInfo?.packageName ?: return@mapNotNull null
                val label = info.loadLabel(pm).toString().trim()
                if (label.isEmpty()) return@mapNotNull null
                val icon = drawableToBase64(info.loadIcon(pm), 96)
                AppEntry(label, pkg, icon)
            } catch (_: Exception) {
                null
            }
        }.sortedBy { it.name.lowercase() }

        val array = JSONArray()
        for (entry in entries) {
            val obj = JSONObject()
            obj.put("name", entry.name)
            obj.put("packageName", entry.packageName)
            obj.put("iconDataUrl", entry.iconDataUrl)
            array.put(obj)
        }
        cachedAppsJson = array.toString()
        scanTotal = entries.size
        scanCompleted = entries.size
        scanDone = true
        return cachedAppsJson
    }

    @JavascriptInterface
    fun getBatteryInfo(): String {
        return try {
            val bm = context.getSystemService(Context.BATTERY_SERVICE) as BatteryManager
            val level = bm.getIntProperty(BatteryManager.BATTERY_PROPERTY_CAPACITY)
            val charging = bm.isCharging
            JSONObject().apply {
                put("level", level.coerceIn(0, 100))
                put("charging", charging)
            }.toString()
        } catch (_: Exception) {
            JSONObject().apply {
                put("level", 100)
                put("charging", false)
            }.toString()
        }
    }

    @JavascriptInterface
    fun openAppSettings() {
        mainHandler.post {
            try {
                val intent = Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS).apply {
                    data = Uri.fromParts("package", context.packageName, null)
                    addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                }
                context.startActivity(intent)
            } catch (_: Exception) {
                Toast.makeText(
                    context,
                    "Open Settings -> Apps -> Glyph -> Permissions -> Allow Home screen shortcuts",
                    Toast.LENGTH_LONG
                ).show()
            }
        }
    }

    @JavascriptInterface
    fun scanActiveLauncher(): String {
        return try {
            val pm = context.packageManager
            val homeIntent = Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME)
            val resolved = pm.resolveActivity(homeIntent, PackageManager.MATCH_DEFAULT_ONLY)
            val rawPkg = resolved?.activityInfo?.packageName ?: ""
            val pkg = if (rawPkg == "android" || rawPkg == "com.android.internal.app") "" else rawPkg
            val label = if (pkg.isNotBlank()) {
                resolved?.loadLabel(pm)?.toString()?.trim().orEmpty().ifBlank { pkg }
            } else {
                "Default Launcher"
            }
            val iconDataUrl = if (pkg.isNotBlank() && resolved != null) {
                try {
                    drawableToBase64(resolved.loadIcon(pm), 96)
                } catch (_: Exception) {
                    ""
                }
            } else {
                ""
            }

            val sm = context.getSystemService(ShortcutManager::class.java)
            val supportsPinShortcut = ShortcutManagerCompat.isRequestPinShortcutSupported(context)
            val shortcutRateLimited = sm?.isRateLimitingActive == true

            val activeKey = GlyphIconWidgetProvider.activeLauncherKey(context)
            val widgetMgr = AppWidgetManager.getInstance(context)
            val supportsPinWidget = widgetMgr.isRequestPinAppWidgetSupported
            val iconWidgetCount = GlyphIconWidgetProvider.countWidgetsForLauncher(context, activeKey)
            val customWidgetCount = GlyphWidgetProvider.countWidgetsForLauncher(context, activeKey)

            val lowerPkg = pkg.lowercase()
            val lowerLabel = label.lowercase()
            val supportsIconPicker = lowerPkg.contains("nova") ||
                lowerPkg.contains("lawnchair") ||
                lowerPkg.contains("supernova") ||
                lowerPkg.contains("smartlauncher") ||
                lowerPkg.contains("ginlemon") ||
                lowerPkg.contains("hyperion") ||
                lowerPkg.contains("actionlauncher") ||
                lowerPkg.contains("pear") ||
                lowerPkg.contains("niagara") ||
                lowerPkg.contains("neo") ||
                lowerLabel.contains("supernova") ||
                lowerLabel.contains("nova") ||
                lowerLabel.contains("lawnchair")

            val prefs = context.getSharedPreferences(GlyphIconWidgetProvider.PREFS_NAME, Context.MODE_PRIVATE)
            val cellMinW = GlyphIconWidgetProvider.getIntPref(prefs, GlyphIconWidgetProvider.PREF_CELL_MIN_W, activeKey, 0)
            val cellMinH = GlyphIconWidgetProvider.getIntPref(prefs, GlyphIconWidgetProvider.PREF_CELL_MIN_H, activeKey, 0)
            val cellMaxW = GlyphIconWidgetProvider.getIntPref(prefs, GlyphIconWidgetProvider.PREF_CELL_MAX_W, activeKey, 0)
            val cellMaxH = GlyphIconWidgetProvider.getIntPref(prefs, GlyphIconWidgetProvider.PREF_CELL_MAX_H, activeKey, 0)

            val recommendedMode = when {
                supportsPinShortcut && !supportsPinWidget && supportsIconPicker -> "icon_picker"
                supportsPinWidget -> "icon_widget"
                supportsPinShortcut -> "pinned_shortcut"
                else -> "manual_widget"
            }

            JSONObject().apply {
                put("packageName", pkg)
                put("label", label)
                put("iconDataUrl", iconDataUrl)
                put("supportsPinShortcut", supportsPinShortcut)
                put("shortcutRateLimited", shortcutRateLimited)
                put("supportsPinWidget", supportsPinWidget)
                put("supportsIconPicker", supportsIconPicker)
                put("iconWidgetCount", iconWidgetCount)
                put("customWidgetCount", customWidgetCount)
                put("cellMinWidthDp", cellMinW)
                put("cellMinHeightDp", cellMinH)
                put("cellMaxWidthDp", cellMaxW)
                put("cellMaxHeightDp", cellMaxH)
                put("recommendedMode", recommendedMode)
            }.toString()
        } catch (_: Exception) {
            "{}"
        }
    }

    @JavascriptInterface
    fun getLauncherWidgetConfig(): String {
        val prefs = context.getSharedPreferences(GlyphIconWidgetProvider.PREFS_NAME, Context.MODE_PRIVATE)
        val activeKey = GlyphIconWidgetProvider.activeLauncherKey(context)
        return JSONObject().apply {
            put(
                "iconScale",
                GlyphIconWidgetProvider.getIntPref(
                    prefs,
                    GlyphIconWidgetProvider.PREF_ICON_SCALE,
                    activeKey,
                    GlyphIconWidgetProvider.DEFAULT_ICON_SCALE
                ).coerceIn(GlyphIconWidgetProvider.MIN_ICON_SCALE, GlyphIconWidgetProvider.MAX_ICON_SCALE)
            )
            put(
                "innerPaddingDp",
                GlyphIconWidgetProvider.getIntPref(
                    prefs,
                    GlyphIconWidgetProvider.PREF_INNER_PADDING_DP,
                    activeKey,
                    GlyphIconWidgetProvider.DEFAULT_INNER_PADDING_DP
                ).coerceIn(0, 20)
            )
            put(
                "verticalOffsetDp",
                GlyphIconWidgetProvider.getIntPref(
                    prefs,
                    GlyphIconWidgetProvider.PREF_VERTICAL_OFFSET_DP,
                    activeKey,
                    GlyphIconWidgetProvider.DEFAULT_VERTICAL_OFFSET_DP
                ).coerceIn(-12, 12)
            )
            put(
                "cornerRadiusDp",
                GlyphIconWidgetProvider.getIntPref(
                    prefs,
                    GlyphIconWidgetProvider.PREF_CORNER_RADIUS_DP,
                    activeKey,
                    0
                ).coerceIn(0, 28)
            )
            put(
                "showLabel",
                GlyphIconWidgetProvider.getBoolPref(
                    prefs,
                    GlyphIconWidgetProvider.PREF_SHOW_LABEL,
                    activeKey,
                    true
                )
            )
            put(
                "labelSizeSp",
                GlyphIconWidgetProvider.getIntPref(
                    prefs,
                    GlyphIconWidgetProvider.PREF_LABEL_SIZE_SP,
                    activeKey,
                    11
                ).coerceIn(9, 14)
            )
        }.toString()
    }

    @JavascriptInterface
    fun setLauncherWidgetConfig(configJson: String): Boolean {
        return try {
            val json = JSONObject(configJson)
            val activeKey = GlyphIconWidgetProvider.activeLauncherKey(context)
            val editor = context.getSharedPreferences(GlyphIconWidgetProvider.PREFS_NAME, Context.MODE_PRIVATE).edit()
            if (json.has("iconScale")) {
                editor.putInt(
                    GlyphIconWidgetProvider.launcherScopedKey(GlyphIconWidgetProvider.PREF_ICON_SCALE, activeKey),
                    json.optInt("iconScale", 100)
                        .coerceIn(GlyphIconWidgetProvider.MIN_ICON_SCALE, GlyphIconWidgetProvider.MAX_ICON_SCALE)
                )
            }
            if (json.has("innerPaddingDp")) {
                editor.putInt(
                    GlyphIconWidgetProvider.launcherScopedKey(GlyphIconWidgetProvider.PREF_INNER_PADDING_DP, activeKey),
                    json.optInt("innerPaddingDp", 0).coerceIn(0, 20)
                )
            }
            if (json.has("verticalOffsetDp")) {
                editor.putInt(
                    GlyphIconWidgetProvider.launcherScopedKey(GlyphIconWidgetProvider.PREF_VERTICAL_OFFSET_DP, activeKey),
                    json.optInt("verticalOffsetDp", 0).coerceIn(-12, 12)
                )
            }
            if (json.has("cornerRadiusDp")) {
                editor.putInt(
                    GlyphIconWidgetProvider.launcherScopedKey(GlyphIconWidgetProvider.PREF_CORNER_RADIUS_DP, activeKey),
                    json.optInt("cornerRadiusDp", 0).coerceIn(0, 28)
                )
            }
            if (json.has("showLabel")) {
                editor.putBoolean(
                    GlyphIconWidgetProvider.launcherScopedKey(GlyphIconWidgetProvider.PREF_SHOW_LABEL, activeKey),
                    json.optBoolean("showLabel", true)
                )
            }
            if (json.has("labelSizeSp")) {
                editor.putInt(
                    GlyphIconWidgetProvider.launcherScopedKey(GlyphIconWidgetProvider.PREF_LABEL_SIZE_SP, activeKey),
                    json.optInt("labelSizeSp", 11).coerceIn(9, 14)
                )
            }
            editor.apply()
            mainHandler.post {
                GlyphIconWidgetProvider.refreshWidgetsForActiveLauncher(context)
            }
            true
        } catch (_: Exception) {
            false
        }
    }

    @JavascriptInterface
    fun getBoundWidgetCount(kind: String): Int {
        return try {
            val activeKey = GlyphIconWidgetProvider.activeLauncherKey(context)
            if (kind == "icon") {
                GlyphIconWidgetProvider.countWidgetsForLauncher(context, activeKey)
            } else {
                GlyphWidgetProvider.countWidgetsForLauncher(context, activeKey)
            }
        } catch (_: Exception) {
            0
        }
    }

    @JavascriptInterface
    fun returnPickedIcon(iconBase64: String): Boolean {
        return try {
            val activity = context as? Activity ?: return false
            val b64 = if (iconBase64.contains("base64,")) iconBase64.substringAfter("base64,") else iconBase64
            val bytes = Base64.decode(b64, Base64.DEFAULT)
            val decoded = BitmapFactory.decodeByteArray(bytes, 0, bytes.size) ?: return false
            val bitmap = scaleBitmap(decoded, 192)

            val outDir = File(context.cacheDir, "picked_icons").apply { mkdirs() }
            val outFile = File(outDir, "glyph_pick_${System.currentTimeMillis()}.png")
            FileOutputStream(outFile).use { fos ->
                bitmap.compress(Bitmap.CompressFormat.PNG, 100, fos)
            }
            val uri = FileProvider.getUriForFile(context, "${context.packageName}.fileprovider", outFile)

            val resultIntent = Intent().apply {
                data = uri
                addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
                putExtra("icon", bitmap)
                putExtra(Intent.EXTRA_SHORTCUT_ICON, bitmap)
            }

            mainHandler.post {
                activity.setResult(Activity.RESULT_OK, resultIntent)
                activity.finish()
            }
            true
        } catch (_: Exception) {
            false
        }
    }

    @JavascriptInterface
    fun pinShortcutWithStatus(payloadJson: String): String {
        val statusObj = JSONObject()
        return try {
            val json = JSONObject(payloadJson)
            val pkg = json.getString("packageName")
            val label = json.optString("label", "App").ifBlank { "App" }
            val rawIcon = json.getString("iconBase64")
            val b64 = if (rawIcon.contains("base64,")) rawIcon.substringAfter("base64,") else rawIcon
            val bytes = Base64.decode(b64, Base64.DEFAULT)
            val decoded = BitmapFactory.decodeByteArray(bytes, 0, bytes.size) ?: run {
                statusObj.put("dispatched", false)
                statusObj.put("supported", true)
                statusObj.put("reason", "Could not decode icon bitmap")
                return statusObj.toString()
            }
            val bitmap = scaleBitmap(decoded, 256)

            val targetLaunch = context.packageManager.getLaunchIntentForPackage(pkg)
            if (targetLaunch == null || targetLaunch.component == null) {
                mainHandler.post {
                    Toast.makeText(
                        context,
                        "Only scanned phone apps can be pinned directly",
                        Toast.LENGTH_LONG
                    ).show()
                }
                statusObj.put("dispatched", false)
                statusObj.put("supported", true)
                statusObj.put("reason", "Custom entries cannot launch an installed package directly")
                return statusObj.toString()
            }

            val proxyIntent = Intent(context, LauncherProxyActivity::class.java).apply {
                action = Intent.ACTION_VIEW
                data = Uri.parse("glyph://launch?pkg=${Uri.encode(pkg)}")
                putExtra(LauncherProxyActivity.EXTRA_TARGET_PACKAGE, pkg)
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TASK)
            }

            val shortcutId = "glyph-${pkg}-${System.currentTimeMillis()}"
            val shortcut = ShortcutInfoCompat.Builder(context, shortcutId)
                .setShortLabel(label)
                .setLongLabel(label)
                .setIcon(IconCompat.createWithBitmap(bitmap))
                .setIntent(proxyIntent)
                .build()

            val supported = ShortcutManagerCompat.isRequestPinShortcutSupported(context)
            val sm = context.getSystemService(ShortcutManager::class.java)
            val rateLimited = sm?.isRateLimitingActive == true

            if (supported) {
                val callbackIntent = Intent(context, ShortcutPinReceiver::class.java).apply {
                    putExtra(ShortcutPinReceiver.EXTRA_LABEL, label)
                }
                val shortcutMutFlag = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                    PendingIntent.FLAG_MUTABLE
                } else {
                    0
                }
                val callbackPending = PendingIntent.getBroadcast(
                    context,
                    (System.currentTimeMillis() and 0x7FFFFFFF).toInt(),
                    callbackIntent,
                    PendingIntent.FLAG_UPDATE_CURRENT or shortcutMutFlag
                )
                val sent = runOnMainSync(2500L) {
                    if (rateLimited) {
                        Toast.makeText(
                            context,
                            "Android rate-limited shortcuts—try 'Pin as 1x1 Widget' below",
                            Toast.LENGTH_LONG
                        ).show()
                    }
                    val ok = ShortcutManagerCompat.requestPinShortcut(
                        context,
                        shortcut,
                        callbackPending.intentSender
                    )
                    if (!ok) {
                        Toast.makeText(
                            context,
                            "Launcher declined shortcut—allow Home screen shortcuts or use 1x1 Widget",
                            Toast.LENGTH_LONG
                        ).show()
                    }
                    ok
                } ?: false

                statusObj.put("dispatched", sent)
                statusObj.put("supported", true)
                statusObj.put("rateLimited", rateLimited)
                statusObj.put(
                    "reason",
                    when {
                        sent -> ""
                        rateLimited -> "Android temporarily rate-limited shortcut pinning"
                        else -> "Launcher declined shortcut request"
                    }
                )
                statusObj.toString()
            } else {
                @Suppress("DEPRECATION")
                val legacyIntent = Intent("com.android.launcher.action.INSTALL_SHORTCUT").apply {
                    putExtra(Intent.EXTRA_SHORTCUT_INTENT, proxyIntent)
                    putExtra(Intent.EXTRA_SHORTCUT_NAME, label)
                    putExtra(Intent.EXTRA_SHORTCUT_ICON, bitmap)
                }
                mainHandler.post {
                    context.sendBroadcast(legacyIntent)
                }
                statusObj.put("dispatched", false)
                statusObj.put("supported", false)
                statusObj.put("rateLimited", rateLimited)
                statusObj.put("reason", "Active launcher does not support standard shortcut pinning")
                statusObj.toString()
            }
        } catch (e: Exception) {
            statusObj.put("dispatched", false)
            statusObj.put("supported", false)
            statusObj.put("reason", e.message ?: "Shortcut pin failed")
            statusObj.toString()
        }
    }

    @JavascriptInterface
    fun pinShortcut(payloadJson: String): Boolean {
        return try {
            JSONObject(pinShortcutWithStatus(payloadJson)).optBoolean("dispatched", false)
        } catch (_: Exception) {
            false
        }
    }

    @JavascriptInterface
    fun pinIconAsWidgetWithStatus(payloadJson: String): String {
        val statusObj = JSONObject()
        return try {
            val mgr = AppWidgetManager.getInstance(context)
            val activeKey = GlyphIconWidgetProvider.activeLauncherKey(context)
            val beforeCount = GlyphIconWidgetProvider.countWidgetsForLauncher(context, activeKey)

            val json = JSONObject(payloadJson)
            val pkg = json.getString("packageName")
            val label = json.optString("label", "App").ifBlank { "App" }
            val rawIcon = json.getString("iconBase64")
            val b64 = if (rawIcon.contains("base64,")) rawIcon.substringAfter("base64,") else rawIcon
            val bytes = Base64.decode(b64, Base64.DEFAULT)
            val decoded = BitmapFactory.decodeByteArray(bytes, 0, bytes.size) ?: run {
                statusObj.put("dispatched", false)
                statusObj.put("supported", mgr.isRequestPinAppWidgetSupported)
                statusObj.put("beforeCount", beforeCount)
                statusObj.put("reason", "Could not decode icon image")
                return statusObj.toString()
            }
            val bitmap = scaleBitmap(decoded, 320)

            val out = ByteArrayOutputStream()
            bitmap.compress(Bitmap.CompressFormat.PNG, 100, out)
            val pngBytes = out.toByteArray()
            File(context.filesDir, "pending_icon_widget__$activeKey.png").writeBytes(pngBytes)
            File(context.filesDir, "pending_icon_widget.png").writeBytes(pngBytes)
            bitmap.recycle()

            context.getSharedPreferences(GlyphIconWidgetProvider.PREFS_NAME, Context.MODE_PRIVATE)
                .edit()
                .putString("pending_pkg__$activeKey", pkg)
                .putString("pending_label__$activeKey", label)
                .putString("pending_pkg", pkg)
                .putString("pending_label", label)
                .apply()

            if (!mgr.isRequestPinAppWidgetSupported) {
                mainHandler.post {
                    Toast.makeText(
                        context,
                        "Launcher blocks remote widget pins—add 'Glyph App Icon (1x1)' from Widgets menu",
                        Toast.LENGTH_LONG
                    ).show()
                }
                statusObj.put("dispatched", false)
                statusObj.put("supported", false)
                statusObj.put("beforeCount", beforeCount)
                statusObj.put(
                    "reason",
                    "Your active launcher does not support remote 1×1 widget pinning (add from Widgets drawer or use Shortcut mode)"
                )
                return statusObj.toString()
            }

            val provider = ComponentName(context, GlyphIconWidgetProvider::class.java)
            val pinnedIntent = Intent(context, GlyphIconWidgetProvider::class.java).apply {
                action = GlyphIconWidgetProvider.ACTION_ICON_PINNED
                putExtra(GlyphIconWidgetProvider.EXTRA_LABEL, label)
            }
            val mutabilityFlag = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                PendingIntent.FLAG_MUTABLE
            } else {
                0
            }
            val successCallback = PendingIntent.getBroadcast(
                context,
                (System.currentTimeMillis() and 0x7FFFFFFF).toInt(),
                pinnedIntent,
                PendingIntent.FLAG_UPDATE_CURRENT or mutabilityFlag
            )

            val ok = runOnMainSync(2500L) {
                val requested = mgr.requestPinAppWidget(provider, null, successCallback)
                if (!requested) {
                    Toast.makeText(
                        context,
                        "Launcher rejected 1×1 widget pin—try adding from Widgets menu",
                        Toast.LENGTH_LONG
                    ).show()
                }
                requested
            } ?: false

            statusObj.put("dispatched", ok)
            statusObj.put("supported", true)
            statusObj.put("beforeCount", beforeCount)
            statusObj.put(
                "reason",
                if (ok) "" else "Launcher rejected the 1×1 icon widget request"
            )
            statusObj.toString()
        } catch (e: Exception) {
            statusObj.put("dispatched", false)
            statusObj.put("supported", false)
            statusObj.put("reason", e.message ?: "1×1 widget pin failed")
            statusObj.toString()
        }
    }

    @JavascriptInterface
    fun pinIconAsWidget(payloadJson: String): Boolean {
        return try {
            JSONObject(pinIconAsWidgetWithStatus(payloadJson)).optBoolean("dispatched", false)
        } catch (_: Exception) {
            false
        }
    }

    @JavascriptInterface
    fun getIconWidgetScale(): Int {
        val prefs = context.getSharedPreferences(GlyphIconWidgetProvider.PREFS_NAME, Context.MODE_PRIVATE)
        val activeKey = GlyphIconWidgetProvider.activeLauncherKey(context)
        return GlyphIconWidgetProvider.getIntPref(
            prefs,
            GlyphIconWidgetProvider.PREF_ICON_SCALE,
            activeKey,
            GlyphIconWidgetProvider.DEFAULT_ICON_SCALE
        ).coerceIn(GlyphIconWidgetProvider.MIN_ICON_SCALE, GlyphIconWidgetProvider.MAX_ICON_SCALE)
    }

    @JavascriptInterface
    fun setIconWidgetScale(scalePercent: Int): Boolean {
        val activeKey = GlyphIconWidgetProvider.activeLauncherKey(context)
        val clamped = scalePercent.coerceIn(
            GlyphIconWidgetProvider.MIN_ICON_SCALE,
            GlyphIconWidgetProvider.MAX_ICON_SCALE
        )
        context.getSharedPreferences(GlyphIconWidgetProvider.PREFS_NAME, Context.MODE_PRIVATE)
            .edit()
            .putInt(GlyphIconWidgetProvider.launcherScopedKey(GlyphIconWidgetProvider.PREF_ICON_SCALE, activeKey), clamped)
            .apply()
        mainHandler.post {
            GlyphIconWidgetProvider.refreshWidgetsForActiveLauncher(context)
        }
        return true
    }

    @JavascriptInterface
    fun pinWidgetWithStatus(payloadJson: String): String {
        val statusObj = JSONObject()
        return try {
            val mgr = AppWidgetManager.getInstance(context)
            val activeKey = GlyphIconWidgetProvider.activeLauncherKey(context)
            val beforeCount = GlyphWidgetProvider.countWidgetsForLauncher(context, activeKey)

            val json = JSONObject(payloadJson)
            val size = json.optString("size", "2x2").ifBlank { "2x2" }
            val rawImg = json.optString("imageBase64", "")
            if (rawImg.isNotBlank()) {
                val b64 = if (rawImg.contains("base64,")) rawImg.substringAfter("base64,") else rawImg
                val bytes = Base64.decode(b64, Base64.DEFAULT)
                val decoded = BitmapFactory.decodeByteArray(bytes, 0, bytes.size)
                if (decoded != null) {
                    val safeBitmap = scaleBitmap(decoded, 1280)
                    val out = ByteArrayOutputStream()
                    safeBitmap.compress(Bitmap.CompressFormat.PNG, 95, out)
                    val pngBytes = out.toByteArray()
                    File(context.filesDir, "pending_widget__${activeKey}__$size.png").writeBytes(pngBytes)
                    File(context.filesDir, "widget_latest__${activeKey}__$size.png").writeBytes(pngBytes)
                    File(context.filesDir, "pending_widget_$size.png").writeBytes(pngBytes)
                    File(context.filesDir, "pending_widget.png").writeBytes(pngBytes)
                    File(context.filesDir, "widget_latest_$size.png").writeBytes(pngBytes)
                    File(context.filesDir, "widget_latest.png").writeBytes(pngBytes)
                    safeBitmap.recycle()
                }
            }

            context.getSharedPreferences(GlyphWidgetProvider.PREFS_NAME, Context.MODE_PRIVATE)
                .edit()
                .putString("pending_config__${activeKey}__$size", payloadJson)
                .putString("latest_config__${activeKey}__$size", payloadJson)
                .putString("pending_config_$size", payloadJson)
                .putString("latest_config_$size", payloadJson)
                .putString("latest_widget", payloadJson)
                .apply()

            if (!mgr.isRequestPinAppWidgetSupported) {
                mainHandler.post {
                    Toast.makeText(
                        context,
                        "Launcher blocked widget pin—place 'Glyph Widget ($size)' from Widgets drawer",
                        Toast.LENGTH_LONG
                    ).show()
                }
                statusObj.put("dispatched", false)
                statusObj.put("supported", false)
                statusObj.put("beforeCount", beforeCount)
                statusObj.put(
                    "reason",
                    "Your active launcher doesn't allow auto-pinning widgets—open its Widgets menu and add 'Glyph Widget (${size.replace("x", "×")})' manually"
                )
                return statusObj.toString()
            }

            val providerClass = GlyphWidgetProvider.providerClassForSize(size)
            val provider = ComponentName(context, providerClass)
            val pinnedIntent = Intent(context, providerClass).apply {
                action = GlyphWidgetProvider.ACTION_WIDGET_PINNED
                putExtra(GlyphWidgetProvider.EXTRA_SIZE, size)
            }
            val mutabilityFlag = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                PendingIntent.FLAG_MUTABLE
            } else {
                0
            }
            val successCallback = PendingIntent.getBroadcast(
                context,
                (System.currentTimeMillis() and 0x7FFFFFFF).toInt(),
                pinnedIntent,
                PendingIntent.FLAG_UPDATE_CURRENT or mutabilityFlag
            )

            val ok = runOnMainSync(2500L) {
                val requested = mgr.requestPinAppWidget(provider, null, successCallback)
                if (!requested) {
                    Toast.makeText(
                        context,
                        "Launcher rejected widget pin—place 'Glyph Widget ($size)' from Widgets menu",
                        Toast.LENGTH_LONG
                    ).show()
                }
                requested
            } ?: false

            statusObj.put("dispatched", ok)
            statusObj.put("supported", true)
            statusObj.put("beforeCount", beforeCount)
            statusObj.put(
                "reason",
                if (ok) "" else "Launcher rejected the widget pin request"
            )
            statusObj.toString()
        } catch (e: Exception) {
            statusObj.put("dispatched", false)
            statusObj.put("supported", false)
            statusObj.put("reason", e.message ?: "Widget pin failed")
            statusObj.toString()
        }
    }

    @JavascriptInterface
    fun pinWidget(payloadJson: String): Boolean {
        return try {
            JSONObject(pinWidgetWithStatus(payloadJson)).optBoolean("dispatched", false)
        } catch (_: Exception) {
            false
        }
    }
}
