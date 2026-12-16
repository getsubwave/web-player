// Composition root. It owns the plumbing every skin shares: which station is
// tuned in, the one <audio> element (usePlayer), the live feed
// (<StationFeedProvider>) and the OS media controls (useMediaSession). The
// face on top is a skin from src/skins/, picked with ?skin= or VITE_SKIN.
//
// The Player lives above the feed, so switching skins keeps the audio playing
// and switching stations re-tunes it. The feed is keyed by station, so a new
// station starts from a clean snapshot instead of showing the old one's track.

import { Suspense, useState } from 'react';
import { StationFeedProvider, useStationFeed } from '@/hooks/useStationFeed';
import { usePlayer, type Player } from '@/hooks/usePlayer';
import { useMediaSession } from '@/hooks/useMediaSession';
import { config, setStationUrl, stationUrl } from '@/config';
import { findSkin, initialSkinId } from '@/skins/registry';
import { SkinSwitcher } from '@/skins/SkinSwitcher';
import { StationPicker } from '@/components/StationPicker';

function MediaSessionBridge({ player }: { player: Player }) {
  const { nowPlaying } = useStationFeed();
  useMediaSession(nowPlaying?.nowPlaying ?? null, nowPlaying?.dj?.station, player.playing, {
    onPlay: player.tuneIn,
    onPause: player.toggle,
  });
  return null;
}

export default function App() {
  const player = usePlayer();
  const [station, setStation] = useState(stationUrl);
  const [skinId, setSkinId] = useState(initialSkinId);
  const skin = findSkin(skinId);

  function chooseStation(url: string) {
    if (url === station) return;
    setStationUrl(url);
    setStation(url);
    // Already listening? Follow the listener to the new station. This runs in
    // the click handler, so the browser still counts it as a user gesture.
    if (player.playing || player.loading) player.tuneIn();
  }

  function chooseSkin(id: string) {
    setSkinId(id);
    const url = new URL(window.location.href);
    url.searchParams.set('skin', id);
    window.history.replaceState(null, '', url);
  }

  return (
    <>
      <StationFeedProvider key={station}>
        <MediaSessionBridge player={player} />
        <Suspense fallback={<div className="min-h-full" />}>
          <skin.Component player={player} />
        </Suspense>
      </StationFeedProvider>

      {(config.showStationPicker || config.showSkinSwitcher) && (
        <div className="fixed bottom-3 left-3 z-50 flex max-w-[calc(100vw-24px)] flex-wrap items-center gap-1 rounded-3xl border border-white/15 bg-black/75 p-1 text-[11px] text-white/70 shadow-lg backdrop-blur">
          {config.showStationPicker && <StationPicker current={station} onChange={chooseStation} />}
          {config.showStationPicker && config.showSkinSwitcher && (
            <span className="h-4 w-px bg-white/15" aria-hidden />
          )}
          {config.showSkinSwitcher && <SkinSwitcher value={skin.id} onChange={chooseSkin} />}
        </div>
      )}
    </>
  );
}
