package com.glyph.studio

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.net.Uri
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
        updateIconWidgets(context, appWidgetManager, appWidgetIds)
    }

    override fun onDeleted(context: Context, appWidgetIds: IntArray) {
        val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE).edit()
        for (id in appWidgetIds) {
            prefs.remove("pkg_$id")
            prefs.remove("label_$id")
            File(context.filesDir, "icon_widget_$id.png").delete()
        }
        prefs.apply()
    }

    companion object {
        const val ACTION_ICON_PINNED = "com.glyph.studio.ACTION_ICON_WIDGET_PINNED"
        const val EXTRA_LABEL = "com.glyph.studio.EXTRA_ICON_WIDGET_LABEL"
        const val PREFS_NAME = "glyph_icon_widgets"
        const val PREF_ICON_SCALE = "icon_widget_scale"
        const val DEFAULT_ICON_SCALE = 100
        const val MIN_ICON_SCALE = 50
        const val MAX_ICON_SCALE = 115

        fun refreshAllWidgets(context: Context) {
            val mgr = AppWidgetManager.getInstance(context)
            val ids = mgr.getAppWidgetIds(ComponentName(context, GlyphIconWidgetProvider::class.java))
            if (ids.isNotEmpty()) {
                updateIconWidgets(context, mgr, ids)
            }
        }

        private fun bindPendingToWidgetId(context: Context, appWidgetId: Int) {
            val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            val targetFile = File(context.filesDir, "icon_widget_$appWidgetId.png")
            if (prefs.contains("pkg_$appWidgetId") && targetFile.exists()) return

            val editor = prefs.edit()
            val pendingPkg = prefs.getString("pending_pkg", null)
            if (!pendingPkg.isNullOrBlank()) {
                editor.putString("pkg_$appWidgetId", pendingPkg).remove("pending_pkg")
            }
            val pendingLabel = prefs.getString("pending_label", null)
            if (!pendingLabel.isNullOrBlank()) {
                editor.putString("label_$appWidgetId", pendingLabel).remove("pending_label")
            }
            editor.apply()

            val pendingFile = File(context.filesDir, "pending_icon_widget.png")
            if (pendingFile.exists() && !targetFile.exists()) {
                pendingFile.copyTo(targetFile, overwrite = true)
                pendingFile.delete()
            }
        }

        private fun loadWidgetBitmap(context: Context, appWidgetId: Int, scalePct: Int): Bitmap? {
            return try {
                val specific = File(context.filesDir, "icon_widget_$appWidgetId.png")
                val fallback = File(context.filesDir, "pending_icon_widget.png")
                val file = if (specific.exists()) specific else fallback
                if (!file.exists()) return null
                val raw = BitmapFactory.decodeFile(file.absolutePath) ?: return null
                if (scalePct <= 100 || raw.width < 32 || raw.height < 32) {
                    return raw
                }
                // For > 100% scale, gently trim outer edge pixels (up to ~6%) so icons appear larger inside padded launcher cells.
                val trimFraction = ((scalePct - 100).coerceAtMost(15) / 15f) * 0.06f
                val trimX = (raw.width * trimFraction).toInt()
                val trimY = (raw.height * trimFraction).toInt()
                val cropW = (raw.width - trimX * 2).coerceAtLeast(16)
                val cropH = (raw.height - trimY * 2).coerceAtLeast(16)
                val cropped = Bitmap.createBitmap(raw, trimX, trimY, cropW, cropH)
                if (cropped !== raw) raw.recycle()
                cropped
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
            for (appWidgetId in appWidgetIds) {
                bindPendingToWidgetId(context, appWidgetId)

                val pkg = prefs.getString("pkg_$appWidgetId", null)
                    ?: prefs.getString("pending_pkg", null)
                val label = prefs.getString("label_$appWidgetId", null)
                    ?: prefs.getString("pending_label", null)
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

                val scalePct = prefs.getInt(PREF_ICON_SCALE, DEFAULT_ICON_SCALE)
                    .coerceIn(MIN_ICON_SCALE, MAX_ICON_SCALE)
                val density = context.resources.displayMetrics.density
                val padDp = if (scalePct < 100) (100 - scalePct) * 0.38f else 0f
                val sidePadPx = (padDp * density).toInt()
                val vertPadPx = ((padDp * 0.85f) * density).toInt()

                val views = RemoteViews(context.packageName, R.layout.glyph_icon_widget_layout)
                views.setViewPadding(R.id.glyph_icon_widget_image, sidePadPx, vertPadPx, sidePadPx, vertPadPx)
                val bitmap = loadWidgetBitmap(context, appWidgetId, scalePct)
                if (bitmap != null) {
                    views.setImageViewBitmap(R.id.glyph_icon_widget_image, bitmap)
                }
                views.setTextViewText(R.id.glyph_icon_widget_label, label)
                views.setOnClickPendingIntent(R.id.glyph_icon_widget_root, pendingIntent)
                appWidgetManager.updateAppWidget(appWidgetId, views)
            }
        }
    }
}
