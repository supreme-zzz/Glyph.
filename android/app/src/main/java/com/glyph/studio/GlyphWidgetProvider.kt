package com.glyph.studio

import android.app.AlarmManager
import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.PorterDuff
import android.graphics.PorterDuffXfermode
import android.graphics.RadialGradient
import android.graphics.Rect
import android.graphics.RectF
import android.graphics.Shader
import android.graphics.Typeface
import android.os.BatteryManager
import android.os.Bundle
import android.text.Layout
import android.text.StaticLayout
import android.text.TextPaint
import android.util.Base64
import android.util.TypedValue
import android.view.View
import android.widget.RemoteViews
import org.json.JSONObject
import java.io.File
import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Locale

open class GlyphWidgetProvider : AppWidgetProvider() {

    protected open val providerSizeTag: String = "2x2"

    override fun onReceive(context: Context, intent: Intent) {
        super.onReceive(context, intent)
        when (intent.action) {
            ACTION_WIDGET_PINNED -> {
                val appWidgetId = intent.getIntExtra(
                    AppWidgetManager.EXTRA_APPWIDGET_ID,
                    AppWidgetManager.INVALID_APPWIDGET_ID
                )
                val sizeHint = intent.getStringExtra(EXTRA_SIZE) ?: providerSizeTag
                if (appWidgetId != AppWidgetManager.INVALID_APPWIDGET_ID) {
                    bindPendingToWidgetId(context, appWidgetId, sizeHint)
                    val mgr = AppWidgetManager.getInstance(context)
                    updateWidgets(context, mgr, intArrayOf(appWidgetId), sizeHint)
                }
                schedulePeriodicRefresh(context)
                GlyphBridge.notifyPinConfirmed("widget")
            }

            ACTION_WIDGET_TICK,
            Intent.ACTION_POWER_CONNECTED,
            Intent.ACTION_POWER_DISCONNECTED,
            Intent.ACTION_BATTERY_LOW,
            Intent.ACTION_BATTERY_OKAY,
            Intent.ACTION_TIME_CHANGED,
            Intent.ACTION_DATE_CHANGED,
            Intent.ACTION_TIMEZONE_CHANGED -> {
                refreshAllWidgets(context)
            }
        }
    }

    override fun onUpdate(
        context: Context,
        appWidgetManager: AppWidgetManager,
        appWidgetIds: IntArray
    ) {
        updateWidgets(context, appWidgetManager, appWidgetIds, providerSizeTag)
        schedulePeriodicRefresh(context)
    }

    override fun onAppWidgetOptionsChanged(
        context: Context,
        appWidgetManager: AppWidgetManager,
        appWidgetId: Int,
        newOptions: Bundle
    ) {
        super.onAppWidgetOptionsChanged(context, appWidgetManager, appWidgetId, newOptions)
        updateWidgets(context, appWidgetManager, intArrayOf(appWidgetId), providerSizeTag)
    }

