package com.fluix.launcher

import android.annotation.SuppressLint
import android.app.WallpaperManager
import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Canvas
import android.graphics.drawable.Drawable
import android.net.Uri
import android.os.BatteryManager
import android.os.Handler
import android.os.Looper
import android.provider.Settings
import android.util.Base64
import android.webkit.JavascriptInterface
import android.webkit.WebView
import android.widget.Toast
import org.json.JSONArray
import org.json.JSONObject
import java.io.BufferedInputStream
import java.io.ByteArrayOutputStream
import java.io.File
import java.io.FileOutputStream
import java.net.HttpURLConnection
import java.net.URL
import java.util.zip.ZipInputStream

class LauncherBridge(
    private val context: Context,
    private val webViewProvider: () -> WebView? = { null }
) {

    init {
        activeWebViewProvider = webViewProvider
    }

    private val mainHandler = Handler(Looper.getMainLooper())
    private val prefsStore by lazy { Prefs(context) }
    private val updatePrefs by lazy {
        context.getSharedPreferences("fluix_launcher_ota_prefs", Context.MODE_PRIVATE)
    }

    companion object {
        @Volatile
        private var activeWebViewProvider: (() -> WebView?)? = null
        private val companionHandler = Handler(Looper.getMainLooper())

        fun notifyShortcutPinned(entry: JSONObject) {
            companionHandler.post {
                val payload = entry.toString()
                activeWebViewProvider?.invoke()?.evaluateJavascript(
                    "window.dispatchEvent(new CustomEvent('launcher:pin-shortcut',{detail:$payload}));",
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

    private fun drawableToBase64(drawable: Drawable): String {
        val size = 96
        val bitmap = Bitmap.createBitmap(size, size, Bitmap.Config.ARGB_8888)
        val canvas = Canvas(bitmap)
        drawable.setBounds(0, 0, size, size)
        drawable.draw(canvas)
        val out = ByteArrayOutputStream()
        bitmap.compress(Bitmap.CompressFormat.PNG, 92, out)
        bitmap.recycle()
        return "data:image/png;base64," + Base64.encodeToString(out.toByteArray(), Base64.NO_WRAP)
    }

    private fun activeBundleSha(): String {
        val otaSha = updatePrefs.getString("ota_sha", "") ?: ""
        val otaIndex = File(context.filesDir, "web_ota/index.html")
        return if (otaSha.isNotBlank() && otaIndex.isFile) otaSha else BuildConfig.BUILD_SHA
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
    fun launchApp(packageName: String): Boolean {
        return try {
            val launch = context.packageManager.getLaunchIntentForPackage(packageName) ?: return false
            launch.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_RESET_TASK_IF_NEEDED)
            context.startActivity(launch)
            true
        } catch (_: Exception) {
            false
        }
    }

    @JavascriptInterface
    fun openAppInfo(packageName: String): Boolean {
        return try {
            val intent = Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS).apply {
                data = Uri.fromParts("package", packageName, null)
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            }
            context.startActivity(intent)
            true
        } catch (_: Exception) {
            false
        }
    }

    @JavascriptInterface
    fun uninstallApp(packageName: String): Boolean {
        return try {
            val intent = Intent(Intent.ACTION_DELETE).apply {
                data = Uri.parse("package:$packageName")
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            }
            context.startActivity(intent)
            true
        } catch (_: Exception) {
            false
        }
    }

    @SuppressLint("WrongConstant", "PrivateApi")
    @JavascriptInterface
    fun expandNotifications(): Boolean {
        return try {
            val sbService = context.getSystemService("statusbar") ?: return false
            val sbClass = Class.forName("android.app.StatusBarManager")
            val expand = sbClass.getMethod("expandNotificationsPanel")
            expand.invoke(sbService)
            true
        } catch (_: Exception) {
            false
        }
    }

    @JavascriptInterface
    fun openDefaultLauncherSettings(): Boolean {
        return try {
            val intent = Intent(Settings.ACTION_HOME_SETTINGS).apply {
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            }
            context.startActivity(intent)
            true
        } catch (_: Exception) {
            try {
                val fallback = Intent(Settings.ACTION_MANAGE_DEFAULT_APPS_SETTINGS).apply {
                    addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                }
                context.startActivity(fallback)
                true
            } catch (_: Exception) {
                false
            }
        }
    }

    @JavascriptInterface
    fun openWallpaperPicker(): Boolean {
        return try {
            val intent = Intent(Intent.ACTION_SET_WALLPAPER).apply {
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            }
            context.startActivity(Intent.createChooser(intent, "Set wallpaper").addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
            true
        } catch (_: Exception) {
            false
        }
    }

    @JavascriptInterface
    fun setSystemWallpaper(dataUrl: String): Boolean {
        return try {
            val b64 = if (dataUrl.contains("base64,")) dataUrl.substringAfter("base64,") else dataUrl
            val bytes = Base64.decode(b64, Base64.DEFAULT)
            val bitmap = BitmapFactory.decodeByteArray(bytes, 0, bytes.size) ?: return false
            val wm = WallpaperManager.getInstance(context)
            wm.setBitmap(bitmap)
            bitmap.recycle()
            mainHandler.post {
                Toast.makeText(context, "System wallpaper updated", Toast.LENGTH_SHORT).show()
            }
            true
        } catch (_: Exception) {
            false
        }
    }

    @JavascriptInterface
    fun openSystemSettings(): Boolean {
        return try {
            val intent = Intent(Settings.ACTION_SETTINGS).apply {
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            }
            context.startActivity(intent)
            true
        } catch (_: Exception) {
            false
        }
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

    fun checkForOtaUpdateAsync(silent: Boolean) {
        val repo = BuildConfig.GITHUB_REPO.trim()
        if (repo.isBlank()) {
            if (!silent) {
                updateStatus = "unavailable"
                updateMessage = "Built locally (no GitHub repo configured)"
            }
            return
        }
        if (updateStatus == "checking" || updateStatus == "downloading") return

        updateStatus = "checking"
        updateMessage = "Checking for updates..."

        Thread {
            try {
                val versionUrl = "https://github.com/$repo/releases/download/launcher-latest/version.json?t=${System.currentTimeMillis()}"
                val conn = (URL(versionUrl).openConnection() as HttpURLConnection).apply {
                    connectTimeout = 10000
                    readTimeout = 12000
                    instanceFollowRedirects = true
                }
                if (conn.responseCode !in 200..299) {
                    updateStatus = if (silent) "idle" else "error"
                    updateMessage = if (silent) "" else "No launcher release found yet"
                    return@Thread
                }
                val body = conn.inputStream.bufferedReader().use { it.readText() }
                val meta = JSONObject(body)
                val remoteSha = meta.optString("sha", "").trim()
                val remoteVersionName = meta.optString("versionName", "")
                val minNativeCode = meta.optInt("minNativeCode", 1)
                val remoteNativeCode = meta.optInt("nativeCode", BuildConfig.VERSION_CODE)

                if (remoteNativeCode > BuildConfig.VERSION_CODE) {
                    apkUpdateUrl = "https://github.com/$repo/releases/download/launcher-latest/Fluix.apk"
                }

                if (remoteSha.isBlank() || remoteSha == activeBundleSha()) {
                    updateStatus = if (hasPendingReload) "ready" else "up_to_date"
                    updateMessage = if (hasPendingReload) {
                        "Update ready — tap Reload to apply"
                    } else {
                        "Up to date (v${BuildConfig.VERSION_NAME})"
                    }
                    return@Thread
                }

                if (minNativeCode > BuildConfig.VERSION_CODE) {
                    updateStatus = "apk_required"
                    updateMessage = "New APK v$remoteVersionName ready on GitHub Releases"
                    apkUpdateUrl = "https://github.com/$repo/releases/download/launcher-latest/Fluix.apk"
                    return@Thread
                }

                updateStatus = "downloading"
                updateMessage = "Downloading update ($remoteSha)..."

                val bundleUrl = "https://github.com/$repo/releases/download/launcher-latest/launcher-web-bundle.zip?t=${System.currentTimeMillis()}"
                val zipConn = (URL(bundleUrl).openConnection() as HttpURLConnection).apply {
                    connectTimeout = 15000
                    readTimeout = 30000
                    instanceFollowRedirects = true
                }
                if (zipConn.responseCode !in 200..299) {
                    updateStatus = if (silent) "idle" else "error"
                    updateMessage = if (silent) "" else "Could not download launcher update"
                    return@Thread
                }

                val stagingDir = File(context.filesDir, "web_ota_staging")
                if (stagingDir.exists()) stagingDir.deleteRecursively()
                stagingDir.mkdirs()
                val stagingCanonical = stagingDir.canonicalPath

                ZipInputStream(BufferedInputStream(zipConn.inputStream)).use { zis ->
                    var entry = zis.nextEntry
                    val buffer = ByteArray(8192)
                    while (entry != null) {
                        val outFile = File(stagingDir, entry.name)
                        if (!outFile.canonicalPath.startsWith(stagingCanonical + File.separator)) {
                            throw SecurityException("Invalid zip entry")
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
                        zis.closeEntry()
                        entry = zis.nextEntry
                    }
                }

                if (!File(stagingDir, "index.html").isFile) {
                    stagingDir.deleteRecursively()
                    updateStatus = "error"
                    updateMessage = "Update bundle missing index.html"
                    return@Thread
                }

                val liveOtaDir = File(context.filesDir, "web_ota")
                val backupDir = File(context.filesDir, "web_ota_backup")
                if (backupDir.exists()) backupDir.deleteRecursively()
                if (liveOtaDir.exists()) liveOtaDir.renameTo(backupDir)
                if (!stagingDir.renameTo(liveOtaDir)) {
                    if (backupDir.exists()) backupDir.renameTo(liveOtaDir)
                    updateStatus = "error"
                    updateMessage = "Could not apply update"
                    return@Thread
                }
                if (backupDir.exists()) backupDir.deleteRecursively()

                updatePrefs.edit().putString("ota_sha", remoteSha).apply()
                hasPendingReload = true
                updateStatus = "ready"
                updateMessage = "Update $remoteSha downloaded — tap Reload"
            } catch (e: Exception) {
                updateStatus = if (silent) "idle" else "error"
                updateMessage = if (silent) "" else (e.message ?: "Update check failed")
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
        mainHandler.post {
            webViewProvider()?.apply {
                clearCache(true)
                reload()
            }
        }
        hasPendingReload = false
        updateStatus = "up_to_date"
        updateMessage = "Updated!"
        return true
    }

    @JavascriptInterface
    fun getPrefsJson(): String {
        return prefsStore.loadJson()
    }

    @JavascriptInterface
    fun savePrefsJson(json: String): Boolean {
        return prefsStore.saveJson(json)
    }

    @JavascriptInterface
    fun verifyStealthPrint(): Boolean {
        return true
    }
}
