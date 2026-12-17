import type { ContextTag, CryType, FuzzyTimeId, IntensityLevel, MediaKind } from '../types/bawler.ts';

export interface LocalTagSuggestion {
  cryTypes: CryType[];
  intensity?: IntensityLevel;
  triggers: string[];
  location?: string;
  mediaKind?: MediaKind;
  mediaTitle?: string;
  contextTags: ContextTag[];
  fuzzyTime?: FuzzyTimeId;
  matchedSummary: string[];
}

function hasAny(text: string, patterns: (string | RegExp)[]): boolean {
  for (const p of patterns) {
    if (typeof p === 'string') {
      const re = new RegExp(`\\b${p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i');
      if (re.test(text)) return true;
    } else if (p.test(text)) {
      return true;
    }
  }
  return false;
}

/**
 * 100% on-device, zero-cost, private keyword and phrase matcher.
 * Supports multi-select cry kinds and multi-select triggers while keeping
 * location singular. Runs synchronously — vents never leave the user's device.
 */
export function analyzeVentLocally(rawText: string): LocalTagSuggestion {
  const text = rawText.trim();
  const suggestion: LocalTagSuggestion = {
    cryTypes: [],
    triggers: [],
    contextTags: [],
    matchedSummary: [],
  };

  if (!text) return suggestion;

  const pushCryType = (t: CryType, label: string) => {
    if (!suggestion.cryTypes.includes(t)) {
      suggestion.cryTypes.push(t);
      suggestion.matchedSummary.push(label);
    }
  };

  const pushTrigger = (trig: string) => {
    if (!suggestion.triggers.includes(trig)) {
      suggestion.triggers.push(trig);
      suggestion.matchedSummary.push(trig);
    }
  };

  // 1. Fuzzy timestamp cues
  if (
    hasAny(text, [
      'last night',
      'tonight earlier',
      'at midnight',
      'midnight',
      '1am',
      '1 am',
      '2am',
      '2 am',
      '3am',
      '3 am',
      'before bed last night',
      'late last night',
    ])
  ) {
    suggestion.fuzzyTime = 'last_night';
    suggestion.matchedSummary.push('Last night');
  } else if (hasAny(text, ['yesterday', 'day before'])) {
    suggestion.fuzzyTime = 'yesterday';
    suggestion.matchedSummary.push('Yesterday');
  } else if (hasAny(text, ['this morning', 'woke up crying', 'when i woke up', 'in the morning'])) {
    suggestion.fuzzyTime = 'this_morning';
    suggestion.matchedSummary.push('This morning');
  } else if (hasAny(text, ['earlier today', 'few hours ago', 'this afternoon', 'earlier'])) {
    suggestion.fuzzyTime = 'earlier_today';
    suggestion.matchedSummary.push('Earlier today');
  }

  // 2. Intensity cues
  if (
    hasAny(text, [
      'bawling',
      'bawled',
      'bawl',
      'sobbing',
      'sobbed',
      'sobs',
      'ugly cried',
      'ugly cry',
      'hyperventilating',
      "couldn't stop crying",
      'couldnt stop crying',
      'hysterical',
      'full breakdown',
      'breakdown',
      'wrecked me',
      'lost it',
      'cried my eyes out',
    ])
  ) {
    suggestion.intensity = 4;
    suggestion.matchedSummary.push('Absolute bawl');
  } else if (
    hasAny(text, [
      'full cry',
      'good cry',
      'cried hard',
      'really cried',
      'streaming down',
      'poured out',
      'heavy cry',
      'cried a lot',
      'kept crying',
    ])
  ) {
    suggestion.intensity = 3;
    suggestion.matchedSummary.push('Full cry');
  } else if (
    hasAny(text, [
      'misty',
      'teared up',
      'teary',
      'few tears',
      'welled up',
      'got watery',
      'almost cried',
      'little teary',
      'eyed',
    ])
  ) {
    suggestion.intensity = 1;
    suggestion.matchedSummary.push('Misty eyes');
  } else if (
    hasAny(text, [
      'cried a little',
      'soft cry',
      'sniffled',
      'sniffles',
      'quietly cried',
      'shed a few',
      'quick cry',
      'little cry',
      'quiet cry',
    ])
  ) {
    suggestion.intensity = 2;
    suggestion.matchedSummary.push('Soft cry');
  }

  // 3. Multi-select Cry Types (emotional nuance — can match more than one!)
  if (
    hasAny(text, [
      'happy tears',
      'so happy',
      'happy',
      'so proud',
      'proud',
      'got the job',
      'engaged',
      'wedding',
      'good news',
      'tears of joy',
      'joy',
      'joyful',
      'proposal',
      'graduated',
      'graduation',
      'grateful',
      'thankful',
      'overjoyed',
      'excited',
      'celebrating',
    ])
  ) {
    pushCryType('happy', 'Happy tears');
  }
  if (
    hasAny(text, [
      'relieved',
      'relief',
      'cathartic',
      'needed that',
      'needed this',
      'felt so good to cry',
      'feel better',
      'felt lighter',
      'weight off',
      'finally let it out',
      'let it out',
      'reset',
    ])
  ) {
    pushCryType('relief', 'Cathartic relief');
  }
  if (
    hasAny(text, [
      'touched',
      'so sweet',
      'sweet',
      'moved me',
      'moved',
      'beautiful',
      'wholesome',
      'heartwarming',
      'commercial',
      'puppy',
      'dog',
      'cat',
      'kitten',
      'nostalgic',
      'nostalgia',
      'bittersweet',
      'bridge of',
      'cute',
      'adorable',
      'kindness',
      'so kind',
      'emotional',
    ])
  ) {
    pushCryType('tender', 'Tender / moved');
  }
  if (
    hasAny(text, [
      'furious',
      'angry',
      'so mad',
      'mad',
      'frustrated',
      'frustrating',
      'rage',
      'pissed',
      'annoyed',
      'irritated',
      'unfair',
      'infuriating',
      'fed up',
      'argument',
      'argued',
      'fought',
    ])
  ) {
    pushCryType('frustrated', 'Frustrated / angry');
  }
  if (
    hasAny(text, [
      'heartbroken',
      'heartbreak',
      'heartache',
      'breakup',
      'broke up',
      'grief',
      'grieving',
      'passed away',
      'died',
      'funeral',
      'loss',
      'miss him',
      'miss her',
      'miss them',
      'miss my',
      'missing',
      'ex',
      'sad',
      'deeply sad',
      'hurt',
      'hurting',
      'devastated',
    ])
  ) {
    pushCryType('grief', 'Heartache / grief');
  }
  if (
    hasAny(text, [
      'overwhelmed',
      'overwhelming',
      'too much',
      'burnt out',
      'burned out',
      'burnout',
      'drowning',
      'everything at once',
      'stressed',
      'stress',
      'stressful',
      'anxiety',
      'anxious',
      'panic',
      'panicking',
      'rough day',
      'hard day',
      'long day',
      'bad day',
      'rough week',
      'hard week',
      'exhausting',
      'cannot handle',
      "can't handle",
    ])
  ) {
    pushCryType('overwhelmed', 'Overwhelmed');
  }
  if (
    hasAny(text, [
      'no reason',
      'out of nowhere',
      'for no reason',
      'just needed',
      'randomly',
      'random',
      "don't know why",
      'dont know why',
      'idk why',
    ])
  ) {
    pushCryType('just_needed', 'Just needed a cry');
  }

  // 4. Media & Pop culture cues
  if (
    hasAny(text, [
      'song',
      'songs',
      'lyrics',
      'lyric',
      'album',
      'playlist',
      'spotify',
      'music',
      'taylor swift',
      'chorus',
      'bridge',
      'listening to',
      'track',
      'singing',
      'concert',
    ])
  ) {
    suggestion.mediaKind = 'song';
  } else if (
    hasAny(text, ['movie', 'film', 'cinema', 'theater', 'theatre', 'ending of', 'credits', 'watched'])
  ) {
    suggestion.mediaKind = 'movie';
  } else if (
    hasAny(text, [
      'episode',
      'finale',
      'show',
      'series',
      'season',
      'tv',
      'netflix',
      'hbo',
      'video',
      'tiktok',
      'reel',
      'youtube',
    ])
  ) {
    suggestion.mediaKind = 'show';
  } else if (
    hasAny(text, ['book', 'chapter', 'novel', 'reading', 'page', 'memoir', 'poem', 'story', 'article'])
  ) {
    suggestion.mediaKind = 'book';
  }

  // Try extracting quoted title or "watching/listening to/reading <Title>"
  const quotedMatch = text.match(/["“”'‘]([^"“”'’]{2,70})["“”'’]/);
  if (quotedMatch?.[1]) {
    suggestion.mediaTitle = quotedMatch[1].trim();
  } else if (suggestion.mediaKind) {
    const phraseMatch = text.match(
      /(?:listening to|watching|watched|finished|reading|read|song called|movie called|show called|book called)\s+([A-Za-z0-9][^.,!?\n]{1,55})/i
    );
    if (phraseMatch?.[1]) {
      const cleaned = phraseMatch[1]
        .replace(
          /\b(in the car|in bed|in the shower|at work|last night|this morning|earlier|and i|because|while|on the couch|at home)\b.*$/i,
          ''
        )
        .trim();
      if (cleaned.length >= 2 && cleaned.length <= 70) {
        suggestion.mediaTitle = cleaned;
      }
    }
  }

  if (suggestion.mediaKind) {
    suggestion.matchedSummary.push(
      suggestion.mediaTitle ? `${suggestion.mediaKind}: ${suggestion.mediaTitle}` : `Media (${suggestion.mediaKind})`
    );
  }

  // 5. Multi-select Trigger cues (can match more than one!)
  if (
    suggestion.mediaKind ||
    hasAny(text, ['song', 'movie', 'film', 'book', 'episode', 'lyrics', 'ending', 'video', 'commercial', 'show'])
  ) {
    pushTrigger('Song or movie');
  }
  if (
    hasAny(text, [
      'boss',
      'meeting',
      'deadline',
      'deadlines',
      'work',
      'coworker',
      'job',
      'email',
      'slack',
      'client',
      'office',
      'shift',
      'manager',
      'project',
      'school',
      'exam',
      'finals',
      'homework',
      'stress',
      'stressed',
    ])
  ) {
    pushTrigger('Work / stress');
  }
  if (
    hasAny(text, [
      'breakup',
      'broke up',
      'ex',
      'heartbreak',
      'heartbroken',
      'heartache',
      'rejected',
      'ghosted',
      'dumped',
      'fight with my',
      'grief',
      'passed away',
      'funeral',
    ])
  ) {
    pushTrigger('Heartache');
  }
  if (
    hasAny(text, [
      'good news',
      'proud',
      'accepted',
      'promoted',
      'promotion',
      'wedding',
      'engaged',
      'happy tears',
      'graduated',
      'got the job',
      'great news',
    ])
  ) {
    pushTrigger('Good news');
  }
  if (
    hasAny(text, [
      'lonely',
      'alone',
      'isolated',
      'nobody',
      'homesick',
      'miss my',
      'miss him',
      'miss her',
      'miss them',
      'left out',
    ])
  ) {
    pushTrigger('Lonely');
  }
  if (
    hasAny(text, [
      'mom',
      'dad',
      'mother',
      'father',
      'sister',
      'brother',
      'family',
      'friend',
      'friends',
      'best friend',
      'bestie',
      'parents',
      'partner',
      'boyfriend',
      'girlfriend',
      'husband',
      'wife',
      'grandma',
      'grandpa',
    ])
  ) {
    pushTrigger('Family / friends');
  }
  if (hasAny(text, ['period', 'pms', 'pmdd', 'hormones', 'hormonal', 'cycle', 'ovulating', 'cramps', 'luteal'])) {
    pushTrigger('Hormones');
  }
  if (hasAny(text, ['no reason', 'nothing', 'randomly', 'out of nowhere', "don't know why", 'dont know why'])) {
    pushTrigger('No reason');
  }
  if (
    hasAny(text, [
      'overwhelmed',
      'overwhelming',
      'too much',
      'burnout',
      'burnt out',
      'burned out',
      'exhausted',
      'everything at once',
      'rough day',
      'hard day',
      'long day',
    ])
  ) {
    pushTrigger('Overwhelmed');
  }

  // 6. Location cues (singular)
  if (
    hasAny(text, [
      'car',
      'driving',
      'traffic',
      'parking lot',
      'parking garage',
      'highway',
      'steering wheel',
      'commute',
      'drive home',
      'red light',
    ])
  ) {
    suggestion.location = 'In the car';
  } else if (hasAny(text, ['shower', 'bath', 'tub', 'bathroom'])) {
    suggestion.location = 'In the shower';
  } else if (hasAny(text, ['bed', 'pillow', 'under the covers', 'blanket', 'bedroom', 'in bed'])) {
    suggestion.location = 'In bed';
  } else if (hasAny(text, ['at work', 'office', 'desk', 'conference room', 'cubicle', 'work bathroom', 'stairwell'])) {
    suggestion.location = 'At work';
  } else if (hasAny(text, ['walk', 'walking', 'outside', 'park', 'sidewalk', 'trail'])) {
    suggestion.location = 'On a walk';
  } else if (hasAny(text, ['couch', 'sofa', 'living room'])) {
    suggestion.location = 'On the couch';
  } else if (
    hasAny(text, [
      'public',
      'train',
      'subway',
      'bus',
      'airplane',
      'airport',
      'flight',
      'grocery',
      'coffee shop',
      'cafe',
      'restaurant',
      'store',
    ])
  ) {
    suggestion.location = 'Out in public';
  } else if (hasAny(text, ['with my', 'in front of', 'hugged', 'held me'])) {
    suggestion.location = 'With someone';
  }
  if (suggestion.location) {
    suggestion.matchedSummary.push(suggestion.location);
  }

  // 7. Optional body & life context tags
  if (hasAny(text, ['period', 'pms', 'pmdd', 'cramps', 'hormonal', 'hormones', 'luteal', 'cycle'])) {
    suggestion.contextTags.push('cycle');
    suggestion.matchedSummary.push('Cycle');
  }
  if (
    hasAny(text, [
      'tired',
      'exhausted',
      'no sleep',
      'barely slept',
      'insomnia',
      'up late',
      'sleep deprived',
      '4 hours of sleep',
      '5 hours',
      'sleepless',
      'sleepy',
    ])
  ) {
    suggestion.contextTags.push('low_sleep');
    suggestion.matchedSummary.push('Low sleep');
  }
  if (
    hasAny(text, [
      'meds',
      'medication',
      'forgot my pill',
      'missed my dose',
      'ssri',
      'prescription',
      'lexapro',
      'zoloft',
    ])
  ) {
    suggestion.contextTags.push('missed_meds');
    suggestion.matchedSummary.push('Missed meds');
  }
  if (
    hasAny(text, [
      'hungry',
      "didn't eat",
      "haven't eaten",
      'drained',
      'burnt out',
      'burned out',
      'depleted',
      'running on empty',
      'headache',
      'wiped out',
    ])
  ) {
    suggestion.contextTags.push('drained');
    suggestion.matchedSummary.push('Drained');
  }

  return suggestion;
}
