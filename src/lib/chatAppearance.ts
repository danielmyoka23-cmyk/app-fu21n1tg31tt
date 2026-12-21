import { useEffect, useState, type CSSProperties } from 'react';

export type ChatThemeId =
  | 'classic'
  | 'gradient'
  | 'floral'
  | 'nature'
  | 'glass'
  | 'midnight'
  | 'colorful'
  | 'minimal';

export type ChatWallpaperId = 'caps' | 'plain' | 'dots' | 'grid' | 'sunset' | 'forest' | 'midnight';

export interface ChatTheme {
  id: ChatThemeId;
  label: string;
  description: string;
  own: string;
  other: string;
  swatch: string;
}

export interface ChatWallpaper {
  id: ChatWallpaperId;
  label: string;
  className: string;
  swatch: string;
}

export const CHAT_THEMES: ChatTheme[] = [
  {
    id: 'classic',
    label: 'Classic',
    description: 'Clean traditional bubbles',
    own: 'rounded-2xl rounded-br-md bubble-classic-own shadow-sm',
    other: 'rounded-2xl rounded-bl-md bubble-classic-other shadow-sm',
    swatch: 'bg-primary',
  },
  {
    id: 'gradient',
    label: 'Gradient',
    description: 'Blue to purple glow',
    own: 'rounded-2xl rounded-br-md bubble-gradient-own',
    other: 'rounded-2xl rounded-bl-md bubble-gradient-other',
    swatch: 'bg-[linear-gradient(135deg,#2457d6,#a855f7)]',
  },
  {
    id: 'floral',
    label: 'Floral',
    description: 'Rose petals and soft bloom',
    own: 'rounded-3xl rounded-br-lg bubble-floral-own',
    other: 'rounded-3xl rounded-bl-lg bubble-floral-other',
    swatch: 'bg-[linear-gradient(135deg,#f472b6,#db2777)]',
  },
  {
    id: 'nature',
    label: 'Nature',
    description: 'Fresh greens, calm feel',
    own: 'rounded-2xl rounded-br-md bubble-nature-own',
    other: 'rounded-2xl rounded-bl-md bubble-nature-other',
    swatch: 'bg-[linear-gradient(135deg,#34d399,#059669)]',
  },
  {
    id: 'glass',
    label: 'Glass',
    description: 'Frosted translucent panes',
    own: 'rounded-2xl rounded-br-md bubble-glass-own',
    other: 'rounded-2xl rounded-bl-md bubble-glass-other',
    swatch: 'bg-[linear-gradient(135deg,rgba(255,255,255,0.75),rgba(148,163,184,0.55))]',
  },
  {
    id: 'midnight',
    label: 'Midnight',
    description: 'Deep navy with gold accent',
    own: 'rounded-xl rounded-br-sm bubble-midnight-own',
    other: 'rounded-xl rounded-bl-sm bubble-midnight-other',
    swatch: 'bg-[linear-gradient(135deg,#1e293b,#0f172a)]',
  },
  {
    id: 'colorful',
    label: 'Colorful',
    description: 'Vivid multicolour sweep',
    own: 'rounded-3xl rounded-br-lg bubble-colorful-own',
    other: 'rounded-3xl rounded-bl-lg bubble-colorful-other',
    swatch: 'bg-[linear-gradient(120deg,#f59e0b,#ef4444,#8b5cf6,#06b6d4)]',
  },
  {
    id: 'minimal',
    label: 'Minimal',
    description: 'Flat, quiet and modern',
    own: 'rounded-lg bubble-minimal-own',
    other: 'rounded-lg bubble-minimal-other',
    swatch: 'bg-primary/15',
  },
];

export const CHAT_WALLPAPERS: ChatWallpaper[] = [
  {
    id: 'caps',
    label: 'Graduation',
    className: 'chat-wallpaper',
    swatch: 'bg-[linear-gradient(135deg,#eef2ff,#dbeafe)]',
  },
  {
    id: 'plain',
    label: 'Plain',
    className: 'chat-wallpaper-plain',
    swatch: 'bg-background',
  },
  {
    id: 'dots',
    label: 'Dots',
    className: 'chat-wallpaper-dots',
    swatch: 'bg-muted',
  },
  {
    id: 'grid',
    label: 'Grid',
    className: 'chat-wallpaper-grid',
    swatch: 'bg-[linear-gradient(135deg,#f8fafc,#e2e8f0)]',
  },
  {
    id: 'sunset',
    label: 'Sunset',
    className: 'chat-wallpaper-sunset',
    swatch: 'bg-[linear-gradient(160deg,#fde68a,#fca5a5,#c4b5fd)]',
  },
  {
    id: 'forest',
    label: 'Forest',
    className: 'chat-wallpaper-forest',
    swatch: 'bg-[linear-gradient(160deg,#d1fae5,#a7f3d0,#bae6fd)]',
  },
  {
    id: 'midnight',
    label: 'Midnight',
    className: 'chat-wallpaper-midnight',
    swatch: 'bg-[linear-gradient(160deg,#0f172a,#312e81)]',
  },
];

export const DEFAULT_THEME: ChatThemeId = 'classic';
export const DEFAULT_WALLPAPER: ChatWallpaperId = 'caps';

