import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { BarChart3, BookHeart, BookOpen, Check, Feather, User } from 'lucide-react';
import { AmbientSilkBackdrop } from './components/AmbientSilkBackdrop.tsx';
import { AuthModal } from './components/AuthModal.tsx';
import { ComfortVaultView } from './components/ComfortVaultView.tsx';
import { DeleteConfirmDialog } from './components/DeleteConfirmDialog.tsx';
import { DiaryView } from './components/DiaryView.tsx';
import { LandingView } from './components/LandingView.tsx';
import { LogView } from './components/LogView.tsx';
import { PostCryGlow } from './components/PostCryGlow.tsx';
import { PrintableSummaryModal } from './components/PrintableSummaryModal.tsx';
import { ProfileView } from './components/ProfileView.tsx';
import { BrandDropIcon } from './components/TeardropMark.tsx';
import { TrendsView } from './components/TrendsView.tsx';
import { useBawlerStore } from './hooks/useBawlerStore.ts';
import type { CryDraft, CryEntry, NavTab, UserProfile } from './types/bawler.ts';

const NAV_ITEMS: { id: Exclude<NavTab, 'profile'>; label: string; mobileLabel: string; icon: typeof Feather }[] = [
  { id: 'log', label: 'Log', mobileLabel: 'Log', icon: Feather },
  { id: 'trends', label: 'Trends', mobileLabel: 'Trends', icon: BarChart3 },
  { id: 'diary', label: 'Diary', mobileLabel: 'Diary', icon: BookOpen },
  { id: 'vault', label: 'Comfort Vault', mobileLabel: 'Vault', icon: BookHeart },
];

