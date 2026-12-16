import { useCallback, useEffect, useState } from 'react';
import { IC_INFO } from '../data/icInfo.ts';
import type { IcInfo } from '../data/icInfo.ts';
import type { LogicLevel } from '../engine/types.ts';
import { icPinId } from '../engine/types.ts';
import { IcDiagram } from './IcDiagram.tsx';

interface IcInfoCardProps {
  icId: string | null;
  instanceId: string | null;
  sim: { nodeToNet: Record<string, number>; netLevels: Record<number, LogicLevel>; icStates: Record<string, Record<string, unknown>>; floatingPins: Record<string, number[]> };
  timing: { signals: string[]; samples: Array<Record<string, LogicLevel>> } | null;
  isOpen: boolean;
  onClose: () => void;
}

function DipPinout({ info }: { info: IcInfo }) {
  const bodyX = 70;
  const bodyY = 40;
  const bodyW = 160;
  const bodyH = 120;
  const pinLen = 26;
  const half = info.pinout.length / 2;
  const pad = 18;
  const startY = bodyY + pad;
  const endY = bodyY + bodyH - pad;
  const spacing = (endY - startY) / (half - 1);

  const pinByNumber = new Map(info.pinout.map((p) => [p.pin, p]));

  return (
    <div className="flex flex-col items-center gap-4">
      <svg
        width="300"
        height="220"
        viewBox="0 0 300 220"
        className="text-slate-500"
      >
        <rect
          x={bodyX}
          y={bodyY}
          width={bodyW}
          height={bodyH}
          rx={6}
          fill="#020617"
          stroke="#475569"
          strokeWidth="2"
        />
        <path
          d={`M ${bodyX + bodyW / 2 - 14} ${bodyY} L ${bodyX + bodyW / 2} ${bodyY - 10} L ${bodyX + bodyW / 2 + 14} ${bodyY} Z`}
          fill="#0f172a"
          stroke="#475569"
          strokeWidth="2"
        />
        <circle cx={bodyX - pinLen} cy={endY} r={3} fill="#94a3b8" />

        {Array.from({ length: half }, (_, i) => {
          const n = i + 1;
          const pin = pinByNumber.get(n);
          const y = endY - i * spacing;
          const isVcc = pin?.role === 'power' && pin.name.toUpperCase().includes('VCC');
          const isGnd = pin?.role === 'power' && pin.name.toUpperCase().includes('GND');
          return (
            <g key={`pin-${n}`}>
              <line
                x1={bodyX - pinLen}
                y1={y}
                x2={bodyX}
                y2={y}
                stroke="#475569"
                strokeWidth="2"
              />
              <circle cx={bodyX - pinLen} cy={y} r={3} fill={isVcc ? '#dc2626' : isGnd ? '#2563eb' : '#94a3b8'} />
              <text
                x={bodyX - pinLen - 8}
                y={y + 4}
                textAnchor="end"
                fontSize="10"
                fontFamily="monospace"
                fill={isVcc ? '#fca5a5' : isGnd ? '#93c5fd' : '#94a3b8'}
                fontWeight="600"
              >
                {n}
              </text>
              <text
                x={bodyX + 6}
                y={y + 4}
                fontSize="10"
                fontFamily="monospace"
                fill="#cbd5e1"
              >
                {pin?.name ?? 'NC'}
              </text>
            </g>
          );
        })}

        {Array.from({ length: half }, (_, i) => {
          const n = half + 1 + i;
          const pin = pinByNumber.get(n);
          const y = startY + i * spacing;
          const isVcc = pin?.role === 'power' && pin.name.toUpperCase().includes('VCC');
          const isGnd = pin?.role === 'power' && pin.name.toUpperCase().includes('GND');
          return (
            <g key={`pin-${n}`}>
              <line
                x1={bodyX + bodyW}
                y1={y}
                x2={bodyX + bodyW + pinLen}
                y2={y}
                stroke="#475569"
                strokeWidth="2"
              />
              <circle cx={bodyX + bodyW + pinLen} cy={y} r={3} fill={isVcc ? '#dc2626' : isGnd ? '#2563eb' : '#94a3b8'} />
              <text
                x={bodyX + bodyW + pinLen + 8}
                y={y + 4}
                fontSize="10"
                fontFamily="monospace"
                fill={isVcc ? '#fca5a5' : isGnd ? '#93c5fd' : '#94a3b8'}
                fontWeight="600"
              >
                {n}
              </text>
              <text
                x={bodyX + bodyW - 6}
                y={y + 4}
                textAnchor="end"
                fontSize="10"
                fontFamily="monospace"
                fill="#cbd5e1"
              >
                {pin?.name ?? 'NC'}
              </text>
            </g>
          );
        })}
      </svg>
      <p className="text-xs text-slate-500 text-center">
        Vcc · GND
      </p>
    </div>
  );
}

