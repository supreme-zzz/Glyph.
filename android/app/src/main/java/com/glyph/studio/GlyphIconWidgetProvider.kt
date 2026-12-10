package com.glyph.studio

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.PorterDuff
import android.graphics.PorterDuffXfermode
import android.graphics.RectF
import android.net.Uri
import android.os.Bundle
import android.util.TypedValue
import android.view.View
import android.widget.RemoteViews
import java.io.File

class GlyphIconWidgetProvider : AppWidgetProvider() {

    override fun onReceive(context: Context, intent: Intent) {
        super.onReceive(context, intent)
        if (intent.action == ACTION_ICON_PINNED) {
            val appWidgetId = intent.getIntExtra(
                AppWidgetManager.EXTRA_APPWIDGET_ID,
                AppWidgetManager.INVALID_APPWIDGET_ID
            )
            if (appWidgetId != AppWidgetManager.INVALID_APPWIDGET_ID) {
                bindPendingToWidgetId(context, appWidgetId)
                val mgr = AppWidgetManager.getInstance(context)
                saveMeasuredOptions(context, mgr.getAppWidgetOptions(appWidgetId))
                updateIconWidgets(context, mgr, intArrayOf(appWidgetId))
            }
            val label = intent.getStringExtra(EXTRA_LABEL) ?: ""
            GlyphBridge.notifyPinConfirmed(label)
        }
    }

    override fun onUpdate(
        context: Context,
        appWidgetManager: AppWidgetManager,
        appWidgetIds: IntArray
    ) {
        if (appWidgetIds.isNotEmpty()) {
            saveMeasuredOptions(context, appWidgetManager.getAppWidgetOptions(appWidgetIds.last()))
        }
        updateIconWidgets(context, appWidgetManager, appWidgetIds)
    }

    override fun onAppWidgetOptionsChanged(
        context: Context,
        appWidgetManager: AppWidgetManager,
        appWidgetId: Int,
        newOptions: Bundle
    ) {
        super.onAppWidgetOptionsChanged(context, appWidgetManager, appWidgetId, newOptions)
        saveMeasuredOptions(context, newOptions)
        updateIconWidgets(context, appWidgetManager, intArrayOf(appWidgetId))
    }

