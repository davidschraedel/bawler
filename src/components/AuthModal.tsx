import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, Eye, EyeOff, LogOut, X } from 'lucide-react';
import type { UserProfile } from '../types/bawler.ts';

interface AuthModalProps {
  open: boolean;
  initialMode?: 'login' | 'signup';
  user: UserProfile | null;
  onClose: () => void;
  onSignIn: (email: string, password: string) => Promise<UserProfile>;
  onSignUp: (email: string, password: string, displayName: string) => Promise<UserProfile>;
  onSignOut: () => Promise<void>;
  onAuthSuccess?: (kind: 'signup' | 'login', user: UserProfile) => void;
}

export function AuthModal({
  open,
  initialMode = 'signup',
  user,
  onClose,
  onSignIn,
  onSignUp,
  onSignOut,
  onAuthSuccess,
}: AuthModalProps) {
  const [mode, setMode] = useState<'login' | 'signup'>(initialMode);
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [createdUser, setCreatedUser] = useState<UserProfile | null>(null);

  useEffect(() => {
    if (open) {
      setMode(initialMode);
      setError(null);
      setShowPassword(false);
      setCreatedUser(null);
    }
  }, [open, initialMode]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !busy) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, busy, onClose]);

  if (!open || typeof document === 'undefined') return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      if (mode === 'signup') {
        const signedUpUser = await onSignUp(email.trim(), password, displayName.trim());
        setEmail('');
        setPassword('');
        setDisplayName('');
        setCreatedUser(signedUpUser);
        onAuthSuccess?.('signup', signedUpUser);
      } else {
        const signedInUser = await onSignIn(email.trim(), password);
        setEmail('');
        setPassword('');
        setDisplayName('');
        onAuthSuccess?.('login', signedInUser);
        onClose();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.');
    } finally {
      setBusy(false);
    }
  };

  const handleSignOut = async () => {
    setBusy(true);
    try {
      await onSignOut();
      onClose();
    } finally {
      setBusy(false);
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-[#3B262D]/40 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !busy) onClose();
      }}
    >
      <div className="w-full max-w-md rounded-3xl bg-[#FFFDFB] border border-[#E7D3D0] p-6 sm:p-8 shadow-2xl shadow-[#3B262D]/15">
        {createdUser ? (
          <div className="text-center py-2">
            <div className="mx-auto w-12 h-12 rounded-full bg-[#F8EDEB] border border-[#E7D3D0] flex items-center justify-center text-[#B5546C]">
              <Check className="w-6 h-6 stroke-[2.2]" />
            </div>
            <p className="mt-4 text-xs font-medium text-[#8C3B50]">Account created</p>
            <h2
              id="auth-modal-title"
              className="mt-1.5 font-serif text-2xl sm:text-3xl font-normal text-[#3B262D]"
            >
              Welcome, {createdUser.displayName}
            </h2>
            <p className="mt-2.5 text-sm text-[#785D66] leading-relaxed">
              You&apos;re signed in as <span className="font-medium text-[#3B262D]">{createdUser.email}</span>. Your private cry diary is ready.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-7 w-full min-h-[48px] rounded-full text-sm font-medium text-[#FFFDFB] bg-[#B5546C] hover:bg-[#8C3B50] transition-colors"
            >
              Start using Bawler
            </button>
          </div>
        ) : (
          <>
            <div className="flex items-start justify-between gap-4">
              <h2 id="auth-modal-title" className="font-serif text-2xl font-normal text-[#3B262D]">
                {user ? user.displayName : mode === 'signup' ? 'Create account' : 'Sign in'}
              </h2>
              <button
                type="button"
                onClick={onClose}
                className="min-h-[42px] min-w-[42px] -mr-2 -mt-2 flex items-center justify-center rounded-full text-[#785D66] hover:bg-[#F8EDEB]"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {user ? (
              <div className="mt-5 space-y-6">
                <div className="py-3 border-y border-[#E7D3D0]/80">
                  <p className="text-sm font-medium text-[#3B262D]">{user.displayName}</p>
                  <p className="text-xs text-[#785D66] mt-0.5">{user.email}</p>
                </div>
                <div className="flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={onClose}
                    className="min-h-[44px] px-5 py-2.5 rounded-full text-sm font-medium text-[#785D66] hover:text-[#3B262D]"
                  >
                    Close
                  </button>
                  <button
                    type="button"
                    onClick={handleSignOut}
                    disabled={busy}
                    className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-medium text-[#FFFDFB] bg-[#8C3B50] hover:bg-[#6E2C3E] disabled:opacity-60"
                  >
                    <LogOut className="w-4 h-4" />
                    {busy ? 'Signing out...' : 'Sign out'}
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="mt-5 flex items-center gap-1 p-1 rounded-full bg-[#F8EDEB]">
                  <button
                    type="button"
                    onClick={() => {
                      setMode('signup');
                      setError(null);
                    }}
                    className={`flex-1 min-h-[40px] rounded-full text-xs font-medium transition-colors ${
                      mode === 'signup'
                        ? 'bg-[#FFFDFB] text-[#3B262D] shadow-xs'
                        : 'text-[#785D66] hover:text-[#3B262D]'
                    }`}
                  >
                    Create account
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMode('login');
                      setError(null);
                    }}
                    className={`flex-1 min-h-[40px] rounded-full text-xs font-medium transition-colors ${
                      mode === 'login'
                        ? 'bg-[#FFFDFB] text-[#3B262D] shadow-xs'
                        : 'text-[#785D66] hover:text-[#3B262D]'
                    }`}
                  >
                    Sign in
                  </button>
                </div>

                <form onSubmit={handleSubmit} className="mt-5 space-y-4">
                  {mode === 'signup' && (
                    <div>
                      <label htmlFor="auth-name" className="block text-xs font-medium text-[#3B262D] mb-1.5">
                        Name
                      </label>
                      <input
                        id="auth-name"
                        type="text"
                        value={displayName}
                        onChange={(e) => setDisplayName(e.target.value)}
                        placeholder="First name or nickname"
                        maxLength={40}
                        required
                        className="w-full min-h-[44px] rounded-2xl bg-[#FDF8F5] border border-[#E7D3D0] px-4 py-2.5 text-sm text-[#3B262D] placeholder:text-[#9C7380] focus:outline-none focus:border-[#B5546C]"
                      />
                    </div>
                  )}

                  <div>
                    <label htmlFor="auth-email" className="block text-xs font-medium text-[#3B262D] mb-1.5">
                      Email
                    </label>
                    <input
                      id="auth-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      autoComplete="email"
                      required
                      className="w-full min-h-[44px] rounded-2xl bg-[#FDF8F5] border border-[#E7D3D0] px-4 py-2.5 text-sm text-[#3B262D] placeholder:text-[#9C7380] focus:outline-none focus:border-[#B5546C]"
                    />
                  </div>

                  <div>
                    <label htmlFor="auth-password" className="block text-xs font-medium text-[#3B262D] mb-1.5">
                      Password
                    </label>
                    <div className="relative">
                      <input
                        id="auth-password"
                        type={showPassword ? 'text' : 'password'}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder={mode === 'signup' ? 'At least 8 characters' : 'Your password'}
                        autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                        minLength={mode === 'signup' ? 8 : 1}
                        required
                        className="w-full min-h-[44px] rounded-2xl bg-[#FDF8F5] border border-[#E7D3D0] pl-4 pr-12 py-2.5 text-sm text-[#3B262D] placeholder:text-[#9C7380] focus:outline-none focus:border-[#B5546C]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((s) => !s)}
                        className="absolute right-1.5 top-1/2 -translate-y-1/2 min-h-[38px] min-w-[38px] flex items-center justify-center rounded-full text-[#785D66] hover:text-[#3B262D]"
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  {error && (
                    <p className="text-xs text-[#8C3B50] bg-[#F8EDEB] rounded-xl px-3.5 py-2.5 leading-relaxed">
                      {error}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={busy}
                    className="w-full min-h-[48px] rounded-full text-sm font-medium text-[#FFFDFB] bg-[#B5546C] hover:bg-[#8C3B50] transition-colors disabled:opacity-60"
                  >
                    {busy ? 'Please wait...' : mode === 'signup' ? 'Create account' : 'Sign in'}
                  </button>
                </form>
              </>
            )}
          </>
        )}
      </div>
    </div>,
    document.body
  );
}
