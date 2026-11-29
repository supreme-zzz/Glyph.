# Fluix

A standalone Nova-style Android Home Launcher with a Pure Void monochrome glassmorphic interface, dynamic particles/rays/ripples, custom icon & label editing, folders, desktop widgets, gestures, and over-the-air updates.

## Build on GitHub

### Option A: From the main repository
Push this repo and run the **Build Fluix APK** GitHub Actions workflow (`.github/workflows/build-launcher-apk.yml`). It publishes **`Fluix.apk`** directly under the **`launcher-latest`** GitHub Release (no ZIP extraction required) and updates automatically over the air.

### Option B: In its own separate GitHub repository
Copy the contents of `launcher-app/` into a brand-new GitHub repository. It includes its own `.github/workflows/build-launcher-apk.yml`, `package.json`, `src/`, and `android/` project ready to build `Fluix.apk` out of the box.

## Set as Default Launcher on Android / Realme
1. Install **`Fluix.apk`**.
2. Open **Fluix** → tap **Set as Default Launcher** (or **Settings → Apps → Default apps → Home app → Fluix**).
3. Swipe up for the App Drawer, swipe down for Notifications, long-press any app to edit its icon/name, and long-press empty space for Nova-style Desktop Settings.
