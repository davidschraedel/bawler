import { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Printer, X } from 'lucide-react';
import {
  getContextOverlaps,
  getCryTypeBreakdown,
  getEntriesForYear,
  getEntriesInLastDays,
  getMediaShelf,
  getMonthlySeries,
  getRankedField,
  getTimeOfDayBreakdown,
  toLocalDateKey,
} from '../lib/analytics.ts';
import type { CryEntry } from '../types/bawler.ts';

interface PrintableSummaryModalProps {
  open: boolean;
  cries: CryEntry[];
  defaultYear: number;
  userName?: string | null;
  onClose: () => void;
}

/**
 * One-Page Printable Reflection / Therapist Summary.
 * Uses clean @media print rules to output a single neutral page via browser Print / Save as PDF.
 */
export function PrintableSummaryModal({
  open,
  cries,
  defaultYear,
  userName,
  onClose,
}: PrintableSummaryModalProps) {
  const [range, setRange] = useState<'year' | '90d'>('year');

  const scoped = useMemo(() => {
    if (range === '90d') return getEntriesInLastDays(cries, 90);
    return getEntriesForYear(cries, defaultYear);
  }, [cries, defaultYear, range]);

  const monthly = useMemo(() => getMonthlySeries(cries, defaultYear), [cries, defaultYear]);
  const maxMonth = useMemo(() => Math.max(1, ...monthly.map((m) => m.count)), [monthly]);
  const cryTypes = useMemo(() => getCryTypeBreakdown(scoped), [scoped]);
  const triggers = useMemo(() => getRankedField(scoped, 'trigger', 5), [scoped]);
  const locations = useMemo(() => getRankedField(scoped, 'location', 4), [scoped]);
  const contexts = useMemo(() => getContextOverlaps(scoped), [scoped]);
  const timeOfDay = useMemo(() => getTimeOfDayBreakdown(scoped), [scoped]);
  const media = useMemo(() => getMediaShelf(scoped, 4), [scoped]);

  const uniqueDays = useMemo(
    () => new Set(scoped.map((e) => toLocalDateKey(new Date(e.occurredAtMs)))).size,
    [scoped]
  );

  const avgIntensity = useMemo(() => {
    const withInt = scoped.filter((e) => e.intensity !== null);
    if (withInt.length === 0) return null;
    const sum = withInt.reduce((acc, e) => acc + (e.intensity ?? 0), 0);
    return Math.round((sum / withInt.length) * 10) / 10;
  }, [scoped]);

  if (!open || typeof document === 'undefined') return null;

  const titleLabel = range === '90d' ? 'Last 90 Days Summary' : `${defaultYear} Annual Summary`;

  return createPortal(
    <div
      className="fixed inset-0 z-[75] overflow-y-auto bg-[#3B262D]/40 backdrop-blur-sm p-4 sm:p-6 flex items-start justify-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="printable-summary-title"
    >
      <div className="print-only-sheet w-full max-w-3xl my-4 rounded-3xl bg-[#FFFDFB] border border-[#EBD9D6] shadow-2xl overflow-hidden">
        {/* Screen-only toolbar */}
        <div className="no-print flex flex-wrap items-center justify-between gap-3 px-6 py-4 bg-[#F8EDEB] border-b border-[#EBD9D6]">
          <div className="flex items-center gap-1 p-1 rounded-full bg-[#FFFDFB]/85">
            <button
              type="button"
              onClick={() => setRange('year')}
              className={`min-h-[38px] px-4 py-1.5 rounded-full text-xs font-medium transition-colors whitespace-nowrap ${
                range === 'year'
                  ? 'bg-[#B5546C] text-[#FFFDFB]'
                  : 'text-[#785D66] hover:text-[#3B262D]'
              }`}
            >
              {defaultYear} full year
            </button>
            <button
              type="button"
              onClick={() => setRange('90d')}
              className={`min-h-[38px] px-4 py-1.5 rounded-full text-xs font-medium transition-colors whitespace-nowrap ${
                range === '90d'
                  ? 'bg-[#B5546C] text-[#FFFDFB]'
                  : 'text-[#785D66] hover:text-[#3B262D]'
              }`}
            >
              Last 90 days
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="min-h-[42px] inline-flex items-center gap-2 px-5 py-2 rounded-full text-xs font-medium text-[#FFFDFB] bg-[#B5546C] hover:bg-[#8C3B50] transition-colors whitespace-nowrap"
            >
              <Printer className="w-3.5 h-3.5" />
              Print / Save PDF
            </button>
            <button
              type="button"
              onClick={onClose}
              className="min-h-[42px] min-w-[42px] flex items-center justify-center rounded-full text-[#785D66] hover:bg-[#FFFDFB] hover:text-[#3B262D]"
              aria-label="Close printable summary"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Crisp One-Page Handout Content */}
        <div className="p-6 sm:p-10 space-y-6 text-[#3B262D]">
          <header className="flex flex-wrap items-end justify-between gap-4 pb-4 border-b border-[#EBD9D6]">
            <div>
              <p className="text-xs text-[#9C7380]">Bawler · Personal Cry Log Reflection</p>
              <h2 id="printable-summary-title" className="mt-1 font-serif text-3xl font-normal text-[#3B262D]">
                {titleLabel}
              </h2>
            </div>
            <div className="text-right text-xs text-[#785D66]">
              {userName && <p className="font-medium text-[#3B262D]">{userName}</p>}
              <p>Generated {new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}</p>
            </div>
          </header>

          {/* Top 4 Warm Summary Figures */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pb-4 border-b border-[#EBD9D6]">
            <div>
              <p className="text-xs text-[#785D66]">Cries logged</p>
              <p className="mt-1 font-serif text-2xl tabular-nums">{scoped.length}</p>
            </div>
            <div>
              <p className="text-xs text-[#785D66]">Days you cried</p>
              <p className="mt-1 font-serif text-2xl tabular-nums">{uniqueDays}</p>
            </div>
            <div>
              <p className="text-xs text-[#785D66]">Typical intensity</p>
              <p className="mt-1 font-serif text-2xl tabular-nums">
                {avgIntensity !== null ? `${avgIntensity} / 4` : '—'}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#785D66]">Happy or relieving</p>
              <p className="mt-1 font-serif text-2xl tabular-nums">
                {cryTypes.typedCount > 0 ? `${cryTypes.positiveOrReleasePct}%` : '—'}
              </p>
            </div>
          </div>

          {/* Monthly Frequency Bar Chart (when viewing full year) */}
          {range === 'year' && (
            <div className="pb-4 border-b border-[#EBD9D6]">
              <h3 className="text-xs font-semibold text-[#785D66] mb-3">
                Monthly frequency · {defaultYear}
              </h3>
              <div className="grid grid-cols-12 gap-2 items-end h-24">
                {monthly.map((m) => (
                  <div key={m.key} className="flex flex-col items-center justify-end h-full">
                    <span className="text-[10px] text-[#785D66] tabular-nums mb-1">
                      {m.count > 0 ? m.count : ''}
                    </span>
                    <div className="w-full flex items-end justify-center h-14">
                      <div
                        className="w-full max-w-[24px] rounded-t bg-[#B5546C]"
                        style={{
                          height: `${m.count > 0 ? Math.max(12, Math.round((m.count / maxMonth) * 100)) : 3}%`,
                          opacity: m.count > 0 ? 0.85 : 0.2,
                        }}
                      />
                    </div>
                    <span className="mt-1 text-[10px] text-[#785D66]">{m.label}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 2-Column Structured Breakdown */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-sm">
            <div>
              <h3 className="font-serif text-base font-medium text-[#3B262D] mb-2">
                Cry types (emotional nuance)
              </h3>
              {cryTypes.items.length === 0 ? (
                <p className="text-xs text-[#9C7380]/75">None tagged in this period.</p>
              ) : (
                <ul className="space-y-1.5 text-xs">
                  {cryTypes.items.map((item) => (
                    <li key={item.key} className="flex justify-between gap-2">
                      <span>{item.label}</span>
                      <span className="tabular-nums text-[#785D66]">
                        {item.count} ({item.pct}%)
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div>
              <h3 className="font-serif text-base font-medium text-[#3B262D] mb-2">
                Primary triggers
              </h3>
              {triggers.length === 0 ? (
                <p className="text-xs text-[#9C7380]/75">None tagged in this period.</p>
              ) : (
                <ul className="space-y-1.5 text-xs">
                  {triggers.map((item) => (
                    <li key={item.key} className="flex justify-between gap-2">
                      <span>{item.label}</span>
                      <span className="tabular-nums text-[#785D66]">
                        {item.count} ({item.pct}%)
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div>
              <h3 className="font-serif text-base font-medium text-[#3B262D] mb-2">
                Time-of-day distribution
              </h3>
              <ul className="space-y-1.5 text-xs">
                {timeOfDay.map((item) => (
                  <li key={item.key} className="flex justify-between gap-2">
                    <span>{item.label}</span>
                    <span className="tabular-nums text-[#785D66]">
                      {item.count} ({item.pct}%)
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="font-serif text-base font-medium text-[#3B262D] mb-2">
                Body &amp; life context overlap
              </h3>
              <ul className="space-y-1.5 text-xs">
                {contexts.map((item) => (
                  <li key={item.key} className="flex justify-between gap-2">
                    <span>{item.label}</span>
                    <span className="tabular-nums text-[#785D66]">
                      {item.count} of {scoped.length} ({item.pct}%)
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Locations & Media Footer Row */}
          <div className="pt-4 border-t border-[#EBD9D6] grid grid-cols-1 sm:grid-cols-2 gap-6 text-xs text-[#785D66]">
            <div>
              <span className="font-medium text-[#3B262D]">Most common locations: </span>
              {locations.length > 0
                ? locations.map((l) => `${l.label} (${l.count})`).join(' · ')
                : 'None tagged'}
            </div>
            <div>
              <span className="font-medium text-[#3B262D]">Recurring media: </span>
              {media.length > 0
                ? media.map((m) => `${m.title} (${m.count})`).join(' · ')
                : 'None tagged'}
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
