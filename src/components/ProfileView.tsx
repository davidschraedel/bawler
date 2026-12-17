import { useEffect, useState } from 'react';
import { Check, Download, LogOut, Printer, User } from 'lucide-react';
import type {
  DefaultFuzzyTime,
  TrendZoom,
  UserPreferences,
  UserProfile,
} from '../types/bawler.ts';

interface ProfileViewProps {
  user: UserProfile | null;
  preferences: UserPreferences;
  criesCount: number;
  vaultCount: number;
  sampleMode: boolean;
  onUpdateProfile: (patch: {
    displayName?: string;
    preferences?: Partial<UserPreferences>;
  }) => Promise<UserProfile | null>;
  onOpenAuth: (mode: 'login' | 'signup') => void;
  onSignOut: () => Promise<void>;
  onToggleSampleMode: (next: boolean) => void;
  onExportCsv: () => void;
  onExportJson: () => void;
  onOpenPrintSummary: () => void;
}

const DEFAULT_TIME_OPTIONS: { id: DefaultFuzzyTime; label: string }[] = [
  { id: 'now', label: 'Right now' },
  { id: 'earlier_today', label: 'Earlier today' },
  { id: 'this_morning', label: 'This morning' },
  { id: 'last_night', label: 'Last night' },
];

const DEFAULT_ZOOM_OPTIONS: { id: TrendZoom; label: string }[] = [
  { id: 'weeks', label: 'Weeks' },
  { id: 'months', label: 'Months' },
  { id: 'year', label: 'Year' },
  { id: 'compare', label: 'Year vs. year' },
];

