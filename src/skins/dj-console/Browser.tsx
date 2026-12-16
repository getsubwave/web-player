// The track browser under the decks: what's queued and what's played, like a
// DJ library view. Read-only, because the AI DJ owns the queue.

import { useState } from 'react';
import { useStationFeed } from '@/hooks/useStationFeed';
import { timeAgo } from '@/lib/format';
import type { QueueEntry } from '@/lib/types';

type Tab = 'next' | 'history';

export function Browser() {
  const { state, ready } = useStationFeed();
  const [tab, setTab] = useState<Tab>('next');
  const upcoming = state?.upcoming ?? [];
  const history = (state?.history ?? []).slice(0, 25);
  const rows: QueueEntry[] = tab === 'next' ? upcoming : history;

  return (
    <section className="dj-hw flex h-full min-h-0 flex-col rounded-xl" aria-label="Track browser">
      <div className="dj-mono flex items-center gap-1 border-b border-[var(--line)] p-2 text-[10px] uppercase tracking-widest">
        {(
          [
            ['next', `Up next · ${upcoming.length}`],
            ['history', `History · ${history.length}`],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className="dj-btn rounded px-2.5 py-1"
            data-lit={tab === id}
            aria-pressed={tab === id}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="scroll-thin min-h-0 flex-1 overflow-y-auto">
        {!ready ? (
          <p className="dj-mono p-6 text-center text-xs text-zinc-500">Loading library…</p>
        ) : rows.length === 0 ? (
          <p className="dj-mono p-6 text-center text-xs text-zinc-500">
            {tab === 'next' ? 'Nothing cued yet. The DJ picks as it goes.' : 'Nothing played yet.'}
          </p>
        ) : (
          <table className="w-full text-left text-xs">
            <thead className="dj-mono sticky top-0 bg-[#141416] text-[9px] uppercase tracking-widest text-zinc-500">
              <tr>
                <th className="w-8 px-3 py-2 font-normal">#</th>
                <th className="px-2 py-2 font-normal">Title</th>
                <th className="px-2 py-2 font-normal">Artist</th>
                <th className="px-3 py-2 text-right font-normal">{tab === 'next' ? 'Req' : 'When'}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((e, i) => (
                <tr key={`${tab}-${i}`} className="border-t border-[var(--line)] hover:bg-white/[0.03]">
                  <td className="dj-mono px-3 py-2 text-zinc-500">{i + 1}</td>
                  <td className="max-w-0 truncate px-2 py-2 text-zinc-100">{e.title || 'Untitled'}</td>
                  <td className="max-w-0 truncate px-2 py-2 text-zinc-400">{e.artist || ''}</td>
                  <td className="dj-mono whitespace-nowrap px-3 py-2 text-right text-zinc-500">
                    {tab === 'next' ? (e.requestedBy ? <span className="text-[var(--accent)]">♥ {e.requestedBy}</span> : '') : timeAgo(e.t)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </section>
  );
}
