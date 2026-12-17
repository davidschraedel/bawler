import { useMemo, useState } from 'react';
import { ChevronDown, Printer, X } from 'lucide-react';
import {
  getAvailableYears,
  getContextOverlaps,
  getCryTypeBreakdown,
  getEntriesForYear,
  getIntensityBreakdown,
  getMediaShelf,
  getMonthlySeries,
  getPeriodComparisons,
  getRankedField,
  getTimeOfDayBreakdown,
  getWeeklySeries,
  getYearDayMap,
  getYearKeepsakeSummary,
  getYearTotals,
  MONTH_FULL,
  MONTH_SHORT,
  type DayBucket,
  type PeriodBarPoint,
} from '../lib/analytics.ts';
import {
  CONTEXT_TAG_META,
  CRY_TYPE_META,
  INTENSITY_META,
  MEDIA_KIND_META,
  type CryEntry,
  type TrendZoom,
} from '../types/bawler.ts';

interface TrendsViewProps {
  cries: CryEntry[];
  sampleMode: boolean;
  defaultZoom?: TrendZoom;
  onEnableSampleMode: () => void;
  onOpenPrintSummary: (year: number) => void;
  onGoToLog: () => void;
}

function getBlushShade(bucket: DayBucket | undefined): string {
  if (!bucket || bucket.count === 0) return 'rgba(235, 217, 214, 0.45)';
  if (bucket.count >= 3 || (bucket.count >= 2 && bucket.maxIntensity >= 3)) return '#8C3B50';
  if (bucket.count >= 2 || bucket.maxIntensity >= 3) return '#C96D82';
  return '#F0BCC6';
}

/**
 * Unified Trends view (Weeks · Months · Year · Compare) — merges all longitudinal
 * charts, 365-day year grid, multi-year comparison, breakdowns, and soundtrack
 * directly on an open borderless editorial canvas with zero intro fluff.
 */
