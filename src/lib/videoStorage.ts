const DB_NAME = 'forge_media_db';
const STORE_NAME = 'videos';
const DB_VERSION = 1;

const memoryUrlCache = new Map<string, string>();

function openMediaDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Failed to open media DB'));
  });
}

export async function saveLocalVideoBlob(file: Blob): Promise<string> {
  const id = `vid-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const pointer = `local-video://${id}`;
  const objectUrl = URL.createObjectURL(file);
  memoryUrlCache.set(pointer, objectUrl);

  try {
    const db = await openMediaDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(file, id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('Failed to store video'));
    });
  } catch {
    // Even if IndexedDB fails in private browsing, memoryUrlCache works for current session
  }

  return pointer;
}

export async function getLocalVideoObjectUrl(
  videoUrl?: string,
): Promise<string | null> {
  if (!videoUrl) return null;
  if (!videoUrl.startsWith('local-video://')) return videoUrl;

  const cached = memoryUrlCache.get(videoUrl);
  if (cached) return cached;

  const id = videoUrl.replace('local-video://', '');
  try {
    const db = await openMediaDb();
    const blob = await new Promise<Blob | undefined>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(id);
      req.onsuccess = () => resolve(req.result as Blob | undefined);
      req.onerror = () => reject(req.error ?? new Error('Failed to read video'));
    });
    if (!blob) return null;
    const objectUrl = URL.createObjectURL(blob);
    memoryUrlCache.set(videoUrl, objectUrl);
    return objectUrl;
  } catch {
    return null;
  }
}

export type ParsedVideoSource =
  | { kind: 'native'; src: string }
  | { kind: 'youtube'; embedUrl: string; watchUrl: string }
  | { kind: 'vimeo'; embedUrl: string; watchUrl: string }
  | { kind: 'external'; href: string }
  | null;

export function sanitizeSafeVideoInput(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('local-video://')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
  } catch {
    return '';
  }
  return '';
}

export function parseVideoSource(
  rawUrl?: string,
  resolvedLocalUrl?: string | null,
): ParsedVideoSource {
  if (!rawUrl || !rawUrl.trim()) return null;

  if (rawUrl.startsWith('local-video://')) {
    return resolvedLocalUrl ? { kind: 'native', src: resolvedLocalUrl } : null;
  }

  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return null;
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return null;
  }

  const host = parsed.hostname.replace(/^www\./, '').toLowerCase();

  // YouTube (watch, shorts, embed, youtu.be)
  if (host === 'youtu.be') {
    const id = parsed.pathname.split('/').filter(Boolean)[0] ?? '';
    if (/^[a-zA-Z0-9_-]{6,20}$/.test(id)) {
      return {
        kind: 'youtube',
        embedUrl: `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`,
        watchUrl: parsed.toString(),
      };
    }
  }

  if (host === 'youtube.com' || host === 'm.youtube.com') {
    let id = parsed.searchParams.get('v') ?? '';
    if (!id) {
      const parts = parsed.pathname.split('/').filter(Boolean);
      if (
        (parts[0] === 'shorts' || parts[0] === 'embed') &&
        parts[1]
      ) {
        id = parts[1];
      }
    }
    if (/^[a-zA-Z0-9_-]{6,20}$/.test(id)) {
      return {
        kind: 'youtube',
        embedUrl: `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`,
        watchUrl: parsed.toString(),
      };
    }
  }

  // Vimeo
  if (host === 'vimeo.com' || host === 'player.vimeo.com') {
    const match = parsed.pathname.match(/\/(\d{5,15})/);
    if (match?.[1]) {
      return {
        kind: 'vimeo',
        embedUrl: `https://player.vimeo.com/video/${match[1]}?autoplay=1`,
        watchUrl: parsed.toString(),
      };
    }
  }

  // Direct HTML5 video extensions
  if (/\.(mp4|webm|mov|m4v|ogg)(\?|#|$)/i.test(parsed.pathname)) {
    return { kind: 'native', src: parsed.toString() };
  }

  return { kind: 'external', href: parsed.toString() };
}
