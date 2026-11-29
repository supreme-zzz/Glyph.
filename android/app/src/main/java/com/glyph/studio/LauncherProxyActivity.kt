package com.glyph.studio

import android.app.Activity
import android.content.Intent
import android.os.Bundle
import android.widget.Toast

class LauncherProxyActivity : Activity() {

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        val pkg = intent?.getStringExtra(EXTRA_TARGET_PACKAGE)
            ?: intent?.data?.getQueryParameter("pkg")

        if (!pkg.isNullOrBlank()) {
            val launchIntent = packageManager.getLaunchIntentForPackage(pkg)
            if (launchIntent != null) {
                launchIntent.addFlags(
                    Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_RESET_TASK_IF_NEEDED
                )
                try {
                    startActivity(launchIntent)
                } catch (_: Exception) {
                    Toast.makeText(this, "Unable to open $pkg", Toast.LENGTH_SHORT).show()
                }
            } else {
                Toast.makeText(this, "App is no longer installed", Toast.LENGTH_SHORT).show()
            }
        }

        finish()
    }

    companion object {
        const val EXTRA_TARGET_PACKAGE = "com.glyph.studio.EXTRA_TARGET_PACKAGE"
    }
}
