package com.glyph.studio

import android.annotation.SuppressLint
import android.app.Activity
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.ImageDecoder
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.provider.OpenableColumns
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.activity.OnBackPressedCallback
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import androidx.core.content.FileProvider
import androidx.core.view.WindowCompat
import androidx.webkit.WebViewAssetLoader
import java.io.File
import java.io.FileInputStream
import java.io.FileOutputStream
import java.net.URLConnection
import kotlin.math.max

open class MainActivity : AppCompatActivity() {

    private var webView: WebView? = null
    private lateinit var glyphBridge: GlyphBridge
    private var filePathCallback: ValueCallback<Array<Uri>>? = null

    protected open fun isPickerLaunch(): Boolean {
        val action = intent?.action ?: return false
        return action == Intent.ACTION_PICK ||
            action == Intent.ACTION_GET_CONTENT ||
            action == "com.novalauncher.ACTION_PICK_ICON" ||
            action == "org.adw.launcher.icons.ACTION_PICK_ICON" ||
            action == "com.anddoes.launcher.ACTION_PICK_ICON" ||
            intent?.getBooleanExtra("glyph_icon_picker", false) == true
    }

    private val pickImageLauncher = registerForActivityResult(
        ActivityResultContracts.StartActivityForResult()
    ) { result ->
        val callback = filePathCallback
        filePathCallback = null
        if (result.resultCode != Activity.RESULT_OK || callback == null) {
            callback?.onReceiveValue(null)
            return@registerForActivityResult
        }

        val uri = result.data?.data
        if (uri == null) {
            callback.onReceiveValue(null)
            return@registerForActivityResult
        }

        Thread {
            val safeUri = normalizeImageUriIfNeeded(uri)
            runOnUiThread {
                callback.onReceiveValue(arrayOf(safeUri))
            }
        }.start()
    }

    private fun getDisplayName(uri: Uri): String {
        return try {
            contentResolver.query(uri, arrayOf(OpenableColumns.DISPLAY_NAME), null, null, null)?.use { cursor ->
                if (cursor.moveToFirst()) {
                    val idx = cursor.getColumnIndex(OpenableColumns.DISPLAY_NAME)
                    if (idx >= 0) cursor.getString(idx) ?: "" else ""
                } else ""
            } ?: ""
        } catch (_: Exception) {
            ""
        }
    }

    private fun guessMimeType(path: String): String {
        return when (path.substringAfterLast('.', "").lowercase()) {
            "html" -> "text/html"
            "js", "mjs" -> "application/javascript"
            "css" -> "text/css"
            "json", "webmanifest" -> "application/json"
            "svg" -> "image/svg+xml"
            "png" -> "image/png"
            "jpg", "jpeg" -> "image/jpeg"
            "webp" -> "image/webp"
            "gif" -> "image/gif"
            "ico" -> "image/x-icon"
            "woff2" -> "font/woff2"
            "woff" -> "font/woff"
            "wasm" -> "application/wasm"
            else -> URLConnection.guessContentTypeFromName(path) ?: "application/octet-stream"
        }
    }

