import { User } from 'firebase/auth';
import {
  Timestamp,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { OperationType, db, handleFirestoreError } from '../firebase';
import {
  AnimationSpeedId,
  AnimationStyleId,
  GlyphTheme,
  IconFilter,
  IconShape,
  ThemeAccentId,
  ThemeVibe,
  WallpaperMode,
  WidgetCornerStyle,
  WidgetFontStyle,
  WidgetSurface,
} from '../types';

const COLLECTION = 'communityThemes';

function safeHex(hex: string, fallback: string): string {
  return /^#[0-9a-fA-F]{6}$/.test(hex) ? hex.toLowerCase() : fallback;
}

function clampStr(val: string, maxLen: number): string {
  return (val || '').trim().slice(0, maxLen);
}

function safeDocId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 96);
  return cleaned || `theme-${Date.now()}`;
}

function mapDocToTheme(id: string, data: Record<string, unknown>): GlyphTheme {
  const createdTs = data.createdAt instanceof Timestamp ? data.createdAt.toMillis() : Date.now();
  const updatedTs = data.updatedAt instanceof Timestamp ? data.updatedAt.toMillis() : createdTs;

  return {
    id,
    publishedDocId: id,
    authorId: String(data.authorId || ''),
    authorName: String(data.authorName || 'Creator'),
    name: String(data.name || 'Untitled Theme'),
    description: String(data.description || ''),
    vibe: (data.vibe as ThemeVibe) || 'minimal',
    wallpaper: {
      mode: (data.wallpaperMode as WallpaperMode) || 'mesh',
      presetId: String(data.wallpaperPresetId || 'cobalt-aura'),
      baseHex: String(data.wallpaperBaseHex || '#070b14'),
      glow1Hex: String(data.wallpaperGlow1Hex || '#3b82f6'),
      glow2Hex: String(data.wallpaperGlow2Hex || '#2563eb'),
      photoDataUrl: String(data.wallpaperPhotoDataUrl || ''),
    },
    accentId: (data.accentId as ThemeAccentId | 'custom') || 'cobalt',
    accentHex: String(data.accentHex || '#3b82f6'),
    animationStyle: (data.animationStyle as AnimationStyleId) || 'slide',
    animationSpeed: (data.animationSpeed as AnimationSpeedId) || 'normal',
    iconStyle: {
      shape: (data.iconShape as IconShape) || 'squircle',
      filter: (data.iconFilter as IconFilter) || 'original',
      plateColor: String(data.iconPlateColor || '#000000'),
      rimBorder: Boolean(data.iconRimBorder),
      padding: typeof data.iconPadding === 'number' ? data.iconPadding : 4,
    },
    widgetSurface: (data.widgetSurface as WidgetSurface) || 'matte',
    widgetFont: (data.widgetFont as WidgetFontStyle) || 'rounded',
    widgetCorners: (data.widgetCorners as WidgetCornerStyle) || 'squircle',
    widgetType:
      (data.widgetType as 'clock' | 'note' | 'battery' | 'countdown' | 'calendar') || 'clock',
    widgetQuote: String(data.widgetQuote || 'Stay minimal.'),
    likesCount: typeof data.likesCount === 'number' ? data.likesCount : 0,
    installsCount: typeof data.installsCount === 'number' ? data.installsCount : 0,
    createdAt: createdTs,
    updatedAt: updatedTs,
  };
}

function buildPayload(theme: GlyphTheme, user: User, isUpdate: boolean) {
  const safePhoto =
    theme.wallpaper.mode === 'photo' &&
    /^data:image\/(jpeg|webp|png);base64,[A-Za-z0-9+/=]+$/.test(theme.wallpaper.photoDataUrl) &&
    theme.wallpaper.photoDataUrl.length <= 260000
      ? theme.wallpaper.photoDataUrl
      : '';

  const effectiveMode: WallpaperMode =
    theme.wallpaper.mode === 'photo' && !safePhoto ? 'mesh' : theme.wallpaper.mode;

  const base = {
    authorName: clampStr(user.displayName || 'Creator', 48) || 'Creator',
    name: clampStr(theme.name, 48) || 'Untitled Theme',
    description: clampStr(theme.description, 160),
    vibe: theme.vibe,
    wallpaperMode: effectiveMode,
    wallpaperPresetId: clampStr(theme.wallpaper.presetId || 'custom-mesh', 48) || 'custom-mesh',
    wallpaperBaseHex: safeHex(theme.wallpaper.baseHex, '#0b0b0c'),
    wallpaperGlow1Hex: safeHex(theme.wallpaper.glow1Hex, '#3b82f6'),
    wallpaperGlow2Hex: safeHex(theme.wallpaper.glow2Hex, '#8b5cf6'),
    wallpaperPhotoDataUrl: safePhoto,
    accentId: theme.accentId,
    accentHex: safeHex(theme.accentHex, '#3b82f6'),
    animationStyle: theme.animationStyle,
    animationSpeed: theme.animationSpeed,
    iconShape: theme.iconStyle.shape,
    iconFilter: theme.iconStyle.filter,
    iconPlateColor: safeHex(theme.iconStyle.plateColor, '#000000'),
    iconRimBorder: Boolean(theme.iconStyle.rimBorder),
    iconPadding: Math.min(28, Math.max(0, Number(theme.iconStyle.padding) || 0)),
    widgetSurface: theme.widgetSurface,
    widgetFont: theme.widgetFont,
    widgetCorners: theme.widgetCorners,
    widgetType: theme.widgetType,
    widgetQuote: clampStr(theme.widgetQuote, 48),
    updatedAt: serverTimestamp(),
  };

  if (isUpdate) {
    return base;
  }

  return {
    ...base,
    authorId: user.uid,
    visibility: 'public',
    likesCount: 0,
    installsCount: 0,
    createdAt: serverTimestamp(),
  };
}

