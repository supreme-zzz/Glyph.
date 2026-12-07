package com.fluix.launcher

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

class ShortcutPinReceiver : BroadcastReceiver() {

    override fun onReceive(context: Context, intent: Intent) {
        if (intent.action != ACTION_PIN_SHORTCUT) return

        val shortcutId = intent.getStringExtra("android.content.pm.extra.SHORTCUT_ID")
            ?: "shortcut-${System.currentTimeMillis()}"
        val label = intent.getStringExtra("android.intent.extra.shortcut.NAME")
            ?: "Shortcut"
        val packageName = intent.getStringExtra("packageName") ?: ""
        val iconKey = intent.getStringExtra("iconKey") ?: "sparkles"
        val customTint = intent.getStringExtra("customTint") ?: ""
        val requestedCols = intent.getIntExtra("colSpan", 1).coerceAtLeast(1)
        val requestedRows = intent.getIntExtra("rowSpan", 1).coerceAtLeast(1)

        val prefs = Prefs(context)
        val pinned = prefs.pinShortcut(
            shortcutId = shortcutId,
            label = label,
            packageName = packageName,
            iconKey = iconKey,
            customTint = customTint,
            requestedCols = requestedCols,
            requestedRows = requestedRows
        ) ?: return

        LauncherBridge.notifyShortcutPinned(pinned)
    }

    companion object {
        const val ACTION_PIN_SHORTCUT = "com.launcher.ACTION_PIN_SHORTCUT"
    }
}
