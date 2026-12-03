import { IC_LIST } from '../data/icDefinitions.ts';
import type { SimWarning } from '../engine/types.ts';

interface IcLibraryPanelProps {
  warnings: SimWarning[];
  onDragStartIc: (icType: string) => void;
  onDragEndIc: () => void;
  onViewIcInfo: (icId: string) => void;
}

export function IcLibraryPanel({
  warnings,
  onDragStartIc,
  onDragEndIc,
  onViewIcInfo,
}: IcLibraryPanelProps) {

  return (
    <aside className="w-full lg:w-72 shrink-0 flex flex-col gap-3">
      {/* IC Library */}
      <section className="rounded-xl border border-slate-800 bg-slate-900 p-3 shadow-lg">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
          IC Library (Drag to Board)
        </h2>
        <div className="grid grid-cols-2 lg:grid-cols-1 gap-2">
          {IC_LIST.map((ic) => (
            <div
              key={ic.id}
              data-testid={`palette-${ic.id}`}
              draggable
              onDragStart={(e) => {
                e.dataTransfer.setData('text/plain', ic.id);
                e.dataTransfer.effectAllowed = 'copy';
                onDragStartIc(ic.id);
              }}
              onDragEnd={onDragEndIc}
              className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-zinc-900 border border-zinc-700 hover:border-sky-400 cursor-grab active:cursor-grabbing select-none transition-colors"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="inline-block w-2 h-2 rounded-full bg-sky-400 shrink-0" />
                  <span className="font-mono text-xs font-bold text-zinc-100">
                    {ic.id}
                  </span>
                </div>
                <p className="text-[11px] text-zinc-400 truncate mt-0.5">
                  {ic.name}
                </p>
              </div>
              <span className="text-[10px] font-mono text-zinc-500 shrink-0">
                {ic.pinCount}-pin
              </span>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onViewIcInfo(ic.id);
                }}
                className="text-slate-500 hover:text-sky-400 p-1"
                title="View datasheet"
              >
                i
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Diagnostics / Warnings */}
      <section
        data-testid="warnings-panel"
        className="rounded-xl border border-slate-800 bg-slate-900 p-3 shadow-lg flex-1 min-h-32"
      >
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Diagnostics
          </h2>
          {warnings.length > 0 && (
            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30">
              {warnings.length}
            </span>
          )}
        </div>

        {warnings.length === 0 ? (
          <p className="text-xs text-slate-500">No warnings or contention detected.</p>
        ) : (
          <ul className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
            {warnings.map((w) => {
              const badgeStyle =
                w.type === 'CONTENTION' || w.type === 'OSCILLATION'
                  ? 'bg-red-950/70 border-red-500/50 text-red-200'
                  : w.type === 'NO_POWER'
                    ? 'bg-amber-950/70 border-amber-500/50 text-amber-200'
                    : 'bg-yellow-950/50 border-yellow-500/40 text-yellow-200';
              return (
                <li
                  key={w.id}
                  data-testid={`warning-${w.type}`}
                  className={`text-[11px] px-2.5 py-1.5 rounded border leading-snug ${badgeStyle}`}
                >
                  <span className="font-bold mr-1">[{w.type}]</span>
                  {w.message}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </aside>
  );
}
