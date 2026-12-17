import { useMemo, useState } from 'react';
import { ChevronDown, Download, Pencil, Printer, Search, Trash2 } from 'lucide-react';
import { getAvailableYears } from '../lib/analytics.ts';
import {
  CONTEXT_TAG_LIST,
  CONTEXT_TAG_META,
  CRY_TYPE_LIST,
  CRY_TYPE_META,
  INTENSITY_META,
  type ContextTag,
  type CryEntry,
  type CryType,
} from '../types/bawler.ts';

interface DiaryViewProps {
  cries: CryEntry[];
  sampleMode: boolean;
  onToggleSampleMode: (next: boolean) => void;
  onEditEntry: (entry: CryEntry) => void;
  onRequestDelete: (entry: CryEntry) => void;
  onExportJson: () => void;
  onExportCsv: () => void;
  onOpenPrintSummary: (year: number) => void;
}

export function DiaryView({
  cries,
  sampleMode,
  onToggleSampleMode,
  onEditEntry,
  onRequestDelete,
  onExportJson,
  onExportCsv,
  onOpenPrintSummary,
}: DiaryViewProps) {
  const [search, setSearch] = useState('');
  const [yearFilter, setYearFilter] = useState<'all' | number>('all');
  const [typeFilter, setTypeFilter] = useState<'all' | CryType>('all');
  const [contextFilter, setContextFilter] = useState<'all' | ContextTag>('all');

  const availableYears = useMemo(() => getAvailableYears(cries), [cries]);

  const filteredCries = useMemo(() => {
    const q = search.trim().toLowerCase();
    return cries.filter((c) => {
      if (yearFilter !== 'all' && new Date(c.occurredAtMs).getFullYear() !== yearFilter) return false;
      if (typeFilter !== 'all' && !c.cryTypes.includes(typeFilter)) return false;
      if (contextFilter !== 'all' && !c.contextTags.includes(contextFilter)) return false;
      if (q) {
        const hay = [
          c.note ?? '',
          ...c.triggers,
          c.location ?? '',
          c.mediaTitle ?? '',
          ...c.cryTypes.map((ct) => CRY_TYPE_META[ct].label),
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [cries, search, yearFilter, typeFilter, contextFilter]);

  return (
    <div className="max-w-3xl mx-auto space-y-8">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-[#E7D3D0]/80">
        <h1 className="font-serif text-3xl sm:text-4xl font-normal text-[#3B262D]">Diary</h1>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onToggleSampleMode(!sampleMode)}
            className={`min-h-[40px] px-4 py-1.5 rounded-full text-xs font-medium transition-colors whitespace-nowrap ${
              sampleMode
                ? 'bg-[#B5546C] text-[#FFFDFB] hover:bg-[#8C3B50]'
                : 'bg-[#F5E7E4]/80 text-[#3B262D] hover:bg-[#EFE0DC]'
            }`}
          >
            {sampleMode ? 'Exit Preview' : 'Preview 2024–26'}
          </button>

          <button
            type="button"
            onClick={() => onOpenPrintSummary(availableYears[0] ?? new Date().getFullYear())}
            className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-medium text-[#3B262D] bg-[#F5E7E4]/80 hover:bg-[#EFE0DC] transition-colors whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5 text-[#B5546C]" />
            Print
          </button>

          <button
            type="button"
            onClick={onExportCsv}
            disabled={sampleMode}
            title={sampleMode ? 'Exporting is disabled in preview mode' : undefined}
            className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium text-[#3B262D] bg-[#F5E7E4]/80 hover:bg-[#EFE0DC] disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5 text-[#B5546C]" />
            CSV
          </button>

          <button
            type="button"
            onClick={onExportJson}
            disabled={sampleMode}
            title={sampleMode ? 'Exporting is disabled in preview mode' : undefined}
            className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium text-[#3B262D] bg-[#F5E7E4]/80 hover:bg-[#EFE0DC] disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5 text-[#B5546C]" />
            JSON
          </button>
        </div>
      </div>

      {/* Focused Chronological Entries */}
      <section>
        <div className="flex flex-col sm:flex-row gap-2.5 pb-5 border-b border-[#E7D3D0]/70">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#9C7380] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search notes, triggers, songs, spots..."
              className="w-full min-h-[42px] rounded-full bg-[#FFFDFB]/90 border border-[#E7D3D0]/80 pl-10 pr-4 py-2 text-sm text-[#3B262D] placeholder:text-[#9C7380]/80 focus:outline-none focus:border-[#B5546C]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative inline-flex items-center">
              <select
                aria-label="Filter by year"
                value={yearFilter}
                onChange={(e) => setYearFilter(e.target.value === 'all' ? 'all' : Number(e.target.value))}
                className="appearance-none min-h-[42px] rounded-full bg-[#FFFDFB]/90 border border-[#E7D3D0]/80 pl-4 pr-9 py-2 text-xs font-medium text-[#3B262D] tabular-nums focus:outline-none focus:border-[#B5546C]"
              >
                <option value="all">All years</option>
                {availableYears.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
              <ChevronDown
                className="w-3.5 h-3.5 text-[#785D66] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
            </div>

            <div className="relative inline-flex items-center">
              <select
                aria-label="Filter by cry kind"
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value as 'all' | CryType)}
                className="appearance-none min-h-[42px] rounded-full bg-[#FFFDFB]/90 border border-[#E7D3D0]/80 pl-4 pr-9 py-2 text-xs font-medium text-[#3B262D] focus:outline-none focus:border-[#B5546C]"
              >
                <option value="all">All kinds</option>
                {CRY_TYPE_LIST.map((t) => (
                  <option key={t} value={t}>
                    {CRY_TYPE_META[t].label}
                  </option>
                ))}
              </select>
              <ChevronDown
                className="w-3.5 h-3.5 text-[#785D66] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
            </div>

            <div className="relative inline-flex items-center">
              <select
                aria-label="Filter by context tag"
                value={contextFilter}
                onChange={(e) => setContextFilter(e.target.value as 'all' | ContextTag)}
                className="appearance-none min-h-[42px] rounded-full bg-[#FFFDFB]/90 border border-[#E7D3D0]/80 pl-4 pr-9 py-2 text-xs font-medium text-[#3B262D] focus:outline-none focus:border-[#B5546C]"
              >
                <option value="all">All context</option>
                {CONTEXT_TAG_LIST.map((tag) => (
                  <option key={tag} value={tag}>
                    {CONTEXT_TAG_META[tag].shortLabel}
                  </option>
                ))}
              </select>
              <ChevronDown
                className="w-3.5 h-3.5 text-[#785D66] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
            </div>
          </div>
        </div>

        <div className="mt-3 flex items-center justify-between text-xs text-[#9C7380]">
          <span className="tabular-nums">
            {filteredCries.length === cries.length
              ? `${cries.length} ${cries.length === 1 ? 'entry' : 'entries'}`
              : `Showing ${filteredCries.length} of ${cries.length}`}
          </span>
          {(search || yearFilter !== 'all' || typeFilter !== 'all' || contextFilter !== 'all') && (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setYearFilter('all');
                setTypeFilter('all');
                setContextFilter('all');
              }}
              className="text-[#8C3B50] hover:text-[#3B262D] font-medium"
            >
              Reset
            </button>
          )}
        </div>

        {filteredCries.length === 0 ? (
          <p className="py-16 text-sm text-[#9C7380]/75 text-center">
            {cries.length === 0 ? 'No entries yet.' : 'No matching entries.'}
          </p>
        ) : (
          <ul className="mt-2 divide-y divide-[#E7D3D0]/65">
            {filteredCries.map((entry) => {
              const dateObj = new Date(entry.occurredAtMs);
              const dateLabel = dateObj.toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
                year: 'numeric',
              });
              const timeLabel = dateObj.toLocaleTimeString('en-US', {
                hour: 'numeric',
                minute: '2-digit',
              });

              const hasSecondary =
                entry.triggers.length > 0 ||
                Boolean(entry.location) ||
                Boolean(entry.mediaTitle) ||
                entry.contextTags.length > 0;

              return (
                <li key={entry.id} className="py-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0 flex-1">
                      {/* Line 1: Clean typographic anchor (Date/time, Mood, Intensity — no dot soup) */}
                      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5 text-xs">
                        <span className="font-medium text-[#594048] tabular-nums">
                          {dateLabel}
                          <span className="ml-1.5 font-normal text-[#9C7380]">{timeLabel}</span>
                        </span>

                        {entry.cryTypes.length > 0 && (
                          <span className="font-medium text-[#8C3B50]">
                            {entry.cryTypes.map((ct) => CRY_TYPE_META[ct].shortLabel).join(', ')}
                          </span>
                        )}

                        {entry.intensity && (
                          <span className="text-[#9C7380]">{INTENSITY_META[entry.intensity].label}</span>
                        )}
                      </div>

                      {/* Line 2: Note (Primary focal text) */}
                      {entry.note && (
                        <p className="mt-1 text-sm sm:text-[15px] text-[#3B262D] leading-relaxed">
                          {entry.note}
                        </p>
                      )}

                      {/* Line 3: Quiet spaced details */}
                      {hasSecondary && (
                        <div className="mt-1.5 flex flex-wrap items-center gap-x-3.5 gap-y-0.5 text-xs text-[#8E737C]">
                          {entry.location && <span>{entry.location}</span>}
                          {entry.triggers.length > 0 && <span>{entry.triggers.join(', ')}</span>}
                          {entry.mediaTitle && (
                            <span className="italic text-[#6E535C]">{entry.mediaTitle}</span>
                          )}
                          {entry.contextTags.length > 0 && (
                            <span className="text-[#9C7380]">
                              {entry.contextTags.map((t) => CONTEXT_TAG_META[t].shortLabel).join(', ')}
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center shrink-0 -mr-2">
                      <button
                        type="button"
                        onClick={() => onEditEntry(entry)}
                        disabled={sampleMode}
                        title={sampleMode ? 'Editing is disabled in preview mode' : 'Edit entry'}
                        className="min-h-[42px] min-w-[42px] flex items-center justify-center rounded-full text-[#785D66] hover:bg-[#FFFDFB]/80 hover:text-[#3B262D] transition-colors disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-[#785D66] disabled:cursor-not-allowed"
                        aria-label="Edit entry"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onRequestDelete(entry)}
                        disabled={sampleMode}
                        title={sampleMode ? 'Deleting is disabled in preview mode' : 'Delete entry'}
                        className="min-h-[42px] min-w-[42px] flex items-center justify-center rounded-full text-[#785D66] hover:bg-[#FFFDFB]/80 hover:text-[#8C3B50] transition-colors disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-[#785D66] disabled:cursor-not-allowed"
                        aria-label="Delete entry"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