export async function fetchCommunityThemesOnce(): Promise<GlyphTheme[]> {
  try {
    const q = query(
      collection(db, COLLECTION),
      where('visibility', '==', 'public'),
      limit(60)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => mapDocToTheme(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => b.createdAt - a.createdAt);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, COLLECTION);
  }
}

export function subscribeCommunityThemes(
  onData: (themes: GlyphTheme[]) => void,
  onError?: (err: Error) => void
): () => void {
  const q = query(
    collection(db, COLLECTION),
    where('visibility', '==', 'public'),
    limit(60)
  );
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs
        .map((d) => mapDocToTheme(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => b.createdAt - a.createdAt);
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, COLLECTION);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) {
          onError(wrapped);
        }
      }
    }
  );
}

export async function publishThemeToCommunity(
  theme: GlyphTheme,
  user: User
): Promise<string> {
  if (!user.emailVerified) {
    throw new Error('Please sign in with a verified Google account to publish.');
  }

  const isUpdatingOwn =
    Boolean(theme.publishedDocId) && theme.authorId === user.uid;

  if (isUpdatingOwn && theme.publishedDocId) {
    const docId = safeDocId(theme.publishedDocId);
    const path = `${COLLECTION}/${docId}`;
    try {
      await updateDoc(doc(db, COLLECTION, docId), buildPayload(theme, user, true));
      return docId;
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  }

  const newId = safeDocId(`theme-${user.uid.slice(0, 8)}-${Date.now()}`);
  const path = `${COLLECTION}/${newId}`;
  try {
    await setDoc(doc(db, COLLECTION, newId), buildPayload(theme, user, false));
    return newId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteCommunityTheme(themeId: string): Promise<void> {
  const id = safeDocId(themeId);
  const path = `${COLLECTION}/${id}`;
  try {
    await deleteDoc(doc(db, COLLECTION, id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchUserLikedThemeIds(
  themeIds: string[],
  userId: string
): Promise<Set<string>> {
  const liked = new Set<string>();
  const slice = themeIds.slice(0, 40);
  await Promise.all(
    slice.map(async (id) => {
      const path = `${COLLECTION}/${id}/likes/${userId}`;
      try {
        const snap = await getDoc(doc(db, COLLECTION, id, 'likes', userId));
        if (snap.exists()) liked.add(id);
      } catch {
        // Ignore single doc read failure gracefully
        void path;
      }
    })
  );
  return liked;
}

export async function toggleLikeCommunityTheme(
  themeId: string,
  userId: string,
  currentlyLiked: boolean
): Promise<void> {
  const safeId = safeDocId(themeId);
  const themeRef = doc(db, COLLECTION, safeId);
  const likeRef = doc(db, COLLECTION, safeId, 'likes', userId);
  const batch = writeBatch(db);

  if (currentlyLiked) {
    batch.delete(likeRef);
    batch.update(themeRef, {
      likesCount: increment(-1),
      updatedAt: serverTimestamp(),
    });
  } else {
    batch.set(likeRef, {
      userId,
      createdAt: serverTimestamp(),
    });
    batch.update(themeRef, {
      likesCount: increment(1),
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${COLLECTION}/${safeId}/likes/${userId}`);
  }
}

export async function recordThemeInstall(themeId: string): Promise<void> {
  const safeId = safeDocId(themeId);
  const path = `${COLLECTION}/${safeId}`;
  try {
    await updateDoc(doc(db, COLLECTION, safeId), {
      installsCount: increment(1),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}
