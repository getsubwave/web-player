// Pick which SUB/WAVE station to tune into: the community directory, each
// station's live state, and a box for any station URL. Sits outside the skins
// with its own neutral look, like the skin picker.
//
// Directory text is written by other station operators. It is rendered as
// plain text only; never pass it to dangerouslySetInnerHTML or an href.

import { useEffect, useRef, useState } from 'react';
import { normalizeStationUrl } from '@/config';
import { useDirectory } from '@/hooks/useDirectory';

function hostOf(url: string) {
  try {
    return new URL(url).host;
  } catch {
    return url;
  }
}

export function StationPicker({
  current,
  onChange,
}: {
  current: string;
  onChange: (url: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [custom, setCustom] = useState('');
  const [customError, setCustomError] = useState(false);
  const { stations, probes, loading, error } = useDirectory(open);
  const panelRef = useRef<HTMLDivElement | null>(null);

  const currentName = stations.find((s) => s.url === current)?.name ?? hostOf(current);

  // Close on Escape or a click outside.
  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false);
    }
    function onDown(e: MouseEvent) {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) setOpen(false);
    }
    window.addEventListener('keydown', onKey);
    window.addEventListener('mousedown', onDown);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('mousedown', onDown);
    };
  }, [open]);

  function choose(url: string) {
    onChange(url);
    setOpen(false);
  }

  function submitCustom(e: React.FormEvent) {
    e.preventDefault();
    const url = normalizeStationUrl(custom);
    if (!url) {
      setCustomError(true);
      return;
    }
    setCustom('');
    setCustomError(false);
    choose(url);
  }

  const known = stations.some((s) => s.url === current);

  return (
    <div ref={panelRef} className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="dialog"
        className="flex max-w-[220px] items-center gap-1.5 rounded-full px-2.5 py-1 text-white transition hover:bg-white/10"
      >
        <span className="text-white/40">Station</span>
        <span className="truncate">{currentName}</span>
        <span className="text-white/40">▾</span>
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Choose a station"
          className="absolute bottom-full left-0 mb-2 w-[min(380px,calc(100vw-24px))] overflow-hidden rounded-2xl border border-white/15 bg-zinc-950/95 text-left text-white shadow-2xl backdrop-blur"
        >
          <div className="border-b border-white/10 px-4 py-3">
            <p className="text-xs font-semibold text-white">Tune into a SUB/WAVE station</p>
            <p className="mt-0.5 text-[11px] text-white/50">
              Every one is somebody's own station, live right now.
            </p>
          </div>

          <ul className="scroll-thin max-h-[50vh] overflow-y-auto py-1">
            {loading && <li className="px-4 py-3 text-xs text-white/50">Loading the directory…</li>}
            {error && (
              <li className="px-4 py-3 text-xs text-white/50">
                Couldn't load the directory. You can still enter a station URL below.
              </li>
            )}
            {!known && !loading && (
              <li className="flex items-center gap-2 px-4 py-2 text-xs text-white/70">
                <span className="h-2 w-2 shrink-0 rounded-full bg-white" />
                <span className="truncate">{hostOf(current)}</span>
                <span className="ml-auto text-white/40">current</span>
              </li>
            )}
            {stations.map((st) => {
              const probe = probes[st.url];
              const selected = st.url === current;
              const dot = !probe ? 'bg-white/25' : probe.online ? 'bg-emerald-400' : 'bg-zinc-600';
              return (
                <li key={st.url}>
                  <button
                    onClick={() => choose(st.url)}
                    disabled={probe && !probe.online}
                    aria-current={selected}
                    className={`flex w-full items-start gap-2.5 px-4 py-2 text-left transition enabled:hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-45 ${
                      selected ? 'bg-white/10' : ''
                    }`}
                  >
                    <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${dot}`} aria-hidden />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline gap-2">
                        <span className="truncate text-sm font-medium">{st.name}</span>
                        {st.featured && (
                          <span className="shrink-0 rounded bg-white/10 px-1 text-[9px] uppercase tracking-wider text-white/60">
                            flagship
                          </span>
                        )}
                      </span>
                      <span className="block truncate text-[11px] text-white/45">
                        {[st.location, st.genre].filter(Boolean).join(' · ') || hostOf(st.url)}
                      </span>
                      {probe?.online && probe.title && (
                        <span className="block truncate text-[11px] text-white/70">
                          ♪ {probe.title}
                          {probe.artist ? ` · ${probe.artist}` : ''}
                        </span>
                      )}
                      {probe && !probe.online && (
                        <span className="block text-[11px] text-white/40">Dead air (off air or unreachable)</span>
                      )}
                    </span>
                    {probe?.online && probe.listeners != null && (
                      <span className="shrink-0 text-[11px] tabular-nums text-white/45">
                        {probe.listeners} 🎧
                      </span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>

          <form onSubmit={submitCustom} className="flex gap-2 border-t border-white/10 p-3">
            <input
              value={custom}
              onChange={(e) => {
                setCustom(e.target.value);
                setCustomError(false);
              }}
              placeholder="Or any station URL, e.g. radio.example.com"
              aria-label="Station URL"
              aria-invalid={customError}
              className={`min-w-0 flex-1 rounded-lg border bg-white/5 px-2.5 py-1.5 text-xs text-white placeholder:text-white/35 focus:outline-none ${
                customError ? 'border-red-500' : 'border-white/15 focus:border-white/40'
              }`}
            />
            <button
              type="submit"
              disabled={!custom.trim()}
              className="rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-black disabled:opacity-40"
            >
              Tune in
            </button>
          </form>
          {customError && (
            <p className="-mt-1 px-3 pb-3 text-[11px] text-red-400">
              That isn't a usable station URL. It needs to be http(s), and https when this page is.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
