import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { BookHeart, ExternalLink, Plus, X } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import {
  VAULT_KIND_META,
  type ComfortItem,
  type VaultKind,
} from '../types/bawler.ts';
import { ComfortVaultItemModal } from './ComfortVaultItemModal.tsx';
import { BrandDropIcon } from './TeardropMark.tsx';

const VALIDATION_LINES = [
  "It's good to feel. Great work.",
  "You let it out. It's good to feel.",
];

interface PostCryGlowProps {
  open: boolean;
  vault: ComfortItem[];
  sampleMode: boolean;
  onAddVaultItem: (input: { kind: VaultKind; title: string; body: string; link?: string | null }) => Promise<unknown>;
  onOpenFullVault: () => void;
  onDone: () => void;
}

/**
 * Whimsical, grounded post-cry validation beat rendered via portal above all navbars.
 * Features layered animated silk waves, soft drifting aurora ribbons, and floating shimmer motes.
 * Data is already saved before this screen appears so exiting loses nothing.
 */
export function PostCryGlow({
  open,
  vault,
  sampleMode,
  onAddVaultItem,
  onOpenFullVault,
  onDone,
}: PostCryGlowProps) {
  const [vaultPeekOpen, setVaultPeekOpen] = useState(false);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const prefersReducedMotion = useReducedMotion();

  const headline = useMemo(() => {
    const idx = Math.floor(Date.now() / 60000) % VALIDATION_LINES.length;
    return VALIDATION_LINES[idx];
  }, [open]);

  useEffect(() => {
    if (!open) {
      setVaultPeekOpen(false);
      setAddModalOpen(false);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !addModalOpen) {
        if (vaultPeekOpen) {
          setVaultPeekOpen(false);
        } else {
          onDone();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, addModalOpen, vaultPeekOpen, onDone]);

  if (!open || typeof document === 'undefined') return null;

  return createPortal(
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: prefersReducedMotion ? 0 : 0.65, ease: [0.37, 0, 0.63, 1] }}
      className="fixed inset-0 z-[70] flex items-center justify-center overflow-y-auto bg-[#FDF6F2]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="post-cry-heading"
    >
      {/* Whimsical Animated Soft Wavy Gradient Background */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
        {/* Dreamy breathing aurora gradients */}
        <div
          className="whimsy-aurora-a absolute -top-[20%] -left-[12%] h-[78vh] w-[78vw] rounded-full blur-[90px]"
          style={{
            background:
              'radial-gradient(circle at 40% 42%, rgba(244, 180, 198, 0.85), rgba(252, 214, 196, 0.55) 48%, rgba(253, 246, 242, 0) 76%)',
          }}
        />
        <div
          className="whimsy-aurora-b absolute -top-[12%] -right-[16%] h-[74vh] w-[72vw] rounded-full blur-[95px]"
          style={{
            background:
              'radial-gradient(circle at 52% 45%, rgba(253, 218, 174, 0.78), rgba(245, 206, 224, 0.55) 46%, rgba(253, 246, 242, 0) 76%)',
          }}
        />
        <div
          className="whimsy-aurora-a absolute -bottom-[24%] left-[12%] h-[70vh] w-[76vw] rounded-full blur-[100px]"
          style={{
            background:
              'radial-gradient(circle at 48% 50%, rgba(214, 152, 186, 0.45), rgba(206, 216, 240, 0.42) 50%, rgba(253, 246, 242, 0) 78%)',
          }}
        />

        {/* Undulating translucent silk wave ribbons */}
        <svg
          className="whimsy-wave-1 absolute bottom-[-4%] left-0 w-[135%] h-[58vh] opacity-75"
          viewBox="0 0 1440 420"
          preserveAspectRatio="none"
        >
          <defs>
            <linearGradient id="postCryWave1" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#F5B8C8" stopOpacity="0.45" />
              <stop offset="38%" stopColor="#FBD8B8" stopOpacity="0.42" />
              <stop offset="72%" stopColor="#E4BFE0" stopOpacity="0.38" />
              <stop offset="100%" stopColor="#F5B8C8" stopOpacity="0.45" />
            </linearGradient>
          </defs>
          <path
            d="M0,190 C220,90 420,290 720,175 C1020,60 1220,260 1440,150 L1440,420 L0,420 Z"
            fill="url(#postCryWave1)"
          />
        </svg>

        <svg
          className="whimsy-wave-2 absolute bottom-[-8%] left-0 w-[135%] h-[50vh] opacity-80"
          viewBox="0 0 1440 420"
          preserveAspectRatio="none"
        >
          <defs>
            <linearGradient id="postCryWave2" x1="100%" y1="0%" x2="0%" y2="0%">
              <stop offset="0%" stopColor="#FCE0C4" stopOpacity="0.52" />
              <stop offset="45%" stopColor="#F3C2D0" stopOpacity="0.48" />
              <stop offset="85%" stopColor="#D6DDF0" stopOpacity="0.38" />
              <stop offset="100%" stopColor="#FCE0C4" stopOpacity="0.52" />
            </linearGradient>
          </defs>
          <path
            d="M0,220 C260,310 490,110 780,210 C1060,305 1260,120 1440,210 L1440,420 L0,420 Z"
            fill="url(#postCryWave2)"
          />
        </svg>

        <svg
          className="whimsy-wave-3 absolute top-[-6%] left-0 w-[135%] h-[42vh] opacity-65"
          viewBox="0 0 1440 360"
          preserveAspectRatio="none"
        >
          <defs>
            <linearGradient id="postCryWaveTop" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#FBE5D0" stopOpacity="0.5" />
              <stop offset="50%" stopColor="#F4C5D3" stopOpacity="0.42" />
              <stop offset="100%" stopColor="#E1D6EE" stopOpacity="0.36" />
            </linearGradient>
          </defs>
          <path
            d="M0,0 L1440,0 L1440,165 C1210,250 960,95 690,185 C420,275 210,120 0,200 Z"
            fill="url(#postCryWaveTop)"
          />
        </svg>

        {/* Soft luminous drifting motes */}
        <span
          className="whimsy-mote absolute left-[18%] top-[28%] h-3 w-3 rounded-full bg-[#FFFDFB]/80 blur-[1px]"
          style={{ animationDelay: '0s', animationDuration: '6.5s' }}
        />
        <span
          className="whimsy-mote absolute left-[76%] top-[24%] h-2.5 w-2.5 rounded-full bg-[#FBE6C9]/90 blur-[1px]"
          style={{ animationDelay: '1.8s', animationDuration: '8s' }}
        />
        <span
          className="whimsy-mote absolute left-[30%] bottom-[28%] h-4 w-4 rounded-full bg-[#FFFDFB]/70 blur-[2px]"
          style={{ animationDelay: '0.9s', animationDuration: '7.5s' }}
        />
        <span
          className="whimsy-mote absolute right-[22%] bottom-[24%] h-3.5 w-3.5 rounded-full bg-[#F7CFD9]/85 blur-[1.5px]"
          style={{ animationDelay: '2.5s', animationDuration: '9s' }}
        />
        <span
          className="whimsy-mote absolute left-[52%] top-[16%] h-2 w-2 rounded-full bg-[#FFFDFB]/85 blur-[0.5px]"
          style={{ animationDelay: '1.2s', animationDuration: '6s' }}
        />
      </div>

      {/* Centered Serene Validation Content — Balanced Overlapping Breath */}
      <div className="relative z-10 w-full max-w-xl px-6 py-12 my-auto text-center">
        <motion.div
          initial={{ opacity: 0, y: prefersReducedMotion ? 0 : 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{
            delay: prefersReducedMotion ? 0 : 0.3,
            duration: prefersReducedMotion ? 0 : 1.35,
            ease: [0.37, 0.05, 0.25, 1],
          }}
        >
          <div className="mx-auto mb-5 w-11 h-11 rounded-full bg-[#FFFDFB]/85 shadow-xs flex items-center justify-center">
            <BrandDropIcon className="w-5 h-5" />
          </div>
          <p className="text-xs font-medium text-[#8C3B50] tracking-wide">Saved to your diary</p>
        </motion.div>

        <motion.h2
          id="post-cry-heading"
          initial={{ opacity: 0, y: prefersReducedMotion ? 0 : 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{
            delay: prefersReducedMotion ? 0 : 0.75,
            duration: prefersReducedMotion ? 0 : 1.45,
            ease: [0.37, 0.05, 0.25, 1],
          }}
          className="mt-4 font-serif text-4xl sm:text-5xl font-normal text-[#3B262D] leading-tight"
        >
          {headline}
        </motion.h2>

        <motion.div
          initial={{ opacity: 0, y: prefersReducedMotion ? 0 : 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{
            delay: prefersReducedMotion ? 0 : 1.2,
            duration: prefersReducedMotion ? 0 : 1.45,
            ease: [0.37, 0.05, 0.25, 1],
          }}
          className="mt-10 flex flex-wrap items-center justify-center gap-3"
        >
          <button
            type="button"
            onClick={() => setVaultPeekOpen(true)}
            className="min-h-[48px] inline-flex items-center gap-2 px-6 py-3 rounded-full text-sm font-medium text-[#3B262D] bg-[#FFFDFB]/85 backdrop-blur-md hover:bg-[#FFFDFB] transition-colors whitespace-nowrap shadow-xs"
          >
            <BookHeart className="w-4 h-4 text-[#B5546C]" />
            Peek Comfort Vault
          </button>

          <button
            type="button"
            onClick={onDone}
            className="min-h-[48px] px-9 py-3 rounded-full text-sm font-medium text-[#FFFDFB] bg-[#B5546C] hover:bg-[#8C3B50] active:scale-[0.98] transition-all shadow-md shadow-[#B5546C]/20 whitespace-nowrap"
          >
            Done
          </button>
        </motion.div>
      </div>

      {/* Comfort Vault Peek Modal Overlay (instead of inline expansion) */}
      {vaultPeekOpen && (
        <div
          className="fixed inset-0 z-[75] flex items-center justify-center bg-[#3B262D]/35 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="vault-peek-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setVaultPeekOpen(false);
          }}
        >
          <div className="w-full max-w-lg rounded-3xl bg-[#FFFDFB] border border-[#E7D3D0] p-6 sm:p-8 shadow-2xl max-h-[82vh] flex flex-col">
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#E7D3D0]/80">
              <div>
                <h3 id="vault-peek-title" className="font-serif text-2xl font-normal text-[#3B262D]">
                  Comfort Vault
                </h3>
                <p className="mt-0.5 text-xs text-[#785D66]">
                  Kind reminders, lyrics, and notes saved for soft landings.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setVaultPeekOpen(false)}
                className="min-h-[40px] min-w-[40px] -mr-2 -mt-1 flex items-center justify-center rounded-full text-[#785D66] hover:bg-[#F8EDEB]"
                aria-label="Close Comfort Vault"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto py-2">
              {vault.length === 0 ? (
                <p className="py-8 text-sm text-[#9C7380]/75 text-center">
                  No comfort items saved yet.
                </p>
              ) : (
                <div className="divide-y divide-[#E7D3D0]/75">
                  {vault.map((item) => (
                    <div key={item.id} className="py-4">
                      <div className="flex items-baseline justify-between gap-3">
                        <h4 className="font-serif text-base font-medium text-[#3B262D]">{item.title}</h4>
                        <span className="text-xs text-[#9C7380] shrink-0">
                          {VAULT_KIND_META[item.kind].label}
                        </span>
                      </div>
                      <p className="mt-1 text-sm text-[#594048] leading-relaxed">{item.body}</p>
                      {item.link && (
                        <a
                          href={item.link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-[#B5546C] hover:text-[#8C3B50]"
                        >
                          Open link
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="pt-4 border-t border-[#E7D3D0]/80 flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  setVaultPeekOpen(false);
                  onDone();
                  onOpenFullVault();
                }}
                className="min-h-[40px] text-xs font-medium text-[#8C3B50] hover:text-[#3B262D] underline underline-offset-4 decoration-[#D7BCC4]"
              >
                Go to Comfort Vault tab
              </button>

              {!sampleMode && (
                <button
                  type="button"
                  onClick={() => setAddModalOpen(true)}
                  className="min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-medium text-[#FFFDFB] bg-[#B5546C] hover:bg-[#8C3B50] transition-colors whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add item
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Dedicated Modal Overlay for Adding a Comfort Vault Item */}
      <ComfortVaultItemModal
        open={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        onSave={async (input) => {
          await onAddVaultItem(input);
        }}
      />
    </motion.div>,
    document.body
  );
}
