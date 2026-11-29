import { PickedImage } from '../types';

export const ACCEPTED_IMAGE_TYPES =
  'image/*,.png,.jpg,.jpeg,.jfif,.webp,.gif,.svg,.bmp,.avif,.ico,.heic,.heif,.tif,.tiff';

const IMAGE_EXT_RE =
  /\.(png|jpe?g|jfif|webp|gif|svg|bmp|avif|ico|heic|heif|tiff?)$/i;
const HEIC_EXT_RE = /\.(heic|heif)$/i;
const SVG_EXT_RE = /\.svg$/i;
const ICO_EXT_RE = /\.ico$/i;

const MAX_SAFE_DIMENSION = 2048;

export function loadImageDimensions(src: string): Promise<PickedImage> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const w = img.naturalWidth || img.width || 0;
      const h = img.naturalHeight || img.height || 0;
      if (w <= 0 || h <= 0) {
        reject(new Error('Image has zero dimensions'));
        return;
      }
      resolve({ src, width: w, height: h });
    };
    img.onerror = () => reject(new Error('Image load failed'));
    img.src = src;
  });
}

function readBlobAsDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject(new Error('Invalid image file'));
    };
    reader.onerror = () => reject(new Error('Could not read file'));
    reader.readAsDataURL(blob);
  });
}

