// The ONLY module that talks to a SUB/WAVE controller. Every fetch and every
// controller-relative URL (cover art, persona avatars) is built here from the
// station origin in config.ts. Keep it this way — if you redesign the UI, this
// file and the hooks are the plumbing you keep; the components are what you
// replace.
//
// Response posture mirrors the real player: feed endpoints parse JSON directly,
// /schedule throws on non-OK, /request/:id maps a 404 to status 'unknown'.

import { apiUrl, config, normalizeStationUrl } from '@/config';
import { listenerCount } from '@/lib/format';
import type {
  DirectoryStation,
  NowPlayingResponse,
  RequestResult,
  SchedulePayload,
  SessionPayload,
  StationProbe,
  StationState,
} from '@/lib/types';

const json = <T>(res: Response): Promise<T> => res.json() as Promise<T>;

/** Prefix a controller-relative path (e.g. `/persona-avatar/p_x`) with the
 *  station's API base. Empty input stays '' so `<img>` fallbacks keep working. */
export function resolveUrl(path: string | null | undefined): string {
  return path ? `${apiUrl()}${path}` : '';
}

/** Cover-art proxy URL for a library track id. */
export function coverUrl(subsonicId: string): string {
  return `${apiUrl()}/cover/${encodeURIComponent(subsonicId)}`;
}

export function fetchNowPlaying(): Promise<NowPlayingResponse> {
  return fetch(`${apiUrl()}/now-playing`).then((r) => json<NowPlayingResponse>(r));
}

export function fetchState(): Promise<StationState> {
  return fetch(`${apiUrl()}/state`).then((r) => json<StationState>(r));
}

export function fetchSession(): Promise<SessionPayload> {
  return fetch(`${apiUrl()}/session`).then((r) => json<SessionPayload>(r));
}

export async function fetchSchedule(): Promise<SchedulePayload> {
  const r = await fetch(`${apiUrl()}/schedule`);
  if (!r.ok) throw new Error(`schedule fetch ${r.status}`);
  return json<SchedulePayload>(r);
}

/** Cheap liveness GET for the signal dot. Caller owns any timeout/abort. */
export function fetchHealth(init?: { signal?: AbortSignal }): Promise<Response> {
  return fetch(`${apiUrl()}/health`, { cache: 'no-store', signal: init?.signal });
}

/** Submit a listener song request. Returns immediately with a `requestId` to
 *  poll; the actual matching + enqueue happens in the background on the server. */
export async function submitRequest(text: string, name: string): Promise<RequestResult> {
  const r = await fetch(`${apiUrl()}/request`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text, name }),
  });
  return json<RequestResult>(r);
}

/** Poll a request's outcome. 404 → 'unknown'; network error → null so the
 *  caller can keep polling. */
export async function fetchRequestStatus(requestId: string): Promise<RequestResult | null> {
  try {
    const r = await fetch(`${apiUrl()}/request/${encodeURIComponent(requestId)}`);
    if (r.status === 404) return { success: false, status: 'unknown' };
    return await json<RequestResult>(r);
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------------------
// Other stations. The picker lists the community directory and peeks at each
// station's /now-playing, the same two public calls every SUB/WAVE install
// serves with CORS open. Everything here comes from other operators, so it is
// only ever rendered as text.
// ---------------------------------------------------------------------------

async function fetchJsonWithTimeout<T>(url: string, ms: number): Promise<T> {
  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), ms);
  try {
    const r = await fetch(url, { signal: ac.signal, cache: 'no-store' });
    if (!r.ok) throw new Error(`${url} ${r.status}`);
    return (await r.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}

const text = (v: unknown) => (typeof v === 'string' ? v.trim() : '');

/** The community station directory, cleaned: stations without a usable URL
 *  (including http ones on an https page) are dropped, featured ones first. */
export async function fetchDirectory(): Promise<DirectoryStation[]> {
  const raw = await fetchJsonWithTimeout<unknown>(config.directoryUrl, 8000);
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: DirectoryStation[] = [];
  for (const item of raw as Record<string, unknown>[]) {
    const url = normalizeStationUrl(text(item?.url));
    if (!url || seen.has(url)) continue;
    seen.add(url);
    out.push({
      slug: text(item.slug) || url,
      name: text(item.name) || new URL(url).host,
      url,
      location: text(item.location) || undefined,
      genre: text(item.genre) || undefined,
      description: text(item.description) || undefined,
      featured: item.featured === true,
    });
  }
  return out.sort((a, b) => Number(!!b.featured) - Number(!!a.featured) || a.name.localeCompare(b.name));
}

/** Is a station on air, and what's playing? Never throws: a station that is
 *  down, slow or blocks CORS comes back as offline. */
export async function probeStation(url: string): Promise<StationProbe> {
  try {
    const d = await fetchJsonWithTimeout<NowPlayingResponse>(`${url}/api/now-playing`, 8000);
    return {
      online: !!d && d.streamOnline !== false,
      title: text(d?.nowPlaying?.title) || undefined,
      artist: text(d?.nowPlaying?.artist) || undefined,
      dj: text(d?.activeShow?.persona?.name ?? d?.dj?.name) || undefined,
      listeners: listenerCount(d?.listeners),
    };
  } catch {
    return { online: false };
  }
}
