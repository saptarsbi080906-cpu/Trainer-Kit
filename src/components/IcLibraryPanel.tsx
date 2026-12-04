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
      <section className="rounded-xl border border-slate-800 bg-slate-900 p-3">
        <h2 className="panel-heading mb-1">IC library</h2>
        <p className="text-xs text-slate-500 mb-3">Drag an IC onto the board</p>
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
              className="flex items-center gap-3 px-3 py-2 rounded-lg border border-slate-800 bg-slate-900/50 cursor-grab active:cursor-grabbing select-none hover:border-accent/50 transition-colors"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="inline-block w-1.5 h-1.5 rounded-full bg-slate-500 shrink-0" />
                  <span className="font-mono text-xs font-semibold text-slate-200">
                    {ic.id}
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 truncate mt-0.5">
                  {ic.name}
                </p>
              </div>
              <span className="text-[10px] font-mono text-slate-500 shrink-0">
                {ic.pinCount}-pin
              </span>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onViewIcInfo(ic.id);
                }}
                className="flex items-center justify-center p-1 text-slate-500 hover:text-accent hover:bg-slate-800/50 rounded"
                title="View info"
                aria-label={`View info for ${ic.id}`}
              >
                <svg
                  width="12"
                  height="12"
                  viewBox="0 0 12 12"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <circle cx="6" cy="6" r="5" />
                  <path d="M6 4v1M6 7v1" />
                </svg>
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Diagnostics / Warnings */}
      <section
        data-testid="warnings-panel"
        className="rounded-xl border border-slate-800 bg-slate-900 p-3 flex-1 min-h-32"
      >
        <div className="flex items-center justify-between mb-2">
          <h2 className="panel-heading">Diagnostics</h2>
          {warnings.length > 0 && (
            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded border border-slate-700 bg-slate-800/50 text-slate-300">
              {warnings.length}
            </span>
          )}
        </div>

        {warnings.length === 0 ? (
          <p className="text-xs text-slate-500">No warnings.</p>
        ) : (
          <ul className="space-y-1 max-h-56 overflow-y-auto pr-1">
            {warnings.map((w) => {
              const isSevere =
                w.type === 'CONTENTION' || w.type === 'OSCILLATION';
              return (
                <li
                  key={w.id}
                  data-testid={`warning-${w.type}`}
                  className={`text-[11px] px-2 py-1 rounded border leading-snug ${
                    isSevere
                      ? 'border-red-900/40 bg-red-900/20 text-red-300'
                      : w.type === 'NO_POWER'
                        ? 'border-amber-900/40 bg-amber-900/20 text-amber-300'
                        : 'border-slate-700/40 bg-slate-800/20 text-slate-300'
                  }`}
                >
                  <span className="font-semibold mr-1">[{w.type}]</span>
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
