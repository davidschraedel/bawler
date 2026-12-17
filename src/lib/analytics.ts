import {
  CONTEXT_TAG_LIST,
  CONTEXT_TAG_META,
  CRY_TYPE_LIST,
  CRY_TYPE_META,
  INTENSITY_META,
  type ContextTag,
  type CryEntry,
  type CryType,
  type IntensityLevel,
  type MediaKind,
} from '../types/bawler.ts';

export const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const MONTH_FULL = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export interface PeriodBarPoint {
  key: string;
  label: string;
  fullLabel: string;
  count: number;
  avgIntensity: number | null;
  topCryType: CryType | null;
  topTrigger: string | null;
}

export interface RankedItem {
  key: string;
  label: string;
  count: number;
  pct: number;
  color?: string;
}

export interface MediaRankItem {
  title: string;
  kind: MediaKind;
  count: number;
}

export interface DayBucket {
  dateKey: string; // YYYY-MM-DD
  entries: CryEntry[];
  count: number;
  maxIntensity: number;
}

export function toLocalDateKey(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function getStartOfWeek(date: Date): Date {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const day = d.getDay(); // 0=Sun
  d.setDate(d.getDate() - day);
  d.setHours(0, 0, 0, 0);
  return d;
}

export function getAvailableYears(entries: CryEntry[]): number[] {
  const set = new Set<number>();
  set.add(new Date().getFullYear());
  for (const e of entries) {
    set.add(new Date(e.occurredAtMs).getFullYear());
  }
  return Array.from(set).sort((a, b) => b - a);
}

export function getYearTotals(entries: CryEntry[]): { year: number; count: number }[] {
  const map = new Map<number, number>();
  for (const e of entries) {
    const y = new Date(e.occurredAtMs).getFullYear();
    map.set(y, (map.get(y) ?? 0) + 1);
  }
  return Array.from(map.entries())
    .map(([year, count]) => ({ year, count }))
    .sort((a, b) => a.year - b.year);
}

export function getEntriesForYear(entries: CryEntry[], year: number): CryEntry[] {
  return entries.filter((e) => new Date(e.occurredAtMs).getFullYear() === year);
}

export function getEntriesInLastDays(entries: CryEntry[], days: number, now = new Date()): CryEntry[] {
  const cutoff = now.getTime() - days * 86400000;
  return entries.filter((e) => e.occurredAtMs >= cutoff);
}

function summarizeBucket(list: CryEntry[]): {
  avgIntensity: number | null;
  topCryType: CryType | null;
  topTrigger: string | null;
} {
  if (list.length === 0) {
    return { avgIntensity: null, topCryType: null, topTrigger: null };
  }
  let intensitySum = 0;
  let intensityCount = 0;
  const typeCounts = new Map<CryType, number>();
  const trigCounts = new Map<string, number>();

  for (const item of list) {
    if (item.intensity) {
      intensitySum += item.intensity;
      intensityCount += 1;
    }
    for (const ct of item.cryTypes) {
      typeCounts.set(ct, (typeCounts.get(ct) ?? 0) + 1);
    }
    for (const trig of item.triggers) {
      const cleaned = trig.trim();
      if (cleaned) {
        trigCounts.set(cleaned, (trigCounts.get(cleaned) ?? 0) + 1);
      }
    }
  }

  let topCryType: CryType | null = null;
  let maxType = 0;
  for (const [k, v] of typeCounts) {
    if (v > maxType) {
      maxType = v;
      topCryType = k;
    }
  }

  let topTrigger: string | null = null;
  let maxTrig = 0;
  for (const [k, v] of trigCounts) {
    if (v > maxTrig) {
      maxTrig = v;
      topTrigger = k;
    }
  }

  return {
    avgIntensity: intensityCount > 0 ? Math.round((intensitySum / intensityCount) * 10) / 10 : null,
    topCryType,
    topTrigger,
  };
}

export function getWeeklySeries(entries: CryEntry[], weekCount = 12, now = new Date()): PeriodBarPoint[] {
  const currentWeekStart = getStartOfWeek(now);
  const points: PeriodBarPoint[] = [];

  for (let i = weekCount - 1; i >= 0; i--) {
    const start = new Date(currentWeekStart.getTime());
    start.setDate(start.getDate() - i * 7);
    const end = new Date(start.getTime() + 7 * 86400000);
    const bucket = entries.filter((e) => e.occurredAtMs >= start.getTime() && e.occurredAtMs < end.getTime());
    const stats = summarizeBucket(bucket);
    const endDisplay = new Date(end.getTime() - 86400000);
    const label = `${MONTH_SHORT[start.getMonth()]} ${start.getDate()}`;
    const fullLabel = `${MONTH_SHORT[start.getMonth()]} ${start.getDate()} – ${MONTH_SHORT[endDisplay.getMonth()]} ${endDisplay.getDate()}`;

    points.push({
      key: toLocalDateKey(start),
      label,
      fullLabel,
      count: bucket.length,
      ...stats,
    });
  }

  return points;
}

export function getMonthlySeries(entries: CryEntry[], year: number): PeriodBarPoint[] {
  const yearEntries = getEntriesForYear(entries, year);
  return MONTH_SHORT.map((shortName, mIdx) => {
    const bucket = yearEntries.filter((e) => new Date(e.occurredAtMs).getMonth() === mIdx);
    const stats = summarizeBucket(bucket);
    return {
      key: `${year}-${String(mIdx + 1).padStart(2, '0')}`,
      label: shortName,
      fullLabel: `${MONTH_FULL[mIdx]} ${year}`,
      count: bucket.length,
      ...stats,
    };
  });
}

export function getPeriodComparisons(entries: CryEntry[], now = new Date()) {
  const thisWeekStart = getStartOfWeek(now).getTime();
  const lastWeekStart = thisWeekStart - 7 * 86400000;

  const thisWeek = entries.filter((e) => e.occurredAtMs >= thisWeekStart).length;
  const lastWeek = entries.filter((e) => e.occurredAtMs >= lastWeekStart && e.occurredAtMs < thisWeekStart).length;

  const thisYear = now.getFullYear();
  const thisMonthIdx = now.getMonth();
  const prevMonthDate = new Date(thisYear, thisMonthIdx - 1, 1);
  const prevMonthYear = prevMonthDate.getFullYear();
  const prevMonthIdx = prevMonthDate.getMonth();

  const thisMonth = entries.filter((e) => {
    const d = new Date(e.occurredAtMs);
    return d.getFullYear() === thisYear && d.getMonth() === thisMonthIdx;
  }).length;

  const lastMonth = entries.filter((e) => {
    const d = new Date(e.occurredAtMs);
    return d.getFullYear() === prevMonthYear && d.getMonth() === prevMonthIdx;
  }).length;

  const thisYearTotal = entries.filter((e) => new Date(e.occurredAtMs).getFullYear() === thisYear).length;

  return {
    thisWeek,
    lastWeek,
    weekDelta: thisWeek - lastWeek,
    thisMonth,
    lastMonth,
    monthDelta: thisMonth - lastMonth,
    thisYearTotal,
    thisYear,
    thisMonthName: MONTH_FULL[thisMonthIdx],
    lastMonthName: MONTH_FULL[prevMonthIdx],
  };
}

export function getCryTypeBreakdown(entries: CryEntry[]): {
  items: RankedItem[];
  typedCount: number;
  positiveOrReleasePct: number;
} {
  const counts = new Map<CryType, number>();
  let typedCount = 0;
  let positiveOrRelease = 0;

  for (const e of entries) {
    if (e.cryTypes.length === 0) continue;
    typedCount += 1;
    let hasPositive = false;
    for (const ct of e.cryTypes) {
      counts.set(ct, (counts.get(ct) ?? 0) + 1);
      if (CRY_TYPE_META[ct]?.positiveOrRelease) {
        hasPositive = true;
      }
    }
    if (hasPositive) {
      positiveOrRelease += 1;
    }
  }

  const items: RankedItem[] = CRY_TYPE_LIST.map((t) => {
    const count = counts.get(t) ?? 0;
    return {
      key: t,
      label: CRY_TYPE_META[t].label,
      count,
      pct: typedCount > 0 ? Math.round((count / typedCount) * 100) : 0,
      color: CRY_TYPE_META[t].color,
    };
  })
    .filter((i) => i.count > 0)
    .sort((a, b) => b.count - a.count);

  return {
    items,
    typedCount,
    positiveOrReleasePct: typedCount > 0 ? Math.round((positiveOrRelease / typedCount) * 100) : 0,
  };
}

export function getRankedField(entries: CryEntry[], field: 'trigger' | 'location', max = 6): RankedItem[] {
  const map = new Map<string, number>();
  let totalWithField = 0;

  if (field === 'trigger') {
    for (const e of entries) {
      const uniqueTriggers = Array.from(
        new Set(e.triggers.map((t) => t.trim()).filter(Boolean))
      );
      if (uniqueTriggers.length === 0) continue;
      totalWithField += 1;
      for (const val of uniqueTriggers) {
        map.set(val, (map.get(val) ?? 0) + 1);
      }
    }
  } else {
    for (const e of entries) {
      const val = e.location?.trim();
      if (!val) continue;
      totalWithField += 1;
      map.set(val, (map.get(val) ?? 0) + 1);
    }
  }

  return Array.from(map.entries())
    .map(([label, count]) => ({
      key: label,
      label,
      count,
      pct: totalWithField > 0 ? Math.round((count / totalWithField) * 100) : 0,
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, max);
}

export function getIntensityBreakdown(entries: CryEntry[]): RankedItem[] {
  const counts: Record<IntensityLevel, number> = { 1: 0, 2: 0, 3: 0, 4: 0 };
  let total = 0;
  for (const e of entries) {
    if (e.intensity) {
      counts[e.intensity] += 1;
      total += 1;
    }
  }
  return ([1, 2, 3, 4] as IntensityLevel[]).map((lvl) => ({
    key: String(lvl),
    label: INTENSITY_META[lvl].label,
    count: counts[lvl],
    pct: total > 0 ? Math.round((counts[lvl] / total) * 100) : 0,
  }));
}

export function getContextOverlaps(entries: CryEntry[]): RankedItem[] {
  const total = entries.length;
  const counts: Record<ContextTag, number> = {
    cycle: 0,
    low_sleep: 0,
    missed_meds: 0,
    drained: 0,
  };

  for (const e of entries) {
    for (const tag of e.contextTags) {
      if (tag in counts) counts[tag] += 1;
    }
  }

  return CONTEXT_TAG_LIST.map((tag) => ({
    key: tag,
    label: CONTEXT_TAG_META[tag].label,
    count: counts[tag],
    pct: total > 0 ? Math.round((counts[tag] / total) * 100) : 0,
  })).sort((a, b) => b.count - a.count);
}

export function getTimeOfDayBreakdown(entries: CryEntry[]): RankedItem[] {
  const buckets = [
    { key: 'morning', label: 'Morning (5am–11am)', count: 0 },
    { key: 'afternoon', label: 'Afternoon (12pm–4pm)', count: 0 },
    { key: 'evening', label: 'Evening (5pm–9pm)', count: 0 },
    { key: 'late_night', label: 'Late night (10pm–4am)', count: 0 },
  ];

  for (const e of entries) {
    const h = new Date(e.occurredAtMs).getHours();
    if (h >= 5 && h <= 11) buckets[0].count += 1;
    else if (h >= 12 && h <= 16) buckets[1].count += 1;
    else if (h >= 17 && h <= 21) buckets[2].count += 1;
    else buckets[3].count += 1;
  }

  const total = entries.length;
  return buckets.map((b) => ({
    ...b,
    pct: total > 0 ? Math.round((b.count / total) * 100) : 0,
  }));
}

export function getMediaShelf(entries: CryEntry[], max = 8): MediaRankItem[] {
  const map = new Map<string, MediaRankItem>();
  for (const e of entries) {
    if (!e.mediaTitle?.trim()) continue;
    const normalized = e.mediaTitle.trim().toLowerCase();
    const existing = map.get(normalized);
    if (existing) {
      existing.count += 1;
    } else {
      map.set(normalized, {
        title: e.mediaTitle.trim(),
        kind: e.mediaKind ?? 'song',
        count: 1,
      });
    }
  }
  return Array.from(map.values())
    .sort((a, b) => b.count - a.count)
    .slice(0, max);
}

export function getYearDayMap(entries: CryEntry[], year: number): Map<string, DayBucket> {
  const map = new Map<string, DayBucket>();
  const yearEntries = getEntriesForYear(entries, year);

  for (const e of yearEntries) {
    const key = toLocalDateKey(new Date(e.occurredAtMs));
    const existing = map.get(key);
    if (existing) {
      existing.entries.push(e);
      existing.count += 1;
      existing.maxIntensity = Math.max(existing.maxIntensity, e.intensity ?? 2);
    } else {
      map.set(key, {
        dateKey: key,
        entries: [e],
        count: 1,
        maxIntensity: e.intensity ?? 2,
      });
    }
  }

  return map;
}

export function getYearKeepsakeSummary(entries: CryEntry[], year: number) {
  const yearEntries = getEntriesForYear(entries, year);
  const monthly = getMonthlySeries(entries, year);
  const total = yearEntries.length;

  let heaviestMonth: { name: string; count: number } | null = null;
  let quietestMonth: { name: string; count: number } | null = null;

  for (const m of monthly) {
    if (!heaviestMonth || m.count > heaviestMonth.count) {
      heaviestMonth = { name: m.fullLabel.split(' ')[0], count: m.count };
    }
    if (total > 0 && (!quietestMonth || m.count < quietestMonth.count)) {
      quietestMonth = { name: m.fullLabel.split(' ')[0], count: m.count };
    }
  }

  const triggers = getRankedField(yearEntries, 'trigger', 1);
  const spots = getRankedField(yearEntries, 'location', 1);
  const media = getMediaShelf(yearEntries, 1);
  const types = getCryTypeBreakdown(yearEntries);

  const monthsElapsed =
    year === new Date().getFullYear() ? Math.max(1, new Date().getMonth() + 1) : 12;
  const avgPerMonth = total > 0 ? Math.round((total / monthsElapsed) * 10) / 10 : 0;

  const uniqueDays = new Set(yearEntries.map((e) => toLocalDateKey(new Date(e.occurredAtMs)))).size;

  const notableEntry =
    yearEntries.find((e) => e.note && e.note.trim().length >= 18) ??
    yearEntries.find((e) => e.note && e.note.trim().length > 0) ??
    null;

  return {
    year,
    total,
    uniqueDays,
    avgPerMonth,
    heaviestMonth: total > 0 ? heaviestMonth : null,
    quietestMonth: total > 0 ? quietestMonth : null,
    topTrigger: triggers[0] ?? null,
    topSpot: spots[0] ?? null,
    topMedia: media[0] ?? null,
    positiveOrReleasePct: types.positiveOrReleasePct,
    notableEntry,
  };
}