export function ProfileView({
  user,
  preferences,
  criesCount,
  vaultCount,
  sampleMode,
  onUpdateProfile,
  onOpenAuth,
  onSignOut,
  onToggleSampleMode,
  onExportCsv,
  onExportJson,
  onOpenPrintSummary,
}: ProfileViewProps) {
  const [displayName, setDisplayName] = useState(user?.displayName ?? '');
  const [savingName, setSavingName] = useState(false);
  const [nameSaved, setNameSaved] = useState(false);
  const [prefSavedNotice, setPrefSavedNotice] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    setDisplayName(user?.displayName ?? '');
  }, [user?.displayName]);

  const handleSaveName = async (e: React.FormEvent) => {
    e.preventDefault();
    if (sampleMode) return;
    const trimmed = displayName.trim();
    if (!trimmed) {
      setError('Please enter a name.');
      return;
    }
    setError(null);
    setSavingName(true);
    setNameSaved(false);
    try {
      await onUpdateProfile({ displayName: trimmed });
      setNameSaved(true);
      window.setTimeout(() => setNameSaved(false), 2600);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update your name.');
    } finally {
      setSavingName(false);
    }
  };

  const handleUpdatePreference = async (patch: Partial<UserPreferences>) => {
    if (sampleMode) return;
    setError(null);
    try {
      await onUpdateProfile({ preferences: patch });
      setPrefSavedNotice(true);
      window.setTimeout(() => setPrefSavedNotice(false), 2000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save preference.');
    }
  };

  const handleSignOutClick = async () => {
    setSigningOut(true);
    try {
      await onSignOut();
    } finally {
      setSigningOut(false);
    }
  };

  const memberSince = user?.createdAt
    ? new Date(user.createdAt).toLocaleDateString('en-US', {
        month: 'long',
        year: 'numeric',
      })
    : null;

  return (
    <div className="max-w-2xl mx-auto space-y-10">
      {/* Header */}
      <div className="pb-6 border-b border-[#E7D3D0]">
        <h1 className="font-serif text-3xl sm:text-4xl font-normal text-[#3B262D]">
          Profile &amp; Settings
        </h1>
        <p className="mt-1.5 text-sm text-[#785D66]">
          Manage your account, logging preferences, and personal diary exports.
        </p>
      </div>

      {error && (
        <p className="text-sm text-[#8C3B50] bg-[#F8EDEB] border border-[#E7D3D0] rounded-2xl px-4 py-3">
          {error}
        </p>
      )}

      {/* Account Section */}
      <section className="space-y-6 pb-10 border-b border-[#E7D3D0]">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-full bg-[#F8EDEB] border border-[#E7D3D0] flex items-center justify-center text-[#B5546C] font-serif text-xl">
              {user ? user.displayName.charAt(0).toUpperCase() : <User className="w-5 h-5" />}
            </div>
            <div>
              <h2 className="font-serif text-xl font-normal text-[#3B262D]">
                {user ? user.displayName : 'Local guest diary'}
              </h2>
              <p className="text-xs text-[#785D66] mt-0.5">
                {user
                  ? `${user.email}${memberSince ? ` · Joined ${memberSince}` : ''}`
                  : 'Entries are currently stored only on this browser.'}
              </p>
            </div>
          </div>

          <div className="text-xs text-[#785D66] tabular-nums">
            {criesCount} {criesCount === 1 ? 'cry' : 'cries'}
            <span className="mx-1.5 text-[#D7BCC4]" aria-hidden="true">
              ·
            </span>
            {vaultCount} vault {vaultCount === 1 ? 'item' : 'items'}
          </div>
        </div>

        {user ? (
          <div className="space-y-5">
            <form onSubmit={handleSaveName} className="space-y-2.5">
              <label htmlFor="profile-display-name" className="block text-xs font-medium text-[#785D66]">
                Display name
              </label>
              <div className="flex flex-wrap items-center gap-2.5">
                <input
                  id="profile-display-name"
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  disabled={sampleMode}
                  maxLength={40}
                  required
                  className="flex-1 min-w-[200px] min-h-[44px] rounded-2xl bg-[#FFFDFB]/90 border border-[#E7D3D0] px-4 py-2 text-sm text-[#3B262D] focus:outline-none focus:border-[#B5546C] disabled:opacity-50 disabled:cursor-not-allowed"
                />
                <button
                  type="submit"
                  disabled={sampleMode || savingName || displayName.trim() === user.displayName}
                  className="min-h-[44px] px-5 py-2 rounded-full text-sm font-medium text-[#FFFDFB] bg-[#B5546C] hover:bg-[#8C3B50] disabled:opacity-45 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
                >
                  {savingName ? 'Saving...' : 'Update name'}
                </button>
              </div>
              {nameSaved && (
                <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[#8C3B50]">
                  <Check className="w-3.5 h-3.5" />
                  Display name updated.
                </p>
              )}
            </form>

            <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-[#785D66]">
                Signed in privately with encrypted session storage.
              </p>
              <button
                type="button"
                onClick={handleSignOutClick}
                disabled={signingOut}
                className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2 rounded-full text-sm font-medium text-[#8C3B50] bg-[#F5E7E4]/80 hover:bg-[#EFE0DC] transition-colors disabled:opacity-60 whitespace-nowrap"
              >
                <LogOut className="w-4 h-4" />
                {signingOut ? 'Signing out...' : 'Sign out'}
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onOpenAuth('signup')}
              className="min-h-[44px] px-6 py-2.5 rounded-full text-sm font-medium text-[#FFFDFB] bg-[#B5546C] hover:bg-[#8C3B50] transition-colors whitespace-nowrap"
            >
              Create account
            </button>
            <button
              type="button"
              onClick={() => onOpenAuth('login')}
              className="min-h-[44px] px-6 py-2.5 rounded-full text-sm font-medium text-[#3B262D] bg-[#F5E7E4]/80 hover:bg-[#EFE0DC] transition-colors whitespace-nowrap"
            >
              Sign in
            </button>
          </div>
        )}
      </section>

      {/* Preferences Section */}
      <section className="space-y-7 pb-10 border-b border-[#E7D3D0]">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="font-serif text-2xl font-normal text-[#3B262D]">Preferences</h2>
          {prefSavedNotice && (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-[#8C3B50]">
              <Check className="w-3.5 h-3.5" />
              Saved
            </span>
          )}
        </div>

        {/* Default Log Time */}
        <div>
          <p className="text-sm font-medium text-[#3B262D]">Default time when logging a cry</p>
          <p className="mt-0.5 text-xs text-[#785D66]">
            Pre-selected timestamp option whenever you open the Log a cry screen.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {DEFAULT_TIME_OPTIONS.map((opt) => {
              const active = preferences.defaultFuzzyTime === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  disabled={sampleMode}
                  onClick={() => void handleUpdatePreference({ defaultFuzzyTime: opt.id })}
                  className={`min-h-[40px] px-4 py-1.5 rounded-full text-xs sm:text-sm font-medium transition-colors whitespace-nowrap disabled:opacity-45 disabled:cursor-not-allowed ${
                    active
                      ? 'bg-[#B5546C] text-[#FFFDFB]'
                      : 'bg-[#F5E7E4]/75 text-[#594048] hover:bg-[#EFE0DC]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Default Trends View */}
        <div>
          <p className="text-sm font-medium text-[#3B262D]">Default Trends view</p>
          <p className="mt-0.5 text-xs text-[#785D66]">
            Choose which timeframe opens first on the Trends tab.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {DEFAULT_ZOOM_OPTIONS.map((opt) => {
              const active = preferences.defaultTrendZoom === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  disabled={sampleMode}
                  onClick={() => void handleUpdatePreference({ defaultTrendZoom: opt.id })}
                  className={`min-h-[40px] px-4 py-1.5 rounded-full text-xs sm:text-sm font-medium transition-colors whitespace-nowrap disabled:opacity-45 disabled:cursor-not-allowed ${
                    active
                      ? 'bg-[#B5546C] text-[#FFFDFB]'
                      : 'bg-[#F5E7E4]/75 text-[#594048] hover:bg-[#EFE0DC]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Post-Cry Celebration Glow Toggle */}
        <div className="flex items-center justify-between gap-4 pt-2">
          <div>
            <p className="text-sm font-medium text-[#3B262D]">After-cry confirmation screen</p>
            <p className="mt-0.5 text-xs text-[#785D66]">
              Show the animated wavy &ldquo;It&apos;s good to feel&rdquo; screen after saving an entry.
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={preferences.showPostCryGlow}
            disabled={sampleMode}
            onClick={() =>
              void handleUpdatePreference({ showPostCryGlow: !preferences.showPostCryGlow })
            }
            className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-[#B5546C] disabled:opacity-45 disabled:cursor-not-allowed ${
              preferences.showPostCryGlow ? 'bg-[#B5546C]' : 'bg-[#D7BCC4]'
            }`}
          >
            <span
              className={`inline-block h-5 w-5 transform rounded-full bg-[#FFFDFB] shadow-xs transition-transform ${
                preferences.showPostCryGlow ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>
      </section>

      {/* Data, Exports & Sample Preview */}
      <section className="space-y-5">
        <h2 className="font-serif text-2xl font-normal text-[#3B262D]">Diary data &amp; preview</h2>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onOpenPrintSummary}
            className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs sm:text-sm font-medium text-[#3B262D] bg-[#F5E7E4]/80 hover:bg-[#EFE0DC] transition-colors whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5 text-[#B5546C]" />
            Print summary
          </button>

          <button
            type="button"
            onClick={onExportCsv}
            disabled={sampleMode}
            className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs sm:text-sm font-medium text-[#3B262D] bg-[#F5E7E4]/80 hover:bg-[#EFE0DC] disabled:opacity-45 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5 text-[#B5546C]" />
            Export CSV
          </button>

          <button
            type="button"
            onClick={onExportJson}
            disabled={sampleMode}
            className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs sm:text-sm font-medium text-[#3B262D] bg-[#F5E7E4]/80 hover:bg-[#EFE0DC] disabled:opacity-45 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5 text-[#B5546C]" />
            Export JSON
          </button>
        </div>

        <div className="pt-4 border-t border-[#E7D3D0]/70 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-[#3B262D]">2024–2026 sample diary preview</p>
            <p className="mt-0.5 text-xs text-[#785D66]">
              Explore Bawler with realistic multi-year sample entries without changing your own data.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onToggleSampleMode(!sampleMode)}
            className={`min-h-[42px] px-5 py-2 rounded-full text-xs sm:text-sm font-medium transition-colors whitespace-nowrap ${
              sampleMode
                ? 'bg-[#B5546C] text-[#FFFDFB] hover:bg-[#8C3B50]'
                : 'bg-[#F5E7E4]/80 text-[#3B262D] hover:bg-[#EFE0DC]'
            }`}
          >
            {sampleMode ? 'Exit Preview' : 'Preview sample diary'}
          </button>
        </div>
      </section>
    </div>
  );
}
