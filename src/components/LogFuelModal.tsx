import React from 'react';
import { useHealth } from '../context/HealthContext';

interface LogFuelModalProps {
  open: boolean;
  onClose: () => void;
}

const FUEL_PRESETS = [
  { id: 'shake', label: 'Protein Shake', kcal: 190, protein: 28, icon: 'local_drink' },
  { id: 'bowl', label: 'Salmon & Quinoa Bowl', kcal: 540, protein: 38, icon: 'rice_bowl' },
  { id: 'yogurt', label: 'Greek Yogurt & Berries', kcal: 240, protein: 20, icon: 'icecream' },
  { id: 'snack', label: 'Almonds & Banana', kcal: 210, protein: 7, icon: 'nutrition' },
];

export function LogFuelModal({ open, onClose }: LogFuelModalProps) {
  const { logFuel, currentDay } = useHealth();

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="log-fuel-title"
      className="fixed inset-0 z-50 flex items-end md:items-center justify-center p-0 md:p-4 bg-black/75 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[430px] md:max-w-md rounded-t-[28px] md:rounded-[28px] bg-[#17171A] border border-white/[0.08] p-6 shadow-[0_24px_60px_rgba(0,0,0,0.85)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-10 h-1 rounded-full bg-white/20 mx-auto mb-4 md:hidden" aria-hidden="true" />

        <div className="flex items-center justify-between mb-4">
          <div>
            <p className="font-label text-[11px] text-[#9898A2]">
              {currentDay.fullDateLabel}
            </p>
            <h2 id="log-fuel-title" className="font-headline text-[22px] font-bold text-[#FAFAFC]">
              Log recovery fuel
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close fuel modal"
            className="pebble-spring w-10 h-10 rounded-full bg-[#242429] hover:bg-[#2E2E35] flex items-center justify-center text-[#FAFAFC] focus-visible:outline-2 focus-visible:outline-[#0381FE]"
          >
            <span className="material-symbols-rounded text-[20px]" aria-hidden="true">
              close
            </span>
          </button>
        </div>

        <div className="rounded-[22px] bg-[#222227] border border-white/[0.06] divide-y divide-white/[0.07] overflow-hidden">
          {FUEL_PRESETS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                logFuel(item.kcal, item.protein);
                onClose();
              }}
              className="pebble-spring w-full flex items-center justify-between px-4 py-3.5 text-left hover:bg-[#2A2A31] focus-visible:outline-2 focus-visible:outline-[#FF7A45]"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-10 h-10 rounded-full bg-[#FF7A45]/15 flex items-center justify-center text-[#FF7A45] shrink-0">
                  <span className="material-symbols-rounded text-[19px]" aria-hidden="true">
                    {item.icon}
                  </span>
                </span>
                <div className="min-w-0">
                  <p className="font-title text-[15px] font-semibold text-[#FAFAFC] truncate">
                    {item.label}
                  </p>
                  <p className="font-mono text-[12px] text-[#9898A2] tabular-nums">
                    +{item.kcal} kcal · +{item.protein}g protein
                  </p>
                </div>
              </div>
              <span className="material-symbols-rounded text-[20px] text-[#FF7A45] shrink-0" aria-hidden="true">
                add_circle
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
