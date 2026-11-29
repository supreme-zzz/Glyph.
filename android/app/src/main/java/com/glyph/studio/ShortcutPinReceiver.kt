package com.glyph.studio

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.widget.Toast

class ShortcutPinReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        val label = intent.getStringExtra(EXTRA_LABEL) ?: ""
        val msg = if (label.isNotBlank()) {
            "Added $label to home screen"
        } else {
            "Shortcut added to home screen"
        }
        Toast.makeText(context, msg, Toast.LENGTH_SHORT).show()
        GlyphBridge.notifyPinConfirmed(label)
    }

    companion object {
        const val EXTRA_LABEL = "com.glyph.studio.EXTRA_SHORTCUT_LABEL"
    }
}
