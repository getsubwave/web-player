// A small floating picker for trying the skins. It sits outside every skin, so
// it keeps one neutral look of its own instead of the skin's tokens. Hide it
// with VITE_SKIN_SWITCHER=false once your fork has settled on one face.

import { SKINS } from '@/skins/registry';

export function SkinSwitcher({
  value,
  onChange,
}: {
  value: string;
  onChange: (id: string) => void;
}) {
  return (
    <div
      role="radiogroup"
      aria-label="Player skin"
      className="fixed bottom-3 left-3 z-50 flex items-center gap-1 rounded-full border border-white/15 bg-black/70 p-1 text-[11px] text-white/70 shadow-lg backdrop-blur"
    >
      <span className="px-2 uppercase tracking-wider text-white/40">Skin</span>
      {SKINS.map((s) => (
        <button
          key={s.id}
          role="radio"
          aria-checked={s.id === value}
          onClick={() => onChange(s.id)}
          className={`rounded-full px-2.5 py-1 transition ${
            s.id === value ? 'bg-white text-black' : 'hover:bg-white/10 hover:text-white'
          }`}
        >
          {s.name}
        </button>
      ))}
    </div>
  );
}