    override fun onDeleted(context: Context, appWidgetIds: IntArray) {
        val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE).edit()
        for (id in appWidgetIds) {
            prefs.remove("pkg_$id")
            prefs.remove("label_$id")
            prefs.remove("launcher_$id")
            File(context.filesDir, "icon_widget_$id.png").delete()
        }
        prefs.apply()
    }

    companion object {
        const val ACTION_ICON_PINNED = "com.glyph.studio.ACTION_ICON_WIDGET_PINNED"
        const val EXTRA_LABEL = "com.glyph.studio.EXTRA_ICON_WIDGET_LABEL"
        const val PREFS_NAME = "glyph_icon_widgets"
        const val PREF_ICON_SCALE = "icon_widget_scale"
        const val PREF_INNER_PADDING_DP = "icon_inner_padding_dp"
        const val PREF_VERTICAL_OFFSET_DP = "icon_vertical_offset_dp"
        const val PREF_CORNER_RADIUS_DP = "icon_corner_radius_dp"
        const val PREF_SHOW_LABEL = "icon_show_label"
        const val PREF_LABEL_SIZE_SP = "icon_label_size_sp"
        const val PREF_CELL_MIN_W = "cell_min_w_dp"
        const val PREF_CELL_MIN_H = "cell_min_h_dp"
        const val PREF_CELL_MAX_W = "cell_max_w_dp"
        const val PREF_CELL_MAX_H = "cell_max_h_dp"

        const val DEFAULT_ICON_SCALE = 90
        const val DEFAULT_INNER_PADDING_DP = 4
        const val DEFAULT_VERTICAL_OFFSET_DP = 2
        const val MIN_ICON_SCALE = 50
        const val MAX_ICON_SCALE = 130

        fun activeLauncherKey(context: Context): String {
            return try {
                val pm = context.packageManager
                val homeIntent = Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME)
                val resolved = pm.resolveActivity(homeIntent, android.content.pm.PackageManager.MATCH_DEFAULT_ONLY)
                val rawPkg = resolved?.activityInfo?.packageName.orEmpty()
                if (rawPkg.isBlank() || rawPkg == "android" || rawPkg == "com.android.internal.app") {
                    "default"
                } else {
                    rawPkg.replace(Regex("[^A-Za-z0-9_]"), "_")
                }
            } catch (_: Exception) {
                "default"
            }
        }

        fun launcherScopedKey(baseKey: String, launcherKey: String): String = "${baseKey}__$launcherKey"

        fun getIntPref(
            prefs: android.content.SharedPreferences,
            baseKey: String,
            launcherKey: String,
            defaultValue: Int
        ): Int {
            val scoped = launcherScopedKey(baseKey, launcherKey)
            return if (prefs.contains(scoped)) {
                prefs.getInt(scoped, defaultValue)
            } else {
                prefs.getInt(baseKey, defaultValue)
            }
        }

        fun getBoolPref(
            prefs: android.content.SharedPreferences,
            baseKey: String,
            launcherKey: String,
            defaultValue: Boolean
        ): Boolean {
            val scoped = launcherScopedKey(baseKey, launcherKey)
            return if (prefs.contains(scoped)) {
                prefs.getBoolean(scoped, defaultValue)
            } else {
                prefs.getBoolean(baseKey, defaultValue)
            }
        }

        fun countWidgetsForLauncher(context: Context, launcherKey: String): Int {
            val mgr = AppWidgetManager.getInstance(context)
            val ids = mgr.getAppWidgetIds(ComponentName(context, GlyphIconWidgetProvider::class.java))
            if (ids.isEmpty()) return 0
            val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            return ids.count { id ->
                val stored = prefs.getString("launcher_$id", null)
                stored == null || stored == launcherKey
            }
        }

        fun saveMeasuredOptions(context: Context, options: Bundle?, launcherKeyOverride: String? = null) {
            if (options == null) return
            val minW = options.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, 0)
            val minH = options.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT, 0)
            val maxW = options.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_WIDTH, 0)
            val maxH = options.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT, 0)
            if (minW <= 0 && minH <= 0) return

            val key = launcherKeyOverride ?: activeLauncherKey(context)
            context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
                .edit()
                .putInt(launcherScopedKey(PREF_CELL_MIN_W, key), minW)
                .putInt(launcherScopedKey(PREF_CELL_MIN_H, key), minH)
                .putInt(launcherScopedKey(PREF_CELL_MAX_W, key), maxW)
                .putInt(launcherScopedKey(PREF_CELL_MAX_H, key), maxH)
                .putInt(PREF_CELL_MIN_W, minW)
                .putInt(PREF_CELL_MIN_H, minH)
                .putInt(PREF_CELL_MAX_W, maxW)
                .putInt(PREF_CELL_MAX_H, maxH)
                .apply()
        }

        fun refreshWidgetsForActiveLauncher(context: Context) {
            val mgr = AppWidgetManager.getInstance(context)
            val ids = mgr.getAppWidgetIds(ComponentName(context, GlyphIconWidgetProvider::class.java))
            if (ids.isEmpty()) return
            val activeKey = activeLauncherKey(context)
            val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            val matching = ids.filter { id ->
                val owner = prefs.getString("launcher_$id", null)
                owner == null || owner == activeKey
            }.toIntArray()
            if (matching.isNotEmpty()) {
                saveMeasuredOptions(context, mgr.getAppWidgetOptions(matching.last()), activeKey)
                updateIconWidgets(context, mgr, matching)
            }
        }

        fun refreshAllWidgets(context: Context) {
            refreshWidgetsForActiveLauncher(context)
        }

        private fun bindPendingToWidgetId(context: Context, appWidgetId: Int) {
            val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            val targetFile = File(context.filesDir, "icon_widget_$appWidgetId.png")
            val activeKey = activeLauncherKey(context)
            val ownerKey = prefs.getString("launcher_$appWidgetId", null) ?: activeKey

            if (!prefs.contains("launcher_$appWidgetId")) {
                prefs.edit().putString("launcher_$appWidgetId", ownerKey).apply()
            }

            if ((prefs.contains("pkg_$appWidgetId") && targetFile.exists()) || targetFile.exists()) {
                return
            }

            val editor = prefs.edit()
            val pendingPkg = prefs.getString("pending_pkg__$ownerKey", null)
                ?: if (ownerKey == activeKey) prefs.getString("pending_pkg", null) else null
            if (!pendingPkg.isNullOrBlank()) {
                editor.putString("pkg_$appWidgetId", pendingPkg)
                    .remove("pending_pkg__$ownerKey")
                    .remove("pending_pkg")
            }
            val pendingLabel = prefs.getString("pending_label__$ownerKey", null)
                ?: if (ownerKey == activeKey) prefs.getString("pending_label", null) else null
            if (!pendingLabel.isNullOrBlank()) {
                editor.putString("label_$appWidgetId", pendingLabel)
                    .remove("pending_label__$ownerKey")
                    .remove("pending_label")
            }
            editor.apply()

            val scopedPendingFile = File(context.filesDir, "pending_icon_widget__$ownerKey.png")
            val genericPendingFile = File(context.filesDir, "pending_icon_widget.png")
            val pendingFile = when {
                scopedPendingFile.exists() -> scopedPendingFile
                ownerKey == activeKey && genericPendingFile.exists() -> genericPendingFile
                else -> null
            }
            if (pendingFile != null && !targetFile.exists()) {
                pendingFile.copyTo(targetFile, overwrite = true)
                pendingFile.delete()
            }
        }

        private fun roundCorners(source: Bitmap, radiusFraction: Float): Bitmap {
            if (radiusFraction <= 0f) return source
            val w = source.width
            val h = source.height
            val out = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
            val canvas = Canvas(out)
            val paint = Paint(Paint.ANTI_ALIAS_FLAG)
            val rect = RectF(0f, 0f, w.toFloat(), h.toFloat())
            val radius = minOf(w, h) * radiusFraction.coerceIn(0f, 0.5f)
            canvas.drawRoundRect(rect, radius, radius, paint)
            paint.xfermode = PorterDuffXfermode(PorterDuff.Mode.SRC_IN)
            canvas.drawBitmap(source, 0f, 0f, paint)
            source.recycle()
            return out
        }

        private fun loadWidgetBitmap(
            context: Context,
            appWidgetId: Int,
            ownerKey: String,
            activeKey: String,
            scalePct: Int,
            cornerRadiusDp: Int
        ): Bitmap? {
            return try {
                val specific = File(context.filesDir, "icon_widget_$appWidgetId.png")
                val scopedPending = File(context.filesDir, "pending_icon_widget__$ownerKey.png")
                val genericPending = File(context.filesDir, "pending_icon_widget.png")
                val file = when {
                    specific.exists() -> specific
                    scopedPending.exists() -> scopedPending
                    ownerKey == activeKey && genericPending.exists() -> genericPending
                    else -> return null
                }
                var bitmap = BitmapFactory.decodeFile(file.absolutePath) ?: return null

                if (scalePct > 100 && bitmap.width >= 32 && bitmap.height >= 32) {
                    val trimFraction = ((scalePct - 100).coerceAtMost(30) / 30f) * 0.11f
                    val trimX = (bitmap.width * trimFraction).toInt()
                    val trimY = (bitmap.height * trimFraction).toInt()
                    val cropW = (bitmap.width - trimX * 2).coerceAtLeast(16)
                    val cropH = (bitmap.height - trimY * 2).coerceAtLeast(16)
                    val cropped = Bitmap.createBitmap(bitmap, trimX, trimY, cropW, cropH)
                    if (cropped !== bitmap) bitmap.recycle()
                    bitmap = cropped
                }

                if (cornerRadiusDp > 0) {
                    val fraction = (cornerRadiusDp.coerceIn(0, 28) / 56f)
                    bitmap = roundCorners(bitmap, fraction)
                }

                bitmap
            } catch (_: Exception) {
                null
            }
        }

        fun updateIconWidgets(
            context: Context,
            appWidgetManager: AppWidgetManager,
            appWidgetIds: IntArray
        ) {
            val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            val activeKey = activeLauncherKey(context)
            val density = context.resources.displayMetrics.density

            for (appWidgetId in appWidgetIds) {
                bindPendingToWidgetId(context, appWidgetId)

                val ownerKey = prefs.getString("launcher_$appWidgetId", null) ?: activeKey
                val scalePct = getIntPref(prefs, PREF_ICON_SCALE, ownerKey, DEFAULT_ICON_SCALE)
                    .coerceIn(MIN_ICON_SCALE, MAX_ICON_SCALE)
                val innerPaddingDp = getIntPref(prefs, PREF_INNER_PADDING_DP, ownerKey, DEFAULT_INNER_PADDING_DP)
                    .coerceIn(0, 20)
                val verticalOffsetDp = getIntPref(prefs, PREF_VERTICAL_OFFSET_DP, ownerKey, DEFAULT_VERTICAL_OFFSET_DP)
                    .coerceIn(-12, 12)
                val cornerRadiusDp = getIntPref(prefs, PREF_CORNER_RADIUS_DP, ownerKey, 0)
                    .coerceIn(0, 28)
                val showLabel = getBoolPref(prefs, PREF_SHOW_LABEL, ownerKey, true)
                val labelSizeSp = getIntPref(prefs, PREF_LABEL_SIZE_SP, ownerKey, 11)
                    .coerceIn(9, 14)

                val scalePadDp = if (scalePct < 100) (100 - scalePct) * 0.38f else 0f
                val sidePadDp = scalePadDp + innerPaddingDp
                val baseVertPadDp = (scalePadDp * 0.85f) + innerPaddingDp
                val extraTopDp = if (verticalOffsetDp > 0) verticalOffsetDp.toFloat() else 0f
                val extraBottomDp = if (verticalOffsetDp < 0) (-verticalOffsetDp).toFloat() else 0f

                val sidePadPx = (sidePadDp * density).toInt().coerceAtLeast(0)
                val topPadPx = ((baseVertPadDp + extraTopDp) * density).toInt().coerceAtLeast(0)
                val bottomPadPx = ((baseVertPadDp + extraBottomDp) * density).toInt().coerceAtLeast(0)

                val pkg = prefs.getString("pkg_$appWidgetId", null)
                    ?: prefs.getString("pending_pkg__$ownerKey", null)
                    ?: (if (ownerKey == activeKey) prefs.getString("pending_pkg", null) else null)
                val label = prefs.getString("label_$appWidgetId", null)
                    ?: prefs.getString("pending_label__$ownerKey", null)
                    ?: (if (ownerKey == activeKey) prefs.getString("pending_label", null) else null)
                    ?: ""

                val launchIntent = if (!pkg.isNullOrBlank()) {
                    Intent(context, LauncherProxyActivity::class.java).apply {
                        action = Intent.ACTION_VIEW
                        data = Uri.parse("glyph://launch?pkg=${Uri.encode(pkg)}")
                        putExtra(LauncherProxyActivity.EXTRA_TARGET_PACKAGE, pkg)
                        addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TASK)
                    }
                } else {
                    Intent(context, MainActivity::class.java)
                }

                val pendingIntent = PendingIntent.getActivity(
                    context,
                    appWidgetId,
                    launchIntent,
                    PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
                )

                val views = RemoteViews(context.packageName, R.layout.glyph_icon_widget_layout)
                views.setViewPadding(R.id.glyph_icon_widget_image, sidePadPx, topPadPx, sidePadPx, bottomPadPx)
                val bitmap = loadWidgetBitmap(context, appWidgetId, ownerKey, activeKey, scalePct, cornerRadiusDp)
                if (bitmap != null) {
                    views.setImageViewBitmap(R.id.glyph_icon_widget_image, bitmap)
                }
                views.setTextViewText(R.id.glyph_icon_widget_label, label)
                views.setTextViewTextSize(
                    R.id.glyph_icon_widget_label,
                    TypedValue.COMPLEX_UNIT_SP,
                    labelSizeSp.toFloat()
                )
                views.setViewVisibility(
                    R.id.glyph_icon_widget_label,
                    if (showLabel && label.isNotBlank()) View.VISIBLE else View.GONE
                )
                views.setOnClickPendingIntent(R.id.glyph_icon_widget_root, pendingIntent)
                appWidgetManager.updateAppWidget(appWidgetId, views)
            }
        }
    }
}
