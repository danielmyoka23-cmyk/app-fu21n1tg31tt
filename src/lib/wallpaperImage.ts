const MAX_EDGE = 1440;
const QUALITY = 0.78;

interface Decoded {
  source: CanvasImageSource;
  width: number;
  height: number;
  release: () => void;
}

async function decode(file: File): Promise<Decoded> {
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(file);
      return {
        source: bitmap,
        width: bitmap.width,
        height: bitmap.height,
        release: () => bitmap.close(),
      };
    } catch {
      // Older WebViews and HEIC files fall through to the <img> path.
    }
  }

  const url = URL.createObjectURL(file);
  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const element = new Image();
      element.onload = () => resolve(element);
      element.onerror = () => reject(new Error('decode-failed'));
      element.src = url;
    });
    return {
      source: image,
      width: image.naturalWidth,
      height: image.naturalHeight,
      release: () => URL.revokeObjectURL(url),
    };
  } catch (error) {
    URL.revokeObjectURL(url);
    throw error;
  }
}

/**
 * Downscale a gallery photo to a wallpaper-sized JPEG data URL. Keeping the long
 * edge at 1440px holds the stored string near 200-300KB, which stays well inside
 * the localStorage budget even on low-memory Android devices.
 */
export async function compressWallpaperImage(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) throw new Error('not-an-image');

  const decoded = await decode(file);
  try {
    const scale = Math.min(1, MAX_EDGE / Math.max(decoded.width, decoded.height));
    const width = Math.max(1, Math.round(decoded.width * scale));
    const height = Math.max(1, Math.round(decoded.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('canvas-unavailable');

    context.drawImage(decoded.source, 0, 0, width, height);
    const dataUrl = canvas.toDataURL('image/jpeg', QUALITY);

    canvas.width = 0;
    canvas.height = 0;
    return dataUrl;
  } finally {
    decoded.release();
  }
}
