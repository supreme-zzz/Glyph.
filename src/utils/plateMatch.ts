function isNearWhitePixel(r: number, g: number, b: number, a: number): boolean {
  if (a < 180) return false;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  return min >= 224 && max - min <= 26;
}

function isNearWhiteSoftEdge(r: number, g: number, b: number, a: number): boolean {
  if (a < 40) return false;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  return min >= 202 && max - min <= 34;
}

function getHexLuminance(hex: string): number {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return 0;
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/**
 * Strips solid white / near-white studio backgrounds connected to the outer edges
 * so dark/colored icon plates show cleanly instead of staying covered in white.
 * Leaves transparent PNGs and normal non-white-border photos untouched.
 */
export async function matchImageToPlateBackground(
  imageSrc: string,
  plateColor: string,
  enabled = true
): Promise<string> {
  if (!enabled || !imageSrc) return imageSrc;
  const normalizedPlate = plateColor.trim().toLowerCase();
  if (normalizedPlate === '#ffffff' || normalizedPlate === '#fff') {
    return imageSrc;
  }

  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const w = Math.min(512, Math.max(1, img.naturalWidth || img.width || 512));
        const h = Math.min(512, Math.max(1, img.naturalHeight || img.height || 512));

        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) {
          resolve(imageSrc);
          return;
        }

        ctx.clearRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);

        const imgData = ctx.getImageData(0, 0, w, h);
        const data = imgData.data;

        // Inspect perimeter pixels to distinguish opaque white-matte images
        // from transparent PNGs or normal full-bleed photos.
        let borderTotal = 0;
        let borderTransparent = 0;
        let borderWhite = 0;

        const inspectPixel = (x: number, y: number) => {
          const i = (y * w + x) * 4;
          const a = data[i + 3];
          borderTotal++;
          if (a < 180) {
            borderTransparent++;
          } else if (isNearWhitePixel(data[i], data[i + 1], data[i + 2], a)) {
            borderWhite++;
          }
        };

        for (let x = 0; x < w; x++) {
          inspectPixel(x, 0);
          if (h > 1) inspectPixel(x, h - 1);
        }
        for (let y = 1; y < h - 1; y++) {
          inspectPixel(0, y);
          if (w > 1) inspectPixel(w - 1, y);
        }

        if (borderTotal === 0) {
          resolve(imageSrc);
          return;
        }

        // Transparent PNGs already reveal the plate color cleanly; do not strip white logos.
        if (borderTransparent / borderTotal > 0.12) {
          resolve(imageSrc);
          return;
        }

        // Only strip when >= 78% of the perimeter is uniform near-white matte.
        if (borderWhite / borderTotal < 0.78) {
          resolve(imageSrc);
          return;
        }

        const totalPixels = w * h;
        const visited = new Uint8Array(totalPixels);
        const queue = new Int32Array(totalPixels);
        let head = 0;
        let tail = 0;

        const tryEnqueue = (idx: number) => {
          if (visited[idx]) return;
          const off = idx * 4;
          if (isNearWhitePixel(data[off], data[off + 1], data[off + 2], data[off + 3])) {
            visited[idx] = 1;
            queue[tail++] = idx;
          }
        };

        for (let x = 0; x < w; x++) {
          tryEnqueue(x);
          tryEnqueue((h - 1) * w + x);
        }
        for (let y = 1; y < h - 1; y++) {
          tryEnqueue(y * w);
          tryEnqueue(y * w + (w - 1));
        }

        while (head < tail) {
          const idx = queue[head++];
          const x = idx % w;
          const y = (idx - x) / w;

          if (x > 0) tryEnqueue(idx - 1);
          if (x + 1 < w) tryEnqueue(idx + 1);
          if (y > 0) tryEnqueue(idx - w);
          if (y + 1 < h) tryEnqueue(idx + w);
        }

        if (tail === 0) {
          resolve(imageSrc);
          return;
        }

        // Clear connected outer white background pixels
        for (let q = 0; q < tail; q++) {
          data[queue[q] * 4 + 3] = 0;
        }

        // Soften 1px anti-aliased fringe adjacent to removed background
        for (let q = 0; q < tail; q++) {
          const idx = queue[q];
          const x = idx % w;
          const y = (idx - x) / w;
          const neighbors = [
            x > 0 ? idx - 1 : -1,
            x + 1 < w ? idx + 1 : -1,
            y > 0 ? idx - w : -1,
            y + 1 < h ? idx + w : -1,
          ];
          for (const n of neighbors) {
            if (n < 0 || visited[n]) continue;
            const off = n * 4;
            const a = data[off + 3];
            if (a === 0) continue;
            const r = data[off];
            const g = data[off + 1];
            const b = data[off + 2];
            if (isNearWhiteSoftEdge(r, g, b, a)) {
              const lum = (r + g + b) / 3;
              const factor = Math.max(0, Math.min(1, (234 - lum) / 36));
              data[off + 3] = Math.round(a * factor);
            }
          }
        }

        // If the remaining icon foreground is strictly dark monochrome on a dark plate,
        // lift it to crisp light foreground so it stays visible instead of vanishing into black.
        if (getHexLuminance(normalizedPlate) < 0.16) {
          let opaqueCount = 0;
          let darkMonoCount = 0;
          for (let p = 0; p < totalPixels; p++) {
            const off = p * 4;
            const a = data[off + 3];
            if (a > 60) {
              opaqueCount++;
              const r = data[off];
              const g = data[off + 1];
              const b = data[off + 2];
              const max = Math.max(r, g, b);
              const min = Math.min(r, g, b);
              if (max < 75 && max - min < 26) {
                darkMonoCount++;
              }
            }
          }
          if (opaqueCount > 20 && darkMonoCount / opaqueCount > 0.9) {
            for (let p = 0; p < totalPixels; p++) {
              const off = p * 4;
              if (data[off + 3] > 0) {
                data[off] = 255 - data[off];
                data[off + 1] = 255 - data[off + 1];
                data[off + 2] = 255 - data[off + 2];
              }
            }
          }
        }

        ctx.putImageData(imgData, 0, 0);
        resolve(canvas.toDataURL('image/png'));
      } catch {
        resolve(imageSrc);
      }
    };
    img.onerror = () => resolve(imageSrc);
    img.src = imageSrc;
  });
}
