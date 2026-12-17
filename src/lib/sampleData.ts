import type { ComfortItem, ContextTag, CryEntry, CryType, IntensityLevel, MediaKind } from '../types/bawler.ts';

interface SampleTemplate {
  cryTypes: CryType[];
  intensity: IntensityLevel;
  triggers: string[];
  location: string;
  mediaKind?: MediaKind;
  mediaTitle?: string;
  contextTags: ContextTag[];
  note: string;
}

/**
 * Everyday life & replayable song cries that realistically recur over multiple years.
 * Movies, shows, and books live in ONE_OFF_MEDIA_MEMORIES below so a film never shows up 12x.
 */
const RECURRING_TEMPLATES: SampleTemplate[] = [
  {
    cryTypes: ['tender', 'relief'],
    intensity: 2,
    triggers: ['Song or movie'],
    location: 'In the car',
    mediaKind: 'song',
    mediaTitle: 'All Too Well (10 Minute Version)',
    contextTags: [],
    note: 'Hit the bridge at a red light and just let it happen.',
  },
  {
    cryTypes: ['overwhelmed', 'relief'],
    intensity: 3,
    triggers: ['Work / stress', 'Overwhelmed'],
    location: 'In the shower',
    contextTags: ['low_sleep', 'drained'],
    note: 'Too many deadlines stacked in one week, needed the hot water reset.',
  },
  {
    cryTypes: ['happy', 'tender'],
    intensity: 2,
    triggers: ['Good news', 'Family / friends'],
    location: 'With someone',
    contextTags: [],
    note: 'Best friend called to tell me she got the apartment she wanted.',
  },
  {
    cryTypes: ['relief'],
    intensity: 3,
    triggers: ['Overwhelmed'],
    location: 'In bed',
    contextTags: ['cycle', 'low_sleep'],
    note: 'Held it together all day and finally let everything out at midnight.',
  },
  {
    cryTypes: ['frustrated', 'overwhelmed'],
    intensity: 2,
    triggers: ['Work / stress'],
    location: 'At work',
    contextTags: ['drained'],
    note: 'Silent angry tears in the third-floor stairwell after a circular meeting.',
  },
  {
    cryTypes: ['just_needed', 'tender'],
    intensity: 2,
    triggers: ['Hormones'],
    location: 'In bed',
    contextTags: ['cycle'],
    note: 'Saw a golden retriever carrying a tiny grocery bag and lost it.',
  },
  {
    cryTypes: ['grief'],
    intensity: 4,
    triggers: ['Heartache', 'Song or movie'],
    location: 'In bed',
    mediaKind: 'song',
    mediaTitle: 'Champagne Problems',
    contextTags: ['low_sleep'],
    note: 'Old memories surfaced out of nowhere tonight.',
  },
  {
    cryTypes: ['overwhelmed'],
    intensity: 3,
    triggers: ['Lonely'],
    location: 'On a walk',
    contextTags: ['low_sleep', 'missed_meds'],
    note: 'Long Sunday evening walk in sunglasses. Felt lighter by the time I got home.',
  },
  {
    cryTypes: ['happy', 'tender'],
    intensity: 1,
    triggers: ['Family / friends', 'Good news'],
    location: 'Out in public',
    contextTags: [],
    note: 'Little sister sent a voice memo reading her acceptance email.',
  },
  {
    cryTypes: ['relief'],
    intensity: 2,
    triggers: ['Work / stress'],
    location: 'In the car',
    contextTags: ['drained'],
    note: 'Finally submitted the big project and cried in the parking garage.',
  },
  {
    cryTypes: ['tender'],
    intensity: 2,
    triggers: ['Song or movie'],
    location: 'In the car',
    mediaKind: 'song',
    mediaTitle: 'Loml',
    contextTags: [],
    note: 'Played it twice in a row on the drive back from groceries.',
  },
  {
    cryTypes: ['just_needed'],
    intensity: 1,
    triggers: ['No reason'],
    location: 'In the shower',
    contextTags: ['cycle', 'low_sleep'],
    note: 'No dramatic story, just a full week catching up to me.',
  },
  {
    cryTypes: ['overwhelmed'],
    intensity: 4,
    triggers: ['Overwhelmed'],
    location: 'In bed',
    contextTags: ['cycle', 'drained', 'low_sleep'],
    note: 'Full sobbing session, then put on clean pajamas and watched comfort clips.',
  },
  {
    cryTypes: ['frustrated'],
    intensity: 2,
    triggers: ['Family / friends'],
    location: 'In the car',
    contextTags: [],
    note: 'Miscommunication that felt way heavier than it needed to be.',
  },
  {
    cryTypes: ['tender'],
    intensity: 2,
    triggers: ['Song or movie'],
    location: 'On a walk',
    mediaKind: 'song',
    mediaTitle: 'Scott Street',
    contextTags: [],
    note: 'Golden hour hit right as the outro started.',
  },
  {
    cryTypes: ['relief'],
    intensity: 2,
    triggers: ['No reason'],
    location: 'On the couch',
    contextTags: ['drained'],
    note: 'Made tea, sat in the quiet, and let my shoulders finally drop.',
  },
  {
    cryTypes: ['happy'],
    intensity: 1,
    triggers: ['Family / friends'],
    location: 'With someone',
    contextTags: [],
    note: 'Mom surprised me with homemade soup when I had a rough week.',
  },
  {
    cryTypes: ['overwhelmed'],
    intensity: 3,
    triggers: ['Work / stress'],
    location: 'In the car',
    contextTags: ['low_sleep'],
    note: 'Sat in the driveway for ten extra minutes before coming inside.',
  },
  {
    cryTypes: ['tender', 'relief'],
    intensity: 2,
    triggers: ['Song or movie'],
    location: 'In bed',
    mediaKind: 'song',
    mediaTitle: 'Liability',
    contextTags: ['cycle'],
    note: 'Quiet midnight listen with headphones on.',
  },
  {
    cryTypes: ['grief'],
    intensity: 3,
    triggers: ['Lonely', 'Heartache'],
    location: 'In bed',
    contextTags: ['low_sleep'],
    note: 'Missed how simple things felt two summers ago.',
  },
  {
    cryTypes: ['frustrated'],
    intensity: 3,
    triggers: ['Overwhelmed'],
    location: 'In the shower',
    contextTags: ['drained', 'cycle'],
    note: 'Spilled iced coffee on my bag right before leaving and that was the final straw.',
  },
  {
    cryTypes: ['happy', 'relief'],
    intensity: 2,
    triggers: ['Good news'],
    location: 'On the couch',
    contextTags: [],
    note: 'Got the text that everything came back clear. Huge exhale.',
  },
  {
    cryTypes: ['just_needed'],
    intensity: 2,
    triggers: ['Hormones'],
    location: 'On the couch',
    contextTags: ['cycle'],
    note: 'A tiny commercial about a grandparent learning to text got me immediately.',
  },
  {
    cryTypes: ['tender'],
    intensity: 1,
    triggers: ['Family / friends'],
    location: 'Out in public',
    contextTags: [],
    note: 'Ran into an old friend at the coffee shop and hugged for way too long.',
  },
];