export default function App() {
  const store = useBawlerStore();
  const [activeTab, setActiveTab] = useState<NavTab>('log');
  const [guestMode, setGuestMode] = useState(false);
  const [previewFromLanding, setPreviewFromLanding] = useState(false);
  const [editingEntry, setEditingEntry] = useState<CryEntry | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CryEntry | null>(null);
  const [postCryGlowOpen, setPostCryGlowOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'login' | 'signup'>('signup');
  const [printSummaryYear, setPrintSummaryYear] = useState<number | null>(null);
  const [importingLocal, setImportingLocal] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
      toastTimerRef.current = null;
    }, 3600);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const handleOpenAuth = (mode: 'login' | 'signup') => {
    setAuthModalMode(mode);
    setAuthModalOpen(true);
  };

  const handleAuthSuccess = (kind: 'signup' | 'login', authedUser: UserProfile) => {
    // Always land cleanly on the user's own Log screen, never in sample data
    store.setSampleMode(false);
    setPreviewFromLanding(false);
    setActiveTab('log');
    if (kind === 'signup') {
      showToast(`Account created — welcome, ${authedUser.displayName}!`);
    } else {
      showToast(`Signed in as ${authedUser.displayName}.`);
    }
  };

  const handleExitPreview = () => {
    store.setSampleMode(false);
    setEditingEntry(null);
    setDeleteTarget(null);
    if (!store.user && previewFromLanding) {
      setGuestMode(false);
      setPreviewFromLanding(false);
    }
  };

  const handleSignOut = async () => {
    await store.signOut();
    setGuestMode(false);
    setPreviewFromLanding(false);
    setActiveTab('log');
    showToast('Signed out.');
  };

  const handleSaveCry = async (draft: CryDraft, editId?: string) => {
    if (store.sampleMode) return;
    if (editId) {
      await store.updateCry(editId, draft);
      setEditingEntry(null);
      showToast('Entry updated.');
      return;
    }
    await store.addCry(draft);
    if (store.preferences.showPostCryGlow) {
      // Data is already persisted — now show the whimsical post-cry glow
      setPostCryGlowOpen(true);
    } else {
      showToast('Saved to your diary.');
    }
  };

  const handleStartEdit = (entry: CryEntry) => {
    if (store.sampleMode) return;
    setEditingEntry(entry);
    setActiveTab('log');
  };

  const handleConfirmDelete = async () => {
    if (store.sampleMode || !deleteTarget) return;
    await store.deleteCry(deleteTarget.id);
    if (editingEntry?.id === deleteTarget.id) {
      setEditingEntry(null);
    }
    setDeleteTarget(null);
    showToast('Entry deleted.');
  };

  const handleImportLocal = async () => {
    setImportingLocal(true);
    try {
      await store.importLocalToAccount();
      showToast('Local entries synced to your account.');
    } finally {
      setImportingLocal(false);
    }
  };

  const deleteSummaryText = deleteTarget
    ? `${new Date(deleteTarget.occurredAtMs).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })}${deleteTarget.triggers.length > 0 ? ` · ${deleteTarget.triggers.join(', ')}` : ''}`
    : '';

  const showLanding = !store.user && !guestMode;

  const sharedAuthModal = (
    <AuthModal
      open={authModalOpen}
      initialMode={authModalMode}
      user={store.user}
      onClose={() => setAuthModalOpen(false)}
      onSignIn={store.signIn}
      onSignUp={store.signUp}
      onSignOut={handleSignOut}
      onAuthSuccess={handleAuthSuccess}
    />
  );

  const toastPortal =
    toastMessage && typeof document !== 'undefined'
      ? createPortal(
          <div
            role="status"
            aria-live="polite"
            className="no-print fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-[90] px-4 w-full max-w-sm pointer-events-none flex justify-center"
          >
            <div className="pointer-events-auto inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#3B262D] text-[#FFFDFB] text-xs sm:text-sm font-medium shadow-lg shadow-[#3B262D]/20">
              <Check className="w-4 h-4 text-[#F3C7CF] shrink-0" />
              <span>{toastMessage}</span>
            </div>
          </div>,
          document.body
        )
      : null;

  // Avoid flashing LandingView before session check finishes
  if (!store.authReady) {
    return (
      <div className="relative min-h-screen bg-[#FDF8F5]">
        <AmbientSilkBackdrop intensity="subtle" />
      </div>
    );
  }

  return (
    <>
      {showLanding ? (
        <LandingView
          onOpenSignUp={() => handleOpenAuth('signup')}
          onOpenSignIn={() => handleOpenAuth('login')}
          onContinueWithoutAccount={() => {
            store.setSampleMode(false);
            setPreviewFromLanding(false);
            setGuestMode(true);
            setActiveTab('log');
          }}
          onPreviewSample={() => {
            store.setSampleMode(true);
            setPreviewFromLanding(true);
            setGuestMode(true);
            setActiveTab('trends');
          }}
        />
      ) : (
        <div className="relative min-h-screen bg-[#FDF8F5] text-[#3B262D] flex flex-col">
          <AmbientSilkBackdrop intensity="subtle" />

          {/* Desktop 3-Zone Top Bar & Compact Mobile Top Bar */}
          <header className="no-print sticky top-0 z-30 bg-[#FDF8F5]/85 backdrop-blur-md border-b border-[#E7D3D0]">
            <div className="max-w-5xl mx-auto px-5 sm:px-8 h-14 md:h-16 flex items-center justify-between gap-6">
              {/* Zone 1: Brand Wordmark (+ Preview label when in sample mode) */}
              <div className="inline-flex items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setActiveTab('log')}
                  className="inline-flex items-center gap-2 font-serif text-xl sm:text-2xl font-medium tracking-tight text-[#3B262D] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#B5546C] rounded-lg"
                >
                  <BrandDropIcon className="w-5 h-5 shrink-0" />
                  <span>Bawler</span>
                </button>
                {store.sampleMode && (
                  <span className="border-l border-[#E7D3D0] pl-2.5 text-xs font-medium text-[#8C3B50] whitespace-nowrap">
                    Preview
                  </span>
                )}
              </div>

              {/* Zone 2: 4 Clean Single-Line Navigation Links (Desktop) */}
              <nav className="hidden md:flex items-center gap-7" aria-label="Main navigation">
                {NAV_ITEMS.map((item) => {
                  const active = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setActiveTab(item.id)}
                      className={`relative py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                        active ? 'text-[#8C3B50]' : 'text-[#785D66] hover:text-[#3B262D]'
                      }`}
                    >
                      {item.label}
                      {active && (
                        <span
                          className="absolute left-0 right-0 -bottom-1 h-[2px] rounded-full bg-[#B5546C]"
                          aria-hidden="true"
                        />
                      )}
                    </button>
                  );
                })}
              </nav>

              {/* Zone 3: Exit Preview (in preview), Profile (signed in), or Sign in (guest) */}
              <div className="flex items-center shrink-0">
                {store.sampleMode ? (
                  <button
                    type="button"
                    onClick={handleExitPreview}
                    className="min-h-[40px] inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs sm:text-sm font-medium text-[#FFFDFB] bg-[#B5546C] hover:bg-[#8C3B50] transition-colors whitespace-nowrap shrink-0"
                  >
                    Exit Preview
                  </button>
                ) : store.user ? (
                  <button
                    type="button"
                    onClick={() => setActiveTab('profile')}
                    aria-current={activeTab === 'profile' ? 'page' : undefined}
                    className={`min-h-[40px] inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 max-w-[170px] ${
                      activeTab === 'profile'
                        ? 'bg-[#B5546C] text-[#FFFDFB]'
                        : 'text-[#3B262D] bg-[#FFFDFB]/85 border border-[#E7D3D0] hover:bg-[#FFFDFB]'
                    }`}
                  >
                    <User
                      className={`w-3.5 h-3.5 shrink-0 ${
                        activeTab === 'profile' ? 'text-[#FFFDFB]' : 'text-[#B5546C]'
                      }`}
                    />
                    <span className="truncate">Profile</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleOpenAuth('login')}
                    className="min-h-[40px] inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs sm:text-sm font-medium text-[#3B262D] bg-[#FFFDFB]/85 border border-[#E7D3D0] hover:bg-[#FFFDFB] transition-colors whitespace-nowrap shrink-0"
                  >
                    <User className="w-3.5 h-3.5 text-[#B5546C] shrink-0" />
                    <span>Sign in</span>
                  </button>
                )}
              </div>
            </div>
          </header>

          {/* Open Borderless Content Canvas */}
          <main className="no-print relative z-10 flex-1 w-full max-w-5xl mx-auto px-5 sm:px-8 pt-8 pb-24 md:py-12">
            {/* Contextual Hairline Strips (only when active) */}
            {store.sampleMode && (
              <div className="mb-8 pb-4 border-b border-[#E7D3D0] flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm">
                <p className="text-[#594048]">
                  Read-only sample preview · 50 in 2024 · 62 in 2025 · 70 in 2026
                </p>
                <p className="text-xs text-[#785D66]">
                  Exit Preview above to sign in or try Bawler with your own diary.
                </p>
              </div>
            )}

            {store.user && store.pendingLocalImportCount > 0 && (
              <div className="mb-8 pb-4 border-b border-[#E7D3D0] flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm">
                <p className="text-[#594048]">
                  Sync <span className="font-medium tabular-nums">{store.pendingLocalImportCount}</span> local{' '}
                  {store.pendingLocalImportCount === 1 ? 'item' : 'items'} to your account?
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={store.dismissLocalImport}
                    className="min-h-[36px] px-3 py-1 rounded-full text-xs font-medium text-[#785D66] hover:text-[#3B262D] whitespace-nowrap"
                  >
                    Skip
                  </button>
                  <button
                    type="button"
                    onClick={handleImportLocal}
                    disabled={importingLocal}
                    className="min-h-[36px] px-4 py-1 rounded-full text-xs font-medium text-[#FFFDFB] bg-[#B5546C] hover:bg-[#8C3B50] disabled:opacity-60 whitespace-nowrap"
                  >
                    {importingLocal ? 'Syncing...' : 'Sync'}
                  </button>
                </div>
              </div>
            )}

            {store.errorMessage && (
              <div className="mb-8 pb-4 border-b border-[#B5546C]/40 flex items-center justify-between gap-3 text-xs sm:text-sm text-[#8C3B50]">
                <span>{store.errorMessage}</span>
                <button
                  type="button"
                  onClick={store.clearError}
                  className="font-medium underline hover:no-underline shrink-0"
                >
                  Dismiss
                </button>
              </div>
            )}

            {/* Active View */}
            {activeTab === 'log' && (
              <LogView
                cries={store.cries}
                sampleMode={store.sampleMode}
                defaultFuzzyTime={store.preferences.defaultFuzzyTime}
                editingEntry={editingEntry}
                onClearEditing={() => setEditingEntry(null)}
                onSaveCry={handleSaveCry}
                onEditEntry={handleStartEdit}
                onRequestDelete={(entry) => {
                  if (!store.sampleMode) setDeleteTarget(entry);
                }}
              />
            )}

            {activeTab === 'trends' && (
              <TrendsView
                cries={store.cries}
                sampleMode={store.sampleMode}
                defaultZoom={store.preferences.defaultTrendZoom}
                onEnableSampleMode={() => store.setSampleMode(true)}
                onOpenPrintSummary={(year) => setPrintSummaryYear(year)}
                onGoToLog={() => setActiveTab('log')}
              />
            )}

            {activeTab === 'diary' && (
              <DiaryView
                cries={store.cries}
                sampleMode={store.sampleMode}
                onToggleSampleMode={(next) => {
                  if (!next) {
                    handleExitPreview();
                  } else {
                    store.setSampleMode(true);
                  }
                }}
                onEditEntry={handleStartEdit}
                onRequestDelete={(entry) => {
                  if (!store.sampleMode) setDeleteTarget(entry);
                }}
                onExportJson={store.exportJson}
                onExportCsv={store.exportCsv}
                onOpenPrintSummary={(year) => setPrintSummaryYear(year)}
              />
            )}

            {activeTab === 'vault' && (
              <ComfortVaultView
                vault={store.vault}
                sampleMode={store.sampleMode}
                onAddVaultItem={store.addVaultItem}
                onUpdateVaultItem={store.updateVaultItem}
                onDeleteVaultItem={store.deleteVaultItem}
              />
            )}

            {activeTab === 'profile' && (
              <ProfileView
                user={store.user}
                preferences={store.preferences}
                criesCount={store.personalCriesCount}
                vaultCount={store.vault.length}
                sampleMode={store.sampleMode}
                onUpdateProfile={store.updateProfile}
                onOpenAuth={handleOpenAuth}
                onSignOut={handleSignOut}
                onToggleSampleMode={(next) => {
                  if (!next) {
                    handleExitPreview();
                  } else {
                    store.setSampleMode(true);
                  }
                }}
                onExportCsv={store.exportCsv}
                onExportJson={store.exportJson}
                onOpenPrintSummary={() => setPrintSummaryYear(new Date().getFullYear())}
              />
            )}
          </main>

          {/* Mobile Bottom Tab Bar (4 Evenly Spaced Tabs) */}
          <nav
            className="no-print md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#FFFDFB]/92 backdrop-blur-md border-t border-[#E7D3D0] pb-safe"
            aria-label="Mobile navigation"
          >
            <div className="grid grid-cols-4 items-center h-16">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveTab(item.id)}
                    className={`min-h-[48px] flex flex-col items-center justify-center gap-1 transition-colors ${
                      active ? 'text-[#8C3B50]' : 'text-[#785D66]'
                    }`}
                  >
                    <Icon className={`w-5 h-5 ${active ? 'stroke-[2.2]' : 'stroke-[1.7]'}`} />
                    <span className="text-[11px] font-medium leading-none">{item.mobileLabel}</span>
                  </button>
                );
              })}
            </div>
          </nav>

          {/* Whimsical Post-Cry Validation Glow (Portal, Above All Navbars) */}
          <PostCryGlow
            open={postCryGlowOpen}
            vault={store.vault}
            sampleMode={store.sampleMode}
            onAddVaultItem={store.addVaultItem}
            onOpenFullVault={() => setActiveTab('vault')}
            onDone={() => setPostCryGlowOpen(false)}
          />

          {/* Two-Step Double-Check Deletion Dialog (Portal) */}
          <DeleteConfirmDialog
            open={Boolean(deleteTarget)}
            entrySummary={deleteSummaryText}
            onCancel={() => setDeleteTarget(null)}
            onConfirmDelete={handleConfirmDelete}
          />

          {/* One-Page Printable Reflection / Therapist Summary (Portal) */}
          <PrintableSummaryModal
            open={printSummaryYear !== null}
            cries={store.cries}
            defaultYear={printSummaryYear ?? new Date().getFullYear()}
            userName={store.user?.displayName ?? null}
            onClose={() => setPrintSummaryYear(null)}
          />
        </div>
      )}

      {/* Single Persistent Account Modal (never unmounts mid-signup) */}
      {sharedAuthModal}

      {/* Non-intrusive Status Toast */}
      {toastPortal}
    </>
  );
}
