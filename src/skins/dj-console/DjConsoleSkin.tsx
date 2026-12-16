// DJ console skin: two decks and a mixer. Deck A is the live track, deck B is
// what the AI DJ has cued next. The only real controls are the ones live radio
// allows (play/pause, volume, mute); the rest of the console reads the station.
// Space bar plays and pauses.
//
// The console look is inspired by UI SDK DJ
// (github.com/mateusz-wierzbicki/ui-sdk-dj, MIT, by shadcndesign.com), a
// two-deck controller for your own files. This skin borrows the look, not the
// audio engine.

import { useEffect, type CSSProperties } from 'react';
import { useStationFeed } from '@/hooks/useStationFeed';
import { useElapsed } from '@/hooks/useElapsed';
import { BoothFeed } from '@/components/BoothFeed';
import { RequestBox } from '@/components/RequestBox';
import { SignalDot } from '@/components/ui/SignalDot';
import type { SkinProps } from '@/skins/types';
import { Deck } from '@/skins/dj-console/Deck';
import { Mixer } from '@/skins/dj-console/Mixer';
import { Browser } from '@/skins/dj-console/Browser';
import { useBeat, useMeter } from '@/skins/dj-console/meters';
import '@/skins/dj-console/console.css';

const DECK_A = 'var(--deck-a)';
const DECK_B = 'var(--deck-b)';

/** Space toggles playback, unless the listener is typing or on a button. */
function useSpaceToPlay(toggle: () => void) {
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.code !== 'Space' || e.repeat) return;
      const el = e.target as HTMLElement | null;
      if (el?.closest('input, textarea, select, button, [contenteditable]')) return;
      e.preventDefault();
      toggle();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [toggle]);
}

export default function DjConsoleSkin({ player }: SkinProps) {
  const { nowPlaying, state, ready, online } = useStationFeed();
  const track = nowPlaying?.nowPlaying ?? null;
  const next = state?.upcoming?.[0] ?? null;
  const elapsed = useElapsed(track?.subsonic_id ?? track?.title, player.playing);
  const duration = track?.duration ?? 0;
  const progress = duration > 0 ? Math.min(1, elapsed / duration) : 0;
  // The last 8% of a track is where the DJ mixes into the next one.
  const crossfade = next && progress > 0.92 ? (progress - 0.92) / 0.08 : 0;
  const gain = player.muted ? 0 : player.volume;

  const beat = useBeat(track?.bpm, player.playing);
  const levelA = useMeter(track, player.playing, gain * (1 - crossfade * 0.8));
  const levelB = useMeter(track, player.playing, gain * crossfade);
  useSpaceToPlay(player.toggle);

  const station = nowPlaying?.dj?.station || 'SUB/WAVE';
  const playLabel = player.loading ? 'Loading' : player.playing ? 'Pause' : 'Play';

  return (
    <div className="skin-dj">
      <div className="mx-auto w-full max-w-7xl px-3 py-5 pb-16 sm:px-5">
        <header className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="dj-mono flex items-baseline gap-3">
            <h1 className="text-lg font-bold tracking-tight">{station}</h1>
            <span className="text-[10px] uppercase tracking-[0.3em] text-zinc-500">Console · 2 deck</span>
          </div>
          <div className="dj-mono flex items-center gap-4 text-[10px] uppercase tracking-widest text-zinc-500">
            <span className="hidden sm:inline">Space · play/pause</span>
            <SignalDot online={online} ready={ready} />
          </div>
        </header>

        <div className="grid grid-cols-1 gap-3 lg:grid-cols-[1fr_auto_1fr]">
          <Deck
            side="A"
            color={DECK_A}
            status={!ready ? 'Loading' : track ? (player.playing ? 'On air' : 'Live · paused') : 'Off air'}
            track={track}
            elapsed={track ? elapsed : null}
            duration={duration}
            spinning={player.playing}
            beat={beat}
          >
            <button
              className="dj-btn dj-mono h-12 flex-1 rounded-md text-[10px] font-semibold uppercase tracking-widest opacity-50"
              disabled
              title="Live radio: there is nothing to cue"
            >
              Cue
            </button>
            <button
              onClick={player.toggle}
              className="dj-btn dj-mono h-12 flex-[2] rounded-md text-xs font-bold uppercase tracking-widest"
              data-lit={player.playing || player.loading}
              data-blink={!player.playing && !player.loading}
              style={{ '--c': '#22c55e' } as CSSProperties}
              aria-label={player.playing ? 'Pause' : 'Play the live stream'}
            >
              ▶ ❙❙ {playLabel}
            </button>
          </Deck>

          <Mixer player={player} levelA={levelA} levelB={levelB} crossfade={crossfade} />

          <Deck
            side="B"
            color={DECK_B}
            status={next ? 'Cued' : 'Empty'}
            track={next}
            elapsed={null}
            duration={0}
            spinning={false}
            beat={-1}
          >
            <span
              className="dj-btn dj-mono flex h-12 flex-1 items-center justify-center rounded-md text-[10px] font-semibold uppercase tracking-widest"
              data-lit={!!next}
              style={{ '--c': DECK_B } as CSSProperties}
            >
              Auto
            </span>
            <span className="dj-mono flex-[2] text-center text-[10px] uppercase leading-relaxed tracking-widest text-zinc-500">
              {next ? `Loaded by ${nowPlaying?.dj?.name || 'the AI DJ'}` : 'Waiting for the DJ'}
            </span>
          </Deck>
        </div>

        <div className="mt-3 grid grid-cols-1 gap-3 lg:grid-cols-3">
          <div className="h-[380px]">
            <Browser />
          </div>
          <div className="h-[380px]">
            <BoothFeed />
          </div>
          <div className="h-[380px]">
            <RequestBox />
          </div>
        </div>

        <footer className="mt-6 text-[11px] text-zinc-500">
          Console look inspired by{' '}
          <a
            href="https://github.com/mateusz-wierzbicki/ui-sdk-dj"
            className="underline hover:text-[var(--accent)]"
            target="_blank"
            rel="noreferrer"
          >
            UI SDK DJ
          </a>{' '}
          by shadcndesign.com (MIT). Meters and waveforms are drawn from the track's tags; the
          stream carries no levels.
        </footer>
      </div>
    </div>
  );
}
