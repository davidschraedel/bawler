import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getSampleCries, SAMPLE_COMFORT_VAULT } from '../lib/sampleData.ts';
import {
  DEFAULT_USER_PREFERENCES,
  type ComfortItem,
  type CryDraft,
  type CryEntry,
  type CryType,
  type UserPreferences,
  type UserProfile,
  type VaultKind,
} from '../types/bawler.ts';

const LOCAL_CRIES_KEY = 'bawler_local_cries_v1';
const LOCAL_VAULT_KEY = 'bawler_local_vault_v1';
const LOCAL_PREFS_KEY = 'bawler_preferences_v1';

function readLocalJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeLocalJson<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore quota errors gracefully
  }
}

type LegacyCryEntry = Partial<CryEntry> & {
  cryType?: CryType | null;
  trigger?: string | null;
};

function normalizeCryEntry(raw: LegacyCryEntry): CryEntry {
  const cryTypes: CryType[] =
    Array.isArray(raw.cryTypes) && raw.cryTypes.length > 0
      ? raw.cryTypes
      : raw.cryType
      ? [raw.cryType]
      : [];

  const triggers: string[] =
    Array.isArray(raw.triggers) && raw.triggers.length > 0
      ? raw.triggers
      : raw.trigger?.trim()
      ? [raw.trigger.trim()]
      : [];

  const occurredAt = raw.occurredAt || new Date().toISOString();
  const occurredAtMs =
    typeof raw.occurredAtMs === 'number' && !Number.isNaN(raw.occurredAtMs)
      ? raw.occurredAtMs
      : new Date(occurredAt).getTime();

  return {
    id: raw.id || `local-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    occurredAt,
    occurredAtMs,
    fuzzyTimeLabel: raw.fuzzyTimeLabel ?? null,
    cryTypes,
    intensity: raw.intensity ?? null,
    triggers,
    location: raw.location?.trim() || null,
    mediaKind: raw.mediaKind ?? null,
    mediaTitle: raw.mediaTitle?.trim() || null,
    contextTags: Array.isArray(raw.contextTags) ? [...raw.contextTags] : [],
    note: raw.note?.trim() || null,
    createdAt: raw.createdAt || occurredAt,
    updatedAt: raw.updatedAt || occurredAt,
  };
}

function normalizePreferences(raw: Partial<UserPreferences> | undefined | null): UserPreferences {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_USER_PREFERENCES };
  return {
    defaultFuzzyTime: raw.defaultFuzzyTime ?? DEFAULT_USER_PREFERENCES.defaultFuzzyTime,
    defaultTrendZoom: raw.defaultTrendZoom ?? DEFAULT_USER_PREFERENCES.defaultTrendZoom,
    showPostCryGlow:
      typeof raw.showPostCryGlow === 'boolean'
        ? raw.showPostCryGlow
        : DEFAULT_USER_PREFERENCES.showPostCryGlow,
  };
}

export function useBawlerStore() {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [loadingData, setLoadingData] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // In-memory session token (never persisted in localStorage)
  const tokenRef = useRef<string | null>(null);

  const [personalCries, setPersonalCries] = useState<CryEntry[]>(() =>
    readLocalJson<LegacyCryEntry[]>(LOCAL_CRIES_KEY, []).map(normalizeCryEntry)
  );
  const [personalVault, setPersonalVault] = useState<ComfortItem[]>(() =>
    readLocalJson<ComfortItem[]>(LOCAL_VAULT_KEY, [])
  );
  const [localPreferences, setLocalPreferences] = useState<UserPreferences>(() =>
    normalizePreferences(readLocalJson<Partial<UserPreferences>>(LOCAL_PREFS_KEY, {}))
  );

  const [sampleMode, setSampleMode] = useState(false);
  const [pendingLocalImportCount, setPendingLocalImportCount] = useState(0);

  const preferences = useMemo(
    () => (user?.preferences ? normalizePreferences(user.preferences) : localPreferences),
    [user, localPreferences]
  );

  const apiFetch = useCallback(async (url: string, init: RequestInit = {}) => {
    const headers = new Headers(init.headers);
    headers.set('X-Requested-With', 'bawler-app');
    if (init.body && !headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json');
    }
    if (tokenRef.current) {
      headers.set('Authorization', `Bearer ${tokenRef.current}`);
    }
    const res = await fetch(url, {
      ...init,
      headers,
      credentials: 'include',
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(typeof data?.error === 'string' ? data.error : 'Something went wrong.');
    }
    return data;
  }, []);

  const loadAccountData = useCallback(async () => {
    setLoadingData(true);
    try {
      const [criesRes, vaultRes] = await Promise.all([
        apiFetch('/api/cries'),
        apiFetch('/api/vault'),
      ]);
      setPersonalCries(
        Array.isArray(criesRes.cries) ? (criesRes.cries as LegacyCryEntry[]).map(normalizeCryEntry) : []
      );
      setPersonalVault(Array.isArray(vaultRes.vault) ? vaultRes.vault : []);

      // Check if guest entries exist locally to offer seamless import
      const localCries = readLocalJson<LegacyCryEntry[]>(LOCAL_CRIES_KEY, []);
      const localVault = readLocalJson<ComfortItem[]>(LOCAL_VAULT_KEY, []);
      setPendingLocalImportCount(localCries.length + localVault.length);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Could not load your diary.');
    } finally {
      setLoadingData(false);
    }
  }, [apiFetch]);

  // Restore session on mount
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await apiFetch('/api/auth/me');
        if (!active) return;
        if (res.user) {
          setUser(res.user);
          if (res.user.preferences) {
            setLocalPreferences(normalizePreferences(res.user.preferences));
          }
          await loadAccountData();
        }
      } catch {
        // Stay cleanly in local mode if offline
      } finally {
        if (active) setAuthReady(true);
      }
    })();
    return () => {
      active = false;
    };
  }, [apiFetch, loadAccountData]);

  // Keep local storage synced when not signed in
  useEffect(() => {
    if (!user && authReady) {
      writeLocalJson(LOCAL_CRIES_KEY, personalCries);
    }
  }, [personalCries, user, authReady]);

  useEffect(() => {
    if (!user && authReady) {
      writeLocalJson(LOCAL_VAULT_KEY, personalVault);
    }
  }, [personalVault, user, authReady]);

  useEffect(() => {
    if (authReady) {
      writeLocalJson(LOCAL_PREFS_KEY, preferences);
    }
  }, [preferences, authReady]);

  const signUp = useCallback(
    async (email: string, password: string, displayName: string) => {
      setErrorMessage(null);
      const res = await apiFetch('/api/auth/signup', {
        method: 'POST',
        body: JSON.stringify({ email: email.trim(), password, displayName: displayName.trim() }),
      });
      if (typeof res.token === 'string') {
        tokenRef.current = res.token;
      }
      // Always start signed-in accounts on their own real diary, never sample data
      setSampleMode(false);
      setUser(res.user);
      if (res.user?.preferences) {
        setLocalPreferences(normalizePreferences(res.user.preferences));
      }
      await loadAccountData();
      return res.user as UserProfile;
    },
    [apiFetch, loadAccountData]
  );

  const signIn = useCallback(
    async (email: string, password: string) => {
      setErrorMessage(null);
      const res = await apiFetch('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: email.trim(), password }),
      });
      if (typeof res.token === 'string') {
        tokenRef.current = res.token;
      }
      // Always exit sample preview mode upon signing into an account
      setSampleMode(false);
      setUser(res.user);
      if (res.user?.preferences) {
        setLocalPreferences(normalizePreferences(res.user.preferences));
      }
      await loadAccountData();
      return res.user as UserProfile;
    },
    [apiFetch, loadAccountData]
  );

  const updateProfile = useCallback(
    async (patch: { displayName?: string; preferences?: Partial<UserPreferences> }) => {
      if (sampleMode) {
        throw new Error('Preview mode is read-only.');
      }
      setErrorMessage(null);
      if (user) {
        const res = await apiFetch('/api/auth/profile', {
          method: 'PATCH',
          body: JSON.stringify(patch),
        });
        setUser(res.user);
        if (res.user?.preferences) {
          setLocalPreferences(normalizePreferences(res.user.preferences));
        }
        return res.user as UserProfile;
      }

      if (patch.preferences) {
        setLocalPreferences((prev) => normalizePreferences({ ...prev, ...patch.preferences }));
      }
      return null;
    },
    [apiFetch, sampleMode, user]
  );

  const signOut = useCallback(async () => {
    try {
      await apiFetch('/api/auth/logout', { method: 'POST' });
    } catch {
      // Clear local state regardless
    }
    tokenRef.current = null;
    setSampleMode(false);
    setUser(null);
    setPendingLocalImportCount(0);
    setPersonalCries(readLocalJson<LegacyCryEntry[]>(LOCAL_CRIES_KEY, []).map(normalizeCryEntry));
    setPersonalVault(readLocalJson<ComfortItem[]>(LOCAL_VAULT_KEY, []));
  }, [apiFetch]);

  const importLocalToAccount = useCallback(async () => {
    if (!user) return;
    const localCries = readLocalJson<LegacyCryEntry[]>(LOCAL_CRIES_KEY, []).map(normalizeCryEntry);
    const localVault = readLocalJson<ComfortItem[]>(LOCAL_VAULT_KEY, []);
    if (localCries.length === 0 && localVault.length === 0) {
      setPendingLocalImportCount(0);
      return;
    }
    const res = await apiFetch('/api/cries/import', {
      method: 'POST',
      body: JSON.stringify({ cries: localCries, vault: localVault }),
    });
    setPersonalCries(
      Array.isArray(res.cries) ? (res.cries as LegacyCryEntry[]).map(normalizeCryEntry) : []
    );
    setPersonalVault(Array.isArray(res.vault) ? res.vault : []);
    writeLocalJson(LOCAL_CRIES_KEY, []);
    writeLocalJson(LOCAL_VAULT_KEY, []);
    setPendingLocalImportCount(0);
  }, [apiFetch, user]);

  const dismissLocalImport = useCallback(() => {
    setPendingLocalImportCount(0);
  }, []);

  const addCry = useCallback(
    async (draft: CryDraft): Promise<CryEntry> => {
      if (sampleMode) {
        throw new Error('Preview mode is read-only.');
      }
      setErrorMessage(null);

      if (user) {
        const res = await apiFetch('/api/cries', {
          method: 'POST',
          body: JSON.stringify(draft),
        });
        const created = normalizeCryEntry(res.cry as LegacyCryEntry);
        setPersonalCries((prev) =>
          [created, ...prev].sort((a, b) => b.occurredAtMs - a.occurredAtMs)
        );
        return created;
      }

      const d = new Date(draft.occurredAt);
      const safeDate = Number.isNaN(d.getTime()) ? new Date() : d;
      const nowIso = new Date().toISOString();
      const created: CryEntry = {
        id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        occurredAt: safeDate.toISOString(),
        occurredAtMs: safeDate.getTime(),
        fuzzyTimeLabel: draft.fuzzyTimeLabel,
        cryTypes: [...draft.cryTypes],
        intensity: draft.intensity,
        triggers: draft.triggers.map((t) => t.trim()).filter(Boolean),
        location: draft.location?.trim() || null,
        mediaKind: draft.mediaTitle?.trim() ? draft.mediaKind ?? 'song' : draft.mediaKind,
        mediaTitle: draft.mediaTitle?.trim() || null,
        contextTags: [...draft.contextTags],
        note: draft.note?.trim() || null,
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      setPersonalCries((prev) =>
        [created, ...prev].sort((a, b) => b.occurredAtMs - a.occurredAtMs)
      );
      return created;
    },
    [apiFetch, sampleMode, user]
  );

  const updateCry = useCallback(
    async (id: string, draft: CryDraft): Promise<CryEntry> => {
      if (sampleMode) {
        throw new Error('Preview mode is read-only.');
      }
      setErrorMessage(null);
      if (user) {
        const res = await apiFetch(`/api/cries/${encodeURIComponent(id)}`, {
          method: 'PATCH',
          body: JSON.stringify(draft),
        });
        const updated = normalizeCryEntry(res.cry as LegacyCryEntry);
        setPersonalCries((prev) =>
          prev
            .map((c) => (c.id === id ? updated : c))
            .sort((a, b) => b.occurredAtMs - a.occurredAtMs)
        );
        return updated;
      }

      const d = new Date(draft.occurredAt);
      const safeDate = Number.isNaN(d.getTime()) ? new Date() : d;
      const nowIso = new Date().toISOString();
      let resultEntry: CryEntry | null = null;
      setPersonalCries((prev) =>
        prev
          .map((c) => {
            if (c.id !== id) return c;
            resultEntry = {
              ...c,
              occurredAt: safeDate.toISOString(),
              occurredAtMs: safeDate.getTime(),
              fuzzyTimeLabel: draft.fuzzyTimeLabel,
              cryTypes: [...draft.cryTypes],
              intensity: draft.intensity,
              triggers: draft.triggers.map((t) => t.trim()).filter(Boolean),
              location: draft.location?.trim() || null,
              mediaKind: draft.mediaTitle?.trim() ? draft.mediaKind ?? 'song' : draft.mediaKind,
              mediaTitle: draft.mediaTitle?.trim() || null,
              contextTags: [...draft.contextTags],
              note: draft.note?.trim() || null,
              updatedAt: nowIso,
            };
            return resultEntry;
          })
          .sort((a, b) => b.occurredAtMs - a.occurredAtMs)
      );
      if (!resultEntry) {
        throw new Error('Entry not found.');
      }
      return resultEntry;
    },
    [apiFetch, sampleMode, user]
  );

  const deleteCry = useCallback(
    async (id: string): Promise<void> => {
      if (sampleMode) {
        throw new Error('Preview mode is read-only.');
      }
      setErrorMessage(null);
      if (user) {
        await apiFetch(`/api/cries/${encodeURIComponent(id)}`, {
          method: 'DELETE',
        });
      }
      setPersonalCries((prev) => prev.filter((c) => c.id !== id));
    },
    [apiFetch, sampleMode, user]
  );

  const addVaultItem = useCallback(
    async (input: { kind: VaultKind; title: string; body: string; link?: string | null }): Promise<ComfortItem> => {
      if (sampleMode) {
        throw new Error('Preview mode is read-only.');
      }
      setErrorMessage(null);

      if (user) {
        const res = await apiFetch('/api/vault', {
          method: 'POST',
          body: JSON.stringify(input),
        });
        const created = res.item as ComfortItem;
        setPersonalVault((prev) => [created, ...prev]);
        return created;
      }

      let safeLink: string | null = null;
      if (input.link?.trim()) {
        try {
          const parsed = new URL(input.link.trim());
          if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
            safeLink = parsed.toString();
          }
        } catch {
          safeLink = null;
        }
      }

      const created: ComfortItem = {
        id: `vault-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        kind: input.kind,
        title: input.title.trim().slice(0, 80),
        body: input.body.trim().slice(0, 300),
        link: safeLink,
        createdAt: new Date().toISOString(),
      };
      setPersonalVault((prev) => [created, ...prev]);
      return created;
    },
    [apiFetch, sampleMode, user]
  );

  const updateVaultItem = useCallback(
    async (
      id: string,
      input: { kind: VaultKind; title: string; body: string; link?: string | null }
    ): Promise<ComfortItem> => {
      if (sampleMode) {
        throw new Error('Preview mode is read-only.');
      }
      setErrorMessage(null);
      if (user) {
        const res = await apiFetch(`/api/vault/${encodeURIComponent(id)}`, {
          method: 'PATCH',
          body: JSON.stringify(input),
        });
        const updated = res.item as ComfortItem;
        setPersonalVault((prev) => prev.map((item) => (item.id === id ? updated : item)));
        return updated;
      }

      let safeLink: string | null = null;
      if (input.link?.trim()) {
        try {
          const parsed = new URL(input.link.trim());
          if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
            safeLink = parsed.toString();
          }
        } catch {
          safeLink = null;
        }
      }

      let result: ComfortItem | null = null;
      setPersonalVault((prev) =>
        prev.map((item) => {
          if (item.id !== id) return item;
          result = {
            ...item,
            kind: input.kind,
            title: input.title.trim().slice(0, 80),
            body: input.body.trim().slice(0, 300),
            link: safeLink,
          };
          return result;
        })
      );
      if (!result) throw new Error('Item not found.');
      return result;
    },
    [apiFetch, sampleMode, user]
  );

  const deleteVaultItem = useCallback(
    async (id: string): Promise<void> => {
      if (sampleMode) {
        throw new Error('Preview mode is read-only.');
      }
      setErrorMessage(null);
      if (user) {
        await apiFetch(`/api/vault/${encodeURIComponent(id)}`, {
          method: 'DELETE',
        });
      }
      setPersonalVault((prev) => prev.filter((item) => item.id !== id));
    },
    [apiFetch, sampleMode, user]
  );

  const activeCries = useMemo(
    () => (sampleMode ? getSampleCries() : personalCries),
    [sampleMode, personalCries]
  );

  const activeVault = useMemo(
    () => (sampleMode ? SAMPLE_COMFORT_VAULT : personalVault),
    [sampleMode, personalVault]
  );

  const exportJson = useCallback(() => {
    const payload = {
      exportedAt: new Date().toISOString(),
      app: 'Bawler',
      cries: personalCries,
      comfortVault: personalVault,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bawler-diary-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }, [personalCries, personalVault]);

  const exportCsv = useCallback(() => {
    const header = [
      'Date',
      'Time',
      'Cry Kinds',
      'Intensity (1-4)',
      'Triggers',
      'Location',
      'Media Kind',
      'Media Title',
      'Context Tags',
      'Note',
    ];
    const escape = (val: string) => `"${val.replace(/"/g, '""')}"`;
    const rows = personalCries.map((c) => {
      const d = new Date(c.occurredAtMs);
      return [
        d.toISOString().slice(0, 10),
        d.toTimeString().slice(0, 5),
        c.cryTypes.join('; '),
        c.intensity ? String(c.intensity) : '',
        c.triggers.join('; '),
        c.location ?? '',
        c.mediaKind ?? '',
        c.mediaTitle ?? '',
        c.contextTags.join('; '),
        c.note ?? '',
      ]
        .map(escape)
        .join(',');
    });
    const csv = [header.map(escape).join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bawler-diary-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }, [personalCries]);

  return {
    user,
    preferences,
    authReady,
    loadingData,
    errorMessage,
    clearError: () => setErrorMessage(null),
    cries: activeCries,
    personalCriesCount: personalCries.length,
    vault: activeVault,
    sampleMode,
    setSampleMode,
    pendingLocalImportCount,
    signUp,
    signIn,
    updateProfile,
    signOut,
    importLocalToAccount,
    dismissLocalImport,
    addCry,
    updateCry,
    deleteCry,
    addVaultItem,
    updateVaultItem,
    deleteVaultItem,
    exportJson,
    exportCsv,
  };
}
