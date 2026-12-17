export type CryType =
  | 'happy'
  | 'relief'
  | 'overwhelmed'
  | 'frustrated'
  | 'grief'
  | 'tender'
  | 'just_needed';

export type IntensityLevel = 1 | 2 | 3 | 4;

export type MediaKind = 'song' | 'movie' | 'show' | 'book';

export type ContextTag = 'cycle' | 'low_sleep' | 'missed_meds' | 'drained';

export type FuzzyTimeId = 'now' | 'earlier_today' | 'this_morning' | 'last_night' | 'yesterday' | 'custom';

export type VaultKind = 'quote' | 'reminder' | 'song' | 'text_from_friend';

export type NavTab = 'log' | 'trends' | 'diary' | 'vault' | 'profile';

export type TrendZoom = 'weeks' | 'months' | 'year' | 'compare';

export type DefaultFuzzyTime = 'now' | 'earlier_today' | 'this_morning' | 'last_night';

export interface UserPreferences {
  defaultFuzzyTime: DefaultFuzzyTime;
  defaultTrendZoom: TrendZoom;
  showPostCryGlow: boolean;
}

export const DEFAULT_USER_PREFERENCES: UserPreferences = {
  defaultFuzzyTime: 'now',
  defaultTrendZoom: 'weeks',
  showPostCryGlow: true,
};

