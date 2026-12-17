import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Calendar, Check, Mic, MicOff, Pencil, Plus, Trash2, Wand2, X } from 'lucide-react';
import { toLocalDateKey } from '../lib/analytics.ts';
import { analyzeVentLocally, type LocalTagSuggestion } from '../lib/localTagger.ts';
import {
  CONTEXT_TAG_LIST,
  CONTEXT_TAG_META,
  CRY_TYPE_LIST,
  CRY_TYPE_META,
  formatLocalDateTimeInput,
  FUZZY_TIME_PRESETS,
  INTENSITY_META,
  LOCATION_PRESETS,
  MEDIA_KIND_META,
  resolveFuzzyTimestamp,
  TRIGGER_PRESETS,
  type ContextTag,
  type CryDraft,
  type CryEntry,
  type CryType,
  type DefaultFuzzyTime,
  type FuzzyTimeId,
  type IntensityLevel,
  type MediaKind,
} from '../types/bawler.ts';
import { AmbientSilkBackdrop } from './AmbientSilkBackdrop.tsx';
import { TeardropScale } from './TeardropMark.tsx';

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: {
      isFinal: boolean;
      [index: number]: { transcript: string };
    };
  };
}

interface SpeechRecognitionLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((e: SpeechRecognitionEventLike) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type ComposerMode = 'log' | 'vent' | 'edit';

interface LogViewProps {
  cries: CryEntry[];
  sampleMode: boolean;
  defaultFuzzyTime: DefaultFuzzyTime;
  editingEntry: CryEntry | null;
  onClearEditing: () => void;
  onSaveCry: (draft: CryDraft, editId?: string) => Promise<void>;
  onEditEntry: (entry: CryEntry) => void;
  onRequestDelete: (entry: CryEntry) => void;
}

export function LogView({
  cries,
  sampleMode,
  defaultFuzzyTime,
  editingEntry,
  onClearEditing,
  onSaveCry,
  onEditEntry,
  onRequestDelete,
}: LogViewProps) {
  const [composerOpen, setComposerOpen] = useState(false);
  const [composerMode, setComposerMode] = useState<ComposerMode>('log');

  // Form fields (rendered inside a portal overlay above all navigation bars)
  const [fuzzyTime, setFuzzyTime] = useState<FuzzyTimeId>(defaultFuzzyTime);
  const [customDateTime, setCustomDateTime] = useState<string>(() => formatLocalDateTimeInput(new Date()));
  const [cryTypes, setCryTypes] = useState<CryType[]>([]);
  const [intensity, setIntensity] = useState<IntensityLevel | null>(null);
  const [triggers, setTriggers] = useState<string[]>([]);
  const [customTriggerOpen, setCustomTriggerOpen] = useState(false);
  const [customTriggerInput, setCustomTriggerInput] = useState('');
  const [location, setLocation] = useState<string>('');
  const [customLocationMode, setCustomLocationMode] = useState(false);
  const [mediaKind, setMediaKind] = useState<MediaKind | null>(null);
  const [mediaTitle, setMediaTitle] = useState<string>('');
  const [contextTags, setContextTags] = useState<ContextTag[]>([]);
  const [note, setNote] = useState<string>('');
  const [savingForm, setSavingForm] = useState(false);

  // On-device speech recognition & auto-tag feedback state
  const [listening, setListening] = useState(false);
  const [interimText, setInterimText] = useState('');
  const [voiceMessage, setVoiceMessage] = useState<string | null>(null);
  const [lastMatchedTags, setLastMatchedTags] = useState<string[]>([]);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const noteRef = useRef<string>('');
  const fuzzyTimeRef = useRef<FuzzyTimeId>(defaultFuzzyTime);

  useEffect(() => {
    noteRef.current = note;
  }, [note]);

  useEffect(() => {
    fuzzyTimeRef.current = fuzzyTime;
  }, [fuzzyTime]);

  const speechSupported = useMemo(() => {
    if (typeof window === 'undefined') return false;
    const w = window as unknown as Record<string, unknown>;
    return Boolean(w.SpeechRecognition || w.webkitSpeechRecognition);
  }, []);

  const stopListening = useCallback(() => {
    try {
      recognitionRef.current?.stop();
    } catch {
      // ignore
    }
    recognitionRef.current = null;
    setListening(false);
  }, []);

  const resetForm = useCallback(() => {
    setFuzzyTime(defaultFuzzyTime);
    setCustomDateTime(formatLocalDateTimeInput(new Date()));
    setCryTypes([]);
    setIntensity(null);
    setTriggers([]);
    setCustomTriggerOpen(false);
    setCustomTriggerInput('');
    setLocation('');
    setCustomLocationMode(false);
    setMediaKind(null);
    setMediaTitle('');
    setContextTags([]);
    setNote('');
    setInterimText('');
    setLastMatchedTags([]);
    setVoiceMessage(null);
  }, [defaultFuzzyTime]);

  const closeComposer = useCallback(() => {
    stopListening();
    setComposerOpen(false);
    if (editingEntry) {
      onClearEditing();
    }
    resetForm();
  }, [editingEntry, onClearEditing, resetForm, stopListening]);

  // Open overlay whenever editingEntry is set from Today or Diary
  useEffect(() => {
    if (!editingEntry) return;
    stopListening();
    setFuzzyTime('custom');
    setCustomDateTime(formatLocalDateTimeInput(new Date(editingEntry.occurredAtMs)));
    setCryTypes([...editingEntry.cryTypes]);
    setIntensity(editingEntry.intensity);
    setTriggers([...editingEntry.triggers]);
    setCustomTriggerOpen(false);
    setCustomTriggerInput('');
    setLocation(editingEntry.location ?? '');
    setCustomLocationMode(Boolean(editingEntry.location && !LOCATION_PRESETS.includes(editingEntry.location)));
    setMediaKind(editingEntry.mediaKind);
    setMediaTitle(editingEntry.mediaTitle ?? '');
    setContextTags([...editingEntry.contextTags]);
    setNote(editingEntry.note ?? '');
    setInterimText('');
    setLastMatchedTags([]);
    setVoiceMessage(null);
    setComposerMode('edit');
    setComposerOpen(true);
  }, [editingEntry, stopListening]);

  // Clean up speech recognition on unmount
  useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.stop();
      } catch {
        // ignore
      }
    };
  }, []);

  // Allow Escape to close composer overlay
  useEffect(() => {
    if (!composerOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !savingForm) {
        closeComposer();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [composerOpen, savingForm, closeComposer]);

  // Lock background scroll while overlay is open
  useEffect(() => {
    if (!composerOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [composerOpen]);

  const applyLocalSuggestion = useCallback((suggestion: LocalTagSuggestion) => {
    if (suggestion.fuzzyTime && fuzzyTimeRef.current === 'now') {
      setFuzzyTime(suggestion.fuzzyTime);
    }
    if (suggestion.cryTypes.length > 0) {
      setCryTypes((prev) => Array.from(new Set([...prev, ...suggestion.cryTypes])));
    }
    if (suggestion.intensity) setIntensity(suggestion.intensity);
    if (suggestion.triggers.length > 0) {
      setTriggers((prev) => {
        const seen = new Set(prev.map((p) => p.toLowerCase()));
        const next = [...prev];
        for (const t of suggestion.triggers) {
          if (!seen.has(t.toLowerCase())) {
            seen.add(t.toLowerCase());
            next.push(t);
          }
        }
        return next;
      });
    }
    if (suggestion.location) {
      setLocation(suggestion.location);
      setCustomLocationMode(false);
    }
    if (suggestion.mediaKind) setMediaKind(suggestion.mediaKind);
    if (suggestion.mediaTitle) setMediaTitle(suggestion.mediaTitle);
    if (suggestion.contextTags.length > 0) {
      setContextTags((prev) => Array.from(new Set([...prev, ...suggestion.contextTags])));
    }
    setLastMatchedTags(suggestion.matchedSummary);
  }, []);

  const runLocalTaggingOnText = (sourceText: string) => {
    const trimmed = sourceText.trim();
    if (!trimmed) {
      setLastMatchedTags([]);
      setVoiceMessage(
        'Write or speak a short note first, then tap Auto-tag to fill in Kind, Triggers, Intensity, Where, and Context.'
      );
      return;
    }
    const suggestion = analyzeVentLocally(trimmed);
    if (suggestion.matchedSummary.length === 0) {
      setVoiceMessage(
        'No specific mood, trigger, or spot keywords spotted in that note yet — try mentioning how you felt, what sparked it, or where you were.'
      );
      setLastMatchedTags([]);
      return;
    }
    applyLocalSuggestion(suggestion);
    setVoiceMessage(null);
  };

  const startVoiceRecognition = useCallback(
    (initialNote = '') => {
      if (!speechSupported) {
        setVoiceMessage('Speech recognition unavailable in this browser — type a note and tap Auto-tag.');
        return;
      }

      setVoiceMessage(null);
      const w = window as unknown as {
        SpeechRecognition?: new () => SpeechRecognitionLike;
        webkitSpeechRecognition?: new () => SpeechRecognitionLike;
      };
      const SpeechCtor = w.SpeechRecognition || w.webkitSpeechRecognition;
      if (!SpeechCtor) return;

      const recognition = new SpeechCtor();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = navigator.language || 'en-US';

      let accumulatedFinal = initialNote.trim() ? `${initialNote.trim()} ` : '';

      recognition.onresult = (event) => {
        let interim = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const res = event.results[i];
          const piece = res[0]?.transcript ?? '';
          if (res.isFinal) {
            accumulatedFinal += `${piece.trim()} `;
          } else {
            interim += piece;
          }
        }
        const combined = `${accumulatedFinal}${interim}`.trim();
        setNote(accumulatedFinal.trim());
        setInterimText(interim.trim());
        const suggestion = analyzeVentLocally(combined);
        if (suggestion.matchedSummary.length > 0) {
          applyLocalSuggestion(suggestion);
        }
      };

      recognition.onerror = (e) => {
        if (e.error === 'not-allowed') {
          setVoiceMessage('Microphone permission blocked — type a note and tap Auto-tag.');
        } else if (e.error !== 'no-speech' && e.error !== 'aborted') {
          setVoiceMessage('Voice capture stopped.');
        }
        setListening(false);
      };

      recognition.onend = () => {
        setListening(false);
        setInterimText('');
      };

      recognitionRef.current = recognition;
      try {
        recognition.start();
        setListening(true);
      } catch {
        setVoiceMessage('Could not start microphone.');
        setListening(false);
      }
    },
    [applyLocalSuggestion, speechSupported]
  );

  const toggleVoiceVent = () => {
    if (listening) {
      stopListening();
      return;
    }
    startVoiceRecognition(noteRef.current);
  };

  const handleOpenLogComposer = () => {
    if (sampleMode) return;
    if (editingEntry) onClearEditing();
    resetForm();
    setComposerMode('log');
    setComposerOpen(true);
  };

  const handleOpenVentComposer = () => {
    if (sampleMode) return;
    if (editingEntry) onClearEditing();
    resetForm();
    setComposerMode('vent');
    setComposerOpen(true);
    startVoiceRecognition('');
  };

  const toggleCryType = (t: CryType) => {
    setCryTypes((prev) => (prev.includes(t) ? prev.filter((item) => item !== t) : [...prev, t]));
  };

  const toggleTrigger = (label: string) => {
    setTriggers((prev) => {
      const exists = prev.some((t) => t.toLowerCase() === label.toLowerCase());
      if (exists) {
        return prev.filter((t) => t.toLowerCase() !== label.toLowerCase());
      }
      return [...prev, label];
    });
  };

  const handleAddCustomTrigger = () => {
    const cleaned = customTriggerInput.trim().slice(0, 60);
    if (!cleaned) return;
    setTriggers((prev) => {
      if (prev.some((t) => t.toLowerCase() === cleaned.toLowerCase())) return prev;
      return [...prev, cleaned];
    });
    setCustomTriggerInput('');
  };

  const toggleContextTag = (tag: ContextTag) => {
    setContextTags((prev) => (prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]));
  };

  const customSelectedTriggers = useMemo(
    () => triggers.filter((t) => !TRIGGER_PRESETS.includes(t)),
    [triggers]
  );

  const submitCurrentDraft = async () => {
    if (savingForm) return;
    if (listening) {
      stopListening();
    }

    setSavingForm(true);
    try {
      let occurredDate: Date;
      let fuzzyLabel: string | null = null;

      if (fuzzyTime === 'custom') {
        const parsed = new Date(customDateTime);
        occurredDate = Number.isNaN(parsed.getTime()) ? new Date() : parsed;
      } else {
        const resolved = resolveFuzzyTimestamp(fuzzyTime);
        occurredDate = resolved.date;
        fuzzyLabel = resolved.label;
      }

      const fullNote = [note.trim(), interimText.trim()].filter(Boolean).join(' ').trim();

      // Include any pending custom trigger typed into the custom field before Save
      const finalTriggers = [...triggers];
      const pendingCustom = customTriggerInput.trim().slice(0, 60);
      if (
        pendingCustom &&
        !finalTriggers.some((t) => t.toLowerCase() === pendingCustom.toLowerCase())
      ) {
        finalTriggers.push(pendingCustom);
      }

      const draft: CryDraft = {
        occurredAt: occurredDate.toISOString(),
        fuzzyTimeLabel: fuzzyLabel,
        cryTypes,
        intensity,
        triggers: finalTriggers,
        location: location.trim() || null,
        mediaKind: mediaTitle.trim() ? mediaKind ?? 'song' : mediaKind,
        mediaTitle: mediaTitle.trim() || null,
        contextTags,
        note: fullNote || null,
      };

      await onSaveCry(draft, editingEntry?.id);
      setComposerOpen(false);
      resetForm();
    } finally {
      setSavingForm(false);
    }
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await submitCurrentDraft();
  };

  const todayKey = toLocalDateKey(new Date());
  const todaysEntries = useMemo(
    () => cries.filter((c) => toLocalDateKey(new Date(c.occurredAtMs)) === todayKey),
    [cries, todayKey]
  );

  const recentEntries = useMemo(
    () => cries.filter((c) => toLocalDateKey(new Date(c.occurredAtMs)) !== todayKey).slice(0, 5),
    [cries, todayKey]
  );

  const noteBlock = (
    <div className={composerMode === 'vent' ? '' : 'pt-6 border-t border-[#E7D3D0]/70'}>
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
        <label htmlFor="cry-note-input" className="text-xs font-medium text-[#785D66]">
          {composerMode === 'vent' ? 'Voice vent & note' : 'Note'}
        </label>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleVoiceVent}
            className={`min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors whitespace-nowrap ${
              listening
                ? 'bg-[#8C3B50] text-[#FFFDFB]'
                : 'bg-[#FFFDFB]/90 border border-[#E7D3D0] text-[#3B262D] hover:bg-[#FFFDFB]'
            }`}
          >
            {listening ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5 text-[#B5546C]" />}
            {listening ? 'Stop' : 'Speak'}
          </button>
          <button
            type="button"
            onClick={() => runLocalTaggingOnText(`${note} ${interimText}`.trim())}
            className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium bg-[#F8EDEB] border border-[#E7D3D0] text-[#8C3B50] hover:bg-[#F3DDE2] transition-colors whitespace-nowrap"
          >
            <Wand2 className="w-3.5 h-3.5" />
            Auto-tag
          </button>
        </div>
      </div>

      {listening && (
        <p className="mb-2 text-xs font-medium text-[#8C3B50]">
          Listening locally...
        </p>
      )}
      {voiceMessage && (
        <p className="mb-2.5 text-xs text-[#785D66] bg-[#FFFDFB]/85 border border-[#E7D3D0] rounded-xl px-3.5 py-2 leading-relaxed">
          {voiceMessage}
        </p>
      )}
      {lastMatchedTags.length > 0 && (
        <p className="mb-2.5 inline-flex flex-wrap items-center gap-1.5 text-xs font-medium text-[#8C3B50] bg-[#F8EDEB] border border-[#E7D3D0] rounded-xl px-3.5 py-2">
          <Check className="w-3.5 h-3.5 shrink-0" />
          <span>Auto-tagged: {lastMatchedTags.join(' · ')}</span>
        </p>
      )}

      <textarea
        id="cry-note-input"
        value={interimText ? `${note}${note ? ' ' : ''}${interimText}` : note}
        onChange={(e) => {
          setInterimText('');
          setNote(e.target.value);
        }}
        placeholder={
          composerMode === 'vent'
            ? 'Speak or type what happened — tap Auto-tag to fill your tags automatically...'
            : 'Write a brief note, then tap Auto-tag if you want Bawler to fill in tags for you...'
        }
        rows={composerMode === 'vent' ? 4 : 3}
        maxLength={600}
        className="stationery-note w-full rounded-2xl bg-[#FFFDFB]/85 border border-[#E7D3D0] px-4 py-2 text-sm sm:text-base text-[#3B262D] placeholder:text-[#9C7380] focus:outline-none focus:border-[#B5546C] resize-y"
      />
    </div>
  );

  const composerOverlay =
    composerOpen && typeof document !== 'undefined'
      ? createPortal(
          <div
            className="fixed inset-0 z-[60] overflow-y-auto bg-[#FDF8F5]"
            role="dialog"
            aria-modal="true"
            aria-labelledby="cry-composer-title"
          >
            <AmbientSilkBackdrop intensity="subtle" />

            {/* Sticky Translucent Composer Top Bar (Always above app header) */}
            <div className="sticky top-0 z-20 bg-[#FDF8F5]/90 backdrop-blur-md border-b border-[#E7D3D0]">
              <div className="max-w-2xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-4">
                <button
                  type="button"
                  onClick={closeComposer}
                  className="min-h-[44px] -ml-2 inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-sm font-medium text-[#785D66] hover:text-[#3B262D] transition-colors whitespace-nowrap"
                >
                  <X className="w-4 h-4" />
                  Close
                </button>

                <h2
                  id="cry-composer-title"
                  className="font-serif text-lg sm:text-xl font-normal text-[#3B262D] truncate"
                >
                  {composerMode === 'edit'
                    ? 'Edit entry'
                    : composerMode === 'vent'
                    ? 'Vent out loud'
                    : 'Log a cry'}
                </h2>

                <button
                  type="button"
                  onClick={() => void submitCurrentDraft()}
                  disabled={savingForm}
                  className="min-h-[42px] px-5 py-2 rounded-full text-sm font-medium text-[#FFFDFB] bg-[#B5546C] hover:bg-[#8C3B50] active:scale-[0.98] transition-all disabled:opacity-60 whitespace-nowrap"
                >
                  {savingForm ? 'Saving...' : 'Save'}
                </button>
              </div>
            </div>

            {/* Vertically Stacked Single-View Details */}
            <form
              onSubmit={handleFormSubmit}
              className="relative z-10 max-w-2xl mx-auto px-5 sm:px-8 pt-8 pb-24 space-y-7"
            >
              {composerMode === 'vent' && noteBlock}

              {/* When */}
              <div className={composerMode === 'vent' ? 'pt-6 border-t border-[#E7D3D0]/70' : ''}>
                <label className="block text-xs font-medium text-[#785D66] mb-2.5">When</label>
                <div className="flex flex-wrap gap-2">
                  {FUZZY_TIME_PRESETS.map((preset) => {
                    const active = fuzzyTime === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => setFuzzyTime(preset.id)}
                        className={`min-h-[42px] px-4 py-2 rounded-full text-xs sm:text-sm font-medium transition-colors whitespace-nowrap ${
                          active
                            ? 'bg-[#B5546C] text-[#FFFDFB]'
                            : 'bg-[#FFFDFB]/80 border border-[#E7D3D0] text-[#594048] hover:bg-[#FFFDFB]'
                        }`}
                      >
                        {preset.id === 'custom' && (
                          <Calendar className="w-3.5 h-3.5 inline-block mr-1.5 -mt-0.5" />
                        )}
                        {preset.label}
                      </button>
                    );
                  })}
                </div>

                {fuzzyTime === 'custom' && (
                  <div className="mt-3">
                    <input
                      type="datetime-local"
                      value={customDateTime}
                      onChange={(e) => setCustomDateTime(e.target.value)}
                      className="w-full sm:w-auto min-h-[44px] rounded-2xl bg-[#FFFDFB]/90 border border-[#E7D3D0] px-4 py-2 text-sm text-[#3B262D] focus:outline-none focus:border-[#B5546C]"
                    />
                  </div>
                )}
              </div>

              {/* Kind (Multi-Select) */}
              <div className="pt-6 border-t border-[#E7D3D0]/70">
                <div className="flex items-baseline justify-between gap-2 mb-2.5">
                  <label className="block text-xs font-medium text-[#785D66]">Kind</label>
                  <span className="text-[11px] text-[#9C7380]">Pick as many as fit</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {CRY_TYPE_LIST.map((t) => {
                    const active = cryTypes.includes(t);
                    return (
                      <button
                        key={t}
                        type="button"
                        onClick={() => toggleCryType(t)}
                        className={`min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs sm:text-sm font-medium transition-colors whitespace-nowrap ${
                          active
                            ? 'bg-[#B5546C] text-[#FFFDFB]'
                            : 'bg-[#FFFDFB]/80 border border-[#E7D3D0] text-[#594048] hover:bg-[#FFFDFB]'
                        }`}
                      >
                        {active && <Check className="w-3.5 h-3.5" />}
                        {CRY_TYPE_META[t].label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Intensity */}
              <div className="pt-6 border-t border-[#E7D3D0]/70">
                <label className="block text-xs font-medium text-[#785D66] mb-2.5">Intensity</label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {([1, 2, 3, 4] as IntensityLevel[]).map((lvl) => {
                    const active = intensity === lvl;
                    return (
                      <button
                        key={lvl}
                        type="button"
                        onClick={() => setIntensity(active ? null : lvl)}
                        className={`min-h-[60px] px-3 py-2.5 rounded-2xl flex flex-col items-center justify-center gap-1.5 transition-colors ${
                          active
                            ? 'bg-[#B5546C] text-[#FFFDFB]'
                            : 'bg-[#FFFDFB]/80 border border-[#E7D3D0] text-[#3B262D] hover:bg-[#FFFDFB]'
                        }`}
                      >
                        <TeardropScale level={lvl} active={active} />
                        <span className="text-xs font-medium whitespace-nowrap">
                          {INTENSITY_META[lvl].label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Triggers (Multi-Select + Custom) */}
              <div className="pt-6 border-t border-[#E7D3D0]/70">
                <div className="flex items-baseline justify-between gap-2 mb-2.5">
                  <label className="block text-xs font-medium text-[#785D66]">Triggers</label>
                  <span className="text-[11px] text-[#9C7380]">Pick as many as fit</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {TRIGGER_PRESETS.map((preset) => {
                    const active = triggers.some((t) => t.toLowerCase() === preset.toLowerCase());
                    return (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => toggleTrigger(preset)}
                        className={`min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs sm:text-sm font-medium transition-colors whitespace-nowrap ${
                          active
                            ? 'bg-[#B5546C] text-[#FFFDFB]'
                            : 'bg-[#FFFDFB]/80 border border-[#E7D3D0] text-[#594048] hover:bg-[#FFFDFB]'
                        }`}
                      >
                        {active && <Check className="w-3.5 h-3.5" />}
                        {preset}
                      </button>
                    );
                  })}

                  {customSelectedTriggers.map((customTrig) => (
                    <button
                      key={customTrig}
                      type="button"
                      onClick={() => toggleTrigger(customTrig)}
                      className="min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs sm:text-sm font-medium bg-[#B5546C] text-[#FFFDFB] transition-colors whitespace-nowrap"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>{customTrig}</span>
                      <X className="w-3 h-3 opacity-80" />
                    </button>
                  ))}

                  <button
                    type="button"
                    onClick={() => setCustomTriggerOpen((prev) => !prev)}
                    className={`min-h-[42px] inline-flex items-center gap-1 px-4 py-2 rounded-full text-xs sm:text-sm font-medium transition-colors whitespace-nowrap ${
                      customTriggerOpen
                        ? 'bg-[#9C7380] text-[#FFFDFB]'
                        : 'text-[#785D66] hover:text-[#3B262D] underline underline-offset-4 decoration-[#D7BCC4]'
                    }`}
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Custom
                  </button>
                </div>

                {customTriggerOpen && (
                  <div className="mt-3 flex items-center gap-2">
                    <input
                      type="text"
                      value={customTriggerInput}
                      onChange={(e) => setCustomTriggerInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddCustomTrigger();
                        }
                      }}
                      placeholder="Add a custom trigger..."
                      maxLength={60}
                      className="flex-1 min-h-[44px] rounded-2xl bg-[#FFFDFB]/90 border border-[#E7D3D0] px-4 py-2.5 text-sm text-[#3B262D] placeholder:text-[#9C7380] focus:outline-none focus:border-[#B5546C]"
                    />
                    <button
                      type="button"
                      onClick={handleAddCustomTrigger}
                      disabled={!customTriggerInput.trim()}
                      className="min-h-[44px] px-4 py-2 rounded-full text-xs sm:text-sm font-medium text-[#FFFDFB] bg-[#9C7380] hover:bg-[#8C3B50] disabled:opacity-45 transition-colors whitespace-nowrap"
                    >
                      Add
                    </button>
                  </div>
                )}
              </div>

              {/* Where (Single-Select) */}
              <div className="pt-6 border-t border-[#E7D3D0]/70">
                <div className="flex items-baseline justify-between gap-2 mb-2.5">
                  <label className="block text-xs font-medium text-[#785D66]">Where</label>
                  <span className="text-[11px] text-[#9C7380]">Single choice</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {LOCATION_PRESETS.map((spot) => {
                    const active = !customLocationMode && location === spot;
                    return (
                      <button
                        key={spot}
                        type="button"
                        onClick={() => {
                          setCustomLocationMode(false);
                          setLocation(active ? '' : spot);
                        }}
                        className={`min-h-[42px] px-4 py-2 rounded-full text-xs sm:text-sm font-medium transition-colors whitespace-nowrap ${
                          active
                            ? 'bg-[#B5546C] text-[#FFFDFB]'
                            : 'bg-[#FFFDFB]/80 border border-[#E7D3D0] text-[#594048] hover:bg-[#FFFDFB]'
                        }`}
                      >
                        {spot}
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    onClick={() => {
                      setCustomLocationMode((prev) => !prev);
                      if (!customLocationMode && LOCATION_PRESETS.includes(location)) {
                        setLocation('');
                      }
                    }}
                    className={`min-h-[42px] px-4 py-2 rounded-full text-xs sm:text-sm font-medium transition-colors whitespace-nowrap ${
                      customLocationMode
                        ? 'bg-[#9C7380] text-[#FFFDFB]'
                        : 'text-[#785D66] hover:text-[#3B262D] underline underline-offset-4 decoration-[#D7BCC4]'
                    }`}
                  >
                    Custom
                  </button>
                </div>
                {customLocationMode && (
                  <input
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="Where were you?"
                    maxLength={60}
                    className="mt-3 w-full min-h-[44px] rounded-2xl bg-[#FFFDFB]/90 border border-[#E7D3D0] px-4 py-2.5 text-sm text-[#3B262D] placeholder:text-[#9C7380] focus:outline-none focus:border-[#B5546C]"
                  />
                )}
              </div>

              {/* Media */}
              <div className="pt-6 border-t border-[#E7D3D0]/70">
                <label className="block text-xs font-medium text-[#785D66] mb-2.5">Media</label>
                <div className="flex flex-wrap gap-2">
                  {(['song', 'movie', 'show', 'book'] as MediaKind[]).map((mk) => {
                    const active = mediaKind === mk;
                    return (
                      <button
                        key={mk}
                        type="button"
                        onClick={() => {
                          if (active) {
                            setMediaKind(null);
                            setMediaTitle('');
                          } else {
                            setMediaKind(mk);
                          }
                        }}
                        className={`min-h-[42px] px-4 py-2 rounded-full text-xs sm:text-sm font-medium transition-colors whitespace-nowrap ${
                          active
                            ? 'bg-[#B5546C] text-[#FFFDFB]'
                            : 'bg-[#FFFDFB]/80 border border-[#E7D3D0] text-[#594048] hover:bg-[#FFFDFB]'
                        }`}
                      >
                        {MEDIA_KIND_META[mk].label}
                      </button>
                    );
                  })}
                </div>
                {mediaKind && (
                  <input
                    type="text"
                    value={mediaTitle}
                    onChange={(e) => setMediaTitle(e.target.value)}
                    placeholder={MEDIA_KIND_META[mediaKind].placeholder}
                    maxLength={100}
                    className="mt-3 w-full min-h-[44px] rounded-2xl bg-[#FFFDFB]/90 border border-[#E7D3D0] px-4 py-2.5 text-sm text-[#3B262D] placeholder:text-[#9C7380] focus:outline-none focus:border-[#B5546C]"
                  />
                )}
              </div>

              {/* Context */}
              <div className="pt-6 border-t border-[#E7D3D0]/70">
                <label className="block text-xs font-medium text-[#785D66] mb-2.5">Context</label>
                <div className="flex flex-wrap gap-2">
                  {CONTEXT_TAG_LIST.map((tag) => {
                    const active = contextTags.includes(tag);
                    return (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => toggleContextTag(tag)}
                        className={`min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs sm:text-sm font-medium transition-colors whitespace-nowrap ${
                          active
                            ? 'bg-[#9C7380] text-[#FFFDFB]'
                            : 'bg-[#FFFDFB]/80 border border-[#E7D3D0] text-[#594048] hover:bg-[#FFFDFB]'
                        }`}
                      >
                        {active && <Check className="w-3.5 h-3.5" />}
                        {CONTEXT_TAG_META[tag].label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {composerMode !== 'vent' && noteBlock}

              <div className="pt-4 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={closeComposer}
                  className="min-h-[48px] px-6 py-3 rounded-full text-sm font-medium text-[#785D66] hover:text-[#3B262D] transition-colors whitespace-nowrap"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingForm}
                  className="min-h-[48px] px-9 py-3 rounded-full text-sm font-medium text-[#FFFDFB] bg-[#B5546C] hover:bg-[#8C3B50] active:scale-[0.98] transition-all shadow-sm disabled:opacity-60 whitespace-nowrap"
                >
                  {savingForm ? 'Saving...' : composerMode === 'edit' ? 'Save changes' : 'Save cry'}
                </button>
              </div>
            </form>
          </div>,
          document.body
        )
      : null;

  return (
    <>
      {/* Open, Uncluttered Log Home Screen: Centered CTAs Only */}
      <div className="max-w-2xl mx-auto">
        <section
          className={`flex flex-col items-center justify-center text-center ${
            todaysEntries.length === 0 && recentEntries.length === 0
              ? 'min-h-[60vh] py-12'
              : 'pt-14 pb-16 sm:pt-20 sm:pb-20'
          }`}
        >
          <div className="flex flex-wrap items-center justify-center gap-3.5">
            <button
              type="button"
              onClick={handleOpenLogComposer}
              disabled={sampleMode}
              title={sampleMode ? 'Logging is disabled in preview mode' : undefined}
              className="min-h-[64px] px-12 py-4 rounded-full font-serif text-2xl sm:text-3xl font-normal text-[#FFFDFB] bg-[#B5546C] hover:bg-[#8C3B50] active:scale-[0.98] transition-all shadow-lg shadow-[#B5546C]/20 whitespace-nowrap disabled:bg-[#D7BCC4] disabled:text-[#FFFDFB]/85 disabled:hover:bg-[#D7BCC4] disabled:shadow-none disabled:cursor-not-allowed disabled:active:scale-100"
            >
              I cried
            </button>

            <button
              type="button"
              onClick={handleOpenVentComposer}
              disabled={sampleMode}
              title={sampleMode ? 'Voice venting is disabled in preview mode' : undefined}
              className="min-h-[58px] inline-flex items-center gap-2.5 px-7 py-3.5 rounded-full text-sm sm:text-base font-medium bg-[#FFFDFB]/85 backdrop-blur-sm text-[#3B262D] shadow-[0_1px_6px_rgba(59,38,45,0.06)] hover:bg-[#FFFDFB] active:scale-[0.99] transition-all whitespace-nowrap disabled:opacity-45 disabled:hover:bg-[#FFFDFB]/85 disabled:cursor-not-allowed disabled:active:scale-100"
            >
              <Mic className={`w-4 h-4 ${sampleMode ? 'text-[#9C7380]' : 'text-[#B5546C]'}`} />
              Vent out loud
            </button>
          </div>
        </section>

        {/* Minimal Borderless Today & Recent Feed (only shown when entries exist) */}
        {(todaysEntries.length > 0 || recentEntries.length > 0) && (
          <section className="border-t border-[#E7D3D0] pt-10 space-y-10">
            {todaysEntries.length > 0 && (
              <div>
                <div className="flex items-baseline justify-between pb-3 border-b border-[#E7D3D0]/80">
                  <h2 className="font-serif text-xl font-normal text-[#3B262D]">Today</h2>
                  <span className="font-serif text-2xl text-[#B5546C] tabular-nums">
                    {todaysEntries.length}
                  </span>
                </div>
                <ul className="divide-y divide-[#E7D3D0]/70">
                  {todaysEntries.map((entry) => (
                    <EntryRow
                      key={entry.id}
                      entry={entry}
                      sampleMode={sampleMode}
                      onEdit={() => onEditEntry(entry)}
                      onDelete={() => onRequestDelete(entry)}
                    />
                  ))}
                </ul>
              </div>
            )}

            {recentEntries.length > 0 && (
              <div>
                <h2 className="font-serif text-lg font-normal text-[#3B262D] pb-3 border-b border-[#E7D3D0]/80">
                  Recent
                </h2>
                <ul className="divide-y divide-[#E7D3D0]/70">
                  {recentEntries.map((entry) => (
                    <EntryRow
                      key={entry.id}
                      entry={entry}
                      showDate
                      sampleMode={sampleMode}
                      onEdit={() => onEditEntry(entry)}
                      onDelete={() => onRequestDelete(entry)}
                    />
                  ))}
                </ul>
              </div>
            )}
          </section>
        )}
      </div>

      {composerOverlay}
    </>
  );
}

interface EntryRowProps {
  entry: CryEntry;
  showDate?: boolean;
  sampleMode: boolean;
  onEdit: () => void;
  onDelete: () => void;
}

function EntryRow({ entry, showDate = false, sampleMode, onEdit, onDelete }: EntryRowProps) {
  const dateObj = new Date(entry.occurredAtMs);
  const timeText = entry.fuzzyTimeLabel
    ? `${entry.fuzzyTimeLabel}, ${dateObj.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}`
    : dateObj.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });

  const datePrefix = showDate
    ? dateObj.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
    : null;

  const hasSecondary =
    entry.triggers.length > 0 ||
    Boolean(entry.location) ||
    Boolean(entry.mediaTitle) ||
    entry.contextTags.length > 0;

  return (
    <li className="py-3.5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5 text-xs">
            <span className="font-medium text-[#594048] tabular-nums">
              {datePrefix ? (
                <>
                  {datePrefix}
                  <span className="ml-1.5 font-normal text-[#9C7380]">{timeText}</span>
                </>
              ) : (
                timeText
              )}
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

          {entry.note && (
            <p className="mt-1 text-sm sm:text-[15px] text-[#3B262D] leading-relaxed">{entry.note}</p>
          )}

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
            onClick={onEdit}
            disabled={sampleMode}
            title={sampleMode ? 'Editing is disabled in preview mode' : 'Edit entry'}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-full text-[#785D66] hover:bg-[#FFFDFB]/80 hover:text-[#3B262D] transition-colors disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-[#785D66] disabled:cursor-not-allowed"
            aria-label="Edit entry"
          >
            <Pencil className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onDelete}
            disabled={sampleMode}
            title={sampleMode ? 'Deleting is disabled in preview mode' : 'Delete entry'}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-full text-[#785D66] hover:bg-[#FFFDFB]/80 hover:text-[#8C3B50] transition-colors disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-[#785D66] disabled:cursor-not-allowed"
            aria-label="Delete entry"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </li>
  );
}