    private fun normalizeImageUriIfNeeded(uri: Uri): Uri {
        return try {
            val mime = (contentResolver.getType(uri) ?: "").lowercase()
            val name = getDisplayName(uri).lowercase()

            // Let SVG pass through directly so WebView JS vector rasterizer handles crisp scaling
            if (mime == "image/svg+xml" || name.endsWith(".svg")) {
                return uri
            }

            val needsFormatConvert = mime.contains("heic") ||
                mime.contains("heif") ||
                mime.contains("tiff") ||
                mime.contains("bmp") ||
                mime.contains("x-icon") ||
                mime.contains("vnd.microsoft.icon") ||
                mime.contains("avif") ||
                mime == "application/octet-stream" ||
                mime.isBlank() ||
                name.endsWith(".heic") ||
                name.endsWith(".heif") ||
                name.endsWith(".tiff") ||
                name.endsWith(".tif") ||
                name.endsWith(".bmp") ||
                name.endsWith(".ico") ||
                name.endsWith(".avif") ||
                name.endsWith(".dng")

            val boundsOpts = BitmapFactory.Options().apply { inJustDecodeBounds = true }
            contentResolver.openInputStream(uri)?.use { stream ->
                BitmapFactory.decodeStream(stream, null, boundsOpts)
            }
            val rawW = boundsOpts.outWidth
            val rawH = boundsOpts.outHeight
            val isOversized = rawW > 2048 || rawH > 2048

            if (!needsFormatConvert && !isOversized && rawW > 0 && rawH > 0) {
                return uri
            }

            val decodedBitmap: Bitmap? = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
                val source = ImageDecoder.createSource(contentResolver, uri)
                ImageDecoder.decodeBitmap(source) { decoder, info, _ ->
                    decoder.allocator = ImageDecoder.ALLOCATOR_SOFTWARE
                    val w = info.size.width
                    val h = info.size.height
                    val maxEdge = max(w, h)
                    if (maxEdge > 2048 && w > 0 && h > 0) {
                        val scale = 2048f / maxEdge.toFloat()
                        decoder.setTargetSize(
                            max(1, (w * scale).toInt()),
                            max(1, (h * scale).toInt())
                        )
                    }
                }
            } else {
                var sample = 1
                if (rawW > 2048 || rawH > 2048) {
                    while ((rawW / sample) > 2048 || (rawH / sample) > 2048) {
                        sample *= 2
                    }
                }
                val decodeOpts = BitmapFactory.Options().apply { inSampleSize = sample }
                contentResolver.openInputStream(uri)?.use { stream ->
                    BitmapFactory.decodeStream(stream, null, decodeOpts)
                }
            }

            if (decodedBitmap == null) return uri

            val outDir = File(cacheDir, "picked_images").apply { mkdirs() }
            outDir.listFiles()?.forEach { old ->
                if (System.currentTimeMillis() - old.lastModified() > 30 * 60 * 1000L) {
                    old.delete()
                }
            }

            val outFile = File(outDir, "picked_${System.currentTimeMillis()}.png")
            FileOutputStream(outFile).use { fos ->
                decodedBitmap.compress(Bitmap.CompressFormat.PNG, 95, fos)
            }
            decodedBitmap.recycle()

            FileProvider.getUriForFile(this, "${packageName}.fileprovider", outFile)
        } catch (_: Exception) {
            uri
        }
    }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        WindowCompat.getInsetsController(window, window.decorView).apply {
            isAppearanceLightStatusBars = false
            isAppearanceLightNavigationBars = false
        }

        val assetsHandler = WebViewAssetLoader.AssetsPathHandler(this)
        val otaRoot = File(filesDir, "web_ota")
        val otaHandler = WebViewAssetLoader.PathHandler { path ->
            try {
                val rel = path.trimStart('/').ifEmpty { "index.html" }
                val candidate = File(otaRoot, rel)
                val rootCanonical = otaRoot.canonicalPath
                if (candidate.canonicalPath.startsWith(rootCanonical + File.separator) && candidate.isFile) {
                    return@PathHandler WebResourceResponse(
                        guessMimeType(rel),
                        "UTF-8",
                        FileInputStream(candidate)
                    )
                }
            } catch (_: Exception) {
                // Fall back to bundled APK assets
            }
            assetsHandler.handle(path)
        }

        val assetLoader = WebViewAssetLoader.Builder()
            .setDomain("appassets.androidplatform.net")
            .addPathHandler("/", otaHandler)
            .build()

        glyphBridge = GlyphBridge(this) { webView }

        val wv = WebView(this).apply {
            setBackgroundColor(0xFF000000.toInt())
            settings.apply {
                javaScriptEnabled = true
                domStorageEnabled = true
                databaseEnabled = true
                allowFileAccess = false
                allowContentAccess = true
                mediaPlaybackRequiresUserGesture = false
                mixedContentMode = WebSettings.MIXED_CONTENT_COMPATIBILITY_MODE
            }

            addJavascriptInterface(glyphBridge, "Android")

            webViewClient = object : WebViewClient() {
                override fun shouldInterceptRequest(
                    view: WebView,
                    request: WebResourceRequest
                ): WebResourceResponse? {
                    if (request.url.host == "appassets.androidplatform.net") {
                        return assetLoader.shouldInterceptRequest(request.url)
                    }
                    return super.shouldInterceptRequest(view, request)
                }

                override fun shouldOverrideUrlLoading(
                    view: WebView,
                    request: WebResourceRequest
                ): Boolean {
                    val host = request.url.host ?: ""
                    if (host != "appassets.androidplatform.net") {
                        glyphBridge.openExternalUrl(request.url.toString())
                        return true
                    }
                    return false
                }
            }

            setDownloadListener { url, _, _, _, _ ->
                if (!url.isNullOrBlank()) {
                    glyphBridge.openExternalUrl(url)
                }
            }

            webChromeClient = object : WebChromeClient() {
                override fun onShowFileChooser(
                    webView: WebView?,
                    filePathCallback: ValueCallback<Array<Uri>>?,
                    fileChooserParams: FileChooserParams?
                ): Boolean {
                    this@MainActivity.filePathCallback?.onReceiveValue(null)
                    this@MainActivity.filePathCallback = filePathCallback
                    return try {
                        val intent = Intent(Intent.ACTION_GET_CONTENT).apply {
                            type = "*/*"
                            addCategory(Intent.CATEGORY_OPENABLE)
                            putExtra(
                                Intent.EXTRA_MIME_TYPES,
                                arrayOf(
                                    "image/*",
                                    "image/heic",
                                    "image/heif",
                                    "image/webp",
                                    "image/avif",
                                    "image/svg+xml",
                                    "image/x-icon",
                                    "image/vnd.microsoft.icon",
                                    "image/bmp",
                                    "image/tiff"
                                )
                            )
                        }
                        pickImageLauncher.launch(Intent.createChooser(intent, "Select image"))
                        true
                    } catch (_: Exception) {
                        this@MainActivity.filePathCallback = null
                        false
                    }
                }
            }
        }

        webView = wv
        setContentView(wv)
        val startUrl = if (isPickerLaunch()) {
            "https://appassets.androidplatform.net/index.html?mode=iconPicker"
        } else {
            "https://appassets.androidplatform.net/index.html"
        }
        wv.loadUrl(startUrl)

        Handler(Looper.getMainLooper()).postDelayed({
            glyphBridge.checkForOtaUpdateAsync(silent = true)
        }, 2500L)

        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                val activeWebView = webView
                if (activeWebView == null) {
                    isEnabled = false
                    onBackPressedDispatcher.onBackPressed()
                    return
                }
                activeWebView.evaluateJavascript(
                    "(window.__glyphGoBack && window.__glyphGoBack()) ? '1' : '0'"
                ) { res ->
                    if (res != "\"1\"" && res != "1") {
                        if (activeWebView.canGoBack()) {
                            activeWebView.goBack()
                        } else {
                            isEnabled = false
                            onBackPressedDispatcher.onBackPressed()
                        }
                    }
                }
            }
        })
    }

    override fun onWindowFocusChanged(hasFocus: Boolean) {
        super.onWindowFocusChanged(hasFocus)
        if (hasFocus) {
            GlyphBridge.notifyHostFocused()
            GlyphWidgetProvider.refreshWidgetsForActiveLauncher(this)
        }
    }

    override fun onDestroy() {
        filePathCallback?.onReceiveValue(null)
        filePathCallback = null
        super.onDestroy()
    }
}
