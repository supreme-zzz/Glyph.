package com.glyph.studio

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.content.ComponentName
import android.content.Context
import android.content.Intent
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
import androidx.core.content.pm.ShortcutInfoCompat
import androidx.core.content.pm.ShortcutManagerCompat
import androidx.core.graphics.drawable.IconCompat
import org.json.JSONArray
import org.json.JSONObject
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

    private fun drawableToBase64(drawable: Drawable): String {
        val size = 144
        val bitmap = Bitmap.createBitmap(size, size, Bitmap.Config.ARGB_8888)
        val canvas = Canvas(bitmap)
        drawable.setBounds(0, 0, size, size)
        drawable.draw(canvas)
        val out = ByteArrayOutputStream()
        bitmap.compress(Bitmap.CompressFormat.PNG, 100, out)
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

    @JavascriptInterface
    fun getInstalledApps(): String {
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
                val icon = drawableToBase64(info.loadIcon(pm))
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
        return array.toString()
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
    fun pinShortcut(payloadJson: String): Boolean {
        return try {
            val json = JSONObject(payloadJson)
            val pkg = json.getString("packageName")
            val label = json.optString("label", "App").ifBlank { "App" }
            val rawIcon = json.getString("iconBase64")
            val b64 = if (rawIcon.contains("base64,")) rawIcon.substringAfter("base64,") else rawIcon
            val bytes = Base64.decode(b64, Base64.DEFAULT)
            val decoded = BitmapFactory.decodeByteArray(bytes, 0, bytes.size) ?: return false
            val bitmap = scaleBitmap(decoded, 256)

            val targetLaunch = context.packageManager.getLaunchIntentForPackage(pkg) ?: run {
                mainHandler.post {
                    Toast.makeText(
                        context,
                        "Only scanned phone apps can be pinned directly (custom entries download as PNG)",
                        Toast.LENGTH_LONG
                    ).show()
                }
                return false
            }
            if (targetLaunch.component == null) return false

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

            if (ShortcutManagerCompat.isRequestPinShortcutSupported(context)) {
                val callbackIntent = Intent(context, ShortcutPinReceiver::class.java).apply {
                    putExtra(ShortcutPinReceiver.EXTRA_LABEL, label)
                }
                val callbackPending = PendingIntent.getBroadcast(
                    context,
                    (System.currentTimeMillis() and 0x7FFFFFFF).toInt(),
                    callbackIntent,
                    PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
                )
                mainHandler.post {
                    try {
                        val sm = context.getSystemService(ShortcutManager::class.java)
                        if (sm?.isRateLimitingActive == true) {
                            Toast.makeText(
                                context,
                                "Android rate-limited shortcuts—try 'Pin as 1x1 Widget' below",
                                Toast.LENGTH_LONG
                            ).show()
                        }
                        val sent = ShortcutManagerCompat.requestPinShortcut(
                            context,
                            shortcut,
                            callbackPending.intentSender
                        )
                        if (!sent) {
                            Toast.makeText(
                                context,
                                "Blocked by phone settings—tap 'Allow Home screen shortcuts' or use 1x1 Widget",
                                Toast.LENGTH_LONG
                            ).show()
                        }
                    } catch (e: Exception) {
                        Toast.makeText(
                            context,
                            "Pin error: ${e.message ?: "unknown"}",
                            Toast.LENGTH_LONG
                        ).show()
                    }
                }
                true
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
                true
            }
        } catch (_: Exception) {
            false
        }
    }

    @JavascriptInterface
    fun pinIconAsWidget(payloadJson: String): Boolean {
        return try {
            val mgr = AppWidgetManager.getInstance(context)
            if (!mgr.isRequestPinAppWidgetSupported) {
                mainHandler.post {
                    Toast.makeText(
                        context,
                        "Your launcher does not support pinning widgets directly—add 'Glyph App Icon (1x1)' from your Widgets menu",
                        Toast.LENGTH_LONG
                    ).show()
                }
                return false
            }

            val json = JSONObject(payloadJson)
            val pkg = json.getString("packageName")
            val label = json.optString("label", "App").ifBlank { "App" }
            val rawIcon = json.getString("iconBase64")
            val b64 = if (rawIcon.contains("base64,")) rawIcon.substringAfter("base64,") else rawIcon
            val bytes = Base64.decode(b64, Base64.DEFAULT)
            val decoded = BitmapFactory.decodeByteArray(bytes, 0, bytes.size) ?: return false
            val bitmap = scaleBitmap(decoded, 320)

            val out = ByteArrayOutputStream()
            bitmap.compress(Bitmap.CompressFormat.PNG, 100, out)
            File(context.filesDir, "pending_icon_widget.png").writeBytes(out.toByteArray())
            bitmap.recycle()

            context.getSharedPreferences(GlyphIconWidgetProvider.PREFS_NAME, Context.MODE_PRIVATE)
                .edit()
                .putString("pending_pkg", pkg)
                .putString("pending_label", label)
                .apply()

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

            mainHandler.post {
                val ok = mgr.requestPinAppWidget(provider, null, successCallback)
                if (!ok) {
                    Toast.makeText(
                        context,
                        "Add 'Glyph App Icon (1x1)' from your phone's Widgets menu",
                        Toast.LENGTH_LONG
                    ).show()
                }
            }
            true
        } catch (_: Exception) {
            false
        }
    }

    @JavascriptInterface
    fun getIconWidgetScale(): Int {
        return context.getSharedPreferences(GlyphIconWidgetProvider.PREFS_NAME, Context.MODE_PRIVATE)
            .getInt(GlyphIconWidgetProvider.PREF_ICON_SCALE, GlyphIconWidgetProvider.DEFAULT_ICON_SCALE)
            .coerceIn(GlyphIconWidgetProvider.MIN_ICON_SCALE, GlyphIconWidgetProvider.MAX_ICON_SCALE)
    }

    @JavascriptInterface
    fun setIconWidgetScale(scalePercent: Int): Boolean {
        val clamped = scalePercent.coerceIn(
            GlyphIconWidgetProvider.MIN_ICON_SCALE,
            GlyphIconWidgetProvider.MAX_ICON_SCALE
        )
        context.getSharedPreferences(GlyphIconWidgetProvider.PREFS_NAME, Context.MODE_PRIVATE)
            .edit()
            .putInt(GlyphIconWidgetProvider.PREF_ICON_SCALE, clamped)
            .apply()
        mainHandler.post {
            GlyphIconWidgetProvider.refreshAllWidgets(context)
        }
        return true
    }

    @JavascriptInterface
    fun pinWidget(payloadJson: String): Boolean {
        return try {
            val mgr = AppWidgetManager.getInstance(context)
            if (!mgr.isRequestPinAppWidgetSupported) return false

            val json = JSONObject(payloadJson)
            val rawImg = json.optString("imageBase64", "")
            if (rawImg.isNotBlank()) {
                val b64 = if (rawImg.contains("base64,")) rawImg.substringAfter("base64,") else rawImg
                val bytes = Base64.decode(b64, Base64.DEFAULT)
                val decoded = BitmapFactory.decodeByteArray(bytes, 0, bytes.size)
                if (decoded != null) {
                    val safeBitmap = scaleBitmap(decoded, 720)
                    val out = ByteArrayOutputStream()
                    safeBitmap.compress(Bitmap.CompressFormat.PNG, 95, out)
                    val pngBytes = out.toByteArray()
                    File(context.filesDir, "pending_widget.png").writeBytes(pngBytes)
                    File(context.filesDir, "widget_latest.png").writeBytes(pngBytes)
                    safeBitmap.recycle()
                }
            }

            context.getSharedPreferences(GlyphWidgetProvider.PREFS_NAME, Context.MODE_PRIVATE)
                .edit()
                .putString("latest_widget", payloadJson)
                .apply()

            val provider = ComponentName(context, GlyphWidgetProvider::class.java)
            val pinnedIntent = Intent(context, GlyphWidgetProvider::class.java).apply {
                action = GlyphWidgetProvider.ACTION_WIDGET_PINNED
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

            mainHandler.post {
                mgr.requestPinAppWidget(provider, null, successCallback)
            }
            true
        } catch (_: Exception) {
            false
        }
    }
}