    override fun onDeleted(context: Context, appWidgetIds: IntArray) {
        val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE).edit()
        for (id in appWidgetIds) {
            prefs.remove("bound_$id")
            prefs.remove("config_$id")
            prefs.remove("size_$id")
            prefs.remove("launcher_$id")
            File(context.filesDir, "widget_$id.png").delete()
        }
        prefs.apply()
        if (allWidgetIds(context).isEmpty()) {
            cancelPeriodicRefresh(context)
        }
    }

    override fun onDisabled(context: Context) {
        super.onDisabled(context)
        if (allWidgetIds(context).isEmpty()) {
            cancelPeriodicRefresh(context)
        }
    }

    companion object {
        const val ACTION_WIDGET_PINNED = "com.glyph.studio.ACTION_WIDGET_PINNED"
        const val ACTION_WIDGET_TICK = "com.glyph.studio.ACTION_WIDGET_TICK"
        const val EXTRA_SIZE = "com.glyph.studio.EXTRA_WIDGET_SIZE"
        const val PREFS_NAME = "glyph_widgets"

        private val PROVIDER_CLASSES = listOf(
            GlyphWidget2x1Provider::class.java to "2x1",
            GlyphWidgetProvider::class.java to "2x2",
            GlyphWidget4x1Provider::class.java to "4x1",
            GlyphWidget4x2Provider::class.java to "4x2"
        )

        fun providerClassForSize(size: String): Class<out GlyphWidgetProvider> {
            return when (size) {
                "2x1" -> GlyphWidget2x1Provider::class.java
                "4x1" -> GlyphWidget4x1Provider::class.java
                "4x2" -> GlyphWidget4x2Provider::class.java
                else -> GlyphWidgetProvider::class.java
            }
        }

        fun allWidgetIds(context: Context): IntArray {
            val mgr = AppWidgetManager.getInstance(context)
            val list = mutableListOf<Int>()
            for ((cls, _) in PROVIDER_CLASSES) {
                list.addAll(mgr.getAppWidgetIds(ComponentName(context, cls)).toList())
            }
            return list.toIntArray()
        }

        fun countWidgetsForLauncher(context: Context, launcherKey: String): Int {
            val mgr = AppWidgetManager.getInstance(context)
            val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            var count = 0
            for ((cls, _) in PROVIDER_CLASSES) {
                val ids = mgr.getAppWidgetIds(ComponentName(context, cls))
                for (id in ids) {
                    val owner = prefs.getString("launcher_$id", null)
                    if (owner == null || owner == launcherKey) count++
                }
            }
            return count
        }

        fun refreshAllWidgets(context: Context) {
            val mgr = AppWidgetManager.getInstance(context)
            for ((cls, sizeTag) in PROVIDER_CLASSES) {
                val ids = mgr.getAppWidgetIds(ComponentName(context, cls))
                if (ids.isNotEmpty()) {
                    updateWidgets(context, mgr, ids, sizeTag)
                }
            }
        }

        fun refreshWidgetsForActiveLauncher(context: Context) {
            val mgr = AppWidgetManager.getInstance(context)
            val activeKey = GlyphIconWidgetProvider.activeLauncherKey(context)
            val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            for ((cls, sizeTag) in PROVIDER_CLASSES) {
                val ids = mgr.getAppWidgetIds(ComponentName(context, cls))
                val matching = ids.filter { id ->
                    val owner = prefs.getString("launcher_$id", null)
                    owner == null || owner == activeKey
                }.toIntArray()
                if (matching.isNotEmpty()) {
                    updateWidgets(context, mgr, matching, sizeTag)
                }
            }
        }

        fun schedulePeriodicRefresh(context: Context) {
            val ids = allWidgetIds(context)
            if (ids.isEmpty()) {
                cancelPeriodicRefresh(context)
                return
            }
            val am = context.getSystemService(Context.ALARM_SERVICE) as? AlarmManager ?: return
            val pi = tickPendingIntent(context) ?: return
            val intervalMs = 60_000L
            am.cancel(pi)
            am.setInexactRepeating(
                AlarmManager.RTC,
                System.currentTimeMillis() + intervalMs,
                intervalMs,
                pi
            )
        }

        private fun cancelPeriodicRefresh(context: Context) {
            val am = context.getSystemService(Context.ALARM_SERVICE) as? AlarmManager ?: return
            val pi = tickPendingIntent(context) ?: return
            am.cancel(pi)
        }

        private fun tickPendingIntent(context: Context): PendingIntent? {
            val intent = Intent(context, GlyphWidgetProvider::class.java).apply {
                action = ACTION_WIDGET_TICK
            }
            return PendingIntent.getBroadcast(
                context,
                91042,
                intent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
        }

        private fun bindPendingToWidgetId(context: Context, appWidgetId: Int, sizeHint: String) {
            val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            val targetFile = File(context.filesDir, "widget_$appWidgetId.png")
            val activeKey = GlyphIconWidgetProvider.activeLauncherKey(context)
            val ownerKey = prefs.getString("launcher_$appWidgetId", null) ?: activeKey

            if (!prefs.contains("launcher_$appWidgetId")) {
                prefs.edit().putString("launcher_$appWidgetId", ownerKey).apply()
            }

            // Protect already-placed/legacy widgets from ever falling back to another launcher's latest widget
            if (targetFile.exists() && !prefs.contains("config_$appWidgetId")) {
                val lockedLegacy = JSONObject().apply {
                    put("type", "photo")
                    put("size", sizeHint)
                }.toString()
                prefs.edit()
                    .putBoolean("bound_$appWidgetId", true)
                    .putString("size_$appWidgetId", sizeHint)
                    .putString("config_$appWidgetId", lockedLegacy)
                    .apply()
                return
            }

            if (!prefs.contains("config_$appWidgetId")) {
                val cfgJson = prefs.getString("pending_config__${ownerKey}__$sizeHint", null)
                    ?: (if (ownerKey == activeKey) prefs.getString("pending_config_$sizeHint", null) else null)
                    ?: prefs.getString("latest_config__${ownerKey}__$sizeHint", null)
                    ?: (if (ownerKey == activeKey) prefs.getString("latest_config_$sizeHint", null) else null)
                    ?: (if (ownerKey == activeKey) prefs.getString("latest_widget", null) else null)
                if (!cfgJson.isNullOrBlank()) {
                    prefs.edit()
                        .putString("config_$appWidgetId", cfgJson)
                        .putString("size_$appWidgetId", sizeHint)
                        .remove("pending_config__${ownerKey}__$sizeHint")
                        .remove("pending_config_$sizeHint")
                        .apply()
                }
            }

            if (prefs.getBoolean("bound_$appWidgetId", false) || targetFile.exists()) {
                return
            }

            val scopedPending = File(context.filesDir, "pending_widget__${ownerKey}__$sizeHint.png")
            val scopedLatest = File(context.filesDir, "widget_latest__${ownerKey}__$sizeHint.png")
            val sizePending = File(context.filesDir, "pending_widget_$sizeHint.png")
            val genericPending = File(context.filesDir, "pending_widget.png")
            val sizeLatest = File(context.filesDir, "widget_latest_$sizeHint.png")
            val latestFile = File(context.filesDir, "widget_latest.png")

            val candidates = if (ownerKey == activeKey) {
                listOf(scopedPending, sizePending, genericPending, scopedLatest, sizeLatest, latestFile)
            } else {
                listOf(scopedPending, scopedLatest)
            }
            val source = candidates.firstOrNull { it.exists() }
            if (source != null) {
                source.copyTo(targetFile, overwrite = true)
                if (source == scopedPending || source == sizePending || source == genericPending) {
                    source.delete()
                }
                prefs.edit().putBoolean("bound_$appWidgetId", true).apply()
            }
        }

        private fun parseColorSafe(hex: String?, fallback: Int): Int {
            if (hex.isNullOrBlank()) return fallback
            return try {
                Color.parseColor(hex.trim())
            } catch (_: Exception) {
                fallback
            }
        }

        private fun isLightColor(color: Int): Boolean {
            val r = Color.red(color) / 255.0
            val g = Color.green(color) / 255.0
            val b = Color.blue(color) / 255.0
            val lum = 0.2126 * r + 0.7152 * g + 0.0722 * b
            return lum > 0.62
        }

        private fun readLiveBattery(context: Context): Pair<Int, Boolean> {
            var level = -1
            var charging = false
            try {
                val filter = IntentFilter(Intent.ACTION_BATTERY_CHANGED)
                val sticky = context.registerReceiver(null, filter)
                if (sticky != null) {
                    val rawLevel = sticky.getIntExtra(BatteryManager.EXTRA_LEVEL, -1)
                    val scale = sticky.getIntExtra(BatteryManager.EXTRA_SCALE, 100)
                    if (rawLevel >= 0 && scale > 0) {
                        level = ((rawLevel * 100f) / scale).toInt().coerceIn(0, 100)
                    }
                    val status = sticky.getIntExtra(BatteryManager.EXTRA_STATUS, -1)
                    val plugged = sticky.getIntExtra(BatteryManager.EXTRA_PLUGGED, 0)
                    charging = status == BatteryManager.BATTERY_STATUS_CHARGING ||
                        status == BatteryManager.BATTERY_STATUS_FULL ||
                        plugged != 0
                }
                if (level < 0) {
                    val bm = context.getSystemService(Context.BATTERY_SERVICE) as BatteryManager
                    level = bm.getIntProperty(BatteryManager.BATTERY_PROPERTY_CAPACITY).coerceIn(0, 100)
                    charging = bm.isCharging
                }
            } catch (_: Exception) {
                if (level < 0) level = 100
            }
            return level.coerceIn(0, 100) to charging
        }

        private fun computeCountdownDays(dateStr: String, mode: String): Int {
            return try {
                val sdf = SimpleDateFormat("yyyy-MM-dd", Locale.US).apply {
                    isLenient = false
                }
                val parsed = sdf.parse(dateStr.trim()) ?: return 0
                val targetCal = Calendar.getInstance().apply {
                    time = parsed
                    set(Calendar.HOUR_OF_DAY, 0)
                    set(Calendar.MINUTE, 0)
                    set(Calendar.SECOND, 0)
                    set(Calendar.MILLISECOND, 0)
                }
                val todayCal = Calendar.getInstance().apply {
                    set(Calendar.HOUR_OF_DAY, 0)
                    set(Calendar.MINUTE, 0)
                    set(Calendar.SECOND, 0)
                    set(Calendar.MILLISECOND, 0)
                }
                val diffMs = targetCal.timeInMillis - todayCal.timeInMillis
                val diffDays = Math.round(diffMs.toDouble() / 86_400_000.0).toInt()
                if (mode == "since") maxOf(0, -diffDays) else maxOf(0, diffDays)
            } catch (_: Exception) {
                0
            }
        }

        private fun resolveCanvasSizePx(
            context: Context,
            options: Bundle?,
            sizeTag: String
        ): Pair<Int, Int> {
            val defaultDims = when (sizeTag) {
                "2x1" -> 600 to 300
                "4x1" -> 1200 to 300
                "4x2" -> 1200 to 600
                else -> 600 to 600
            }
            if (options == null) return defaultDims
            val minW = options.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, 0)
            val minH = options.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT, 0)
            if (minW <= 20 || minH <= 20) return defaultDims

            val density = context.resources.displayMetrics.density
            val scale = 1.6f * density
            var w = (minW * scale).toInt().coerceIn(220, 1280)
            var h = (minH * scale).toInt().coerceIn(110, 800)
            if (w * h > 850_000) {
                val shrink = Math.sqrt(850_000.0 / (w * h)).toFloat()
                w = maxOf(180, (w * shrink).toInt())
                h = maxOf(100, (h * shrink).toInt())
            }
            return w to h
        }

        private fun renderCardBackdropBitmap(
            w: Int,
            h: Int,
            surface: String,
            corners: String,
            rimBorder: Boolean,
            accentColor: Int,
            wallpaperBgColor: Int,
            wallpaperGlowColor: Int
        ): Bitmap {
            val bitmap = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
            val canvas = Canvas(bitmap)
            val minSide = minOf(w, h).toFloat()
            val cornerRatio = when (corners) {
                "pill" -> 0.24f
                "square" -> 0.06f
                else -> 0.16f
            }
            val radius = minSide * cornerRatio
            val rect = RectF(0f, 0f, w.toFloat(), h.toFloat())

            val clipPaint = Paint(Paint.ANTI_ALIAS_FLAG)
            canvas.drawRoundRect(rect, radius, radius, clipPaint)

            val fillPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                xfermode = PorterDuffXfermode(PorterDuff.Mode.SRC_IN)
            }
            when (surface) {
                "oled" -> {
                    fillPaint.color = Color.BLACK
                    canvas.drawRect(rect, fillPaint)
                }
                "chalk" -> {
                    fillPaint.color = Color.parseColor("#F4F4F6")
                    canvas.drawRect(rect, fillPaint)
                }
                "accent" -> {
                    fillPaint.color = accentColor
                    canvas.drawRect(rect, fillPaint)
                }
                "wallpaper" -> {
                    fillPaint.color = wallpaperBgColor
                    canvas.drawRect(rect, fillPaint)
                    val glowPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                        xfermode = PorterDuffXfermode(PorterDuff.Mode.SRC_ATOP)
                        shader = RadialGradient(
                            w * 0.25f,
                            h * 0.25f,
                            maxOf(w, h) * 0.85f,
                            Color.argb(
                                120,
                                Color.red(wallpaperGlowColor),
                                Color.green(wallpaperGlowColor),
                                Color.blue(wallpaperGlowColor)
                            ),
                            Color.TRANSPARENT,
                            Shader.TileMode.CLAMP
                        )
                    }
                    canvas.drawRect(rect, glowPaint)
                }
                else -> {
                    fillPaint.color = Color.parseColor("#151517")
                    canvas.drawRect(rect, fillPaint)
                }
            }

            if (rimBorder) {
                val isLightBg = surface == "chalk" || (surface == "accent" && isLightColor(accentColor))
                val strokePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                    style = Paint.Style.STROKE
                    strokeWidth = maxOf(2f, minSide * 0.012f)
                    color = if (isLightBg) Color.argb(56, 11, 11, 12) else Color.argb(72, 255, 255, 255)
                }
                val half = strokePaint.strokeWidth / 2f
                canvas.drawRoundRect(
                    RectF(half, half, w - half, h - half),
                    maxOf(4f, radius - half),
                    maxOf(4f, radius - half),
                    strokePaint
                )
            }
            return bitmap
        }

        private fun buildDynamicTypeface(fontStyle: String, bold: Boolean = true): Typeface {
            val base = when (fontStyle) {
                "serif" -> Typeface.SERIF
                "mono" -> Typeface.MONOSPACE
                else -> Typeface.SANS_SERIF
            }
            return Typeface.create(base, if (bold) Typeface.BOLD else Typeface.NORMAL)
        }

        private fun loadStaticPhotoBitmap(
            context: Context,
            appWidgetId: Int,
            sizeTag: String,
            ownerKey: String,
            activeKey: String,
            cfgJson: JSONObject?
        ): Bitmap? {
            return try {
                val specificFile = File(context.filesDir, "widget_$appWidgetId.png")
                val scopedLatest = File(context.filesDir, "widget_latest__${ownerKey}__$sizeTag.png")
                val sizeLatest = File(context.filesDir, "widget_latest_$sizeTag.png")
                val fallbackFile = File(context.filesDir, "widget_latest.png")
                val chosen = when {
                    specificFile.exists() -> specificFile
                    scopedLatest.exists() -> scopedLatest
                    ownerKey == activeKey && sizeLatest.exists() -> sizeLatest
                    ownerKey == activeKey && fallbackFile.exists() -> fallbackFile
                    else -> null
                }
                if (chosen != null) {
                    BitmapFactory.decodeFile(chosen.absolutePath)
                } else {
                    val raw = cfgJson?.optString("imageBase64", "") ?: ""
                    if (raw.isBlank()) return null
                    val b64 = if (raw.contains("base64,")) raw.substringAfter("base64,") else raw
                    val bytes = Base64.decode(b64, Base64.DEFAULT)
                    BitmapFactory.decodeByteArray(bytes, 0, bytes.size)
                }
            } catch (_: Exception) {
                null
            }
        }

        private fun renderDynamicCanvasWidget(
            context: Context,
            w: Int,
            h: Int,
            type: String,
            sizeTag: String,
            cfg: JSONObject,
            photoFallback: Bitmap?
        ): Bitmap {
            val surface = cfg.optString("surface", "matte")
            val corners = cfg.optString("corners", "squircle")
            val fontStyle = cfg.optString("fontStyle", "rounded")
            val paddingPct = cfg.optInt("padding", 0).coerceIn(0, 40)
            val rimBorder = cfg.optBoolean("rimBorder", true)
            val useAccentText = cfg.optBoolean("useAccentText", false)

            val accentColor = parseColorSafe(cfg.optString("accentHex", ""), Color.WHITE)
            val onAccentColor = parseColorSafe(
                cfg.optString("onAccentHex", ""),
                if (isLightColor(accentColor)) Color.BLACK else Color.WHITE
            )
            val wallpaperBgColor = parseColorSafe(cfg.optString("wallpaperBgHex", ""), Color.parseColor("#0B0B0E"))
            val wallpaperGlowColor = parseColorSafe(cfg.optString("wallpaperGlowHex", ""), accentColor)

            val bitmap = renderCardBackdropBitmap(
                w,
                h,
                surface,
                corners,
                rimBorder,
                accentColor,
                wallpaperBgColor,
                wallpaperGlowColor
            )

            // For photo widgets, clip and center-crop the high-res exported photo PNG cleanly
            if (type == "photo" && photoFallback != null) {
                val canvas = Canvas(bitmap)
                val minSide = minOf(w, h).toFloat()
                val cornerRatio = when (corners) {
                    "pill" -> 0.24f
                    "square" -> 0.06f
                    else -> 0.16f
                }
                val radius = minSide * cornerRatio
                val inset = (paddingPct / 100f) * minSide
                val dstRect = RectF(inset, inset, w - inset, h - inset)

                val outPhoto = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
                val pc = Canvas(outPhoto)
                val maskPaint = Paint(Paint.ANTI_ALIAS_FLAG)
                pc.drawRoundRect(dstRect, maxOf(6f, radius - inset * 0.4f), maxOf(6f, radius - inset * 0.4f), maskPaint)
                maskPaint.xfermode = PorterDuffXfermode(PorterDuff.Mode.SRC_IN)
                val srcRatio = photoFallback.width.toFloat() / maxOf(1, photoFallback.height)
                val dstRatio = dstRect.width() / maxOf(1f, dstRect.height())
                val srcRect = if (srcRatio > dstRatio) {
                    val cropW = (photoFallback.height * dstRatio).toInt().coerceAtLeast(1)
                    val left = (photoFallback.width - cropW) / 2
                    Rect(left, 0, left + cropW, photoFallback.height)
                } else {
                    val cropH = (photoFallback.width / dstRatio).toInt().coerceAtLeast(1)
                    val top = (photoFallback.height - cropH) / 2
                    Rect(0, top, photoFallback.width, top + cropH)
                }
                pc.drawBitmap(photoFallback, srcRect, dstRect, maskPaint)
                photoFallback.recycle()
                canvas.drawBitmap(outPhoto, 0f, 0f, null)
                outPhoto.recycle()

                if (rimBorder) {
                    val isLightBg = surface == "chalk" || (surface == "accent" && isLightColor(accentColor))
                    val strokePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                        style = Paint.Style.STROKE
                        strokeWidth = maxOf(2f, minSide * 0.012f)
                        color = if (isLightBg) Color.argb(56, 11, 11, 12) else Color.argb(72, 255, 255, 255)
                    }
                    val half = strokePaint.strokeWidth / 2f
                    canvas.drawRoundRect(
                        RectF(half, half, w - half, h - half),
                        maxOf(4f, radius - half),
                        maxOf(4f, radius - half),
                        strokePaint
                    )
                }
                return bitmap
            }

            val canvas = Canvas(bitmap)
            val minSide = minOf(w, h).toFloat()
            val pad = (minSide * 0.11f) + (paddingPct / 100f) * minSide * 0.6f
            val isLightBg = surface == "chalk" || (surface == "accent" && isLightColor(accentColor))
            val fgPrimary = if (isLightBg) Color.parseColor("#0B0B0C") else Color.WHITE
            val fgMuted = if (isLightBg) Color.argb(155, 11, 11, 12) else Color.argb(158, 255, 255, 255)
            val accentFg = when {
                surface == "accent" -> onAccentColor
                useAccentText -> accentColor
                else -> fgPrimary
            }
            val highlightColor = if (surface == "accent") fgPrimary else accentColor
            val boldTf = buildDynamicTypeface(fontStyle, bold = true)
            val regTf = buildDynamicTypeface(fontStyle, bold = false)
            val now = Calendar.getInstance()
            val isWide = sizeTag == "4x1" || sizeTag == "4x2" || w > h * 1.6f
            val isShort = sizeTag == "2x1" || sizeTag == "4x1"

            when (type) {
                "clock" -> {
                    // Analog clock (digital clocks use live TextClock RemoteViews layout)
                    val showDate = cfg.optBoolean("showDate", true)
                    val hasSideDate = isWide && showDate
                    val cx = if (hasSideDate) w * 0.34f else w / 2f
                    val cy = h / 2f
                    val r = (minSide - pad * 1.7f) * 0.45f

                    val ringPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                        style = Paint.Style.STROKE
                        strokeWidth = maxOf(2f, r * 0.06f)
                        color = if (isLightBg) Color.argb(46, 0, 0, 0) else Color.argb(56, 255, 255, 255)
                    }
                    canvas.drawCircle(cx, cy, r, ringPaint)

                    val tickPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                        strokeCap = Paint.Cap.ROUND
                        color = if (isLightBg) Color.argb(95, 0, 0, 0) else Color.argb(95, 255, 255, 255)
                    }
                    for (deg in 0 until 360 step 30) {
                        val rad = Math.toRadians(deg.toDouble())
                        val outer = r * 0.88f
                        val inner = if (deg % 90 == 0) r * 0.72f else r * 0.80f
                        tickPaint.strokeWidth = if (deg % 90 == 0) maxOf(2f, r * 0.055f) else maxOf(1.5f, r * 0.032f)
                        canvas.drawLine(
                            cx + (Math.sin(rad) * inner).toFloat(),
                            cy - (Math.cos(rad) * inner).toFloat(),
                            cx + (Math.sin(rad) * outer).toFloat(),
                            cy - (Math.cos(rad) * outer).toFloat(),
                            tickPaint
                        )
                    }

                    val hourAngle = ((now.get(Calendar.HOUR) + now.get(Calendar.MINUTE) / 60.0) * Math.PI / 6.0) - Math.PI / 2.0
                    val minAngle = (now.get(Calendar.MINUTE) * Math.PI / 30.0) - Math.PI / 2.0

                    val handPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                        color = fgPrimary
                        strokeCap = Paint.Cap.ROUND
                        strokeWidth = maxOf(3f, r * 0.095f)
                    }
                    canvas.drawLine(
                        cx,
                        cy,
                        cx + (Math.cos(hourAngle) * r * 0.54).toFloat(),
                        cy + (Math.sin(hourAngle) * r * 0.54).toFloat(),
                        handPaint
                    )
                    handPaint.strokeWidth = maxOf(2f, r * 0.062f)
                    canvas.drawLine(
                        cx,
                        cy,
                        cx + (Math.cos(minAngle) * r * 0.78).toFloat(),
                        cy + (Math.sin(minAngle) * r * 0.78).toFloat(),
                        handPaint
                    )

                    val dotPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = highlightColor }
                    canvas.drawCircle(cx, cy, maxOf(3.5f, r * 0.085f), dotPaint)

                    if (hasSideDate) {
                        val weekdayStr = SimpleDateFormat("EEEE", Locale.getDefault()).format(now.time)
                        val monthDayStr = SimpleDateFormat("MMM d", Locale.getDefault()).format(now.time)
                        val textX = cx + r + minSide * 0.10f
                        val labelPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                            color = fgPrimary
                            typeface = boldTf
                            textSize = minSide * (if (isShort) 0.14f else 0.10f)
                        }
                        canvas.drawText(weekdayStr, textX, cy - minSide * 0.02f, labelPaint)
                        labelPaint.color = fgMuted
                        labelPaint.typeface = regTf
                        labelPaint.textSize = minSide * (if (isShort) 0.11f else 0.08f)
                        canvas.drawText(monthDayStr, textX, cy + minSide * 0.12f, labelPaint)
                    }
                }

                "battery" -> {
                    val (level, charging) = readLiveBattery(context)
                    val topPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                        color = fgMuted
                        typeface = boldTf
                        textSize = minSide * (if (isShort) 0.095f else 0.075f)
                        letterSpacing = 0.06f
                    }
                    val topText = if (charging) "CHARGING" else "BATTERY"
                    canvas.drawText(topText, pad, pad + topPaint.textSize * 0.85f, topPaint)

                    val valPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                        color = accentFg
                        typeface = boldTf
                        textSize = minSide * (if (isShort) 0.28f else 0.23f)
                    }
                    val valY = if (isShort) h * 0.56f else h * 0.54f
                    canvas.drawText("$level%", pad, valY + valPaint.textSize * 0.34f, valPaint)

                    val barH = maxOf(10f, minSide * 0.052f)
                    val barY = h - pad - barH
                    val barW = maxOf(40f, w - pad * 2f)
                    val barR = barH / 2f
                    val trackPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                        color = if (isLightBg) Color.argb(34, 0, 0, 0) else Color.argb(38, 255, 255, 255)
                    }
                    canvas.drawRoundRect(RectF(pad, barY, pad + barW, barY + barH), barR, barR, trackPaint)

                    val fillW = maxOf(barH, (barW * level) / 100f)
                    val barPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = highlightColor }
                    canvas.drawRoundRect(RectF(pad, barY, pad + fillW, barY + barH), barR, barR, barPaint)
                }

                "countdown" -> {
                    val mode = cfg.optString("countdownMode", "until")
                    val dateStr = cfg.optString("countdownDate", "")
                    val title = cfg.optString("countdownTitle", "Milestone").ifBlank { "Milestone" }
                    val days = computeCountdownDays(dateStr, mode)

                    val tagPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                        color = fgMuted
                        typeface = boldTf
                        textSize = minSide * (if (isShort) 0.09f else 0.072f)
                        letterSpacing = 0.07f
                    }
                    val headerText = if (mode == "since") "STREAK" else "COUNTDOWN"
                    canvas.drawText(headerText, pad, pad + tagPaint.textSize * 0.85f, tagPaint)

                    val numStr = "$days"
                    val numPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                        color = accentFg
                        typeface = boldTf
                        textSize = minSide * (if (isShort) 0.33f else 0.27f)
                    }
                    val numY = h * 0.54f + numPaint.textSize * 0.34f
                    canvas.drawText(numStr, pad, numY, numPaint)

                    val numWidth = numPaint.measureText(numStr)
                    val unitPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                        color = fgMuted
                        typeface = regTf
                        textSize = minSide * (if (isShort) 0.105f else 0.082f)
                    }
                    canvas.drawText(if (days == 1) "day" else "days", pad + numWidth + minSide * 0.03f, numY, unitPaint)

                    val titlePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                        color = fgPrimary
                        typeface = boldTf
                        textSize = minSide * (if (isShort) 0.105f else 0.082f)
                    }
                    canvas.drawText(title, pad, h - pad, titlePaint)
                }

                "calendar" -> {
                    val monthStr = SimpleDateFormat("MMM", Locale.getDefault()).format(now.time).uppercase(Locale.getDefault())
                    val dayNum = now.get(Calendar.DAY_OF_MONTH).toString()
                    val weekdayStr = SimpleDateFormat("EEE", Locale.getDefault()).format(now.time)
                    val showWeek = cfg.optBoolean("calendarShowWeek", true) || isWide

                    val monthPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                        color = highlightColor
                        typeface = boldTf
                        textSize = minSide * (if (isShort) 0.09f else 0.075f)
                        letterSpacing = 0.05f
                    }
                    val dayPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                        color = accentFg
                        typeface = boldTf
                        textSize = minSide * (if (isShort) 0.31f else 0.27f)
                    }
                    val weekPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                        color = fgMuted
                        typeface = regTf
                        textSize = minSide * (if (isShort) 0.095f else 0.08f)
                    }

                    val cy = h / 2f
                    canvas.drawText(monthStr, pad, cy - dayPaint.textSize * 0.48f, monthPaint)
                    canvas.drawText(dayNum, pad, cy + dayPaint.textSize * 0.35f, dayPaint)
                    canvas.drawText(weekdayStr, pad, cy + dayPaint.textSize * 0.35f + weekPaint.textSize * 1.25f, weekPaint)

                    if (showWeek && w >= h * 1.35f) {
                        val leftColW = maxOf(dayPaint.measureText(dayNum), minSide * 0.38f) + minSide * 0.14f
                        val gridLeft = pad + leftColW
                        val gridW = maxOf(100f, w - pad - gridLeft)
                        val cellW = gridW / 7f

                        val weekStart = (now.clone() as Calendar).apply {
                            set(Calendar.DAY_OF_WEEK, firstDayOfWeek)
                        }
                        val todayDay = now.get(Calendar.DAY_OF_YEAR)
                        val todayYear = now.get(Calendar.YEAR)

                        val letterPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                            color = fgMuted
                            typeface = boldTf
                            textAlign = Paint.Align.CENTER
                            textSize = minSide * (if (isShort) 0.08f else 0.065f)
                        }
                        val dateNumPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                            typeface = boldTf
                            textAlign = Paint.Align.CENTER
                            textSize = minSide * (if (isShort) 0.095f else 0.078f)
                        }
                        val pillPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = highlightColor }

                        for (i in 0 until 7) {
                            val d = (weekStart.clone() as Calendar).apply { add(Calendar.DAY_OF_YEAR, i) }
                            val cx = gridLeft + cellW * (i + 0.5f)
                            val dowLetter = SimpleDateFormat("EEE", Locale.getDefault())
                                .format(d.time)
                                .take(1)
                                .uppercase(Locale.getDefault())
                            canvas.drawText(dowLetter, cx, cy - minSide * 0.07f, letterPaint)

                            val isToday = d.get(Calendar.DAY_OF_YEAR) == todayDay && d.get(Calendar.YEAR) == todayYear
                            val numCenterY = cy + minSide * 0.10f
                            if (isToday) {
                                val rPill = minSide * (if (isShort) 0.105f else 0.085f)
                                canvas.drawCircle(cx, numCenterY, rPill, pillPaint)
                                dateNumPaint.color = if (surface == "accent") accentColor else onAccentColor
                            } else {
                                dateNumPaint.color = fgPrimary
                            }
                            canvas.drawText(
                                d.get(Calendar.DAY_OF_MONTH).toString(),
                                cx,
                                numCenterY + dateNumPaint.textSize * 0.35f,
                                dateNumPaint
                            )
                        }
                    }
                }

                "note" -> {
                    val noteTitle = cfg.optString("noteTitle", "NOTE").ifBlank { "NOTE" }.uppercase(Locale.getDefault())
                    val noteBody = cfg.optString("noteBody", "Tap to write your daily reminder.")

                    val titlePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                        color = highlightColor
                        typeface = boldTf
                        textSize = minSide * (if (isShort) 0.09f else 0.072f)
                        letterSpacing = 0.07f
                    }
                    canvas.drawText(noteTitle, pad, pad + titlePaint.textSize * 0.85f, titlePaint)

                    val bodyPaint = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
                        color = accentFg
                        typeface = boldTf
                        textSize = minSide * (if (isShort) 0.135f else 0.108f)
                    }
                    val availW = maxOf(80, (w - pad * 2f).toInt())
                    val staticLayout = StaticLayout.Builder.obtain(
                        noteBody,
                        0,
                        noteBody.length,
                        bodyPaint,
                        availW
                    )
                        .setAlignment(Layout.Alignment.ALIGN_NORMAL)
                        .setLineSpacing(0f, 1.18f)
                        .setMaxLines(if (isShort) 2 else 4)
                        .build()

                    canvas.save()
                    canvas.translate(pad, pad + titlePaint.textSize * 1.45f)
                    staticLayout.draw(canvas)
                    canvas.restore()
                }
            }

            photoFallback?.recycle()
            return bitmap
        }

        fun updateWidgets(
            context: Context,
            appWidgetManager: AppWidgetManager,
            appWidgetIds: IntArray,
            sizeTag: String
        ) {
            val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            val activeKey = GlyphIconWidgetProvider.activeLauncherKey(context)
            val latestGeneric = prefs.getString("latest_widget", null)

            for (appWidgetId in appWidgetIds) {
                bindPendingToWidgetId(context, appWidgetId, sizeTag)

                val ownerKey = prefs.getString("launcher_$appWidgetId", null) ?: activeKey
                val scopedLatest = prefs.getString("latest_config__${ownerKey}__$sizeTag", null)
                val cfgRaw = prefs.getString("config_$appWidgetId", null)
                    ?: scopedLatest
                    ?: if (ownerKey == activeKey) {
                        prefs.getString("latest_config_$sizeTag", null) ?: latestGeneric
                    } else {
                        null
                    }
                val cfgJson = try {
                    if (!cfgRaw.isNullOrBlank()) JSONObject(cfgRaw) else JSONObject()
                } catch (_: Exception) {
                    JSONObject()
                }

                val effectiveSize = prefs.getString("size_$appWidgetId", null)
                    ?: cfgJson.optString("size", sizeTag).ifBlank { sizeTag }
                val type = cfgJson.optString("type", "photo").ifBlank { "photo" }

                val options = appWidgetManager.getAppWidgetOptions(appWidgetId)
                val (w, h) = resolveCanvasSizePx(context, options, effectiveSize)

                val launchIntent = Intent(context, MainActivity::class.java)
                val pendingIntent = PendingIntent.getActivity(
                    context,
                    appWidgetId,
                    launchIntent,
                    PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
                )

                val clockMode = cfgJson.optString("clockMode", "digital")
                if (type == "clock" && clockMode != "analog") {
                    val surface = cfgJson.optString("surface", "matte")
                    val corners = cfgJson.optString("corners", "squircle")
                    val rimBorder = cfgJson.optBoolean("rimBorder", true)
                    val useAccentText = cfgJson.optBoolean("useAccentText", false)
                    val use24Hour = cfgJson.optBoolean("use24Hour", false)
                    val showDate = cfgJson.optBoolean("showDate", true)

                    val accentColor = parseColorSafe(cfgJson.optString("accentHex", ""), Color.WHITE)
                    val onAccentColor = parseColorSafe(
                        cfgJson.optString("onAccentHex", ""),
                        if (isLightColor(accentColor)) Color.BLACK else Color.WHITE
                    )
                    val wallpaperBgColor = parseColorSafe(cfgJson.optString("wallpaperBgHex", ""), Color.parseColor("#0B0B0E"))
                    val wallpaperGlowColor = parseColorSafe(cfgJson.optString("wallpaperGlowHex", ""), accentColor)

                    val bgBitmap = renderCardBackdropBitmap(
                        w,
                        h,
                        surface,
                        corners,
                        rimBorder,
                        accentColor,
                        wallpaperBgColor,
                        wallpaperGlowColor
                    )

                    val isLightBg = surface == "chalk" || (surface == "accent" && isLightColor(accentColor))
                    val fgPrimary = if (isLightBg) Color.parseColor("#0B0B0C") else Color.WHITE
                    val fgMuted = if (isLightBg) Color.argb(155, 11, 11, 12) else Color.argb(158, 255, 255, 255)
                    val accentFg = when {
                        surface == "accent" -> onAccentColor
                        useAccentText -> accentColor
                        else -> fgPrimary
                    }

                    val layoutId = if (effectiveSize == "4x1") {
                        R.layout.glyph_widget_clock_wide_layout
                    } else {
                        R.layout.glyph_widget_clock_layout
                    }
                    val views = RemoteViews(context.packageName, layoutId)
                    views.setImageViewBitmap(R.id.glyph_widget_clock_bg, bgBitmap)

                    val timeFormat = if (use24Hour) "HH:mm" else "h:mm a"
                    views.setCharSequence(R.id.glyph_clock_time, "setFormat12Hour", timeFormat)
                    views.setCharSequence(R.id.glyph_clock_time, "setFormat24Hour", timeFormat)
                    views.setTextColor(R.id.glyph_clock_time, accentFg)
                    val timeSp = when (effectiveSize) {
                        "4x1", "2x1" -> 30f
                        "4x2" -> 42f
                        else -> 36f
                    }
                    views.setTextViewTextSize(R.id.glyph_clock_time, TypedValue.COMPLEX_UNIT_SP, timeSp)

                    views.setViewVisibility(R.id.glyph_clock_date, if (showDate) View.VISIBLE else View.GONE)
                    views.setTextColor(R.id.glyph_clock_date, fgMuted)
                    views.setOnClickPendingIntent(R.id.glyph_widget_clock_root, pendingIntent)
                    appWidgetManager.updateAppWidget(appWidgetId, views)
                } else {
                    val photoBitmap = if (type == "photo") {
                        loadStaticPhotoBitmap(context, appWidgetId, effectiveSize, ownerKey, activeKey, cfgJson)
                    } else {
                        null
                    }
                    val rendered = renderDynamicCanvasWidget(
                        context,
                        w,
                        h,
                        type,
                        effectiveSize,
                        cfgJson,
                        photoBitmap
                    )
                    val views = RemoteViews(context.packageName, R.layout.glyph_widget_layout)
                    views.setImageViewBitmap(R.id.glyph_widget_image, rendered)
                    views.setOnClickPendingIntent(R.id.glyph_widget_root, pendingIntent)
                    appWidgetManager.updateAppWidget(appWidgetId, views)
                }
            }
        }
    }
}
