package com.glyph.studio

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.util.Base64
import android.widget.RemoteViews
import org.json.JSONObject
import java.io.File

class GlyphWidgetProvider : AppWidgetProvider() {

    override fun onReceive(context: Context, intent: Intent) {
        super.onReceive(context, intent)
        if (intent.action == ACTION_WIDGET_PINNED) {
            val appWidgetId = intent.getIntExtra(
                AppWidgetManager.EXTRA_APPWIDGET_ID,
                AppWidgetManager.INVALID_APPWIDGET_ID
            )
            if (appWidgetId != AppWidgetManager.INVALID_APPWIDGET_ID) {
                bindPendingToWidgetId(context, appWidgetId)
                val mgr = AppWidgetManager.getInstance(context)
                updateWidgets(context, mgr, intArrayOf(appWidgetId))
            }
            GlyphBridge.notifyPinConfirmed("widget")
        }
    }

    override fun onUpdate(
        context: Context,
        appWidgetManager: AppWidgetManager,
        appWidgetIds: IntArray
    ) {
        updateWidgets(context, appWidgetManager, appWidgetIds)
    }

    override fun onAppWidgetOptionsChanged(
        context: Context,
        appWidgetManager: AppWidgetManager,
        appWidgetId: Int,
        newOptions: android.os.Bundle
    ) {
        super.onAppWidgetOptionsChanged(context, appWidgetManager, appWidgetId, newOptions)
        updateWidgets(context, appWidgetManager, intArrayOf(appWidgetId))
    }

    override fun onDeleted(context: Context, appWidgetIds: IntArray) {
        val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE).edit()
        for (id in appWidgetIds) {
            prefs.remove("bound_$id")
            File(context.filesDir, "widget_$id.png").delete()
        }
        prefs.apply()
    }

    companion object {
        const val ACTION_WIDGET_PINNED = "com.glyph.studio.ACTION_WIDGET_PINNED"
        const val PREFS_NAME = "glyph_widgets"

        private fun bindPendingToWidgetId(context: Context, appWidgetId: Int) {
            val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            val targetFile = File(context.filesDir, "widget_$appWidgetId.png")

            // Never overwrite a widget that already has its own saved image
            if (prefs.getBoolean("bound_$appWidgetId", false) || targetFile.exists()) {
                return
            }

            val pendingFile = File(context.filesDir, "pending_widget.png")
            if (pendingFile.exists()) {
                pendingFile.copyTo(targetFile, overwrite = true)
                pendingFile.delete()
                prefs.edit().putBoolean("bound_$appWidgetId", true).apply()
                return
            }

            // Fallback when added manually from system widgets drawer
            val latestFile = File(context.filesDir, "widget_latest.png")
            if (latestFile.exists()) {
                latestFile.copyTo(targetFile, overwrite = true)
                prefs.edit().putBoolean("bound_$appWidgetId", true).apply()
            }
        }

        private fun loadWidgetBitmap(context: Context, appWidgetId: Int): Bitmap? {
            return try {
                val specificFile = File(context.filesDir, "widget_$appWidgetId.png")
                val fallbackFile = File(context.filesDir, "widget_latest.png")
                val rawBitmap = when {
                    specificFile.exists() -> BitmapFactory.decodeFile(specificFile.absolutePath)
                    fallbackFile.exists() -> BitmapFactory.decodeFile(fallbackFile.absolutePath)
                    else -> {
                        val jsonStr = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
                            .getString("latest_widget", null) ?: return null
                        val raw = JSONObject(jsonStr).optString("imageBase64", "")
                        if (raw.isBlank()) return null
                        val b64 = if (raw.contains("base64,")) raw.substringAfter("base64,") else raw
                        val bytes = Base64.decode(b64, Base64.DEFAULT)
                        BitmapFactory.decodeByteArray(bytes, 0, bytes.size)
                    }
                } ?: return null

                val maxEdge = 720
                if (rawBitmap.width <= maxEdge && rawBitmap.height <= maxEdge) {
                    rawBitmap
                } else {
                    val scale = minOf(maxEdge.toFloat() / rawBitmap.width, maxEdge.toFloat() / rawBitmap.height)
                    val scaled = Bitmap.createScaledBitmap(
                        rawBitmap,
                        maxOf(1, (rawBitmap.width * scale).toInt()),
                        maxOf(1, (rawBitmap.height * scale).toInt()),
                        true
                    )
                    if (scaled !== rawBitmap) rawBitmap.recycle()
                    scaled
                }
            } catch (_: Exception) {
                null
            }
        }

        fun updateWidgets(
            context: Context,
            appWidgetManager: AppWidgetManager,
            appWidgetIds: IntArray
        ) {
            for (appWidgetId in appWidgetIds) {
                bindPendingToWidgetId(context, appWidgetId)

                val launchIntent = Intent(context, MainActivity::class.java)
                val pendingIntent = PendingIntent.getActivity(
                    context,
                    appWidgetId,
                    launchIntent,
                    PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
                )

                val views = RemoteViews(context.packageName, R.layout.glyph_widget_layout)
                val bitmap = loadWidgetBitmap(context, appWidgetId)
                if (bitmap != null) {
                    views.setImageViewBitmap(R.id.glyph_widget_image, bitmap)
                }
                views.setOnClickPendingIntent(R.id.glyph_widget_image, pendingIntent)
                appWidgetManager.updateAppWidget(appWidgetId, views)
            }
        }
    }
}