export function TrendsView({
  cries,
  sampleMode,
  defaultZoom = 'weeks',
  onEnableSampleMode,
  onOpenPrintSummary,
  onGoToLog,
}: TrendsViewProps) {
  const availableYears = useMemo(() => getAvailableYears(cries), [cries]);
  const yearTotals = useMemo(() => getYearTotals(cries), [cries]);

  const [zoom, setZoom] = useState<TrendZoom>(defaultZoom);
  const [selectedYear, setSelectedYear] = useState<number>(() => availableYears[0] ?? new Date().getFullYear());
  const [compareYear, setCompareYear] = useState<number | null>(() =>
    availableYears.length > 1 ? availableYears[availableYears.length - 1] : null
  );
  const [patternScope, setPatternScope] = useState<'all' | number>('all');
  const [focusedPointKey, setFocusedPointKey] = useState<string | null>(null);
  const [selectedDayKey, setSelectedDayKey] = useState<string | null>(null);

  const activeYear = availableYears.includes(selectedYear)
    ? selectedYear
    : availableYears[0] ?? new Date().getFullYear();

  const activeCompareYear = useMemo(() => {
    if (availableYears.length < 2) return null;
    if (compareYear && availableYears.includes(compareYear) && compareYear !== activeYear) {
      return compareYear;
    }
    return availableYears.find((y) => y !== activeYear) ?? null;
  }, [availableYears, compareYear, activeYear]);

  const comparisons = useMemo(() => getPeriodComparisons(cries), [cries]);

  const series: PeriodBarPoint[] = useMemo(() => {
    if (zoom === 'weeks') return getWeeklySeries(cries, 12);
    return getMonthlySeries(cries, activeYear);
  }, [zoom, cries, activeYear]);

  const maxCount = useMemo(() => Math.max(1, ...series.map((p) => p.count)), [series]);

  const focusedPoint = useMemo(() => {
    if (focusedPointKey) {
      const found = series.find((p) => p.key === focusedPointKey);
      if (found) return found;
    }
    for (let i = series.length - 1; i >= 0; i--) {
      if (series[i].count > 0) return series[i];
    }
    return series[series.length - 1] ?? null;
  }, [series, focusedPointKey]);

  const primaryMonthly = useMemo(() => getMonthlySeries(cries, activeYear), [cries, activeYear]);
  const compareMonthly = useMemo(
    () => (activeCompareYear ? getMonthlySeries(cries, activeCompareYear) : null),
    [cries, activeCompareYear]
  );

  const maxDualMonth = useMemo(() => {
    const pMax = Math.max(1, ...primaryMonthly.map((m) => m.count));
    const cMax = compareMonthly ? Math.max(1, ...compareMonthly.map((m) => m.count)) : 1;
    return Math.max(pMax, cMax);
  }, [primaryMonthly, compareMonthly]);

  const maxYearTotal = useMemo(
    () => Math.max(1, ...yearTotals.map((y) => y.count)),
    [yearTotals]
  );

  const keepsake = useMemo(() => getYearKeepsakeSummary(cries, activeYear), [cries, activeYear]);
  const dayMap = useMemo(() => getYearDayMap(cries, activeYear), [cries, activeYear]);
  const selectedDayBucket = selectedDayKey ? dayMap.get(selectedDayKey) ?? null : null;

  const scopedEntries = useMemo(() => {
    if (patternScope === 'all') return cries;
    return getEntriesForYear(cries, patternScope);
  }, [cries, patternScope]);

  const cryTypes = useMemo(() => getCryTypeBreakdown(scopedEntries), [scopedEntries]);
  const triggers = useMemo(() => getRankedField(scopedEntries, 'trigger', 6), [scopedEntries]);
  const locations = useMemo(() => getRankedField(scopedEntries, 'location', 6), [scopedEntries]);
  const intensities = useMemo(() => getIntensityBreakdown(scopedEntries), [scopedEntries]);
  const contexts = useMemo(() => getContextOverlaps(scopedEntries), [scopedEntries]);
  const timeOfDay = useMemo(() => getTimeOfDayBreakdown(scopedEntries), [scopedEntries]);
  const mediaShelf = useMemo(() => getMediaShelf(scopedEntries, 8), [scopedEntries]);

  const primaryTotal = primaryMonthly.reduce((sum, m) => sum + m.count, 0);
  const compareTotal = compareMonthly ? compareMonthly.reduce((sum, m) => sum + m.count, 0) : 0;

  if (cries.length === 0) {
    return (
      <div className="py-16 text-center max-w-md mx-auto">
        <p className="font-serif text-2xl font-normal text-[#785D66]/75">No entries to chart yet</p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={onGoToLog}
            className="min-h-[46px] px-6 py-2.5 rounded-full text-sm font-medium text-[#FFFDFB] bg-[#B5546C] hover:bg-[#8C3B50] transition-colors whitespace-nowrap"
          >
            Log a cry
          </button>
          {!sampleMode && (
            <button
              type="button"
              onClick={onEnableSampleMode}
              className="min-h-[46px] px-6 py-2.5 rounded-full text-sm font-medium text-[#3B262D] bg-[#F5E7E4]/80 hover:bg-[#EFE0DC] transition-colors whitespace-nowrap"
            >
              Preview 2024–2026
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-9">
      {/* Top Control Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-[#E7D3D0]/80">
        <div className="flex items-center gap-1 p-1 rounded-full bg-[#F5E7E4]/75">
          {(
            [
              { id: 'weeks', label: 'Weeks' },
              { id: 'months', label: 'Months' },
              { id: 'year', label: 'Year' },
              { id: 'compare', label: 'Year vs. year' },
            ] as { id: TrendZoom; label: string }[]
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setZoom(tab.id);
                setFocusedPointKey(null);
              }}
              className={`min-h-[40px] px-4 py-1.5 rounded-full text-xs sm:text-sm font-medium transition-colors whitespace-nowrap ${
                zoom === tab.id
                  ? 'bg-[#B5546C] text-[#FFFDFB]'
                  : 'text-[#6E535C] hover:text-[#3B262D]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {zoom !== 'weeks' && availableYears.length > 1 && (
            <div className="relative inline-flex items-center">
              <select
                aria-label="Select year"
                value={activeYear}
                onChange={(e) => {
                  setSelectedYear(Number(e.target.value));
                  setSelectedDayKey(null);
                  setFocusedPointKey(null);
                }}
                className="appearance-none min-h-[42px] rounded-full bg-[#FFFDFB]/90 border border-[#E7D3D0]/80 pl-4 pr-9 py-1.5 text-xs sm:text-sm font-medium text-[#3B262D] tabular-nums focus:outline-none focus:border-[#B5546C]"
              >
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
          )}

          <button
            type="button"
            onClick={() => onOpenPrintSummary(activeYear)}
            className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs sm:text-sm font-medium text-[#3B262D] bg-[#F5E7E4]/80 hover:bg-[#EFE0DC] transition-colors whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5 text-[#B5546C]" />
            Print summary
          </button>
        </div>
      </div>

      {/* Compact, Unmistakable Cry Count Bar */}
      <section className="flex flex-wrap items-baseline gap-x-8 sm:gap-x-10 gap-y-3 pb-6 border-b border-[#E7D3D0]/80">
        <CompactCount label="This week" value={comparisons.thisWeek} />
        <CompactCount label="This month" value={comparisons.thisMonth} />
        <CompactCount label="This year" value={comparisons.thisYearTotal} />
        {availableYears.length > 1 && <CompactCount label="All time" value={cries.length} />}
      </section>

      {/* PRIMARY VIEW: Weeks or Months Bar Chart */}
      {(zoom === 'weeks' || zoom === 'months') && (
        <section className="pb-10 border-b border-[#E7D3D0]">
          <div className="grid grid-cols-12 gap-1.5 sm:gap-3 items-end h-56 pt-4">
            {series.map((point) => {
              const heightPct = point.count > 0 ? Math.max(10, Math.round((point.count / maxCount) * 100)) : 4;
              const isFocused = focusedPoint?.key === point.key;
              return (
                <button
                  key={point.key}
                  type="button"
                  onMouseEnter={() => setFocusedPointKey(point.key)}
                  onFocus={() => setFocusedPointKey(point.key)}
                  onClick={() => setFocusedPointKey(point.key)}
                  className="group flex flex-col items-center justify-end h-full focus:outline-none"
                  aria-label={`${point.fullLabel}: ${point.count}`}
                >
                  <span
                    className={`mb-1.5 text-[11px] tabular-nums transition-opacity ${
                      isFocused
                        ? 'text-[#8C3B50] font-semibold opacity-100'
                        : 'text-[#9C7380] opacity-75 group-hover:opacity-100'
                    }`}
                  >
                    {point.count > 0 ? point.count : ''}
                  </span>
                  <div className="w-full flex items-end justify-center h-40">
                    <div
                      className={`w-full max-w-[34px] rounded-t-xl transition-all duration-150 ${
                        point.count === 0
                          ? 'bg-[#E7D3D0]/55'
                          : isFocused
                          ? 'bg-[#8C3B50]'
                          : 'bg-[#D991A2] group-hover:bg-[#B5546C]'
                      }`}
                      style={{ height: `${heightPct}%` }}
                    />
                  </div>
                  <span
                    className={`mt-2 text-[10px] sm:text-xs tabular-nums truncate max-w-full ${
                      isFocused ? 'text-[#3B262D] font-medium' : 'text-[#785D66]'
                    }`}
                  >
                    {point.label}
                  </span>
                </button>
              );
            })}
          </div>

          {focusedPoint && (
            <div className="mt-6 pt-4 border-t border-[#E7D3D0]/70 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm text-[#785D66]">
              <div>
                <span className="font-medium text-[#3B262D]">{focusedPoint.fullLabel}</span>
                <span className="mx-2 text-[#D7BCC4]">·</span>
                <span className="tabular-nums font-medium text-[#8C3B50]">
                  {focusedPoint.count} {focusedPoint.count === 1 ? 'cry' : 'cries'}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                {focusedPoint.topCryType && (
                  <span>{CRY_TYPE_META[focusedPoint.topCryType].label}</span>
                )}
                {focusedPoint.topTrigger && (
                  <>
                    <span className="text-[#D7BCC4]">·</span>
                    <span>{focusedPoint.topTrigger}</span>
                  </>
                )}
                {focusedPoint.avgIntensity !== null && (
                  <>
                    <span className="text-[#D7BCC4]">·</span>
                    <span className="tabular-nums">{focusedPoint.avgIntensity} / 4 intensity</span>
                  </>
                )}
              </div>
            </div>
          )}
        </section>
      )}

      {/* PRIMARY VIEW: Full Year (365-Day Blush Tapestry + Compact Annual Figures — Zero Intro Fluff) */}
      {zoom === 'year' && (
        <section className="space-y-10 pb-10 border-b border-[#E7D3D0]">
          {/* Compact Year Facts Strip */}
          <div className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-4">
            <div className="flex items-baseline gap-4">
              <span className="font-serif text-5xl sm:text-6xl font-light text-[#3B262D] tabular-nums">
                {keepsake.total}
              </span>
              <span className="text-sm text-[#785D66] tabular-nums">
                in {keepsake.year} · {keepsake.uniqueDays} days · {keepsake.avgPerMonth}/mo
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-[#785D66] tabular-nums">
              {keepsake.heaviestMonth && (
                <span>
                  Peak: <strong className="font-medium text-[#3B262D]">{keepsake.heaviestMonth.name} ({keepsake.heaviestMonth.count})</strong>
                </span>
              )}
              {keepsake.quietestMonth && (
                <span>
                  Lowest: <strong className="font-medium text-[#3B262D]">{keepsake.quietestMonth.name} ({keepsake.quietestMonth.count})</strong>
                </span>
              )}
              {keepsake.topTrigger && (
                <span>
                  Top trigger: <strong className="font-medium text-[#3B262D]">{keepsake.topTrigger.label}</strong>
                </span>
              )}
              {keepsake.topSpot && (
                <span>
                  Top spot: <strong className="font-medium text-[#3B262D]">{keepsake.topSpot.label}</strong>
                </span>
              )}
            </div>
          </div>

          {/* 12-Month Blush Tapestry */}
          <div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-7 gap-y-7">
              {MONTH_FULL.map((monthName, monthIdx) => {
                const firstWeekday = new Date(activeYear, monthIdx, 1).getDay();
                const daysInMonth = new Date(activeYear, monthIdx + 1, 0).getDate();
                const pad = (n: number) => String(n).padStart(2, '0');
                const monthTotal = primaryMonthly[monthIdx]?.count ?? 0;

                return (
                  <div key={monthName}>
                    <div className="flex items-baseline justify-between mb-2">
                      <h3 className="text-xs font-medium text-[#3B262D]">{monthName}</h3>
                      <span className="text-[11px] text-[#9C7380] tabular-nums">
                        {monthTotal > 0 ? monthTotal : ''}
                      </span>
                    </div>
                    <div className="grid grid-cols-7 gap-1">
                      {Array.from({ length: firstWeekday }).map((_, emptyIdx) => (
                        <span key={`empty-${emptyIdx}`} className="aspect-square" />
                      ))}
                      {Array.from({ length: daysInMonth }).map((_, dayIdx) => {
                        const dayNum = dayIdx + 1;
                        const dateKey = `${activeYear}-${pad(monthIdx + 1)}-${pad(dayNum)}`;
                        const bucket = dayMap.get(dateKey);
                        const shade = getBlushShade(bucket);
                        const isSelected = selectedDayKey === dateKey;

                        return (
                          <button
                            key={dateKey}
                            type="button"
                            disabled={!bucket}
                            onClick={() => setSelectedDayKey(isSelected ? null : dateKey)}
                            title={
                              bucket
                                ? `${monthName} ${dayNum}: ${bucket.count}`
                                : `${monthName} ${dayNum}`
                            }
                            aria-label={
                              bucket
                                ? `${monthName} ${dayNum}, ${activeYear}: ${bucket.count} cries`
                                : `${monthName} ${dayNum}, ${activeYear}: none`
                            }
                            className={`aspect-square rounded-[4px] transition-transform ${
                              bucket
                                ? 'cursor-pointer hover:scale-125 focus-visible:outline-2 focus-visible:outline-[#8C3B50]'
                                : 'cursor-default'
                            } ${isSelected ? 'ring-2 ring-[#3B262D] ring-offset-1' : ''}`}
                            style={{ backgroundColor: shade }}
                          />
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-6 flex items-center justify-end gap-2 text-[11px] text-[#785D66]">
              <span>None</span>
              <span className="w-3 h-3 rounded-xs bg-[#EBD9D6]/60" />
              <span className="w-3 h-3 rounded-xs bg-[#F0BCC6]" />
              <span className="w-3 h-3 rounded-xs bg-[#C96D82]" />
              <span className="w-3 h-3 rounded-xs bg-[#8C3B50]" />
              <span>More</span>
            </div>
          </div>

          {/* Inline Selected Day Notes */}
          {selectedDayBucket && (
            <div className="pt-6 border-t border-[#E7D3D0]">
              <div className="flex items-center justify-between gap-4">
                <h3 className="font-serif text-xl font-normal text-[#3B262D]">
                  {new Date(`${selectedDayBucket.dateKey}T12:00:00`).toLocaleDateString('en-US', {
                    month: 'long',
                    day: 'numeric',
                    year: 'numeric',
                  })}
                  <span className="ml-2 text-sm font-sans text-[#9C7380] tabular-nums">
                    · {selectedDayBucket.count}
                  </span>
                </h3>
                <button
                  type="button"
                  onClick={() => setSelectedDayKey(null)}
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-full text-[#785D66] hover:bg-[#FFFDFB]/80"
                  aria-label="Close day details"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <ul className="mt-3 divide-y divide-[#E7D3D0]/70">
                {selectedDayBucket.entries.map((entry) => {
                  const timeStr = new Date(entry.occurredAtMs).toLocaleTimeString('en-US', {
                    hour: 'numeric',
                    minute: '2-digit',
                  });
                  const hasSecondary =
                    entry.triggers.length > 0 ||
                    Boolean(entry.location) ||
                    Boolean(entry.mediaTitle) ||
                    entry.contextTags.length > 0;
                  return (
                    <li key={entry.id} className="py-3">
                      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5 text-xs">
                        <span className="font-medium text-[#594048] tabular-nums">{timeStr}</span>
                        {entry.cryTypes.length > 0 && (
                          <span className="font-medium text-[#8C3B50]">
                            {entry.cryTypes.map((ct) => CRY_TYPE_META[ct].shortLabel).join(', ')}
                          </span>
                        )}
                        {entry.intensity && (
                          <span className="text-[#9C7380]">{INTENSITY_META[entry.intensity].label}</span>
                        )}
                      </div>
                      {entry.note && <p className="mt-1 text-sm text-[#3B262D]">{entry.note}</p>}
                      {hasSecondary && (
                        <div className="mt-1 flex flex-wrap items-center gap-x-3.5 gap-y-0.5 text-xs text-[#8E737C]">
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
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          {keepsake.notableEntry?.note && (
            <blockquote className="pt-6 border-t border-[#E7D3D0]/70">
              <p className="font-serif italic text-lg text-[#3B262D] leading-relaxed">
                &ldquo;{keepsake.notableEntry.note}&rdquo;
              </p>
              <footer className="mt-1 text-xs text-[#9C7380]">
                {new Date(keepsake.notableEntry.occurredAtMs).toLocaleDateString('en-US', {
                  month: 'long',
                  day: 'numeric',
                  year: 'numeric',
                })}
              </footer>
            </blockquote>
          )}
        </section>
      )}

      {/* PRIMARY VIEW: Year vs. Year (Multi-Year Totals + Dual-Year Monthly Overlay) */}
      {zoom === 'compare' && (
        <section className="space-y-8 pb-10 border-b border-[#E7D3D0]/80">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <p className="font-serif text-2xl sm:text-3xl font-light text-[#3B262D] tabular-nums">
              {yearTotals.map((y) => `${y.count} in ${y.year}`).join(' · ')}
            </p>

            {activeCompareYear && (
              <div className="flex items-center gap-2 text-xs text-[#785D66]">
                <span>vs.</span>
                <div className="relative inline-flex items-center">
                  <select
                    aria-label="Select comparison year"
                    value={activeCompareYear}
                    onChange={(e) => setCompareYear(Number(e.target.value))}
                    className="appearance-none min-h-[40px] rounded-full bg-[#FFFDFB]/90 border border-[#E7D3D0]/80 pl-4 pr-9 py-1.5 text-xs font-medium text-[#3B262D] tabular-nums focus:outline-none focus:border-[#B5546C]"
                  >
                    {availableYears
                      .filter((y) => y !== activeYear)
                      .map((y) => (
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
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-10 items-start">
            <div className="md:col-span-4 space-y-4">
              {yearTotals.map((yt) => {
                const widthPct = Math.max(8, Math.round((yt.count / maxYearTotal) * 100));
                const isPrimary = yt.year === activeYear;
                return (
                  <div key={yt.year}>
                    <div className="flex items-baseline justify-between text-sm tabular-nums">
                      <span className={isPrimary ? 'font-medium text-[#3B262D]' : 'text-[#785D66]'}>
                        {yt.year}
                      </span>
                      <span className={isPrimary ? 'font-medium text-[#8C3B50]' : 'text-[#785D66]'}>
                        {yt.count}
                      </span>
                    </div>
                    <div className="mt-1.5 h-2 w-full rounded-full bg-[#E7D3D0]/55 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-200"
                        style={{
                          width: `${widthPct}%`,
                          backgroundColor: isPrimary ? '#B5546C' : '#CBB1B9',
                        }}
                      />
                    </div>
                  </div>
                );
              })}

              {activeCompareYear && (
                <p className="pt-3 border-t border-[#E7D3D0]/70 text-xs text-[#785D66] tabular-nums">
                  {primaryTotal === compareTotal
                    ? `Same total (${primaryTotal})`
                    : primaryTotal > compareTotal
                    ? `+${primaryTotal - compareTotal} in ${activeYear} vs. ${activeCompareYear}`
                    : `${primaryTotal - compareTotal} in ${activeYear} vs. ${activeCompareYear}`}
                </p>
              )}
            </div>

            <div className="md:col-span-8">
              <div className="flex items-center justify-end gap-4 mb-3 text-xs text-[#785D66] tabular-nums">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-xs bg-[#B5546C]" aria-hidden="true" />
                  {activeYear}
                </span>
                {activeCompareYear && (
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-xs bg-[#D7BCC4]" aria-hidden="true" />
                    {activeCompareYear}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-12 gap-1 sm:gap-2 items-end h-44 pt-4">
                {MONTH_SHORT.map((monthName, idx) => {
                  const pCount = primaryMonthly[idx]?.count ?? 0;
                  const cCount = compareMonthly?.[idx]?.count ?? 0;
                  const pHeight = pCount > 0 ? Math.max(8, Math.round((pCount / maxDualMonth) * 100)) : 3;
                  const cHeight = cCount > 0 ? Math.max(8, Math.round((cCount / maxDualMonth) * 100)) : 3;

                  return (
                    <div key={monthName} className="flex flex-col items-center justify-end h-full">
                      <div className="w-full flex items-end justify-center gap-0.5 sm:gap-1 h-32">
                        {compareMonthly && (
                          <div
                            title={`${MONTH_FULL[idx]} ${activeCompareYear}: ${cCount}`}
                            className="w-2 sm:w-3 rounded-t-md bg-[#D7BCC4]"
                            style={{ height: `${cHeight}%`, opacity: cCount > 0 ? 1 : 0.35 }}
                          />
                        )}
                        <div
                          title={`${MONTH_FULL[idx]} ${activeYear}: ${pCount}`}
                          className="w-2.5 sm:w-3.5 rounded-t-md bg-[#B5546C]"
                          style={{ height: `${pHeight}%`, opacity: pCount > 0 ? 1 : 0.25 }}
                        />
                      </div>
                      <span className="mt-2 text-[10px] sm:text-xs text-[#785D66]">{monthName}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Breakdowns Scope Row */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="font-serif text-2xl font-normal text-[#3B262D]">Patterns</h2>
        <div className="flex items-center gap-1 p-1 rounded-full bg-[#F5E7E4]/75">
          <button
            type="button"
            onClick={() => setPatternScope('all')}
            className={`min-h-[38px] px-3.5 py-1 rounded-full text-xs font-medium transition-colors whitespace-nowrap ${
              patternScope === 'all'
                ? 'bg-[#B5546C] text-[#FFFDFB]'
                : 'text-[#6E535C] hover:text-[#3B262D]'
            }`}
          >
            All time
          </button>
          {availableYears.slice(0, 4).map((y) => (
            <button
              key={y}
              type="button"
              onClick={() => setPatternScope(y)}
              className={`min-h-[38px] px-3.5 py-1 rounded-full text-xs font-medium tabular-nums transition-colors whitespace-nowrap ${
                patternScope === y
                  ? 'bg-[#B5546C] text-[#FFFDFB]'
                  : 'text-[#6E535C] hover:text-[#3B262D]'
              }`}
            >
              {y}
            </button>
          ))}
        </div>
      </div>

      {/* Borderless Patterns Grid (Hairline Separated) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-10">
        <BreakdownBlock title="Kinds">
          {cryTypes.items.length === 0 ? (
            <p className="text-sm text-[#9C7380]/75">None tagged yet.</p>
          ) : (
            cryTypes.items.map((item) => (
              <ProportionRow
                key={item.key}
                label={item.label}
                count={item.count}
                pct={item.pct}
                barColor={item.color ?? '#B5546C'}
              />
            ))
          )}
        </BreakdownBlock>

        <BreakdownBlock title="Context">
          {contexts.map((item) => (
            <ProportionRow
              key={item.key}
              label={item.label}
              count={item.count}
              pct={item.pct}
              barColor="#9C7380"
            />
          ))}
        </BreakdownBlock>

        <BreakdownBlock title="Triggers">
          {triggers.length === 0 ? (
            <p className="text-sm text-[#9C7380]/75">None tagged yet.</p>
          ) : (
            triggers.map((item) => (
              <ProportionRow
                key={item.key}
                label={item.label}
                count={item.count}
                pct={item.pct}
                barColor="#B5546C"
              />
            ))
          )}
        </BreakdownBlock>

        <BreakdownBlock title="Spots">
          {locations.length === 0 ? (
            <p className="text-sm text-[#9C7380]/75">None tagged yet.</p>
          ) : (
            locations.map((item) => (
              <ProportionRow
                key={item.key}
                label={item.label}
                count={item.count}
                pct={item.pct}
                barColor="#C87487"
              />
            ))
          )}
        </BreakdownBlock>

        <BreakdownBlock title="Time of day">
          {timeOfDay.map((item) => (
            <ProportionRow
              key={item.key}
              label={item.label}
              count={item.count}
              pct={item.pct}
              barColor="#9C7380"
            />
          ))}
        </BreakdownBlock>

        <BreakdownBlock title="Intensity">
          {intensities.map((item) => (
            <ProportionRow
              key={item.key}
              label={item.label}
              count={item.count}
              pct={item.pct}
              barColor="#D991A2"
            />
          ))}
        </BreakdownBlock>
      </div>

      {/* Soundtrack & Watchlist */}
      <section className="pt-8 border-t border-[#E7D3D0]/80">
        <div className="flex items-baseline justify-between mb-4">
          <h3 className="font-serif text-xl font-normal text-[#3B262D]">Soundtrack &amp; watchlist</h3>
          <span className="text-xs text-[#9C7380] tabular-nums">{mediaShelf.length}</span>
        </div>

        {mediaShelf.length === 0 ? (
          <p className="text-sm text-[#9C7380]/75">None tagged yet.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-8">
            {mediaShelf.map((item, idx) => (
              <div key={`${item.kind}-${item.title}`} className="py-3.5 border-b border-[#E7D3D0]/70">
                <p className="text-[11px] text-[#9C7380]">
                  {String(idx + 1).padStart(2, '0')}. {MEDIA_KIND_META[item.kind].label}
                </p>
                <p className="mt-1 font-serif text-base font-normal text-[#3B262D] leading-snug">
                  {item.title}
                </p>
                <p className="mt-0.5 text-xs text-[#785D66] tabular-nums">{item.count}×</p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function CompactCount({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex items-baseline gap-2.5">
      <span className="font-serif text-2xl sm:text-3xl font-light text-[#3B262D] tabular-nums leading-none">
        {value}
      </span>
      <span className="text-xs text-[#785D66]">{label}</span>
    </div>
  );
}

function BreakdownBlock({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="pt-5 border-t border-[#E7D3D0]">
      <h3 className="font-serif text-lg font-normal text-[#3B262D] mb-4">{title}</h3>
      <div className="space-y-3.5">{children}</div>
    </div>
  );
}

function ProportionRow({
  label,
  count,
  pct,
  barColor,
}: {
  label: string;
  count: number;
  pct: number;
  barColor: string;
}) {
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <span className="text-[#3B262D] truncate">{label}</span>
        <span className="text-xs text-[#785D66] tabular-nums shrink-0">
          {count} <span className="text-[#9C7380]">({pct}%)</span>
        </span>
      </div>
      <div className="mt-1.5 h-1.5 w-full rounded-full bg-[#E7D3D0]/55 overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-200"
          style={{ width: `${Math.max(count > 0 ? 4 : 0, pct)}%`, backgroundColor: barColor }}
        />
      </div>
    </div>
  );
}
