// A client-side track clock. The controller doesn't stream a live playhead, so
// we approximate: whenever the airing track changes (keyed by subsonic_id), we
// reset to zero and tick up one second at a time. It re-syncs on every track
// change, which for a crossfaded radio stream is close enough for a progress
// bar and an "up next in…" tease.
//
// Only ticks while `active` is true (pass the player's `playing`) so a paused
// player doesn't run the bar off the end.
//
// When the track started is remembered across mounts, so switching skins (each
// one calls this hook) doesn't throw the clock back to 0:00.

import { useEffect, useRef, useState } from 'react';

let seen: { key: string | undefined; start: number } | null = null;

function startOf(trackKey: string | undefined): number {
  if (!seen || seen.key !== trackKey) seen = { key: trackKey, start: Date.now() };
  return seen.start;
}

const secondsSince = (start: number) => Math.floor((Date.now() - start) / 1000);

export function useElapsed(trackKey: string | undefined, active: boolean): number {
  const [elapsed, setElapsed] = useState(() => secondsSince(startOf(trackKey)));
  const startRef = useRef<number>(startOf(trackKey));

  // Move the origin whenever the track changes.
  useEffect(() => {
    startRef.current = startOf(trackKey);
    setElapsed(secondsSince(startRef.current));
  }, [trackKey]);

  useEffect(() => {
    if (!active) return;
    const id = setInterval(() => {
      setElapsed(secondsSince(startRef.current));
    }, 1000);
    return () => clearInterval(id);
  }, [active, trackKey]);

  return elapsed;
}
