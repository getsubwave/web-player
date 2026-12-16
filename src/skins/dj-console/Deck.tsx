// One deck: an LCD with the track, BPM, key and clocks, a waveform overview,
// a jog wheel with the cover art, and a transport row passed in as children.
// Deck A is what's on air; deck B is what the AI DJ has cued next.

import { useState, type CSSProperties, type ReactNode } from 'react';
import { coverUrl } from '@/lib/stationClient';
import { clock, gradientFor } from '@/lib/format';
import { fakeWaveform } from '@/skins/dj-console/meters';

export interface DeckTrack {
  title?: string;
  artist?: string;
  subsonic_id?: string;
  bpm?: number | null;
  musicalKey?: string | null;
  requestedBy?: string;
}

function Cover({ id, seed }: { id?: string; seed?: string }) {
  const [failedId, setFailedId] = useState<string | null>(null);
  return (
    <div className="h-full w-full" style={{ background: gradientFor(seed) }}>
      {id && failedId !== id && (
        <img src={coverUrl(id)} alt="" className="h-full w-full object-cover" onError={() => setFailedId(id)} />
      )}
    </div>
  );
}

function Waveform({ seed, progress, color }: { seed?: string; progress: number | null; color: string }) {
  if (!seed) return <div className="flex h-10 items-center"><span className="h-px w-full bg-zinc-800" /></div>;
  const bars = fakeWaveform(seed);
  return (
    <div className="relative flex h-10 items-center gap-px" aria-hidden>
      {bars.map((v, i) => {
        const played = progress != null && i / bars.length < progress;
        return (
          <span
            key={i}
            className="flex-1 rounded-[1px]"
            style={{ height: `${v * 100}%`, background: played ? color : '#3f3f46' }}
          />
        );
      })}
      {progress != null && (
        <span
          className="absolute inset-y-0 w-px bg-white shadow-[0_0_4px_white]"
          style={{ left: `${progress * 100}%` }}
        />
      )}
    </div>
  );
}

export function Deck({
  side,
  color,
  status,
  track,
  elapsed,
  duration,
  spinning,
  beat,
  children,
}: {
  side: 'A' | 'B';
  color: string;
  status: string;
  track: DeckTrack | null;
  elapsed: number | null;
  duration: number;
  spinning: boolean;
  beat: number;
  children: ReactNode;
}) {
  const seed = track?.subsonic_id ?? track?.title;
  const progress = elapsed != null && duration > 0 ? Math.min(1, elapsed / duration) : null;
  const remain = elapsed != null && duration > 0 ? Math.max(0, duration - elapsed) : null;

  return (
    <section
      className="dj-hw flex flex-col gap-4 rounded-xl p-4"
      style={{ '--c': color } as CSSProperties}
      aria-label={`Deck ${side}`}
    >
      <div className="dj-screen dj-mono rounded-lg p-3">
        <div className="flex items-center justify-between text-[10px] uppercase tracking-widest">
          <span className="flex items-center gap-2">
            <span className="rounded px-1.5 py-0.5 font-bold text-black" style={{ background: color }}>
              {side}
            </span>
            <span style={{ color }}>{status}</span>
          </span>
          <span className="text-zinc-500">
            {track?.requestedBy ? `req · ${track.requestedBy}` : ''}
          </span>
        </div>

        <p className="mt-2 truncate font-sans text-base font-semibold text-zinc-100">
          {track?.title || (track ? 'Untitled' : 'No track loaded')}
        </p>
        <p className="truncate font-sans text-sm text-zinc-400">{track?.artist || ' '}</p>

        <div className="mt-3">
          <Waveform seed={seed} progress={progress} color={color} />
        </div>

        <div className="mt-3 grid grid-cols-4 gap-2 text-[10px] uppercase tracking-wider text-zinc-500">
          <div>
            <p>Elapsed</p>
            <p className="text-sm tabular-nums text-zinc-200">{elapsed != null ? clock(elapsed) : '--:--'}</p>
          </div>
          <div>
            <p>Remain</p>
            <p className="text-sm tabular-nums text-zinc-200">{remain != null ? `-${clock(remain)}` : '--:--'}</p>
          </div>
          <div>
            <p>Key</p>
            <p className="text-sm text-zinc-200">{track?.musicalKey || '—'}</p>
          </div>
          <div className="text-right">
            <p>BPM</p>
            <p className="text-sm tabular-nums" style={{ color }}>
              {typeof track?.bpm === 'number' ? track.bpm.toFixed(1) : '—'}
            </p>
          </div>
        </div>

        <div className="mt-2 flex gap-1" aria-hidden>
          {[0, 1, 2, 3].map((i) => (
            <span
              key={i}
              className="h-1 flex-1 rounded-full"
              style={{ background: beat === i ? color : '#27272a' }}
            />
          ))}
        </div>
      </div>

      {/* Jog wheel */}
      <div className="mx-auto aspect-square w-full max-w-[240px]">
        <div className="dj-jog relative h-full w-full rounded-full p-[9%]">
          <div
            className="absolute inset-[4%] rounded-full"
            style={{ boxShadow: spinning ? `0 0 0 2px ${color}, 0 0 18px ${color}66` : '0 0 0 1px #27272a' }}
          />
          <div
            className="dj-platter relative h-full w-full overflow-hidden rounded-full ring-1 ring-black"
            data-spinning={spinning}
          >
            {track ? <Cover id={track.subsonic_id} seed={seed} /> : <div className="h-full w-full bg-zinc-900" />}
            <span className="absolute left-1/2 top-[6%] h-[14%] w-[3px] -translate-x-1/2 rounded-full bg-white/90 shadow" />
            <span className="absolute left-1/2 top-1/2 h-[16%] w-[16%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-zinc-900 ring-1 ring-zinc-700" />
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between gap-2">{children}</div>
    </section>
  );
}
