import { useState } from 'react';
import { BellRing, X, Clock } from 'lucide-react';
import { WaiterReason } from '../types';

const REASONS: { label: WaiterReason; desc: string }[] = [
  { label: 'General Assistance', desc: 'Questions about dishes or help ordering' },
  { label: 'Water & Cutlery', desc: 'Fresh water, glasses, or silverware' },
  { label: 'Extra Plates / Napkins', desc: 'Additional side plates, spoons, or tissues' },
  { label: 'Bring the Bill', desc: 'Ready for the final check at your table' },
];

interface CallWaiterModalProps {
  isOpen: boolean;
  tableLabel: string;
  cooldownRemaining: number;
  onClose: () => void;
  onConfirmCall: (reason: WaiterReason) => void;
}

export function CallWaiterModal({
  isOpen,
  tableLabel,
  cooldownRemaining,
  onClose,
  onConfirmCall,
}: CallWaiterModalProps) {
  const [selectedReason, setSelectedReason] = useState<WaiterReason>('General Assistance');

  if (!isOpen) return null;

  const isCoolingDown = cooldownRemaining > 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="call-waiter-title"
    >
      <div className="w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl bg-[#1A1714] border-t sm:border border-white/[0.12] p-5 sm:p-6 text-[#F5EFE6] shadow-2xl">
        <div className="w-10 h-1 bg-white/20 rounded-full mx-auto mb-4 sm:hidden" />

        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-[#E6A832]">{tableLabel}</p>
            <h2 id="call-waiter-title" className="font-display text-2xl font-semibold mt-0.5">
              Call a Waiter
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[#A89F91] hover:text-[#F5EFE6] hover:bg-white/[0.06] transition-colors cursor-pointer"
            aria-label="Close call waiter dialog"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="text-sm text-[#A89F91] mt-2 leading-relaxed">
          Choose how our floor team can assist {tableLabel}. An alert will appear immediately on the
          staff dashboard.
        </p>

        <div className="mt-4 space-y-2">
          {REASONS.map((r) => {
            const active = selectedReason === r.label;
            return (
              <button
                key={r.label}
                type="button"
                disabled={isCoolingDown}
                onClick={() => setSelectedReason(r.label)}
                className={`w-full text-left rounded-xl px-4 py-3 border transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                  active
                    ? 'bg-[#E6A832]/15 border-[#E6A832] text-[#F5EFE6]'
                    : 'bg-[#121110] border-white/[0.08] text-[#F5EFE6] hover:border-white/25'
                }`}
              >
                <p className="text-sm font-semibold">{r.label}</p>
                <p className="text-xs text-[#A89F91] mt-0.5">{r.desc}</p>
              </button>
            );
          })}
        </div>

        <div className="mt-5">
          <button
            type="button"
            disabled={isCoolingDown}
            onClick={() => {
              onConfirmCall(selectedReason);
              onClose();
            }}
            className="w-full min-h-[48px] rounded-xl bg-[#E6A832] hover:bg-[#F2BE54] active:scale-[0.99] text-[#121110] font-semibold text-sm flex items-center justify-center gap-2 transition-all disabled:opacity-60 disabled:bg-[#2C2722] disabled:text-[#A89F91] disabled:cursor-not-allowed cursor-pointer"
          >
            {isCoolingDown ? (
              <>
                <Clock className="h-4 w-4" />
                <span className="tabular-nums">Please wait {cooldownRemaining}s to call again</span>
              </>
            ) : (
              <>
                <BellRing className="h-4 w-4" />
                <span>Send Alert to {tableLabel}</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
