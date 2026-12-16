// The one place the station origin is resolved. Everything downstream
// (stationClient, the <audio> element) builds its URLs from here.
//
// Every SUB/WAVE deployment serves the same route table on one hostname:
//   /api/*        → the controller (now-playing, state, session, requests, …)
//   /stream.mp3   → the Icecast MP3 mount (the audio itself)
// so a single origin URL is all we need.
//
// The station can change at runtime: the station picker lists the community
// directory, and `?station=<url>` opens a specific one. VITE_STATION_URL is the
// default. With VITE_STATION_PICKER=false the player is locked to it.

const clean = (url: string) => url.trim().replace(/\/+$/, '');

const DEFAULT_STATION = clean(import.meta.env.VITE_STATION_URL ?? 'https://www.getsubwave.com');
const STORAGE_KEY = 'subwave:station';

export const config = {
  /** The station this build tunes into by default. */
  defaultStationUrl: DEFAULT_STATION,
  /** How often the live feed (now-playing / state / session) is polled. */
  pollIntervalMs: 5000,
  /** The community station directory the picker lists. */
  directoryUrl: import.meta.env.VITE_DIRECTORY_URL ?? 'https://www.getsubwave.com/stations.json',
  /** Let listeners switch stations. VITE_STATION_PICKER=false locks the player to the default. */
  showStationPicker: import.meta.env.VITE_STATION_PICKER !== 'false',
  /** Skin to open with (see src/skins/registry.ts). `?skin=` in the URL overrides it. */
  skin: import.meta.env.VITE_SKIN ?? 'default',
  /** Show the floating skin picker. Set VITE_SKIN_SWITCHER=false to hide it. */
  showSkinSwitcher: import.meta.env.VITE_SKIN_SWITCHER !== 'false',
} as const;

/** Normalise a station URL typed or listed by someone else. Returns its origin
 *  (plus any path prefix), or null when it isn't http(s), or is http on an
 *  https page (the browser would block the stream as mixed content). */
export function normalizeStationUrl(input: string | null | undefined): string | null {
  if (!input) return null;
  let raw = input.trim();
  if (!/^https?:\/\//i.test(raw)) raw = `https://${raw}`;
  try {
    const u = new URL(raw);
    if (u.protocol !== 'https:' && u.protocol !== 'http:') return null;
    if (window.location.protocol === 'https:' && u.protocol === 'http:') return null;
    return clean(u.origin + u.pathname);
  } catch {
    return null;
  }
}

function initialStation(): string {
  if (!config.showStationPicker) return DEFAULT_STATION;
  const fromUrl = normalizeStationUrl(new URLSearchParams(window.location.search).get('station'));
  if (fromUrl) return fromUrl;
  try {
    const saved = normalizeStationUrl(localStorage.getItem(STORAGE_KEY));
    if (saved) return saved;
  } catch {
    // storage blocked — fall through
  }
  return DEFAULT_STATION;
}

let current = initialStation();

/** The station origin in use right now, e.g. https://www.getsubwave.com */
export const stationUrl = () => current;
/** Controller API base — all JSON endpoints live under here. */
export const apiUrl = () => `${current}/api`;
/** The always-served MP3 Icecast mount (the universal audio floor). */
export const streamUrl = () => `${current}/stream.mp3`;

/** Switch station. Remembers the choice and puts it in the URL so the page can
 *  be shared. Callers re-render via useStationChoice (src/hooks). */
export function setStationUrl(url: string) {
  current = url;
  try {
    localStorage.setItem(STORAGE_KEY, url);
  } catch {
    // ignore
  }
  const page = new URL(window.location.href);
  if (url === DEFAULT_STATION) page.searchParams.delete('station');
  else page.searchParams.set('station', url);
  window.history.replaceState(null, '', page);
}