async function normalizeDimensionsWithCanvas(
  source: CanvasImageSource,
  width: number,
  height: number
): Promise<PickedImage> {
  const maxEdge = Math.max(width, height, 1);
  const scale = maxEdge > MAX_SAFE_DIMENSION ? MAX_SAFE_DIMENSION / maxEdge : 1;
  const targetW = Math.max(1, Math.round(width * scale));
  const targetH = Math.max(1, Math.round(height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas unavailable');
  }
  ctx.clearRect(0, 0, targetW, targetH);
  ctx.drawImage(source, 0, 0, targetW, targetH);

  return {
    src: canvas.toDataURL('image/png'),
    width: targetW,
    height: targetH,
  };
}

async function tryBitmapDecode(blob: Blob): Promise<PickedImage | null> {
  if (typeof createImageBitmap !== 'function') return null;
  let bitmap: ImageBitmap | null = null;
  try {
    bitmap = await createImageBitmap(blob);
    if (bitmap.width <= 0 || bitmap.height <= 0) return null;
    return await normalizeDimensionsWithCanvas(bitmap, bitmap.width, bitmap.height);
  } catch {
    return null;
  } finally {
    bitmap?.close();
  }
}

async function isHeicHeader(file: Blob): Promise<boolean> {
  try {
    const buf = await file.slice(0, 16).arrayBuffer();
    if (buf.byteLength < 12) return false;
    const bytes = new Uint8Array(buf);
    const box = String.fromCharCode(bytes[4], bytes[5], bytes[6], bytes[7]);
    if (box !== 'ftyp') return false;
    const brand = String.fromCharCode(bytes[8], bytes[9], bytes[10], bytes[11]).toLowerCase();
    return ['heic', 'heix', 'hevc', 'hevx', 'heim', 'heis', 'mif1', 'msf1'].includes(brand);
  } catch {
    return false;
  }
}

async function decodeHeicBlob(file: File): Promise<Blob | null> {
  try {
    const mod = await import('heic2any');
    const heic2any = mod.default;
    const converted = await heic2any({
      blob: file,
      toType: 'image/png',
      quality: 0.92,
    });
    return Array.isArray(converted) ? converted[0] || null : converted;
  } catch {
    return null;
  }
}

async function normalizeSvgFile(file: File): Promise<PickedImage> {
  const rawText = await file.text();
  const parser = new DOMParser();
  const doc = parser.parseFromString(rawText, 'image/svg+xml');
  const svgEl = doc.documentElement;
  if (!svgEl || svgEl.nodeName.toLowerCase() !== 'svg') {
    throw new Error('Invalid SVG');
  }

  if (!svgEl.getAttribute('xmlns')) {
    svgEl.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  }

  let w = parseFloat(svgEl.getAttribute('width') || '');
  let h = parseFloat(svgEl.getAttribute('height') || '');
  const widthAttr = svgEl.getAttribute('width') || '';
  const heightAttr = svgEl.getAttribute('height') || '';

  if (!Number.isFinite(w) || w <= 0 || widthAttr.includes('%') || !Number.isFinite(h) || h <= 0 || heightAttr.includes('%')) {
    const vb = (svgEl.getAttribute('viewBox') || '')
      .trim()
      .split(/[\s,]+/)
      .map(Number);
    if (vb.length === 4 && Number.isFinite(vb[2]) && vb[2] > 0 && Number.isFinite(vb[3]) && vb[3] > 0) {
      w = vb[2];
      h = vb[3];
    } else {
      w = 512;
      h = 512;
    }
  }

  const maxEdge = Math.max(w, h);
  const scale = maxEdge < 512 ? 1024 / maxEdge : maxEdge > 1024 ? 1024 / maxEdge : 1;
  const outW = Math.max(1, Math.round(w * scale));
  const outH = Math.max(1, Math.round(h * scale));

  svgEl.setAttribute('width', String(outW));
  svgEl.setAttribute('height', String(outH));

  const serialized = new XMLSerializer().serializeToString(svgEl);
  const svgDataUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(serialized)}`;
  const loaded = await loadImageDimensions(svgDataUrl);

  const img = new Image();
  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () => reject(new Error('SVG rasterize failed'));
    img.src = loaded.src;
  });

  return normalizeDimensionsWithCanvas(img, outW, outH);
}

async function extractIcoBestFrame(file: File): Promise<Blob | null> {
  try {
    const buffer = await file.arrayBuffer();
    if (buffer.byteLength < 22) return null;
    const view = new DataView(buffer);
    const reserved = view.getUint16(0, true);
    const type = view.getUint16(2, true);
    const count = view.getUint16(4, true);
    if (reserved !== 0 || type !== 1 || count <= 0 || count > 64) return null;

    let bestPngOffset = 0;
    let bestPngSize = 0;
    let bestScore = -1;

    for (let i = 0; i < count; i++) {
      const entryOffset = 6 + i * 16;
      if (entryOffset + 16 > buffer.byteLength) break;
      const w = view.getUint8(entryOffset) || 256;
      const h = view.getUint8(entryOffset + 1) || 256;
      const size = view.getUint32(entryOffset + 8, true);
      const offset = view.getUint32(entryOffset + 12, true);
      if (offset + size > buffer.byteLength || size < 8) continue;

      const bytes = new Uint8Array(buffer, offset, 8);
      const isPng =
        bytes[0] === 0x89 &&
        bytes[1] === 0x50 &&
        bytes[2] === 0x4e &&
        bytes[3] === 0x47;
      const score = w * h + (isPng ? 1000000 : 0);
      if (isPng && score > bestScore) {
        bestScore = score;
        bestPngOffset = offset;
        bestPngSize = size;
      }
    }

    if (bestPngSize > 0) {
      return new Blob([buffer.slice(bestPngOffset, bestPngOffset + bestPngSize)], {
        type: 'image/png',
      });
    }
    return null;
  } catch {
    return null;
  }
}

async function decodeStandardBlob(blob: Blob): Promise<PickedImage> {
  // 1. Try createImageBitmap first (handles EXIF orientation and many formats cleanly)
  const fromBitmap = await tryBitmapDecode(blob);
  if (fromBitmap) return fromBitmap;

  // 2. Try ObjectURL + <img>, normalizing oversized images onto a <=2048px canvas
  const objectUrl = URL.createObjectURL(blob);
  try {
    const loaded = await loadImageDimensions(objectUrl);
    if (loaded.width > MAX_SAFE_DIMENSION || loaded.height > MAX_SAFE_DIMENSION) {
      const img = new Image();
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error('Image scale failed'));
        img.src = objectUrl;
      });
      const normalized = await normalizeDimensionsWithCanvas(img, loaded.width, loaded.height);
      URL.revokeObjectURL(objectUrl);
      return normalized;
    }
    return loaded;
  } catch {
    URL.revokeObjectURL(objectUrl);
  }

  // 3. Fallback: FileReader data URL
  const dataUrl = await readBlobAsDataUrl(blob);
  return loadImageDimensions(dataUrl);
}

export async function readImageFileAsPickedImage(file: File): Promise<PickedImage> {
  const mime = (file.type || '').toLowerCase();
  const name = file.name || '';

  // SVG: normalize missing dimensions / viewBox and rasterize cleanly
  if (mime === 'image/svg+xml' || SVG_EXT_RE.test(name)) {
    try {
      return await normalizeSvgFile(file);
    } catch {
      // Fall through to standard decoder
    }
  }

  // ICO: extract largest embedded PNG frame when available
  if (
    mime === 'image/x-icon' ||
    mime === 'image/vnd.microsoft.icon' ||
    ICO_EXT_RE.test(name)
  ) {
    const extracted = await extractIcoBestFrame(file);
    if (extracted) {
      return decodeStandardBlob(extracted);
    }
  }

  // HEIC / HEIF: try native first, otherwise convert via heic2any
  const isHeic =
    mime.includes('heic') ||
    mime.includes('heif') ||
    HEIC_EXT_RE.test(name) ||
    (await isHeicHeader(file));
  if (isHeic) {
    const native = await tryBitmapDecode(file);
    if (native) return native;
    const converted = await decodeHeicBlob(file);
    if (converted) {
      return decodeStandardBlob(converted);
    }
  }

  try {
    return await decodeStandardBlob(file);
  } catch (err) {
    // Last-ditch check for SVG text or HEIC if browser masked MIME type
    try {
      const head = await file.slice(0, 128).text();
      if (head.includes('<svg')) {
        return await normalizeSvgFile(file);
      }
    } catch {
      // Ignore text peek errors
    }
    throw err instanceof Error ? err : new Error('Could not decode image');
  }
}

export function extractImageFileFromDataTransfer(dt: DataTransfer | null | undefined): File | null {
  if (!dt) return null;
  const files = Array.from(dt.files || []);
  const byType = files.find(
    (f) =>
      f.type.startsWith('image/') ||
      IMAGE_EXT_RE.test(f.name) ||
      (!f.type && f.size > 0)
  );
  if (byType) return byType;

  if (dt.items) {
    for (const item of Array.from(dt.items)) {
      if (item.kind === 'file') {
        const file = item.getAsFile();
        if (file && (file.type.startsWith('image/') || IMAGE_EXT_RE.test(file.name))) {
          return file;
        }
      }
    }
  }
  return null;
}

export function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
  return target.isContentEditable;
}
