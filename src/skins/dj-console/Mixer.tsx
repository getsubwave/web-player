// The centre strip: who's on air, the station's vitals, a meter per channel,
// the master fader (the real volume) and a crossfader that slides over to deck
// B as the track nears its end, the way the AI DJ is about to mix.

import { useStationFeed } from '@/hooks/useStationFeed';
import { Avatar } from '@/components/ui/Avatar';
import { resolveUrl } from '@/lib/stationClient';
import { compact, listenerCount } from '@/lib/format';
import type { Player } from '@/hooks/usePlayer';

const SEGMENTS = 14;

function Meter({ level, label }: { level: number; label: string }) {
  const lit = Math.round(level * SEGMENTS);
  return (
    <div className="flex flex-col items-center gap-1.5" aria-hidden>
      <div className="flex flex-col-reverse gap-[3px]">
        {Array.from({ length: SEGMENTS }, (_, i) => {
          const on = i < lit;
          const color = i >= SEGMENTS - 2 ? '#ef4444' : i >= SEGMENTS - 5 ? '#facc15' : '#22c55e';
          return (
            <span
              key={i}
              className="h-[6px] w-3 rounded-[1px]"
              style={{ background: on ? color : '#1f1f23', boxShadow: on ? `0 0 6px ${color}88` : 'none' }}
            />
          );
        })}
      </div>
      <span className="dj-mono text-[9px] tracking-widest text-zinc-500">{label}</span>
    </div>
  );
}

function Knob({ label }: { label: string }) {
  return (
    <div className="flex flex-col items-center gap-1" aria-hidden>
      <span className="relative h-7 w-7 rounded-full bg-gradient-to-b from-zinc-600 to-zinc-800 shadow-[inset_0_1px_0_rgba(255,255,255,.15),0_2px_3px_rgba(0,0,0,.6)]">
        <span className="absolute left-1/2 top-[3px] h-2 w-[2px] -translate-x-1/2 rounded bg-white/80" />
      </span>
      <span className="dj-mono text-[8px] tracking-widest text-zinc-500">{label}</span>
    </div>
  );
}

export function Mixer({
  player,
  levelA,
  levelB,
  crossfade,
}: {
  player: Player;
  levelA: number;
  levelB: number;
  /** 0 = all deck A, 1 = all deck B. */
  crossfade: number;
}) {
  const { nowPlaying } = useStationFeed();
  const show = nowPlaying?.activeShow ?? nowPlaying?.context?.activeShow ?? null;
  const host = show?.persona?.name || nowPlaying?.dj?.name || 'Auto DJ';
  const avatar = resolveUrl(show?.persona?.avatar || nowPlaying?.dj?.avatar);
  const listeners = listenerCount(nowPlaying?.listeners);
  const bitrate = nowPlaying?.streamBitrate ?? null;
  const tokens = nowPlaying?.llmTokens ?? null;
  const volumePct = Math.round((player.muted ? 0 : player.volume) * 100);

  return (
    <section className="dj-hw flex flex-col items-center gap-4 rounded-xl p-4 lg:w-[250px]" aria-label="Mixer">
      <div className="dj-screen w-full rounded-lg p-3">
        <div className="flex items-center gap-2.5">
          <Avatar src={avatar} name={host} size={34} />
          <div className="min-w-0">
            <p className="dj-mono text-[9px] uppercase tracking-widest text-red-400">● On air</p>
            <p className="truncate text-sm font-semibold">{host}</p>
            {show?.name && <p className="truncate text-[11px] text-zinc-500">{show.name}</p>}
          </div>
        </div>
        <div className="dj-mono mt-3 grid grid-cols-3 gap-1 text-center text-[9px] uppercase tracking-wider text-zinc-500">
          <div>
            <p className="text-sm text-zinc-200">{listeners ?? '—'}</p>
            <p>ears</p>
          </div>
          <div>
            <p className="text-sm text-zinc-200">{bitrate ?? '—'}</p>
            <p>kbps</p>
          </div>
          <div>
            <p className="text-sm text-zinc-200">{tokens != null ? compact(tokens) : '—'}</p>
            <p>tokens</p>
          </div>
        </div>
      </div>

      <div className="flex w-full justify-around">
        {['HI', 'MID', 'LOW'].map((k) => (
          <div key={k} className="flex flex-col gap-3">
            <Knob label={k} />
            <Knob label={k} />
          </div>
        ))}
      </div>

      <div className="flex w-full items-end justify-around">
        <Meter level={levelA} label="A" />
        <div className="flex flex-col items-center gap-1.5">
          <input
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={player.muted ? 0 : player.volume}
            onChange={(e) => player.setVolume(Number(e.target.value))}
            className="dj-fader"
            aria-label="Master volume"
          />
          <span className="dj-mono text-[9px] tracking-widest text-zinc-500">MASTER {volumePct}</span>
        </div>
        <Meter level={levelB} label="B" />
      </div>

      <button
        onClick={player.toggleMute}
        className="dj-btn dj-mono w-full rounded-md py-1.5 text-[10px] font-semibold uppercase tracking-widest"
        data-lit={player.muted}
        style={{ '--c': '#ef4444' } as React.CSSProperties}
        aria-pressed={player.muted}
      >
        {player.muted ? 'Muted' : 'Mute'}
      </button>

      <div className="w-full" aria-hidden>
        <div className="relative h-6 rounded bg-[#050506] shadow-[inset_0_0_0_1px_#2a2a30]">
          <span
            className="absolute top-1/2 h-5 w-9 -translate-x-1/2 -translate-y-1/2 rounded-[3px] bg-gradient-to-b from-zinc-200 to-zinc-500 shadow transition-[left] duration-1000 ease-linear"
            style={{ left: `${10 + crossfade * 80}%` }}
          />
        </div>
        <p className="dj-mono mt-1.5 flex justify-between text-[9px] tracking-widest text-zinc-500">
          <span>A</span>
          <span>X-FADE · AI DJ</span>
          <span>B</span>
        </p>
      </div>
    </section>
  );
}
