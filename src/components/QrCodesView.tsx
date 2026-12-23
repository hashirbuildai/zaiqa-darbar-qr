import { useState } from 'react';
import { Printer, Copy, Check, ExternalLink, QrCode } from 'lucide-react';
import { TableInfo } from '../types';
import { RESTAURANT_INFO } from '../data/seedData';
import { buildQrCodeImageUrl, buildTableUrl } from '../utils/storage';

interface QrCodesViewProps {
  tables: TableInfo[];
  onOpenTable: (tableCode: string) => void;
  onNotify: (title: string, description?: string) => void;
}

export function QrCodesView({ tables, onOpenTable, onNotify }: QrCodesViewProps) {
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [failedQrCodes, setFailedQrCodes] = useState<Record<string, boolean>>({});

  const handleCopy = async (table: TableInfo, url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedCode(table.code);
      onNotify(`Copied ${table.label} link`, url);
      window.setTimeout(() => setCopiedCode(null), 1800);
    } catch {
      onNotify('Copy unavailable', 'Select and copy the URL directly under the QR card.');
    }
  };

  return (
    <div>
      {/* Action header hidden in print */}
      <div className="no-print flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6 pb-5 border-b border-white/[0.08]">
        <div>
          <h2 className="font-display text-2xl font-semibold text-[#F5EFE6]">
            Printable Table QR Codes
          </h2>
          <p className="text-sm text-[#A89F91] mt-1 max-w-2xl">
            Each QR code encodes your live site URL with <span className="font-mono text-[#F5EFE6]">?table=XX</span> so guests land straight on their table menu without typing a number.
          </p>
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          className="min-h-[44px] px-5 rounded-xl bg-[#E6A832] hover:bg-[#F2BE54] text-[#121110] font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Printer className="h-4 w-4" />
          <span>Print All QR Codes</span>
        </button>
      </div>

      {/* Print-only document title */}
      <div className="hidden print-only mb-6 text-center border-b border-neutral-300 pb-4">
        <h1 className="font-display text-2xl font-bold text-black">{RESTAURANT_INFO.name}</h1>
        <p className="text-xs text-neutral-600 mt-1">
          {RESTAURANT_INFO.address} · {RESTAURANT_INFO.hours} · WhatsApp {RESTAURANT_INFO.whatsappDisplay}
        </p>
      </div>

      {/* QR Tent Card Grid */}
      <div className="print-qr-grid grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-5">
        {tables.map((table) => {
          const tableUrl = buildTableUrl(table.code);
          const qrUrl = buildQrCodeImageUrl(tableUrl, 280);
          const isCopied = copiedCode === table.code;
          const qrFailed = Boolean(failedQrCodes[table.code]);

          return (
            <div
              key={table.code}
              className="print-qr-card rounded-2xl bg-[#1A1714] border border-white/[0.08] p-5 flex flex-col items-center text-center"
            >
              <p className="text-[11px] font-medium tracking-wide text-[#A89F91]">
                {RESTAURANT_INFO.name}
              </p>
              <h3 className="print-qr-accent font-display text-3xl font-semibold text-[#E6A832] mt-1 tabular-nums">
                {table.label}
              </h3>
              <p className="text-xs text-[#A89F91] mt-0.5">
                {table.zone} · {table.seats} seats
              </p>

              {/* High-contrast white pad for reliable phone scanning */}
              <div className="mt-4 p-3 rounded-xl bg-white border border-neutral-200 inline-flex items-center justify-center w-48 h-48">
                {qrFailed ? (
                  <div className="flex flex-col items-center justify-center text-neutral-600 px-3">
                    <QrCode className="h-10 w-10 mb-2 text-neutral-400" />
                    <span className="text-[11px] leading-snug">
                      QR preview offline. Ensure internet access to load api.qrserver.com.
                    </span>
                  </div>
                ) : (
                  <img
                    src={qrUrl}
                    alt={`QR code for ${table.label}`}
                    width={176}
                    height={176}
                    referrerPolicy="no-referrer"
                    onError={() =>
                      setFailedQrCodes((prev) => ({ ...prev, [table.code]: true }))
                    }
                    className="w-42 h-42 object-contain"
                  />
                )}
              </div>

              <p className="mt-3 text-xs font-medium text-[#F5EFE6]">
                Scan to order food or call a waiter
              </p>
              <p className="mt-1 font-mono text-[10px] text-[#A89F91] break-all max-w-full leading-relaxed">
                {tableUrl}
              </p>

              {/* Interactive screen-only controls */}
              <div className="no-print mt-4 pt-3 border-t border-white/[0.06] w-full flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleCopy(table, tableUrl)}
                  className="flex-1 min-h-[38px] px-3 rounded-lg bg-[#24201C] hover:bg-[#2C2722] text-xs font-medium text-[#F5EFE6] inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  {isCopied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-[#E6A832]" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span>Copy Link</span>
                    </>
                  )}
                </button>
                <a
                  href={`?table=${encodeURIComponent(table.code)}`}
                  onClick={(e) => {
                    e.preventDefault();
                    onOpenTable(table.code);
                  }}
                  className="flex-1 min-h-[38px] px-3 rounded-lg bg-[#121110] hover:bg-[#24201C] border border-white/[0.1] text-xs font-medium text-[#E6A832] inline-flex items-center justify-center gap-1.5 transition-colors"
                >
                  <span>Open Menu</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
