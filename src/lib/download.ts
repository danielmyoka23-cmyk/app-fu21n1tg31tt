export function mediaFileName(url: string, fallback: string): string {
  try {
    const path = new URL(url, window.location.origin).pathname;
    const name = path.split('/').pop() ?? '';
    if (name && name.includes('.')) return name;
  } catch {
    /* ignore malformed urls */
  }
  return fallback;
}

function saveBlob(blob: Blob, filename: string) {
  const objectUrl = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = objectUrl;
  anchor.download = filename;
  anchor.rel = 'noopener';
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 2000);
}

export async function downloadMedia(
  url: string,
  filename: string,
  onProgress?: (percent: number) => void,
): Promise<void> {
  const response = await fetch(url, { mode: 'cors', credentials: 'omit' });
  if (!response.ok) {
    throw new Error(`Download failed (${response.status})`);
  }

  const total = Number(response.headers.get('content-length') ?? 0);
  const reader = response.body?.getReader();

  if (!reader) {
    const blob = await response.blob();
    saveBlob(blob, filename);
    onProgress?.(100);
    return;
  }

  const chunks: Uint8Array[] = [];
  let received = 0;

  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value) {
      chunks.push(value);
      received += value.length;
      if (total > 0) {
        onProgress?.(Math.min(99, Math.round((received / total) * 100)));
      }
    }
  }

  const blob = new Blob(chunks as BlobPart[], {
    type: response.headers.get('content-type') ?? 'application/octet-stream',
  });
  saveBlob(blob, filename);
  onProgress?.(100);
}
