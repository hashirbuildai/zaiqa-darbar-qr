import { MapPin, Clock, MessageCircle, QrCode, ArrowRight, ShieldCheck } from 'lucide-react';
import { TableInfo } from '../types';
import { LOCAL_IMAGES, RESTAURANT_INFO } from '../data/seedData';

interface TablePickerViewProps {
  tables: TableInfo[];
  onSelectTable: (tableCode: string) => void;
  onOpenAdmin: () => void;
}

export function TablePickerView({
  tables,
  onSelectTable,
  onOpenAdmin,
}: TablePickerViewProps) {
  return (
    <div className="min-h-screen pt-7 bg-[#121110] text-[#F5EFE6]">
      {/* Compact single-row top header */}
      <header className="border-b border-white/[0.08] bg-[#121110]/95 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-4">
          <span className="font-display text-lg sm:text-xl font-semibold tracking-tight text-[#F5EFE6] whitespace-nowrap shrink-0">
            {RESTAURANT_INFO.shortName}
          </span>
          <button
            type="button"
            onClick={onOpenAdmin}
            className="text-xs sm:text-sm font-medium text-[#A89F91] hover:text-[#E6A832] transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <ShieldCheck className="h-4 w-4" />
            <span>Staff Admin</span>
          </button>
        </div>
      </header>

      {/* Hero split banner */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-8 lg:pt-10 lg:pb-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center">
            <p className="text-xs font-medium text-[#E6A832] tracking-wide mb-3">
              Gulberg III, Lahore · Open {RESTAURANT_INFO.hoursShort}
            </p>
            <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-semibold leading-[1.1] tracking-tight text-[#F5EFE6] [text-wrap:balance]">
              Scan your table QR code to begin ordering.
            </h1>
            <p className="mt-4 text-sm sm:text-base text-[#A89F91] leading-relaxed max-w-xl">
              Welcome to {RESTAURANT_INFO.name}. Each table QR code automatically opens the menu
              linked to your exact table. Select any demo table below to preview the live customer
              experience.
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#A89F91]">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 text-[#E6A832]" />
                {RESTAURANT_INFO.address}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-[#E6A832]" />
                {RESTAURANT_INFO.hours}
              </span>
              <a
                href={`https://wa.me/${RESTAURANT_INFO.whatsappRaw}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 hover:text-[#E6A832] transition-colors"
              >
                <MessageCircle className="h-3.5 w-3.5 text-[#E6A832]" />
                WhatsApp {RESTAURANT_INFO.whatsappDisplay}
              </a>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative h-56 sm:h-72 lg:h-full lg:min-h-[320px] rounded-2xl overflow-hidden bg-[#1D1A17] border border-white/[0.08]">
              <img
                src={LOCAL_IMAGES.hero}
                alt="Zaiqa Darbar charcoal BBQ platter, copper karahi, and saffron biryani"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#121110]/85 via-[#121110]/20 to-transparent" />
              <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between gap-4">
                <div>
                  <p className="text-xs text-[#E6A832] font-medium">Signature Dining</p>
                  <p className="font-display text-lg sm:text-xl text-[#F5EFE6]">
                    Instant Table Order &amp; Call Waiter
                  </p>
                </div>
                <span className="text-xs font-mono text-[#F5EFE6]/80 tabular-nums shrink-0">
                  {tables.length} Tables Ready
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Demo table picker links */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
        <div className="border-t border-white/[0.08] pt-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6">
            <div>
              <h2 className="font-display text-2xl font-semibold text-[#F5EFE6]">
                Select a Demo Table
              </h2>
              <p className="text-sm text-[#A89F91] mt-1">
                Clicking a table opens the ordering menu with <span className="font-mono text-[#F5EFE6]">?table=XX</span> auto-detected in the URL.
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenAdmin}
              className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-[#E6A832] hover:text-[#F2BE54] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <QrCode className="h-4 w-4" />
              <span>View Printable QR Codes</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3 sm:gap-4">
            {tables.map((table) => (
              <a
                key={table.code}
                href={`?table=${encodeURIComponent(table.code)}`}
                onClick={(e) => {
                  e.preventDefault();
                  onSelectTable(table.code);
                }}
                className="group flex flex-col justify-between min-h-[104px] rounded-xl bg-[#1A1714] hover:bg-[#24201C] border border-white/[0.08] hover:border-[#E6A832]/60 p-4 transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E6A832]"
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="font-mono text-2xl font-semibold text-[#F5EFE6] group-hover:text-[#E6A832] tabular-nums transition-colors">
                    {table.code}
                  </span>
                  <ArrowRight className="h-4 w-4 text-[#A89F91] group-hover:text-[#E6A832] group-hover:translate-x-0.5 transition-all mt-1" />
                </div>
                <div className="mt-3">
                  <p className="text-sm font-semibold text-[#F5EFE6]">{table.label}</p>
                  <p className="text-[11px] text-[#A89F91] mt-0.5 truncate">
                    {table.zone} · {table.seats} seats
                  </p>
                </div>
              </a>
            ))}
          </div>
        </div>
      </section>

      <footer className="border-t border-white/[0.08] py-8 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#A89F91]">
          <p>
            {RESTAURANT_INFO.name} · {RESTAURANT_INFO.address} · {RESTAURANT_INFO.hours}
          </p>
          <p>
            WhatsApp: {RESTAURANT_INFO.whatsappDisplay} ·{' '}
            <button
              type="button"
              onClick={onOpenAdmin}
              className="text-[#E6A832] hover:underline cursor-pointer"
            >
              Open Admin Panel (#/admin)
            </button>
          </p>
        </div>
      </footer>
    </div>
  );
}
