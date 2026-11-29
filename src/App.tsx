/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { AnimatePresence, MotionConfig } from 'motion/react';
import { useCallback, useMemo, useState } from 'react';
import { AmbientBlobs } from './components/AmbientBlobs';
import { AppListScreen } from './components/AppListScreen';
import { BatchPackScreen } from './components/BatchPackScreen';
import { CommunityScreen } from './components/CommunityScreen';
import { CreateThemeScreen } from './components/CreateThemeScreen';
import { CropScreen } from './components/CropScreen';
import { ErrorBoundary } from './components/ErrorBoundary';
import { GalleryPromptScreen } from './components/GalleryPromptScreen';
import { MainScreen } from './components/MainScreen';
import { OthersScreen } from './components/OthersScreen';
import { SettingsSheet } from './components/SettingsSheet';
import { ThemesScreen } from './components/ThemesScreen';
import { WelcomeSplash } from './components/WelcomeSplash';
import { WidgetEditorScreen } from './components/WidgetEditorScreen';
import { WidgetsHubScreen } from './components/WidgetsHubScreen';
import { AuthProvider } from './context/AuthContext';
import { MotionSettingsProvider } from './context/MotionSettingsContext';
import {
  loadSavedAnimationSpeed,
  loadSavedAnimationStyle,
  saveAnimationSpeed,
  saveAnimationStyle,
} from './data/animations';
import { INSTALLED_APPS } from './data/installedApps';
import {
  buildThemeAccent,
  loadSavedCustomAccentHex,
  loadSavedThemeId,
  saveThemeId,
} from './data/themes';
import {
  WALLPAPER_PRESETS,
  WallpaperPreset,
  wallpaperConfigToPreset,
} from './data/wallpapers';
import { createDefaultWidgetConfig } from './data/widgets';
import {
  AnimationSpeedId,
  AnimationStyleId,
  GlyphTheme,
  IconStyleConfig,
  InstalledApp,
  OthersTab,
  PickedImage,
  SavedShortcut,
  ScreenMode,
  ThemeAccentId,
  WidgetConfig,
  WidgetType,
} from './types';
import {
  clearSavedShortcuts,
  loadSavedShortcuts,
  saveShortcutToHistory,
} from './utils/shortcutsStorage';
import {
  deleteSavedTheme,
  loadCustomWallpaperPresetJson,
  loadSavedThemes,
  markThemePublished,
  saveCustomWallpaperPresetJson,
  saveThemeToLibrary,
} from './utils/themesStorage';
import {
  deleteSavedWidget,
  loadSavedWidgets,
  saveWidgetToLibrary,
} from './utils/widgetsStorage';

const WALLPAPER_STORAGE_KEY = 'glyph_wallpaper_id_v1';
const UI_LOOK_PRESET_KEY = 'glyph_ui_look_pure_void_v1';

function ensurePureVoidFluidPreset(): void {
  try {
    if (localStorage.getItem(UI_LOOK_PRESET_KEY)) return;
    localStorage.setItem(UI_LOOK_PRESET_KEY, '1');
    saveThemeId('mono', '#ffffff');
    saveAnimationStyle('slide');
    saveAnimationSpeed('normal');
    saveCustomWallpaperPresetJson(null);
    localStorage.setItem(WALLPAPER_STORAGE_KEY, 'pure-void');
  } catch {
    // Ignore storage errors
  }
}

ensurePureVoidFluidPreset();

function loadSavedWallpaper(): WallpaperPreset {
  try {
    const customJson = loadCustomWallpaperPresetJson();
    if (customJson) {
      const parsed = JSON.parse(customJson) as WallpaperPreset;
      if (parsed && parsed.previewCss) return parsed;
    }
    const id = localStorage.getItem(WALLPAPER_STORAGE_KEY);
    if (id) {
      const found = WALLPAPER_PRESETS.find((w) => w.id === id);
      if (found) return found;
    }
  } catch {
    // Ignore storage errors
  }
  return WALLPAPER_PRESETS.find((w) => w.id === 'pure-void') || WALLPAPER_PRESETS[0];
}