/**
 * Specific one-off or rare rewatch movies, shows, and books assigned to individual years
 * so films/books appear realistically (1x, or at most 2x across 3 years for a favorite rewatch).
 */
const ONE_OFF_MEDIA_BY_YEAR: Record<number, SampleTemplate[]> = {
  2024: [
    {
      cryTypes: ['tender'],
      intensity: 3,
      triggers: ['Song or movie'],
      location: 'On the couch',
      mediaKind: 'movie',
      mediaTitle: 'Past Lives',
      contextTags: [],
      note: 'That final two-minute walk back to the apartment completely wrecked me.',
    },
    {
      cryTypes: ['tender', 'grief'],
      intensity: 3,
      triggers: ['Song or movie'],
      location: 'In bed',
      mediaKind: 'book',
      mediaTitle: 'Normal People',
      contextTags: ['cycle'],
      note: 'Finished the last chapter at 1:15 AM and stared at the ceiling.',
    },
    {
      cryTypes: ['tender'],
      intensity: 2,
      triggers: ['Song or movie'],
      location: 'On the couch',
      mediaKind: 'show',
      mediaTitle: 'Fleabag (Season 2 Finale)',
      contextTags: [],
      note: '"It\'ll pass." Gets me every time.',
    },
    {
      cryTypes: ['happy', 'tender'],
      intensity: 2,
      triggers: ['Song or movie'],
      location: 'On the couch',
      mediaKind: 'movie',
      mediaTitle: 'Little Women',
      contextTags: [],
      note: 'Jo March speech hits different every autumn.',
    },
  ],
  2025: [
    {
      cryTypes: ['grief', 'tender'],
      intensity: 4,
      triggers: ['Song or movie'],
      location: 'On the couch',
      mediaKind: 'movie',
      mediaTitle: 'Aftersun',
      contextTags: ['low_sleep'],
      note: 'The Under Pressure dance scene broke me for a full twenty minutes.',
    },
    {
      cryTypes: ['tender', 'grief'],
      intensity: 3,
      triggers: ['Song or movie'],
      location: 'In bed',
      mediaKind: 'book',
      mediaTitle: 'Crying in H Mart',
      contextTags: [],
      note: 'Had to put the book down mid-chapter and call my mom.',
    },
    {
      cryTypes: ['happy', 'relief'],
      intensity: 3,
      triggers: ['Song or movie'],
      location: 'On the couch',
      mediaKind: 'movie',
      mediaTitle: 'Everything Everywhere All at Once',
      contextTags: [],
      note: 'The laundromat and taxes line got me harder than I expected.',
    },
    {
      cryTypes: ['tender'],
      intensity: 2,
      triggers: ['Song or movie'],
      location: 'On the couch',
      mediaKind: 'show',
      mediaTitle: 'The Bear (Fishes)',
      contextTags: ['drained'],
      note: 'Way too realistic — needed a breather right after the credits.',
    },
  ],
  2026: [
    {
      cryTypes: ['tender'],
      intensity: 2,
      triggers: ['Song or movie'],
      location: 'On the couch',
      mediaKind: 'show',
      mediaTitle: 'Fleabag (Season 2 Finale)',
      contextTags: [],
      note: 'Annual comfort rewatch and somehow it still hits just as hard.',
    },
    {
      cryTypes: ['happy', 'tender'],
      intensity: 2,
      triggers: ['Song or movie'],
      location: 'On the couch',
      mediaKind: 'movie',
      mediaTitle: 'About Time',
      contextTags: [],
      note: 'The beach walk scene at the end had me reaching for tissues.',
    },
    {
      cryTypes: ['tender'],
      intensity: 2,
      triggers: ['Song or movie'],
      location: 'In bed',
      mediaKind: 'book',
      mediaTitle: 'Tomorrow, and Tomorrow, and Tomorrow',
      contextTags: [],
      note: 'Finished it on a rainy Sunday afternoon and had a quiet cry.',
    },
    {
      cryTypes: ['happy', 'tender'],
      intensity: 1,
      triggers: ['Song or movie'],
      location: 'On the couch',
      mediaKind: 'movie',
      mediaTitle: 'Little Women',
      contextTags: [],
      note: 'Cozy November rewatch with blankets and hot cocoa.',
    },
  ],
};

