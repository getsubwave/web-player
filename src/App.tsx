// Composition root. It owns the plumbing every skin shares: the one live feed
// (<StationFeedProvider>), the one <audio> element (usePlayer) and the OS
// media controls (useMediaSession). The face on top is a skin from
// src/skins/, picked with ?skin= or VITE_SKIN. Because the Player lives here,
// switching skins keeps the audio playing.

import { Suspense, useState } from 'react';
import { StationFeedProvider, useStationFeed } from '@/hooks/useStationFeed';
import { usePlayer } from '@/hooks/usePlayer';
import { useMediaSession } from '@/hooks/useMediaSession';
import { config } from '@/config';
import { findSkin, initialSkinId } from '@/skins/registry';
import { SkinSwitcher } from '@/skins/SkinSwitcher';

function PlayerShell() {
  const player = usePlayer();
  const { nowPlaying } = useStationFeed();
  const track = nowPlaying?.nowPlaying ?? null;

  useMediaSession(track, nowPlaying?.dj?.station, player.playing, {
    onPlay: player.tuneIn,
    onPause: player.toggle,
  });

  const [skinId, setSkinId] = useState(initialSkinId);
  const skin = findSkin(skinId);

  function chooseSkin(id: string) {
    setSkinId(id);
    const url = new URL(window.location.href);
    url.searchParams.set('skin', id);
    window.history.replaceState(null, '', url);
  }

  return (
    <>
      <Suspense fallback={<div className="min-h-full" />}>
        <skin.Component player={player} />
      </Suspense>
      {config.showSkinSwitcher && <SkinSwitcher value={skin.id} onChange={chooseSkin} />}
    </>
  );
}

export default function App() {
  return (
    <StationFeedProvider>
      <PlayerShell />
    </StationFeedProvider>
  );
}
