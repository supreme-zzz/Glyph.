# Glyph

**Glyph** is a Pure Void OLED icon, widget, and home-screen customization studio built with React, TypeScript, Tailwind CSS, Motion, and a native Android Kotlin shell.

It works both as an installable **Progressive Web App (PWA)** and as a native **Android APK** (`Glyph-Studio.apk`) that scans installed apps, pins custom shortcuts and 1×1 icon widgets, designs custom home-screen widgets, exports batch icon packs, and receives over-the-air (OTA) web bundle updates.

---

## Design Concept

- **Pure Void OLED Canvas:** Deep `#000000` background paired with `#141416` elevated sheets, `1px` translucent borders (`rgba(255,255,255,0.12)`), subtle inner highlights, and large `22px–32px` rounded geometry.
- **Kinetic Motion Engine:** Selectable transition personalities (`Fluid`, `Bounce`, `Zoom`, `Orbit`, `Minimal`) and speeds (`0.5× Slow`, `1× Normal`, `1.5× Fast`, `2× Turbo`) driving screen transitions, ambient blobs, button shines, and icon float physics.
- **3-Second Glyphing Feedback:** Full circular dynamic-accent loading stroke (`2s` processing/glyphing + `1s` animated confirmation checkmark) when pinning icons or applying batch packs.
- **Clean 3-Hub Main Menu:** **Replace** (icons & batch packs), **Settings** (accents, OTA updates, icon scale, motion, wallpapers), and **Others** (widgets & saved creations), plus a **Launch** placeholder hub.

---

## Current Features

### 1. Icon Studio (`Replace` Flow)
- **Installed App Scanner & Picker:**
  - Automatically reads installed launchable Android apps (label, package name, real app icon bitmap) via `GlyphBridge.getInstalledApps()`, with a search bar and fallback web catalog (`installedApps.ts`).
  - Supports custom app/URL shortcut names and app-specific icon matching.
- **Image, Photo & Built-In Pack Sources:**
  - Upload from device storage supporting `PNG`, `JPG`, `WebP`, `SVG`, `ICO`, and `HEIC/HEIF` (auto-converted via `heic2any` + native Android `ImageDecoder` normalization).
  - Interactive **Crop Editor** (zoom, pan, rotate, square framing).
  - **Monogram Studio (`MonogramSheet`):** Create clean typography/letterform icons on demand.
  - **Built-In Icon Packs (`glyphLibrary.ts`):**
    - `Apps & Games` — Jolly & cartoony icons modeled after popular Android apps and games, with automatic smart matching (`findBestGlyphForApp`).
    - `Cute`, `Jolly`, `Cartoony`, `Cats`, `Random`, `Minimal Line`, `Solid Bold`, `Duotone`, `Abstract Neo`, `Retro Pixel`.
    - Color theme palettes (`Obsidian`, `Chalk`, `Candy`, `Matcha`, etc.) applied live to pack previews.
- **Customizer & Live Home Preview (`OthersScreen`):**
  - Shapes: `Squircle`, `Circle`, `Square`
  - Filters: `Original`, `B&W`, `Contrast`, `Invert`
  - Plate backgrounds (`Black`, `Charcoal`, `White`, or active accent color), adaptive padding, optional rim border, and automatic background color blending (`matchImageToPlateBackground`).
  - Toggle between floating icon inspection (`FloatingIconPreview`) and simulated home grid (`HomeGridPreview`) with saved/built-in style presets (`presetsStorage.ts`).
- **Batch Pack Generator (`BatchPackScreen`):**
  - Apply one icon pack and color palette across multiple apps at once, auto-match app symbols, pin individually on Android, or export all generated icons as a single **ZIP archive** (`jszip`).

### 2. Android Pinning & Watermark Bypass (`GlyphBridge.kt`)
- **Standard Shortcut Pinning (`pinShortcut`):**
  - Uses `ShortcutManagerCompat.isRequestPinShortcutSupported()` and `requestPinShortcut(...)` (with legacy `INSTALL_SHORTCUT` fallback).
  - Routes taps through `LauncherProxyActivity` (`glyph://launch?pkg=...`) to launch target Android apps cleanly.
- **1×1 Icon Widget Mode (`GlyphIconWidgetProvider.kt` — No Watermark Badge):**
  - Pins custom icons as a `1×1` Android AppWidget (`appwidget.requestPinAppWidget`) so launchers don't stamp a mini Glyph badge onto icons and OEM shortcut blocks can be bypassed.
  - Includes a live **Widget Icon Size Slider (`50%–115%`)** in Settings that adjusts padding/trim across all pinned 1×1 Glyph icon widgets in real time.

### 3. Custom Widget Studio (`WidgetsHubScreen` & `WidgetEditorScreen`)
- **6 Widget Templates (`widgets.ts`):**
  - `Clock` (digital & analog styles), `Photo` (framed shot), `Note` (pinned quote/task), `Battery` (live device charge/charging via `GlyphBridge.getBatteryInfo()`), `Countdown` (days left / streak), and `Calendar` (today & week strip).
- **Styling Controls:**
  - Sizes: `2×1`, `2×2`, `4×1`, `4×2`
  - Surfaces: `Matte`, `OLED`, `Chalk`, `Accent`, `Backdrop` (uses active wallpaper)
  - Fonts: `Rounded`, `Serif`, `Mono`
  - Corners: `Squircle`, `Pill`, `Square`
- **Export & Pin:** Render crisp PNG previews (`widgetExport.ts`) or pin directly to the Android home screen via `GlyphWidgetProvider.kt`.