export function IcInfoCard({ icId, instanceId, sim, timing, isOpen, onClose }: IcInfoCardProps) {
  const info = icId ? IC_INFO[icId] : null;

  // Read-only live data for a placed IC instance (pin levels, IC state, floating pins).
  let pinLevels: Record<number, LogicLevel> | undefined;
  let icState: Record<string, unknown> | undefined;
  let floatingPins: number[] | undefined;
  if (instanceId && sim && info) {
    const computedLevels: Record<number, LogicLevel> = {};
    for (const pin of info.pinout) {
      const node = icPinId(instanceId, pin.pin);
      const net = sim.nodeToNet[node];
      computedLevels[pin.pin] = net !== undefined ? sim.netLevels[net] ?? 'Z' : 'Z';
    }
    pinLevels = computedLevels;
    icState = sim.icStates[instanceId];
    floatingPins = sim.floatingPins[instanceId];
  }

  const [tab, setTab] = useState<'pinout' | 'table' | 'diagram' | 'timing'>('pinout');

  const showTiming =
    info?.diagram.kind === 'dff' || info?.diagram.kind === 'decade-counter';

  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    },
    [onClose]
  );

  useEffect(() => {
    if (isOpen) {
      window.addEventListener('keydown', handleKeyDown);
      return () => window.removeEventListener('keydown', handleKeyDown);
    }
  }, [isOpen, handleKeyDown]);

  if (!isOpen || !info) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center" role="dialog" aria-modal="true">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />
      <div
        className="relative z-10 w-full max-w-3xl bg-slate-900 border border-slate-700 rounded-xl max-h-[90vh] flex flex-col m-4 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-4 border-b border-slate-700 flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold tracking-tight text-slate-100">{info.title}</h2>
            <p className="text-xs text-slate-500">{info.package}</p>
          </div>
          <button onClick={onClose} className="btn-delete text-slate-400 hover:text-slate-100">✕</button>
        </div>

        <div className="p-4 border-b border-slate-700">
          <p className="text-sm text-slate-300 mb-3 leading-relaxed">{info.description}</p>
          <div className="flex items-start gap-2 mb-3">
            <span className="text-slate-500 text-xs mt-0.5">i</span>
            <ul className="text-sm text-slate-400 list-disc list-inside space-y-1">
              {info.notes.map((n, i) => (
                <li key={i}>{n}</li>
              ))}
            </ul>
          </div>
        </div>

        <div className="flex gap-0 border-b border-slate-700">
          {[
            { id: 'pinout', label: 'Pinout' },
            { id: 'table', label: 'Function table' },
            { id: 'diagram', label: 'Internal diagram' },
            ...(showTiming ? [{ id: 'timing', label: 'Timing' }] : []),
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id as any)}
              className={`px-4 py-2 text-xs border-b-2 border-t transition-colors ${
                tab === t.id
                  ? 'border-accent text-slate-100 bg-slate-800/50'
                  : 'border-transparent text-slate-500 hover:text-slate-300 hover:bg-slate-800/30'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          {tab === 'pinout' && <DipPinout info={info} />}
          {tab === 'table' && (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse border-slate-700">
                <thead>
                  <tr>
                    {info.functionTable.headers.map((h) => (
                      <th key={h} className="px-3 py-2 border border-slate-700 bg-slate-800 text-slate-300 font-semibold text-xs tracking-tight">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {info.functionTable.rows.map((row, ri) => (
                    <tr key={ri}>
                      {row.map((cell, ci) => (
                        <td
                          key={ci}
                          className="px-3 py-2 border border-slate-700 text-sm text-slate-300 bg-slate-900/50 font-mono"
                        >
                          {cell}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {tab === 'diagram' && (
            <IcDiagram
              info={info}
              pinLevels={pinLevels}
              icState={icState}
              floatingPins={floatingPins}
            />
          )}
          {tab === 'timing' && timing && (
            <IcDiagram
              info={info}
              timing={timing}
              pinLevels={pinLevels}
              icState={icState}
              floatingPins={floatingPins}
            />
          )}
          {tab === 'timing' && !timing && (
            <div className="flex flex-col items-center justify-center h-full text-slate-500">
              <p className="text-sm">No timing data available</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
