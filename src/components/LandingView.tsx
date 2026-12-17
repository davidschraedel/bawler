import { AmbientSilkBackdrop } from './AmbientSilkBackdrop.tsx';
import { BrandDropIcon } from './TeardropMark.tsx';

interface LandingViewProps {
  onOpenSignUp: () => void;
  onOpenSignIn: () => void;
  onContinueWithoutAccount: () => void;
  onPreviewSample: () => void;
}

/**
 * Minimal, borderless signed-out entry screen floating over Bawler's flowing
 * warm silk mesh. No cards, no marketing fluff, straight to entry actions.
 */
export function LandingView({
  onOpenSignUp,
  onOpenSignIn,
  onContinueWithoutAccount,
  onPreviewSample,
}: LandingViewProps) {
  return (
    <div className="relative min-h-screen bg-[#FDF8F5] text-[#3B262D] flex flex-col">
      <AmbientSilkBackdrop intensity="vivid" />

      <header className="relative z-10 w-full max-w-5xl mx-auto px-6 sm:px-10 h-20 flex items-center justify-between">
        <div className="inline-flex items-center gap-2 font-serif text-2xl font-medium tracking-tight text-[#3B262D]">
          <BrandDropIcon className="w-5 h-5 shrink-0" />
          <span>Bawler</span>
        </div>

        <button
          type="button"
          onClick={onOpenSignIn}
          className="min-h-[44px] px-4 py-2 rounded-full text-sm font-medium text-[#594048] hover:text-[#3B262D] transition-colors whitespace-nowrap"
        >
          Sign in
        </button>
      </header>

      <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-6 pb-20 text-center">
        <div className="max-w-xl mx-auto">
          <h1 className="font-serif text-5xl sm:text-7xl font-normal tracking-tight text-[#3B262D] leading-[1.06]">
            Bawler
          </h1>

          <p className="mt-4 text-base sm:text-lg text-[#6E535C]">
            Your private cry diary.
          </p>

          <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onOpenSignUp}
              className="min-h-[52px] px-8 py-3 rounded-full text-sm sm:text-base font-medium text-[#FFFDFB] bg-[#B5546C] hover:bg-[#8C3B50] active:scale-[0.98] transition-all shadow-md shadow-[#B5546C]/20 whitespace-nowrap"
            >
              Create account
            </button>
            <button
              type="button"
              onClick={onOpenSignIn}
              className="min-h-[52px] px-8 py-3 rounded-full text-sm sm:text-base font-medium text-[#3B262D] bg-[#FFFDFB]/80 backdrop-blur-sm border border-[#E7D3D0] hover:bg-[#FFFDFB] transition-colors whitespace-nowrap"
            >
              Sign in
            </button>
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs sm:text-sm text-[#785D66]">
            <button
              type="button"
              onClick={onContinueWithoutAccount}
              className="min-h-[40px] underline underline-offset-4 decoration-[#D7BCC4] hover:text-[#3B262D] transition-colors"
            >
              Continue without an account
            </button>
            <span className="text-[#CBB0B7]" aria-hidden="true">
              ·
            </span>
            <button
              type="button"
              onClick={onPreviewSample}
              className="min-h-[40px] underline underline-offset-4 decoration-[#D7BCC4] hover:text-[#3B262D] transition-colors"
            >
              Preview 2024–2026 diary
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
