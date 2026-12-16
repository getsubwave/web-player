// Vinyl skin: a turntable in a dim room, with the track printed on a paper
// sleeve and the DJ's words as liner notes. Same hooks as every other skin;
// only the face is different.
//
// The turntable look is inspired by vinyl (github.com/rauchg/vinyl, MIT), a
// groove-level record player simulation. That project cuts audio into a groove
// ahead of time, so it can't play a live stream; this skin borrows the look,
// not the engine.

import { useStationFeed } from '@/hooks/useStationFeed';
import { useElapsed } from '@/hooks/useElapsed';
import { RequestBox } from '@/components/RequestBox';
import { SignalDot } from '@/components/ui/SignalDot';
import { Avatar } from '@/components/ui/Avatar';
import { resolveUrl } from '@/lib/stationClient';
import { clock, compact, listenerCount, timeAgo } from '@/lib/format';
import type { NowPlayingTrack, QueueEntry } from '@/lib/types';
import type { SkinProps } from '@/skins/types';
import { Turntable } from '@/skins/vinyl/Turntable';
import '@/skins/vinyl/vinyl.css';

function stamps(t: NowPlayingTrack | null): string[] {
  if (!t) return [];
  const out: string[] = [];
  if (t.genre) out.push(t.genre);
  if (typeof t.bpm === 'number') out.push(`${Math.round(t.bpm)} bpm`);
  if (t.musicalKey) out.push(t.musicalKey);
  for (const m of t.moods ?? []) out.push(m);
  return out.slice(0, 5);
}

function TrackLine({ side, entry, note }: { side: string; entry: QueueEntry; note?: string }) {
  return (
    <li className="flex items-baseline gap-3 py-1.5">
      <span className="w-6 shrink-0 text-[11px] font-semibold tracking-wider text-[#8a5a2e]">{side}</span>
      <span className="min-w-0 flex-1 truncate">
        {entry.title || 'Untitled'}
        {entry.artist && <span className="italic text-[#6d5a46]"> · {entry.artist}</span>}
      </span>
      {entry.requestedBy && (
        <span className="shrink-0 text-[11px] italic text-[#8a5a2e]">for {entry.requestedBy}</span>
      )}
      {note && <span className="shrink-0 text-[11px] tabular-nums text-[#6d5a46]">{note}</span>}
    </li>
  );
}

function Sleeve({ elapsed, duration }: { elapsed: number; duration: number }) {
  const { nowPlaying, state, ready } = useStationFeed();
  const track = nowPlaying?.nowPlaying ?? null;
  const upcoming = (state?.upcoming ?? []).slice(0, 3);
  const history = (state?.history ?? []).slice(0, 5);
  const tags = stamps(track);

  return (
    <section className="vinyl-paper vinyl-serif rounded-sm p-6 sm:p-8">
      <p className="text-[11px] uppercase tracking-[0.3em] text-[#8a5a2e]">Now spinning</p>

      {!ready ? (
        <div className="mt-4 space-y-3">
          <div className="h-8 w-3/4 animate-pulse rounded bg-black/10" />
          <div className="h-5 w-1/2 animate-pulse rounded bg-black/10" />
        </div>
      ) : !track ? (
        <p className="mt-4 text-2xl italic">The station is off air. The record's back in its sleeve.</p>
      ) : (
        <>
          <h1 className="mt-3 text-3xl leading-tight sm:text-4xl">{track.title || 'Untitled'}</h1>
          <p className="mt-1 text-xl italic text-[#5e4a37]">{track.artist || 'Unknown artist'}</p>
          {(track.album || track.year) && (
            <p className="mt-1 text-sm text-[#6d5a46]">
              {track.album}
              {track.album && track.year ? ', ' : ''}
              {track.year || ''}
            </p>
          )}
          {tags.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-2">
              {tags.map((t, i) => (
                <span
                  key={t}
                  className="border border-[#8a5a2e]/70 px-1.5 py-0.5 font-sans text-[10px] font-semibold uppercase tracking-widest text-[#8a5a2e]"
                  style={{ transform: `rotate(${i % 2 ? 1.5 : -1.5}deg)` }}
                >
                  {t}
                </span>
              ))}
            </div>
          )}
          <div className="mt-5">
            <div className="h-px w-full bg-[#2b2118]/20">
              <div
                className="h-px bg-[#2b2118] transition-[width] duration-1000 ease-linear"
                style={{ width: duration > 0 ? `${Math.min(100, (elapsed / duration) * 100)}%` : '0%' }}
              />
            </div>
            <p className="mt-1.5 text-xs tabular-nums text-[#6d5a46]">
              {clock(elapsed)} {duration > 0 ? `of ${clock(duration)}` : 'on air'}
            </p>
          </div>
        </>
      )}

      {(upcoming.length > 0 || history.length > 0) && (
        <div className="mt-6 border-t border-[#2b2118]/15 pt-4 text-[15px]">
          {upcoming.length > 0 && (
            <>
              <p className="text-[11px] uppercase tracking-[0.3em] text-[#8a5a2e]">Next on the platter</p>
              <ul>
                {upcoming.map((e, i) => (
                  <TrackLine key={`u${i}`} side={`B${i + 1}`} entry={e} />
                ))}
              </ul>
            </>
          )}
          {history.length > 0 && (
            <>
              <p className="mt-3 text-[11px] uppercase tracking-[0.3em] text-[#8a5a2e]">Played earlier</p>
              <ul className="opacity-80">
                {history.map((e, i) => (
                  <TrackLine key={`h${i}`} side={`A${i + 1}`} entry={e} note={timeAgo(e.t)} />
                ))}
              </ul>
            </>
          )}
        </div>
      )}
    </section>
  );
}

