export const ACCEPTED_IMAGE_TYPES =
  'image/*,.png,.jpg,.jpeg,.jfif,.webp,.gif,.svg,.bmp,.avif,.ico,.heic,.heif,.tif,.tiff';

const HEIC_EXT_RE = /\.(heic|heif)$/i;
const SVG_EXT_RE = /\.svg$/i;
const ICO_EXT_RE = /\.ico$/i;
const MAX_SAFE_EDGE = 512;

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Image load failed'));
    img.src = src;
  });
}

function rasterizeSource(source: CanvasImageSource, w: number, h: number): string {
  const maxEdge = Math.max(w, h, 1);
  const scale = maxEdge > MAX_SAFE_EDGE ? MAX_SAFE_EDGE / maxEdge : 1;
  const outW = Math.max(1, Math.round(w * scale));
  const outH = Math.max(1, Math.round(h * scale));
  const canvas = document.createElement('canvas');
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');
  ctx.clearRect(0, 0, outW, outH);
  ctx.drawImage(source, 0, 0, outW, outH);
  return canvas.toDataURL('image/png');
}

async function normalizeSvg(file: File): Promise<string> {
  const raw = await file.text();
  const doc = new DOMParser().parseFromString(raw, 'image/svg+xml');
  const svgEl = doc.documentElement;
  if (!svgEl || svgEl.nodeName.toLowerCase() !== 'svg') {
    throw new Error('Invalid SVG');
  }
  if (!svgEl.getAttribute('xmlns')) {
    svgEl.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  }
  let w = parseFloat(svgEl.getAttribute('width') || '');
  let h = parseFloat(svgEl.getAttribute('height') || '');
  if (!Number.isFinite(w) || w <= 0 || !Number.isFinite(h) || h <= 0) {
    const vb = (svgEl.getAttribute('viewBox') || '').trim().split(/[\s,]+/).map(Number);
    if (vb.length === 4 && vb[2] > 0 && vb[3] > 0) {
      w = vb[2];
      h = vb[3];
    } else {
      w = 512;
      h = 512;
    }
  }
  svgEl.setAttribute('width', String(Math.round(w)));
  svgEl.setAttribute('height', String(Math.round(h)));
  const serialized = new XMLSerializer().serializeToString(svgEl);
  const img = await loadImage(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(serialized)}`);
  return rasterizeSource(img, w, h);
}

async function extractIcoPng(file: File): Promise<Blob | null> {
  try {
    const buf = await file.arrayBuffer();
    if (buf.byteLength < 22) return null;
    const view = new DataView(buf);
    if (view.getUint16(0, true) !== 0 || view.getUint16(2, true) !== 1) return null;
    const count = view.getUint16(4, true);
    let bestOffset = 0;
    let bestSize = 0;
    let bestScore = -1;
    for (let i = 0; i < Math.min(count, 64); i++) {
      const base = 6 + i * 16;
      const w = view.getUint8(base) || 256;
      const h = view.getUint8(base + 1) || 256;
      const size = view.getUint32(base + 8, true);
      const offset = view.getUint32(base + 12, true);
      if (offset + size > buf.byteLength || size < 8) continue;
      const sig = new Uint8Array(buf, offset, 4);
      const isPng = sig[0] === 0x89 && sig[1] === 0x50 && sig[2] === 0x4e && sig[3] === 0x47;
      if (isPng && w * h > bestScore) {
        bestScore = w * h;
        bestOffset = offset;
        bestSize = size;
      }
    }
    return bestSize > 0
      ? new Blob([buf.slice(bestOffset, bestOffset + bestSize)], { type: 'image/png' })
      : null;
  } catch {
    return null;
  }
}

async function decodeStandardBlob(blob: Blob): Promise<string> {
  if (typeof createImageBitmap === 'function') {
    try {
      const bmp = await createImageBitmap(blob);
      try {
        return rasterizeSource(bmp, bmp.width, bmp.height);
      } finally {
        bmp.close();
      }
    } catch {
      // Fall through to Image element
    }
  }
  const url = URL.createObjectURL(blob);
  try {
    const img = await loadImage(url);
    return rasterizeSource(img, img.naturalWidth || 512, img.naturalHeight || 512);
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function readIconOrPhotoAsDataUrl(file: File): Promise<string> {
  const mime = (file.type || '').toLowerCase();
  const name = file.name || '';

  if (mime === 'image/svg+xml' || SVG_EXT_RE.test(name)) {
    return normalizeSvg(file);
  }

  if (mime.includes('icon') || ICO_EXT_RE.test(name)) {
    const extracted = await extractIcoPng(file);
    if (extracted) return decodeStandardBlob(extracted);
  }

  if (mime.includes('heic') || mime.includes('heif') || HEIC_EXT_RE.test(name)) {
    try {
      return await decodeStandardBlob(file);
    } catch {
      const mod = await import('heic2any');
      const res = await mod.default({ blob: file, toType: 'image/png', quality: 0.92 });
      const blob = Array.isArray(res) ? res[0] : res;
      if (blob) return decodeStandardBlob(blob);
    }
  }

  return decodeStandardBlob(file);
}
