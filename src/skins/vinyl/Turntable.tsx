// A direct-drive turntable drawn in CSS and SVG. The record carries the cover
// art as its label and spins only while audio plays. The tonearm drops when you
// tune in and creeps inward as the track clock runs, so its position is the
// progress bar.
//
// Layout is in a 500×420 box: the record is centred at (200, 200) with a
// radius of 170, and the arm pivots at (430, 70).

import { useState } from 'react';
import { coverUrl } from '@/lib/stationClient';
import { gradientFor } from '@/lib/format';
import type { NowPlayingTrack } from '@/lib/types';

const pct = (v: number, of: number) => `${(v / of) * 100}%`;
const RECORD = { left: pct(30, 500), top: pct(30, 420), width: pct(340, 500), height: pct(340, 420) };

// Arm angles in degrees: parked, outer groove, inner groove.
const ARM_REST = 0;
const ARM_OUTER = 22;
const ARM_INNER = 39;

function Label({ track }: { track: NowPlayingTrack | null }) {
  const id = track?.subsonic_id;
  const [failedId, setFailedId] = useState<string | null>(null);
  const showImg = id && failedId !== id;
  return (
    <div
      className="absolute inset-[31%] overflow-hidden rounded-full ring-1 ring-black/40"
      style={{ background: gradientFor(id ?? track?.title) }}
    >
      {showImg ? (
        <img
          src={coverUrl(id)}
          alt=""
          className="h-full w-full object-cover"
          onError={() => setFailedId(id)}
        />
      ) : (
        <div className="vinyl-serif flex h-full w-full items-center justify-center p-3 text-center text-[clamp(8px,1.6vw,13px)] leading-tight text-white/85">
          {track?.title ?? 'Off air'}
        </div>
      )}
      {/* spindle */}
      <div className="absolute left-1/2 top-1/2 h-[9%] w-[9%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-gradient-to-br from-zinc-100 to-zinc-500 shadow" />
    </div>
  );
}

export function Turntable({
  track,
  playing,
  loading,
  progress,
  onToggle,
}: {
  track: NowPlayingTrack | null;
  playing: boolean;
  loading: boolean;
  /** 0..1 through the current track (approximate, from useElapsed). */
  progress: number;
  onToggle: () => void;
}) {
  const armDown = playing || loading;
  const p = Math.min(1, Math.max(0, progress));
  const angle = armDown ? ARM_OUTER + (ARM_INNER - ARM_OUTER) * p : ARM_REST;

  return (
    <div className="vinyl-plinth relative aspect-[500/420] w-full select-none rounded-[22px]">
      {/* Base: platter, strobe dots, arm rest, badge */}
      <svg viewBox="0 0 500 420" className="absolute inset-0 h-full w-full" aria-hidden>
        <defs>
          <radialGradient id="vinyl-platter" cx="50%" cy="45%" r="60%">
            <stop offset="0%" stopColor="#3a3a3a" />
            <stop offset="100%" stopColor="#161616" />
          </radialGradient>
        </defs>
        <circle cx="200" cy="200" r="182" fill="#120c08" opacity="0.6" />
        <circle cx="200" cy="200" r="178" fill="url(#vinyl-platter)" />
        <circle
          cx="200"
          cy="200"
          r="176"
          fill="none"
          stroke="#b9b2a5"
          strokeWidth="3"
          strokeDasharray="1.6 4.2"
          opacity="0.7"
        />
        <circle cx="430" cy="250" r="8" fill="#1b130d" stroke="#7a6450" strokeWidth="1.5" />
        <text
          x="478"
          y="402"
          textAnchor="end"
          fill="#f0dcbc"
          opacity="0.55"
          fontSize="10"
          letterSpacing="2.5"
          fontFamily="ui-sans-serif, system-ui"
        >
          SUB/WAVE · DIRECT DRIVE · 33⅓
        </text>
      </svg>

      {/* The record */}
      <div className="vinyl-record absolute rounded-full" data-spinning={playing} style={RECORD}>
        <Label track={track} />
      </div>
      <div className="vinyl-sheen pointer-events-none absolute rounded-full" style={RECORD} />

      {/* Tonearm */}
      <svg
        viewBox="0 0 500 420"
        className="pointer-events-none absolute inset-0 h-full w-full"
        style={{ filter: 'drop-shadow(5px 8px 5px rgba(0,0,0,0.5))' }}
        aria-hidden
      >
        <defs>
          <linearGradient id="vinyl-metal" x1="0" x2="1">
            <stop offset="0%" stopColor="#8f8f8f" />
            <stop offset="45%" stopColor="#f5f5f5" />
            <stop offset="100%" stopColor="#9c9c9c" />
          </linearGradient>
        </defs>
        <circle cx="430" cy="70" r="34" fill="#20160f" stroke="#7a6450" strokeWidth="1.5" />
        <g className="vinyl-arm" style={{ transform: `rotate(${angle}deg)` }}>
          <rect x="418" y="6" width="24" height="40" rx="6" fill="url(#vinyl-metal)" />
          <path
            d="M430 50 L430 262 Q430 290 414 306"
            fill="none"
            stroke="url(#vinyl-metal)"
            strokeWidth="6"
            strokeLinecap="round"
          />
          <path d="M403 302 L425 297 L429 337 L407 342 Z" fill="#d6d3cc" stroke="#7d7a73" />
          <rect x="411" y="334" width="6" height="7" fill="#2a2a2a" />
          <circle cx="430" cy="70" r="16" fill="url(#vinyl-metal)" />
          <circle cx="430" cy="70" r="5" fill="#2b2b2b" />
        </g>
      </svg>

      {/* Start / stop */}
      <button
        onClick={onToggle}
        className="vinyl-button absolute flex items-center justify-center gap-2 rounded-md text-[clamp(8px,1.4vw,11px)] font-semibold uppercase tracking-[0.2em] text-[#3b2d20]"
        style={{ left: pct(20, 500), bottom: pct(12, 420), width: pct(110, 500), height: pct(30, 420) }}
        aria-label={playing ? 'Stop' : 'Start, tune in to the live stream'}
      >
        <span
          className={`inline-block h-1.5 w-1.5 rounded-full ${
            playing ? 'bg-red-500 shadow-[0_0_6px_#ef4444]' : loading ? 'animate-pulse bg-amber-500' : 'bg-[#6b5a48]'
          }`}
        />
        {playing ? 'Stop' : 'Start'}
      </button>
    </div>
  );
}