function LinerNotes() {
  const { nowPlaying, session, ready } = useStationFeed();
  const show = nowPlaying?.activeShow ?? nowPlaying?.context?.activeShow ?? null;
  const host = show?.persona?.name || nowPlaying?.dj?.name || 'the DJ';
  const avatar = resolveUrl(show?.persona?.avatar || nowPlaying?.dj?.avatar);
  const notes = (session?.messages ?? [])
    .filter((m) => (m.text ?? '').trim())
    .slice(-6)
    .reverse();

  return (
    <section className="vinyl-paper vinyl-serif flex h-full flex-col rounded-sm p-6">
      <div className="flex items-center gap-3">
        <Avatar src={avatar} name={host} size={40} />
        <div className="min-w-0">
          <p className="text-[11px] uppercase tracking-[0.3em] text-[#8a5a2e]">Liner notes</p>
          <p className="truncate text-lg italic">
            by {host}
            {show?.name ? <span className="not-italic text-[#6d5a46]">, {show.name}</span> : null}
          </p>
        </div>
      </div>
      <div className="scroll-thin mt-4 max-h-[320px] flex-1 space-y-4 overflow-y-auto pr-2 text-[15px] leading-relaxed">
        {!ready ? (
          <p className="italic text-[#6d5a46]">Dropping the needle…</p>
        ) : notes.length === 0 ? (
          <p className="italic text-[#6d5a46]">The DJ hasn't said anything this session yet.</p>
        ) : (
          notes.map((m, i) => (
            <p key={`${m.t ?? i}-${i}`}>
              <span className="mr-2 font-sans text-[10px] uppercase tracking-widest text-[#8a5a2e]">
                {timeAgo(m.t)}
              </span>
              {m.text}
            </p>
          ))
        )}
      </div>
    </section>
  );
}

export default function VinylSkin({ player }: SkinProps) {
  const { nowPlaying, ready, online } = useStationFeed();
  const track = nowPlaying?.nowPlaying ?? null;
  const elapsed = useElapsed(track?.subsonic_id ?? track?.title, player.playing);
  const duration = track?.duration ?? 0;
  const progress = duration > 0 ? elapsed / duration : 0;
  const station = nowPlaying?.dj?.station || 'SUB/WAVE';
  const listeners = listenerCount(nowPlaying?.listeners);
  const bitrate = nowPlaying?.streamBitrate ?? null;
  const tokens = nowPlaying?.llmTokens ?? null;

  return (
    <div className="skin-vinyl">
      <div className="mx-auto w-full max-w-6xl px-4 py-6 pb-16 sm:px-6 sm:py-10">
        <header className="mb-8 flex items-center justify-between gap-4">
          <h1 className="vinyl-serif text-2xl tracking-wide">
            {station} <span className="italic text-[var(--muted)]">on wax</span>
          </h1>
          <SignalDot online={online} ready={ready} />
        </header>

        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[1.15fr_1fr]">
          <div>
            <Turntable
              track={track}
              playing={player.playing}
              loading={player.loading}
              progress={progress}
              onToggle={player.toggle}
            />
            <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm text-[var(--muted)]">
              <span>
                {player.loading
                  ? 'Dropping the needle…'
                  : player.playing
                    ? 'Live. Everyone hears this record.'
                    : player.tunedIn
                      ? 'Stopped.'
                      : 'Press Start to tune in. Live radio, no rewind.'}
              </span>
              <label className="ml-auto flex items-center gap-2">
                <button
                  onClick={player.toggleMute}
                  className="text-xs uppercase tracking-widest hover:text-[var(--fg)]"
                  aria-label={player.muted ? 'Unmute' : 'Mute'}
                >
                  {player.muted ? 'Muted' : 'Volume'}
                </button>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.01}
                  value={player.muted ? 0 : player.volume}
                  onChange={(e) => player.setVolume(Number(e.target.value))}
                  className="w-28 accent-[var(--accent)]"
                  aria-label="Volume"
                />
              </label>
            </div>
            <p className="mt-2 text-xs text-[var(--muted)]">
              {[
                listeners != null && `${listeners} listening`,
                bitrate != null && `${bitrate} kbps`,
                tokens != null && `${compact(tokens)} DJ tokens`,
              ]
                .filter(Boolean)
                .join(' · ')}
            </p>
          </div>

          <Sleeve elapsed={elapsed} duration={duration} />
        </div>

        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[1.15fr_1fr]">
          <LinerNotes />
          <div className="min-h-[300px]">
            <RequestBox />
          </div>
        </div>

        <footer className="mt-10 text-[11px] text-[var(--muted)]">
          Turntable look inspired by{' '}
          <a
            href="https://github.com/rauchg/vinyl"
            className="underline hover:text-[var(--accent)]"
            target="_blank"
            rel="noreferrer"
          >
            vinyl
          </a>{' '}
          by Guillermo Rauch (MIT).
        </footer>
      </div>
    </div>
  );
}
