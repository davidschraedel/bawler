import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

interface DeleteConfirmDialogProps {
  open: boolean;
  entrySummary: string;
  onCancel: () => void;
  onConfirmDelete: () => Promise<void> | void;
}

/**
 * Intentional two-step "Are you sure?" double-check confirmation dialog
 * so personal diary memories are never deleted accidentally.
 */
export function DeleteConfirmDialog({
  open,
  entrySummary,
  onCancel,
  onConfirmDelete,
}: DeleteConfirmDialogProps) {
  const [step, setStep] = useState<1 | 2>(1);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open) {
      setStep(1);
      setBusy(false);
    }
  }, [open]);

  if (!open || typeof document === 'undefined') return null;

  const handleFinalDelete = async () => {
    setBusy(true);
    try {
      await onConfirmDelete();
    } finally {
      setBusy(false);
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-[#3B262D]/35 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-confirm-title"
    >
      <div className="w-full max-w-md rounded-3xl bg-[#FFFDFB] border border-[#EBD9D6] p-6 sm:p-8 shadow-xl shadow-[#3B262D]/10">
        <div className="flex items-start justify-between gap-4">
          <p className="text-xs font-medium text-[#9C7380]">
            {step === 1 ? 'Step 1 of 2 · Confirm deletion' : 'Step 2 of 2 · Final check'}
          </p>
          <button
            type="button"
            onClick={onCancel}
            className="min-h-[44px] min-w-[44px] -mr-2 -mt-2 flex items-center justify-center rounded-full text-[#785D66] hover:bg-[#F8EDEB] hover:text-[#3B262D] transition-colors"
            aria-label="Close dialog"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <h3
          id="delete-confirm-title"
          className="mt-2 font-serif text-2xl font-medium text-[#3B262D] leading-snug"
        >
          {step === 1
            ? 'Are you sure you want to delete this entry?'
            : 'Are you really sure?'}
        </h3>

        <p className="mt-3 text-sm text-[#785D66] leading-relaxed">
          {step === 1
            ? `You are about to remove "${entrySummary}" from your diary.`
            : 'This permanently deletes this cry log and any note attached to it. There is no undo.'}
        </p>

        <div className="mt-7 flex flex-wrap items-center justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            disabled={busy}
            className="min-h-[44px] px-5 py-2.5 rounded-full text-sm font-medium text-[#3B262D] bg-[#F8EDEB] hover:bg-[#F0DFDC] transition-colors whitespace-nowrap"
          >
            {step === 1 ? 'Cancel' : 'Keep it'}
          </button>

          {step === 1 ? (
            <button
              type="button"
              onClick={() => setStep(2)}
              className="min-h-[44px] px-5 py-2.5 rounded-full text-sm font-medium text-[#FFFDFB] bg-[#9C7380] hover:bg-[#8C3B50] transition-colors whitespace-nowrap"
            >
              Yes, continue
            </button>
          ) : (
            <button
              type="button"
              onClick={handleFinalDelete}
              disabled={busy}
              className="min-h-[44px] px-5 py-2.5 rounded-full text-sm font-medium text-[#FFFDFB] bg-[#8C3B50] hover:bg-[#6E2C3E] transition-colors disabled:opacity-60 whitespace-nowrap"
            >
              {busy ? 'Deleting...' : 'Yes, delete permanently'}
            </button>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