const DEFAULT_STYLE: IconStyleConfig = {
  shape: 'squircle',
  filter: 'original',
  padding: 0,
  plateColor: '#000000',
  rimBorder: false,
};

export default function App() {
  const [showSplash, setShowSplash] = useState(true);
  const [screen, setScreen] = useState<ScreenMode>('main');
  const [direction, setDirection] = useState<number>(1);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [othersTab, setOthersTab] = useState<OthersTab>('widgets');

  const [themeId, setThemeId] = useState<ThemeAccentId | 'custom'>(() =>
    loadSavedThemeId()
  );
  const [customAccentHex, setCustomAccentHex] = useState<string>(() =>
    loadSavedCustomAccentHex()
  );
  const themeAccent = useMemo(
    () => buildThemeAccent(themeId, customAccentHex),
    [themeId, customAccentHex]
  );

  const [animationStyle, setAnimationStyle] = useState<AnimationStyleId>(() =>
    loadSavedAnimationStyle()
  );
  const [animationSpeed, setAnimationSpeed] = useState<AnimationSpeedId>(() =>
    loadSavedAnimationSpeed()
  );
  const [replayCount, setReplayCount] = useState(0);

  const [activeWallpaper, setActiveWallpaper] = useState<WallpaperPreset>(() =>
    loadSavedWallpaper()
  );
  const [activeThemeName, setActiveThemeName] = useState<string | undefined>(undefined);

  const [hasScanned, setHasScanned] = useState(false);
  const [customApps, setCustomApps] = useState<InstalledApp[]>([]);
  const [savedShortcuts, setSavedShortcuts] = useState<SavedShortcut[]>(() =>
    loadSavedShortcuts()
  );
  const [savedWidgets, setSavedWidgets] = useState<WidgetConfig[]>(() =>
    loadSavedWidgets()
  );
  const [savedThemes, setSavedThemes] = useState<GlyphTheme[]>(() =>
    loadSavedThemes()
  );

  const [selectedApp, setSelectedApp] = useState<InstalledApp>(INSTALLED_APPS[0]);
  const [batchApps, setBatchApps] = useState<InstalledApp[]>([]);
  const [pickedImage, setPickedImage] = useState<PickedImage | null>(null);
  const [cropTarget, setCropTarget] = useState<'icon' | 'widget'>('icon');
  const [croppedImageSrc, setCroppedImageSrc] = useState<string>('');
  const [shortcutName, setShortcutName] = useState<string>(INSTALLED_APPS[0].name);
  const [defaultIconStyle, setDefaultIconStyle] = useState<IconStyleConfig>(DEFAULT_STYLE);
  const [styleConfig, setStyleConfig] = useState<IconStyleConfig>(DEFAULT_STYLE);

  const [activeWidget, setActiveWidget] = useState<WidgetConfig>(() =>
    createDefaultWidgetConfig('clock')
  );

  const buildThemeFromCurrentSetup = useCallback(
    (name = `My Setup ${savedThemes.length + 1}`): GlyphTheme => {
      const now = Date.now();
      return {
        id: `theme-${now}`,
        name,
        description: '',
        vibe: 'minimal',
        wallpaper: activeWallpaper.customConfig
          ? activeWallpaper.customConfig
          : {
              mode: 'preset',
              presetId: activeWallpaper.id,
              baseHex: '#000000',
              glow1Hex: themeAccent.hex,
              glow2Hex: '#52525b',
              photoDataUrl: '',
            },
        accentId: themeId,
        accentHex: themeAccent.hex,
        animationStyle,
        animationSpeed,
        iconStyle: { ...defaultIconStyle },
        widgetSurface: activeWidget.surface,
        widgetFont: activeWidget.fontStyle,
        widgetCorners: activeWidget.corners,
        widgetType:
          activeWidget.type === 'photo' ? 'clock' : activeWidget.type,
        widgetQuote: activeWidget.noteBody || 'Stay sharp.',
        createdAt: now,
        updatedAt: now,
      };
    },
    [
      savedThemes.length,
      activeWallpaper,
      themeAccent.hex,
      themeId,
      animationStyle,
      animationSpeed,
      defaultIconStyle,
      activeWidget,
    ]
  );

  const [themeDraft, setThemeDraft] = useState<GlyphTheme>(() =>
    buildThemeFromCurrentSetup('New Theme')
  );

  const navigateTo = (nextScreen: ScreenMode, navDirection: number) => {
    setDirection(navDirection);
    setScreen(nextScreen);
  };

  const handleChangeTheme = useCallback((nextId: ThemeAccentId) => {
    setThemeId(nextId);
    const acc = buildThemeAccent(nextId);
    setCustomAccentHex(acc.hex);
    saveThemeId(nextId, acc.hex);
  }, []);

  const handleChangeAnimationStyle = useCallback((nextId: AnimationStyleId) => {
    setAnimationStyle(nextId);
    saveAnimationStyle(nextId);
    setReplayCount((c) => c + 1);
  }, []);

  const handleChangeAnimationSpeed = useCallback((nextId: AnimationSpeedId) => {
    setAnimationSpeed(nextId);
    saveAnimationSpeed(nextId);
    setReplayCount((c) => c + 1);
  }, []);

  const handleApplyWallpaper = useCallback((preset: WallpaperPreset) => {
    setActiveWallpaper(preset);
    try {
      if (preset.customConfig) {
        saveCustomWallpaperPresetJson(JSON.stringify(preset));
      } else {
        saveCustomWallpaperPresetJson(null);
        localStorage.setItem(WALLPAPER_STORAGE_KEY, preset.id);
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  const handleApplyGlyphTheme = useCallback(
    (theme: GlyphTheme) => {
      // Apply accent
      setThemeId(theme.accentId);
      setCustomAccentHex(theme.accentHex);
      saveThemeId(theme.accentId, theme.accentHex);

      // Apply wallpaper
      const wpPreset = wallpaperConfigToPreset(theme.wallpaper, theme.name);
      handleApplyWallpaper(wpPreset);

      // Apply motion
      setAnimationStyle(theme.animationStyle);
      saveAnimationStyle(theme.animationStyle);
      setAnimationSpeed(theme.animationSpeed);
      saveAnimationSpeed(theme.animationSpeed);
      setReplayCount((c) => c + 1);

      // Apply default icon & widget look
      setDefaultIconStyle(theme.iconStyle);
      setStyleConfig(theme.iconStyle);
      setActiveWidget((prev) => ({
        ...prev,
        surface: theme.widgetSurface,
        fontStyle: theme.widgetFont,
        corners: theme.widgetCorners,
      }));
      setActiveThemeName(theme.name);
    },
    [handleApplyWallpaper]
  );

  const handleScanComplete = useCallback(() => {
    setHasScanned(true);
  }, []);

  const handleAddAnother = useCallback(() => {
    setHasScanned(false);
    navigateTo('appList', 1);
  }, []);

  const handleAddCustomApp = useCallback(
    (name: string): InstalledApp => {
      const normalized = name.trim();
      const existing = [...customApps, ...INSTALLED_APPS].find(
        (app) => app.name.toLowerCase() === normalized.toLowerCase()
      );
      if (existing) return existing;

      const slug = normalized.toLowerCase().replace(/[^a-z0-9]+/g, '') || 'custom';
      const newApp: InstalledApp = {
        id: `custom-${slug}-${Date.now()}`,
        name: normalized,
        packageName: `com.custom.${slug}`,
        iconName: 'smartphone',
        isCustom: true,
      };
      setCustomApps((prev) => [newApp, ...prev]);
      return newApp;
    },
    [customApps]
  );

  const handleSaveShortcut = useCallback((shortcut: SavedShortcut) => {
    setSavedShortcuts(saveShortcutToHistory(shortcut));
  }, []);

  const handleClearHistory = useCallback(() => {
    setSavedShortcuts(clearSavedShortcuts());
  }, []);

  const handleSelectSavedShortcut = useCallback((shortcut: SavedShortcut) => {
    setSelectedApp(shortcut.app);
    setShortcutName(shortcut.name);
    setCroppedImageSrc(shortcut.croppedImageSrc);
    setStyleConfig(shortcut.style);
    setPickedImage({
      src: shortcut.croppedImageSrc,
      width: 512,
      height: 512,
    });
    navigateTo('others', 1);
  }, []);

  const handleCreateWidget = useCallback((type: WidgetType) => {
    setActiveWidget(createDefaultWidgetConfig(type));
    navigateTo('widgetEditor', 1);
  }, []);

  const handleEditWidget = useCallback((widget: WidgetConfig) => {
    setActiveWidget(widget);
    navigateTo('widgetEditor', 1);
  }, []);

  const handleDuplicateWidget = useCallback((widget: WidgetConfig) => {
    const copy: WidgetConfig = {
      ...widget,
      id: `widget-${widget.type}-${Date.now()}`,
      createdAt: Date.now(),
    };
    setSavedWidgets(saveWidgetToLibrary(copy));
  }, []);

  const handleDeleteWidget = useCallback((id: string) => {
    setSavedWidgets(deleteSavedWidget(id));
  }, []);

  const handleSaveWidget = useCallback((widget: WidgetConfig) => {
    setSavedWidgets(saveWidgetToLibrary(widget));
  }, []);

  const handleOpenNewCreateTheme = useCallback(() => {
    setThemeDraft(buildThemeFromCurrentSetup(`Theme ${savedThemes.length + 1}`));
    navigateTo('createTheme', 1);
  }, [buildThemeFromCurrentSetup, savedThemes.length]);

  const handleRemixTheme = useCallback((source: GlyphTheme) => {
    const now = Date.now();
    setThemeDraft({
      ...source,
      id: `theme-${now}`,
      name: `${source.name} Remix`.slice(0, 48),
      publishedDocId: undefined,
      isBuiltIn: false,
      createdAt: now,
      updatedAt: now,
    });
    navigateTo('createTheme', 1);
  }, []);

  const handleEditSavedTheme = useCallback((theme: GlyphTheme) => {
    setThemeDraft(theme);
    navigateTo('createTheme', 1);
  }, []);

  const handleSaveTheme = useCallback((theme: GlyphTheme) => {
    setSavedThemes(saveThemeToLibrary(theme));
  }, []);

  const handleDeleteSavedTheme = useCallback((id: string) => {
    setSavedThemes(deleteSavedTheme(id));
  }, []);

  const handleMarkThemePublished = useCallback(
    (localThemeId: string, docId: string, authorId: string, authorName: string) => {
      setSavedThemes(markThemePublished(localThemeId, docId, authorId, authorName));
    },
    []
  );

  const handleCaptureCurrentAsTheme = useCallback(() => {
    const captured = buildThemeFromCurrentSetup(
      activeThemeName || `Setup ${savedThemes.length + 1}`
    );
    setSavedThemes(saveThemeToLibrary(captured));
  }, [buildThemeFromCurrentSetup, activeThemeName, savedThemes.length]);

  return (
    <ErrorBoundary>
      <AuthProvider>
        <MotionConfig reducedMotion="user">
          <MotionSettingsProvider
            animationStyle={animationStyle}
            animationSpeed={animationSpeed}
            replayCount={replayCount}
          >
            <div className="relative min-h-[100dvh] w-full overflow-x-hidden bg-black text-white">
              <AmbientBlobs
                themeAccent={themeAccent}
                activeWallpaper={activeWallpaper}
              />

              <AnimatePresence>
                {showSplash && (
                  <WelcomeSplash
                    key="welcome-splash"
                    themeAccent={themeAccent}
                    onFinish={() => setShowSplash(false)}
                  />
                )}
              </AnimatePresence>

              <AnimatePresence mode="wait" custom={direction}>
                {screen === 'main' && (
                  <MainScreen
                    key="main-screen"
                    direction={direction}
                    themeAccent={themeAccent}
                    savedIconsCount={savedShortcuts.length}
                    savedWidgetsCount={savedWidgets.length}
                    savedThemesCount={savedThemes.length}
                    onOpenReplace={() => navigateTo('appList', 1)}
                    onOpenSettings={() => setIsSettingsOpen(true)}
                    onOpenOthers={() => {
                      setOthersTab('widgets');
                      navigateTo('widgets', 1);
                    }}
                  />
                )}

                {screen === 'appList' && (
                  <AppListScreen
                    key="app-list-screen"
                    direction={direction}
                    hasScanned={hasScanned}
                    customApps={customApps}
                    savedShortcuts={savedShortcuts}
                    themeAccent={themeAccent}
                    onScanComplete={handleScanComplete}
                    onAddCustomApp={handleAddCustomApp}
                    onBack={() => navigateTo('main', -1)}
                    onSelectApp={(app) => {
                      setSelectedApp(app);
                      setShortcutName(app.name);
                      setStyleConfig(defaultIconStyle);
                      navigateTo('galleryPrompt', 1);
                    }}
                    onOpenBatchBuilder={(apps) => {
                      setBatchApps(apps);
                      navigateTo('batch', 1);
                    }}
                    onSelectSavedShortcut={handleSelectSavedShortcut}
                    onClearHistory={handleClearHistory}
                  />
                )}

                {screen === 'batch' && (
                  <BatchPackScreen
                    key="batch-pack-screen"
                    direction={direction}
                    apps={batchApps}
                    themeAccent={themeAccent}
                    onSaveShortcut={handleSaveShortcut}
                    onMainMenu={() => navigateTo('main', -1)}
                    onBack={() => navigateTo('appList', -1)}
                  />
                )}

                {screen === 'galleryPrompt' && (
                  <GalleryPromptScreen
                    key="gallery-prompt-screen"
                    direction={direction}
                    selectedApp={selectedApp}
                    themeAccent={themeAccent}
                    onBack={() => navigateTo('appList', -1)}
                    onImagePicked={(image) => {
                      setCropTarget('icon');
                      setPickedImage((prev) => {
                        if (prev?.src.startsWith('blob:')) {
                          URL.revokeObjectURL(prev.src);
                        }
                        return image;
                      });
                      navigateTo('crop', 1);
                    }}
                  />
                )}

                {screen === 'crop' && (
                  <CropScreen
                    key="crop-screen"
                    direction={direction}
                    pickedImage={pickedImage}
                    themeAccent={themeAccent}
                    onCancel={() =>
                      navigateTo(
                        cropTarget === 'widget' ? 'widgetEditor' : 'galleryPrompt',
                        -1
                      )
                    }
                    onConfirm={(croppedUrl) => {
                      if (cropTarget === 'widget') {
                        setActiveWidget((prev) => ({ ...prev, photoSrc: croppedUrl }));
                        navigateTo('widgetEditor', -1);
                      } else {
                        setCroppedImageSrc(croppedUrl);
                        navigateTo('others', 1);
                      }
                    }}
                  />
                )}

                {screen === 'others' && (
                  <OthersScreen
                    key="others-screen"
                    direction={direction}
                    selectedApp={selectedApp}
                    croppedImageSrc={croppedImageSrc}
                    name={shortcutName}
                    styleConfig={styleConfig}
                    themeAccent={themeAccent}
                    activeWallpaper={activeWallpaper}
                    onNameChange={setShortcutName}
                    onStyleChange={setStyleConfig}
                    onSaveShortcut={handleSaveShortcut}
                    onOpenSettings={() => setIsSettingsOpen(true)}
                    onAddAnother={handleAddAnother}
                    onMainMenu={() => navigateTo('main', -1)}
                    onBack={() => navigateTo('crop', -1)}
                    onChangeImage={() => navigateTo('galleryPrompt', -1)}
                  />
                )}

                {screen === 'widgets' && (
                  <WidgetsHubScreen
                    key="widgets-hub-screen"
                    direction={direction}
                    activeTab={othersTab}
                    savedWidgets={savedWidgets}
                    savedShortcuts={savedShortcuts}
                    savedThemes={savedThemes}
                    themeAccent={themeAccent}
                    activeWallpaper={activeWallpaper}
                    onChangeTab={setOthersTab}
                    onBack={() => navigateTo('main', -1)}
                    onCreateWidget={handleCreateWidget}
                    onEditWidget={handleEditWidget}
                    onDuplicateWidget={handleDuplicateWidget}
                    onDeleteWidget={handleDeleteWidget}
                    onSelectSavedShortcut={handleSelectSavedShortcut}
                    onOpenThemes={() => navigateTo('themes', 1)}
                    onCreateTheme={handleOpenNewCreateTheme}
                    onCaptureCurrentAsTheme={handleCaptureCurrentAsTheme}
                    onEditTheme={handleEditSavedTheme}
                    onApplyTheme={handleApplyGlyphTheme}
                    onDeleteTheme={handleDeleteSavedTheme}
                    onMarkPublished={handleMarkThemePublished}
                    onOpenCommunity={() => navigateTo('community', 1)}
                  />
                )}

                {screen === 'widgetEditor' && (
                  <WidgetEditorScreen
                    key="widget-editor-screen"
                    direction={direction}
                    widget={activeWidget}
                    savedShortcuts={savedShortcuts}
                    themeAccent={themeAccent}
                    activeWallpaper={activeWallpaper}
                    onChange={setActiveWidget}
                    onSaveWidget={handleSaveWidget}
                    onPickPhotoForCrop={(image) => {
                      setCropTarget('widget');
                      setPickedImage((prev) => {
                        if (prev?.src.startsWith('blob:')) {
                          URL.revokeObjectURL(prev.src);
                        }
                        return image;
                      });
                      navigateTo('crop', 1);
                    }}
                    onOpenSettings={() => setIsSettingsOpen(true)}
                    onAddAnother={() => navigateTo('widgets', -1)}
                    onBack={() => navigateTo('widgets', -1)}
                  />
                )}

                {screen === 'themes' && (
                  <ThemesScreen
                    key="themes-screen"
                    direction={direction}
                    themeAccent={themeAccent}
                    activeThemeName={activeThemeName}
                    onBack={() => navigateTo('widgets', -1)}
                    onApplyTheme={handleApplyGlyphTheme}
                    onRemixTheme={handleRemixTheme}
                    onOpenCreate={handleOpenNewCreateTheme}
                  />
                )}

                {screen === 'createTheme' && (
                  <CreateThemeScreen
                    key={`create-theme-${themeDraft.id}`}
                    direction={direction}
                    initialTheme={themeDraft}
                    themeAccent={themeAccent}
                    onBack={() => navigateTo('widgets', -1)}
                    onSaveTheme={handleSaveTheme}
                    onMarkPublished={handleMarkThemePublished}
                    onApplyTheme={handleApplyGlyphTheme}
                    onGoToSaved={() => {
                      setOthersTab('saved');
                      navigateTo('widgets', 1);
                    }}
                    onGoToCommunity={() => navigateTo('community', 1)}
                  />
                )}

                {screen === 'community' && (
                  <CommunityScreen
                    key="community-screen"
                    direction={direction}
                    themeAccent={themeAccent}
                    savedThemes={savedThemes}
                    onBack={() => navigateTo('widgets', -1)}
                    onApplyTheme={handleApplyGlyphTheme}
                    onSaveCopyToOthers={handleSaveTheme}
                    onMarkPublished={handleMarkThemePublished}
                    onOpenCreate={handleOpenNewCreateTheme}
                  />
                )}
              </AnimatePresence>

              <SettingsSheet
                isOpen={isSettingsOpen}
                activeWallpaper={activeWallpaper}
                themeAccent={themeAccent}
                animationStyle={animationStyle}
                animationSpeed={animationSpeed}
                onChangeTheme={handleChangeTheme}
                onChangeAnimationStyle={handleChangeAnimationStyle}
                onChangeAnimationSpeed={handleChangeAnimationSpeed}
                onApplyWallpaper={handleApplyWallpaper}
                onClose={() => setIsSettingsOpen(false)}
              />
            </div>
          </MotionSettingsProvider>
        </MotionConfig>
      </AuthProvider>
    </ErrorBoundary>
  );
}
