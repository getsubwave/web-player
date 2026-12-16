// The community station directory plus a live peek at each station, for the
// station picker. Loads on first use (pass `enabled` when the picker opens),
// then re-checks the stations every minute while it stays enabled.

import { useEffect, useState } from 'react';
import { fetchDirectory, probeStation } from '@/lib/stationClient';
import type { DirectoryStation, StationProbe } from '@/lib/types';

const RECHECK_MS = 60_000;

export interface DirectoryState {
  stations: DirectoryStation[];
  /** Probe results by station URL. Missing = not checked yet. */
  probes: Record<string, StationProbe>;
  loading: boolean;
  error: boolean;
}

export function useDirectory(enabled: boolean): DirectoryState {
  const [stations, setStations] = useState<DirectoryStation[]>([]);
  const [probes, setProbes] = useState<Record<string, StationProbe>>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!enabled || stations.length > 0) return;
    let cancelled = false;
    setLoading(true);
    setError(false);
    fetchDirectory()
      .then((list) => {
        if (!cancelled) setStations(list);
      })
      .catch(() => {
        if (!cancelled) setError(true);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [enabled, stations.length]);

  useEffect(() => {
    if (!enabled || stations.length === 0) return;
    let cancelled = false;
    function checkAll() {
      for (const st of stations) {
        probeStation(st.url).then((p) => {
          if (!cancelled) setProbes((prev) => ({ ...prev, [st.url]: p }));
        });
      }
    }
    checkAll();
    const id = setInterval(checkAll, RECHECK_MS);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [enabled, stations]);

  return { stations, probes, loading, error };
}