### 4. Themes, Motion & Wallpapers (`SettingsSheet`)
- **UI Accent Colors:** `Mono` (`#ffffff`), `Cobalt` (`#3b82f6`), `Emerald` (`#10b981`), `Violet` (`#8b5cf6`), `Amber` (`#f59e0b`), `Rose` (`#f43f5e`).
- **Built-In Wallpapers (`wallpapers.ts`):** `Monolith`, `Blackhole`, `Pure Void`, `Cobalt Aura`, `Violet Bloom`, `Emerald Mist`, `Rose Ember`, `Amber Dusk`, `Obsidian Mist`, `Contour` — previewed live behind the app and exportable as high-res PNGs.
- **In-App Updates (`App updates`):**
  - Native Android OTA updater fetches `version.json` and `glyph-web-bundle.zip` from GitHub Releases (`latest` tag), extracts the web bundle to internal storage (`web_ota/`), and prompts to reload—plus direct `Glyph-Studio.apk` download fallback when native Kotlin changes increment `nativeCode`.
  - Web/PWA fallback checks for Service Worker updates and reloads cleanly.

---

## Architecture Overview

```text
├── src/
│   ├── App.tsx                     # Root navigation state & saved icon/widget/theme persistence
│   ├── index.css                   # Tailwind v4 + Pure Void keyframes (blobs, ripples, shines, sliders)
│   ├── types.ts                    # Core TypeScript types for icons, widgets, themes, wallpapers
│   ├── context/
│   │   └── MotionSettingsContext.tsx
│   ├── data/
│   │   ├── animations.ts           # Motion styles & speed presets
│   │   ├── glyphLibrary.ts         # 11 icon packs + smart app symbol matcher
│   │   ├── installedApps.ts        # Default web app catalog
│   │   ├── themes.ts               # Accents, palettes & curated theme definitions
│   │   ├── wallpapers.ts           # Wallpaper presets & offscreen PNG renderer
│   │   └── widgets.ts              # Widget templates, sizes, surfaces & typography
│   ├── components/                 # Screens, sheets, cropper, previews & 3s GlyphingOverlay
│   └── utils/                      # androidBridge, iconExport, widgetExport, imageInput, storage
├── android/
│   └── app/src/main/java/com/glyph/studio/
│       ├── MainActivity.kt         # WebViewAssetLoader (APK assets + OTA override) & file chooser
│       ├── GlyphBridge.kt          # JS <-> Android bridge (apps, battery, pin, widget scale, OTA)
│       ├── GlyphIconWidgetProvider.kt
│       ├── GlyphWidgetProvider.kt
│       ├── LauncherProxyActivity.kt
│       └── ShortcutPinReceiver.kt
└── .github/workflows/
    └── build-android-apk.yml       # Builds dist/, OTA zip, version.json & Glyph-Studio.apk -> latest release
```

---

## Launcher Compatibility Contract (For Third-Party or Companion Launchers)

Glyph pins items using standard Android APIs—**not** proprietary launcher hacks. Any Android launcher works seamlessly with Glyph if it implements:

1. **Standard Shortcut Pinning:**
   - Declare an Activity handling `android.content.pm.action.CONFIRM_PIN_SHORTCUT` using `LauncherApps.getPinItemRequest(intent)` (makes `ShortcutManager.isRequestPinShortcutSupported()` return `true`).
   - Optionally support legacy `com.android.launcher.action.INSTALL_SHORTCUT`.
2. **Widget Hosting & Pinning:**
   - Implement `AppWidgetHost` + `AppWidgetManager` and declare `android.content.pm.action.CONFIRM_PIN_APPWIDGET` so both `GlyphIconWidgetProvider` (`1×1` badge-free icons) and `GlyphWidgetProvider` (`2×1`, `2×2`, `4×1`, `4×2`) pin and resize without clipping.
3. **OEM Permissions Note:** On ColorOS / Realme UI / HyperOS / MIUI, enable **"Home screen shortcuts"** in **Settings → Apps → Glyph → Permissions**, or use **Pin as 1×1 Widget**.

---

## Future Upgrade Concepts

- **Icon Studio & Packs:**
  - Expand `Apps & Games` with more top Android apps & utilities, custom hex/color-wheel pack tinting, adaptive masks (pebble, teardrop, hex), outer glow/stroke toggles, corner monogram badges, and multi-icon home grid mockups.
- **Live Widgets:**
  - Add Weather, Quick App Dock (`2×1` / `4×1`), Habit/Streak Counter, and Quote templates, plus periodic native widget refresh & tap-to-launch targets in `GlyphWidgetProvider.kt`.
- **Full Theme Bundles & System Wallpaper Apply:**
  - Activate the `CURATED_THEMES` browser (applying Wallpaper + Accent + Motion + Icon + Widget style together), custom hex accents, mesh/photo wallpaper builder (`CustomWallpaperConfig`), JSON share/import, and optional native `WallpaperManager.setBitmap` to apply wallpapers straight to the phone home/lock screen.
- **Launcher Calibration & Release Notes:**
  - Per-launcher `1×1` icon widget calibration presets (Pixel, One UI, Nothing OS, HyperOS) and in-app changelog display before applying OTA/APK updates.

---

## Development & Build

### Web / PWA
```bash
npm install
npm run dev      # Starts Vite dev server on http://localhost:3000
npm run lint     # TypeScript check (tsc --noEmit)
npm run build    # Production bundle in dist/
```

### Android APK & OTA Release
Push changes to GitHub or trigger the **Build Android APK** workflow (`.github/workflows/build-android-apk.yml`). It compiles `dist/`, bundles `glyph-web-bundle.zip` + `version.json`, embeds assets into `android/app/src/main/assets`, and builds `Glyph-Studio.apk` under the `latest` release.
