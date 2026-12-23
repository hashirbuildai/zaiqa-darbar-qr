import { RESTAURANT_INFO } from '../data/seedData';

interface DemoBadgeProps {
  isAdmin: boolean;
  onToggleAdmin: () => void;
}

export function DemoBadge({ isAdmin, onToggleAdmin }: DemoBadgeProps) {
  return (
    <div className="no-print fixed top-0 left-0 right-0 z-50 h-7 bg-[#E6A832] text-[#121110] flex items-center justify-between px-3 sm:px-6 text-[11px] sm:text-xs font-semibold tracking-tight shadow-sm">
      <span className="truncate">{RESTAURANT_INFO.demoBadgeText}</span>
      <button
        type="button"
        onClick={onToggleAdmin}
        className="whitespace-nowrap shrink-0 ml-3 underline underline-offset-2 hover:opacity-75 transition-opacity cursor-pointer"
      >
        {isAdmin ? 'Customer View' : 'Admin Demo'}
      </button>
    </div>
  );
}