export interface CryEntry {
  id: string;
  occurredAt: string;
  occurredAtMs: number;
  fuzzyTimeLabel: string | null;
  cryTypes: CryType[];
  intensity: IntensityLevel | null;
  triggers: string[];
  location: string | null;
  mediaKind: MediaKind | null;
  mediaTitle: string | null;
  contextTags: ContextTag[];
  note: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CryDraft {
  occurredAt: string;
  fuzzyTimeLabel: string | null;
  cryTypes: CryType[];
  intensity: IntensityLevel | null;
  triggers: string[];
  location: string | null;
  mediaKind: MediaKind | null;
  mediaTitle: string | null;
  contextTags: ContextTag[];
  note: string | null;
}

export interface ComfortItem {
  id: string;
  kind: VaultKind;
  title: string;
  body: string;
  link: string | null;
  createdAt: string;
}

export interface UserProfile {
  id: string;
  email: string;
  displayName: string;
  createdAt?: string;
  preferences?: UserPreferences;
}

export const CRY_TYPE_META: Record<
  CryType,
  { label: string; shortLabel: string; color: string; tint: string; positiveOrRelease: boolean }
> = {
  happy: {
    label: 'Happy tears',
    shortLabel: 'Happy',
    color: '#D98E79',
    tint: '#FBF0EC',
    positiveOrRelease: true,
  },
  relief: {
    label: 'Cathartic relief',
    shortLabel: 'Relief',
    color: '#CC7A8E',
    tint: '#F9ECEF',
    positiveOrRelease: true,
  },
  tender: {
    label: 'Tender / moved',
    shortLabel: 'Tender',
    color: '#DF9AA8',
    tint: '#FBF0F2',
    positiveOrRelease: true,
  },
  just_needed: {
    label: 'Just needed a cry',
    shortLabel: 'Needed it',
    color: '#B88996',
    tint: '#F6EEF0',
    positiveOrRelease: true,
  },
  overwhelmed: {
    label: 'Overwhelmed',
    shortLabel: 'Overwhelmed',
    color: '#B5546C',
    tint: '#F7E7EB',
    positiveOrRelease: false,
  },
  frustrated: {
    label: 'Frustrated / angry',
    shortLabel: 'Frustrated',
    color: '#A5485C',
    tint: '#F5E5E8',
    positiveOrRelease: false,
  },
  grief: {
    label: 'Heartache / grief',
    shortLabel: 'Heartache',
    color: '#7D4154',
    tint: '#F1E5E8',
    positiveOrRelease: false,
  },
};

export const CRY_TYPE_LIST: CryType[] = [
  'happy',
  'relief',
  'tender',
  'just_needed',
  'overwhelmed',
  'frustrated',
  'grief',
];

export const INTENSITY_META: Record<IntensityLevel, { label: string; shortLabel: string }> = {
  1: { label: 'Misty eyes', shortLabel: 'Misty' },
  2: { label: 'Soft cry', shortLabel: 'Soft' },
  3: { label: 'Full cry', shortLabel: 'Full' },
  4: { label: 'Absolute bawl', shortLabel: 'Bawl' },
};

export const TRIGGER_PRESETS: string[] = [
  'Song or movie',
  'Work / stress',
  'Heartache',
  'Overwhelmed',
  'Good news',
  'Lonely',
  'Family / friends',
  'Hormones',
  'No reason',
];

export const LOCATION_PRESETS: string[] = [
  'In bed',
  'In the car',
  'In the shower',
  'At work',
  'On a walk',
  'With someone',
  'On the couch',
  'Out in public',
];

export const MEDIA_KIND_META: Record<MediaKind, { label: string; placeholder: string }> = {
  song: { label: 'Song', placeholder: 'e.g. All Too Well (10 Minute Version)' },
  movie: { label: 'Movie', placeholder: 'e.g. Past Lives' },
  show: { label: 'Show', placeholder: 'e.g. Fleabag, Season 2 finale' },
  book: { label: 'Book', placeholder: 'e.g. Normal People' },
};

export const CONTEXT_TAG_META: Record<ContextTag, { label: string; shortLabel: string }> = {
  cycle: { label: 'Near period / cycle', shortLabel: 'Cycle' },
  low_sleep: { label: 'Low sleep', shortLabel: 'Low sleep' },
  missed_meds: { label: 'Missed meds', shortLabel: 'Missed meds' },
  drained: { label: 'Drained / hungry', shortLabel: 'Drained' },
};

export const CONTEXT_TAG_LIST: ContextTag[] = ['cycle', 'low_sleep', 'missed_meds', 'drained'];

export const FUZZY_TIME_PRESETS: { id: FuzzyTimeId; label: string }[] = [
  { id: 'now', label: 'Right now' },
  { id: 'earlier_today', label: 'Earlier today' },
  { id: 'this_morning', label: 'This morning' },
  { id: 'last_night', label: 'Last night' },
  { id: 'yesterday', label: 'Yesterday' },
  { id: 'custom', label: 'Pick date & time' },
];

export const VAULT_KIND_META: Record<VaultKind, { label: string }> = {
  text_from_friend: { label: 'Text from a friend' },
  quote: { label: 'Quote or lyric' },
  reminder: { label: 'Personal reminder' },
  song: { label: 'Comfort song' },
};

export function resolveFuzzyTimestamp(preset: FuzzyTimeId, baseNow = new Date()): { date: Date; label: string | null } {
  const d = new Date(baseNow.getTime());
  switch (preset) {
    case 'now':
      return { date: d, label: null };
    case 'earlier_today': {
      const earlier = new Date(d.getTime() - 2 * 60 * 60 * 1000);
      return { date: earlier, label: 'Earlier today' };
    }
    case 'this_morning': {
      d.setHours(9, 0, 0, 0);
      if (d.getTime() > baseNow.getTime()) {
        d.setHours(Math.max(0, baseNow.getHours() - 1), 0, 0, 0);
      }
      return { date: d, label: 'This morning' };
    }
    case 'last_night': {
      d.setDate(d.getDate() - 1);
      d.setHours(22, 30, 0, 0);
      return { date: d, label: 'Last night' };
    }
    case 'yesterday': {
      d.setDate(d.getDate() - 1);
      d.setHours(15, 0, 0, 0);
      return { date: d, label: 'Yesterday' };
    }
    default:
      return { date: d, label: null };
  }
}

export function formatLocalDateTimeInput(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}