export interface CustomWallpaper {
  url: string;
  scrim: number;
}

export const DEFAULT_SCRIM = 0.55;

const THEME_KEY = 'mychuo:chat-theme';
const WALLPAPER_KEY = 'mychuo:chat-wallpaper';
const CUSTOM_KEY = 'mychuo:chat-wallpaper-custom';
const SOUND_KEY = 'mychuo:like-sound';
const CHANGE_EVENT = 'mychuo:chat-appearance-change';
const SOUND_EVENT = 'mychuo:like-sound-change';

function readStored<T extends string>(key: string, allowed: readonly T[], fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (raw && (allowed as readonly string[]).includes(raw)) return raw as T;
  } catch {
    // Storage can be unavailable in private mode; fall back to the default.
  }
  return fallback;
}

function writeStored(key: string, value: string, event: string) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Ignore write failures so the UI still updates for this session.
  }
  window.dispatchEvent(new Event(event));
}

export function getTheme(id: ChatThemeId): ChatTheme {
  return CHAT_THEMES.find((theme) => theme.id === id) ?? CHAT_THEMES[0];
}

export function getWallpaper(id: ChatWallpaperId): ChatWallpaper {
  return CHAT_WALLPAPERS.find((wallpaper) => wallpaper.id === id) ?? CHAT_WALLPAPERS[0];
}

export function readCustomWallpaper(): CustomWallpaper | null {
  try {
    const raw = window.localStorage.getItem(CUSTOM_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CustomWallpaper>;
    if (typeof parsed.url !== 'string' || !parsed.url.startsWith('data:image/')) return null;
    const scrim =
      typeof parsed.scrim === 'number'
        ? Math.min(0.9, Math.max(0.15, parsed.scrim))
        : DEFAULT_SCRIM;
    return { url: parsed.url, scrim };
  } catch {
    return null;
  }
}

/** Returns false when the browser refuses the write (quota or private mode). */
export function writeCustomWallpaper(next: CustomWallpaper | null): boolean {
  try {
    if (next) window.localStorage.setItem(CUSTOM_KEY, JSON.stringify(next));
    else window.localStorage.removeItem(CUSTOM_KEY);
  } catch {
    return false;
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
  return true;
}

/**
 * The scrim is painted as a gradient layer above the photo rather than as a
 * separate element, so it stays fixed while messages scroll and it follows the
 * active theme (light scrim in light mode, dark scrim in dark mode).
 */
export function customWallpaperStyle(wallpaper: CustomWallpaper): CSSProperties {
  const scrim = `hsl(var(--background) / ${wallpaper.scrim})`;
  return {
    backgroundImage: `linear-gradient(${scrim}, ${scrim}), url("${wallpaper.url}")`,
    backgroundSize: 'cover',
    backgroundPosition: 'center',
    backgroundRepeat: 'no-repeat',
  };
}

export function useChatAppearance() {
  const [themeId, setThemeId] = useState<ChatThemeId>(() =>
    readStored(
      THEME_KEY,
      CHAT_THEMES.map((theme) => theme.id),
      DEFAULT_THEME,
    ),
  );
  const [wallpaperId, setWallpaperId] = useState<ChatWallpaperId>(() =>
    readStored(
      WALLPAPER_KEY,
      CHAT_WALLPAPERS.map((wallpaper) => wallpaper.id),
      DEFAULT_WALLPAPER,
    ),
  );
  const [customWallpaper, setCustomWallpaper] = useState<CustomWallpaper | null>(() =>
    readCustomWallpaper(),
  );

  useEffect(() => {
    const sync = () => {
      setThemeId(
        readStored(
          THEME_KEY,
          CHAT_THEMES.map((theme) => theme.id),
          DEFAULT_THEME,
        ),
      );
      setWallpaperId(
        readStored(
          WALLPAPER_KEY,
          CHAT_WALLPAPERS.map((wallpaper) => wallpaper.id),
          DEFAULT_WALLPAPER,
        ),
      );
      setCustomWallpaper(readCustomWallpaper());
    };
    window.addEventListener(CHANGE_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(CHANGE_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  return {
    themeId,
    wallpaperId,
    customWallpaper,
    theme: getTheme(themeId),
    wallpaper: getWallpaper(wallpaperId),
    setCustomWallpaper: writeCustomWallpaper,
    save: (nextTheme: ChatThemeId, nextWallpaper: ChatWallpaperId) => {
      writeStored(THEME_KEY, nextTheme, CHANGE_EVENT);
      writeStored(WALLPAPER_KEY, nextWallpaper, CHANGE_EVENT);
    },
  };
}

export function readLikeSound(): boolean {
  try {
    return window.localStorage.getItem(SOUND_KEY) !== 'off';
  } catch {
    return true;
  }
}

export function writeLikeSound(enabled: boolean) {
  writeStored(SOUND_KEY, enabled ? 'on' : 'off', SOUND_EVENT);
}

export function useLikeSound() {
  const [enabled, setEnabled] = useState<boolean>(() => readLikeSound());

  useEffect(() => {
    const sync = () => setEnabled(readLikeSound());
    window.addEventListener(SOUND_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(SOUND_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  return { enabled, setEnabled: writeLikeSound };
}
