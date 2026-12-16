// The contract every skin implements. A skin is a whole player face: it gets the
// one shared Player (so switching skins never drops the audio) and reads
// everything else from the hooks (useStationFeed, useElapsed, useRequest, ...).

import type { Player } from '@/hooks/usePlayer';

export interface SkinProps {
  player: Player;
}
