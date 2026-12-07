package com.fluix.launcher

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject

class Prefs(context: Context) {

    private val sp = context.getSharedPreferences("fluix_launcher_prefs_v2", Context.MODE_PRIVATE)

    fun loadJson(): String {
        val raw = sp.getString(KEY_PREFS_JSON, null)
        if (!raw.isNullOrBlank()) {
            try {
                val obj = JSONObject(raw)
                return ensureDefaults(obj).toString()
            } catch (_: Exception) {
                // Fall back to default schema
            }
        }
        return ensureDefaults(JSONObject()).toString()
    }

    fun saveJson(jsonStr: String): Boolean {
        return try {
            val obj = JSONObject(jsonStr)
            val normalized = ensureDefaults(obj)
            sp.edit().putString(KEY_PREFS_JSON, normalized.toString()).apply()
            true
        } catch (_: Exception) {
            false
        }
    }

    fun pinShortcut(
        shortcutId: String,
        label: String,
        packageName: String,
        iconKey: String,
        customTint: String,
        requestedCols: Int,
        requestedRows: Int
    ): JSONObject? {
        val root = try {
            JSONObject(loadJson())
        } catch (_: Exception) {
            ensureDefaults(JSONObject())
        }

        if (!root.optBoolean("shortcutPinningEnabled", true)) {
            return null
        }

        val homeCols = root.optInt("homeCols", 5).coerceIn(4, 6)
        val homeRows = root.optInt("homeRows", 6).coerceIn(4, 8)
        val colSpan = requestedCols.coerceIn(1, homeCols)
        val rowSpan = requestedRows.coerceIn(1, homeRows)

        val items = root.optJSONArray("homeItems") ?: JSONArray()
        val slot = findFreeSlot(items, colSpan, rowSpan, homeCols, homeRows)

        val entry = JSONObject().apply {
            put("id", shortcutId.ifBlank { "shortcut-${System.currentTimeMillis()}" })
            put("type", "shortcut")
            put("packageName", packageName)
            put("label", label.ifBlank { "Shortcut" })
            put("iconKey", iconKey.ifBlank { "sparkles" })
            put("customTint", customTint)
            put("page", slot.first)
            put("row", slot.second)
            put("col", slot.third)
            put("colSpan", colSpan)
            put("rowSpan", rowSpan)
            put("isDock", false)
        }

        items.put(entry)
        root.put("homeItems", items)
        sp.edit().putString(KEY_PREFS_JSON, root.toString()).apply()
        return entry
    }

    private fun findFreeSlot(
        items: JSONArray,
        colSpan: Int,
        rowSpan: Int,
        homeCols: Int,
        homeRows: Int
    ): Triple<Int, Int, Int> {
        var maxPage = 0
        for (i in 0 until items.length()) {
            val it = items.optJSONObject(i) ?: continue
            if (!it.optBoolean("isDock", false)) {
                maxPage = maxOf(maxPage, it.optInt("page", 0))
            }
        }

        for (p in 0..maxPage + 1) {
            for (r in 0..(homeRows - rowSpan)) {
                for (c in 0..(homeCols - colSpan)) {
                    if (canFit(items, p, r, c, colSpan, rowSpan)) {
                        return Triple(p, r, c)
                    }
                }
            }
        }
        return Triple(maxPage + 1, 0, 0)
    }

    private fun canFit(
        items: JSONArray,
        page: Int,
        row: Int,
        col: Int,
        colSpan: Int,
        rowSpan: Int
    ): Boolean {
        for (i in 0 until items.length()) {
            val ex = items.optJSONObject(i) ?: continue
            if (ex.optBoolean("isDock", false) || ex.optInt("page", 0) != page) continue
            val exCol = ex.optInt("col", 0)
            val exRow = ex.optInt("row", 0)
            val exColSpan = ex.optInt("colSpan", 1).coerceAtLeast(1)
            val exRowSpan = ex.optInt("rowSpan", 1).coerceAtLeast(1)
            val overlapX = col < exCol + exColSpan && col + colSpan > exCol
            val overlapY = row < exRow + exRowSpan && row + rowSpan > exRow
            if (overlapX && overlapY) return false
        }
        return true
    }

    private fun ensureDefaults(obj: JSONObject): JSONObject {
        if (!obj.has("homeCols")) obj.put("homeCols", 5)
        if (!obj.has("homeRows")) obj.put("homeRows", 6)
        val sizePct = obj.optInt("appSizePercent", 100).coerceIn(85, 200)
        obj.put("appSizePercent", sizePct)
        if (!obj.has("invisibleDock")) obj.put("invisibleDock", false)
        if (!obj.has("dockEnabled")) obj.put("dockEnabled", true)
        if (!obj.has("shortcutPinningEnabled")) obj.put("shortcutPinningEnabled", true)
        if (!obj.has("privatePackages")) obj.put("privatePackages", JSONArray())
        if (!obj.has("homeItems")) obj.put("homeItems", JSONArray())
        return obj
    }

    companion object {
        private const val KEY_PREFS_JSON = "prefs_json"
    }
}