// Deterministic PRNG so sample 2024–2026 numbers stay consistent (50 in 2024, 62 in 2025, 70 in 2026)
function mulberry32(seed: number) {
  let a = seed;
  return function () {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildYearEntries(year: number, count: number, maxDayOfYear: number, seed: number): CryEntry[] {
  const rand = mulberry32(seed);
  // Subtle realistic seasonal weights (slightly higher in winter/autumn/spring transitions)
  const monthWeights = [1.25, 1.15, 1.0, 0.9, 0.85, 0.75, 0.8, 0.95, 1.05, 1.15, 1.25, 1.1];
  const entries: CryEntry[] = [];
  const oneOffs = ONE_OFF_MEDIA_BY_YEAR[year] ?? [];

  // Track how many times each song has appeared this year so even songs stay believable (max 2–3/year)
  const songCounts = new Map<string, number>();

  for (let i = 0; i < count; i++) {
    let chosenDay = 1;
    for (let attempt = 0; attempt < 5; attempt++) {
      const candidate = Math.floor(rand() * maxDayOfYear) + 1;
      const tmp = new Date(year, 0, candidate);
      const w = monthWeights[tmp.getMonth()] ?? 1;
      if (rand() < w / 1.3 || attempt === 4) {
        chosenDay = candidate;
        break;
      }
    }

    // Occasional same-day multiple cries for realism
    if (i > 4 && rand() < 0.14) {
      const prevDate = new Date(entries[i - 1].occurredAtMs);
      chosenDay = Math.floor((prevDate.getTime() - new Date(year, 0, 1).getTime()) / 86400000) + 1;
    }

    const hourRoll = rand();
    let hour: number;
    if (hourRoll < 0.14) hour = 7 + Math.floor(rand() * 5); // Morning
    else if (hourRoll < 0.34) hour = 12 + Math.floor(rand() * 5); // Afternoon
    else if (hourRoll < 0.68) hour = 17 + Math.floor(rand() * 5); // Evening
    else hour = rand() < 0.75 ? 22 + Math.floor(rand() * 2) : Math.floor(rand() * 2); // Late night

    const minute = Math.floor(rand() * 60);
    const date = new Date(year, 0, chosenDay, hour, minute, 0, 0);

    let tpl: SampleTemplate;
    if (i < oneOffs.length) {
      tpl = oneOffs[i];
    } else {
      tpl = RECURRING_TEMPLATES[Math.floor(rand() * RECURRING_TEMPLATES.length)];
      // Cap each song at 2 plays per year so song counts stay realistic (max ~5–6 over 3 years)
      if (tpl.mediaKind === 'song' && tpl.mediaTitle) {
        const used = songCounts.get(tpl.mediaTitle) ?? 0;
        if (used >= 2) {
          const nonMedia = RECURRING_TEMPLATES.filter((t) => !t.mediaKind);
          tpl = nonMedia[Math.floor(rand() * nonMedia.length)];
        } else {
          songCounts.set(tpl.mediaTitle, used + 1);
        }
      }
    }

    entries.push({
      id: `sample-${year}-${i + 1}`,
      occurredAt: date.toISOString(),
      occurredAtMs: date.getTime(),
      fuzzyTimeLabel: null,
      cryTypes: [...tpl.cryTypes],
      intensity: tpl.intensity,
      triggers: [...tpl.triggers],
      location: tpl.location,
      mediaKind: tpl.mediaKind ?? null,
      mediaTitle: tpl.mediaTitle ?? null,
      contextTags: [...tpl.contextTags],
      note: tpl.note,
      createdAt: date.toISOString(),
      updatedAt: date.toISOString(),
    });
  }

  return entries;
}

let cachedSampleCries: CryEntry[] | null = null;

export function getSampleCries(): CryEntry[] {
  if (cachedSampleCries) return cachedSampleCries;
  const now = new Date();
  const currentYear = now.getFullYear();
  const startOfCurrentYear = new Date(currentYear, 0, 1);
  const dayOfYear = Math.max(
    30,
    Math.min(365, Math.floor((now.getTime() - startOfCurrentYear.getTime()) / 86400000))
  );

  // Aligns with user's exact example: 50 in 2024, 62 in 2025, 70 in 2026
  const y2024 = buildYearEntries(2024, 50, 366, 202401);
  const y2025 = buildYearEntries(2025, 62, 365, 202502);
  const y2026 = buildYearEntries(2026, 70, currentYear === 2026 ? dayOfYear : 365, 202603);

  cachedSampleCries = [...y2024, ...y2025, ...y2026].sort((a, b) => b.occurredAtMs - a.occurredAtMs);
  return cachedSampleCries;
}

export const SAMPLE_COMFORT_VAULT: ComfortItem[] = [
  {
    id: 'sample-vault-1',
    kind: 'text_from_friend',
    title: 'Maya, October 14',
    body: '"You are allowed to have a messy Tuesday without it meaning your whole life is off track. Come over for soup whenever."',
    link: null,
    createdAt: '2026-10-14T20:15:00.000Z',
  },
  {
    id: 'sample-vault-2',
    kind: 'reminder',
    title: 'Note from past me',
    body: 'Every single time I thought I could not handle a week, I still made it to Friday morning with iced coffee in hand.',
    link: null,
    createdAt: '2026-08-03T11:00:00.000Z',
  },
  {
    id: 'sample-vault-3',
    kind: 'song',
    title: 'Daylight — Taylor Swift',
    body: 'Put headphones on, walk around the block, and listen to the outro.',
    link: null,
    createdAt: '2026-05-22T18:30:00.000Z',
  },
  {
    id: 'sample-vault-4',
    kind: 'quote',
    title: 'Nora Ephron',
    body: '"Everything is copy." Even the dramatic parking-lot cries make great stories six months later.',
    link: null,
    createdAt: '2026-02-11T22:10:00.000Z',
  },
];
