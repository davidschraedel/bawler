import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import {
  VAULT_KIND_META,
  type ComfortItem,
  type VaultKind,
} from '../types/bawler.ts';

interface ComfortVaultItemModalProps {
  open: boolean;
  editingItem?: ComfortItem | null;
  onClose: () => void;
  onSave: (
    input: { kind: VaultKind; title: string; body: string; link?: string | null },
    editId?: string
  ) => Promise<unknown>;
}

const VAULT_KINDS: VaultKind[] = ['text_from_friend', 'quote', 'reminder', 'song'];

/**
 * Clean portal modal overlay for adding or editing a Comfort Vault item.
 * Always renders above navigation bars and page content.
 */
export function ComfortVaultItemModal({
  open,
  editingItem = null,
  onClose,
  onSave,
}: ComfortVaultItemModalProps) {
  const [kind, setKind] = useState<VaultKind>('text_from_friend');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [link, setLink] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (editingItem) {
      setKind(editingItem.kind);
      setTitle(editingItem.title);
      setBody(editingItem.body);
      setLink(editingItem.link ?? '');
    } else {
      setKind('text_from_friend');
      setTitle('');
      setBody('');
      setLink('');
    }
  }, [open, editingItem]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !saving) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, saving, onClose]);

  if (!open || typeof document === 'undefined') return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !body.trim()) {
      setError('Please add both a title and a note.');
      return;
    }
    setError(null);
    setSaving(true);
    try {
      await onSave(
        {
          kind,
          title: title.trim(),
          body: body.trim(),
          link: link.trim() || null,
        },
        editingItem?.id
      );
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save this item.');
    } finally {
      setSaving(false);
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-[#3B262D]/40 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="vault-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !saving) onClose();
      }}
    >
      <div className="w-full max-w-lg rounded-3xl bg-[#FFFDFB] border border-[#E7D3D0] p-6 sm:p-8 shadow-2xl shadow-[#3B262D]/15 max-h-[90vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#9C7380]">Comfort Vault</p>
            <h2
              id="vault-modal-title"
              className="mt-1 font-serif text-2xl font-normal text-[#3B262D]"
            >
              {editingItem ? 'Edit comfort item' : 'Add to Comfort Vault'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="min-h-[42px] min-w-[42px] -mr-2 -mt-2 flex items-center justify-center rounded-full text-[#785D66] hover:bg-[#F8EDEB] hover:text-[#3B262D] transition-colors"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          <div>
            <label className="block text-xs font-medium text-[#785D66] mb-2">Type</label>
            <div className="flex flex-wrap gap-2">
              {VAULT_KINDS.map((k) => {
                const active = kind === k;
                return (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setKind(k)}
                    className={`min-h-[40px] px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-[#B5546C] text-[#FFFDFB]'
                        : 'bg-[#FDF8F5] border border-[#E7D3D0] text-[#594048] hover:bg-[#F8EDEB]'
                    }`}
                  >
                    {VAULT_KIND_META[k].label}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label htmlFor="vault-item-title" className="block text-xs font-medium text-[#3B262D] mb-1.5">
              Title
            </label>
            <input
              id="vault-item-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={
                kind === 'text_from_friend'
                  ? 'e.g. Maya, October 14'
                  : kind === 'song'
                  ? 'e.g. Daylight — Taylor Swift'
                  : kind === 'quote'
                  ? 'e.g. Nora Ephron'
                  : 'e.g. Note from past me'
              }
              maxLength={80}
              required
              autoFocus
              className="w-full min-h-[44px] rounded-2xl bg-[#FDF8F5] border border-[#E7D3D0] px-4 py-2.5 text-sm text-[#3B262D] placeholder:text-[#9C7380] focus:outline-none focus:border-[#B5546C]"
            />
          </div>

          <div>
            <label htmlFor="vault-item-body" className="block text-xs font-medium text-[#3B262D] mb-1.5">
              Message, lyric, or reminder
            </label>
            <textarea
              id="vault-item-body"
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Something gentle to return to whenever you need it..."
              maxLength={300}
              rows={4}
              required
              className="w-full rounded-2xl bg-[#FDF8F5] border border-[#E7D3D0] px-4 py-3 text-sm text-[#3B262D] placeholder:text-[#9C7380] focus:outline-none focus:border-[#B5546C] resize-y"
            />
          </div>

          <div>
            <label htmlFor="vault-item-link" className="block text-xs font-medium text-[#3B262D] mb-1.5">
              Link <span className="font-normal text-[#9C7380]">(optional)</span>
            </label>
            <input
              id="vault-item-link"
              type="url"
              value={link}
              onChange={(e) => setLink(e.target.value)}
              placeholder="https://open.spotify.com/..."
              maxLength={240}
              className="w-full min-h-[44px] rounded-2xl bg-[#FDF8F5] border border-[#E7D3D0] px-4 py-2.5 text-sm text-[#3B262D] placeholder:text-[#9C7380] focus:outline-none focus:border-[#B5546C]"
            />
          </div>

          {error && (
            <p className="text-xs text-[#8C3B50] bg-[#F8EDEB] rounded-xl px-3.5 py-2.5">
              {error}
            </p>
          )}

          <div className="pt-2 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="min-h-[44px] px-5 py-2.5 rounded-full text-sm font-medium text-[#785D66] hover:text-[#3B262D] transition-colors whitespace-nowrap"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="min-h-[44px] px-7 py-2.5 rounded-full text-sm font-medium text-[#FFFDFB] bg-[#B5546C] hover:bg-[#8C3B50] transition-colors disabled:opacity-60 whitespace-nowrap"
            >
              {saving ? 'Saving...' : editingItem ? 'Save changes' : 'Save to Vault'}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}
