// Presentation-only animation for the console. The stream gives us no audio
// levels or beat clock, so these are driven by the track's tags instead: the
// beat LEDs follow its BPM and the meters follow its energy. They are honest
// decoration, not measurements.

import { useEffect, useState } from 'react';
import type { NowPlayingTrack } from '@/lib/types';

/** Current beat in the bar (0..3), or -1 when stopped or the BPM is unknown. */
export function useBeat(bpm: number | null | undefined, active: boolean): number {
  const [beat, setBeat] = useState(-1);
  useEffect(() => {
    if (!active || !bpm || bpm < 40 || bpm > 250) {
      setBeat(-1);
      return;
    }
    let n = 0;
    setBeat(0);
    const id = setInterval(() => {
      n = (n + 1) % 4;
      setBeat(n);
    }, 60000 / bpm);
    return () => clearInterval(id);
  }, [bpm, active]);
  return beat;
}

const ENERGY_LEVEL = { low: 0.45, medium: 0.65, high: 0.85 } as const;

/** A bouncing level (0..1) around the track's energy, scaled by `gain`. */
export function useMeter(track: NowPlayingTrack | null, active: boolean, gain: number): number {
  const [level, setLevel] = useState(0);
  const base = track?.energy ? ENERGY_LEVEL[track.energy] : 0.6;
  useEffect(() => {
    if (!active || gain <= 0) {
      setLevel(0);
      return;
    }
    const id = setInterval(() => {
      setLevel(Math.min(1, Math.max(0, (base + (Math.random() - 0.5) * 0.3) * gain)));
    }, 110);
    return () => clearInterval(id);
  }, [active, base, gain]);
  return level;
}

/** A fixed, made-up waveform overview for a track id: the same id always
 *  draws the same shape. */
export function fakeWaveform(seed: string | undefined, bars = 96): number[] {
  let h = 2166136261;
  for (const ch of seed ?? 'subwave') h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  const rand = () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
  const raw = Array.from({ length: bars }, () => rand());
  return raw.map((_, i) => {
    const avg = (raw[i - 1] ?? raw[i]) * 0.25 + raw[i] * 0.5 + (raw[i + 1] ?? raw[i]) * 0.25;
    const edge = Math.min(1, i / 6, (bars - 1 - i) / 6);
    return 0.15 + 0.85 * avg * (0.4 + 0.6 * edge);
  });
}
