import { useMemo, useState } from 'react';
import { BookHeart, ExternalLink, Pencil, Plus, Trash2 } from 'lucide-react';
import {
  VAULT_KIND_META,
  type ComfortItem,
  type VaultKind,
} from '../types/bawler.ts';
import { ComfortVaultItemModal } from './ComfortVaultItemModal.tsx';

interface ComfortVaultViewProps {
  vault: ComfortItem[];
  sampleMode: boolean;
  onAddVaultItem: (input: { kind: VaultKind; title: string; body: string; link?: string | null }) => Promise<unknown>;
  onUpdateVaultItem: (
    id: string,
    input: { kind: VaultKind; title: string; body: string; link?: string | null }
  ) => Promise<unknown>;
  onDeleteVaultItem: (id: string) => Promise<void>;
}

const VAULT_FILTERS: { id: 'all' | VaultKind; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'text_from_friend', label: 'Texts from friends' },
  { id: 'quote', label: 'Quotes & lyrics' },
  { id: 'reminder', label: 'Reminders' },
  { id: 'song', label: 'Comfort songs' },
];

export function ComfortVaultView({
  vault,
  sampleMode,
  onAddVaultItem,
  onUpdateVaultItem,
  onDeleteVaultItem,
}: ComfortVaultViewProps) {
  const [kindFilter, setKindFilter] = useState<'all' | VaultKind>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<ComfortItem | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const filteredItems = useMemo(() => {
    if (kindFilter === 'all') return vault;
    return vault.filter((item) => item.kind === kindFilter);
  }, [vault, kindFilter]);

  const handleOpenAdd = () => {
    if (sampleMode) return;
    setEditingItem(null);
    setModalOpen(true);
  };

  const handleOpenEdit = (item: ComfortItem) => {
    if (sampleMode) return;
    setEditingItem(item);
    setModalOpen(true);
  };

  const handleSave = async (
    input: { kind: VaultKind; title: string; body: string; link?: string | null },
    editId?: string
  ) => {
    if (sampleMode) return;
    if (editId) {
      await onUpdateVaultItem(editId, input);
    } else {
      await onAddVaultItem(input);
    }
  };

  return (
    <div className="space-y-8">
      {/* Header Row */}
      <div className="flex flex-wrap items-end justify-between gap-4 pb-6 border-b border-[#E7D3D0]/80">
        <div>
          <h1 className="font-serif text-3xl sm:text-4xl font-normal text-[#3B262D]">
            Comfort Vault
          </h1>
          <p className="mt-1.5 text-sm text-[#785D66] max-w-xl">
            Kind texts, lyrics, reminders, and comfort songs — kept in one quiet place for whenever you need a soft landing.
          </p>
        </div>

        <button
          type="button"
          onClick={handleOpenAdd}
          disabled={sampleMode}
          title={sampleMode ? 'Adding items is disabled in preview mode' : undefined}
          className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-medium text-[#FFFDFB] bg-[#B5546C] hover:bg-[#8C3B50] active:scale-[0.98] transition-all shadow-sm whitespace-nowrap disabled:bg-[#D7BCC4] disabled:text-[#FFFDFB]/85 disabled:hover:bg-[#D7BCC4] disabled:shadow-none disabled:cursor-not-allowed disabled:active:scale-100"
        >
          <Plus className="w-4 h-4" />
          Add to Vault
        </button>
      </div>

      {/* Borderless Category Filter Strip */}
      <div className="flex flex-wrap items-center gap-1.5">
        {VAULT_FILTERS.map((f) => {
          const active = kindFilter === f.id;
          const count =
            f.id === 'all' ? vault.length : vault.filter((item) => item.kind === f.id).length;
          return (
            <button
              key={f.id}
              type="button"
              onClick={() => setKindFilter(f.id)}
              className={`min-h-[38px] px-4 py-1.5 rounded-full text-xs sm:text-sm font-medium transition-colors whitespace-nowrap ${
                active
                  ? 'bg-[#B5546C] text-[#FFFDFB]'
                  : 'bg-[#F5E7E4]/75 text-[#6E535C] hover:bg-[#EFE0DC] hover:text-[#3B262D]'
              }`}
            >
              {f.label}
              <span className={`ml-1.5 tabular-nums ${active ? 'text-[#FFFDFB]/80' : 'text-[#9C7380]'}`}>
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Vault Items Grid or Soft Empty State */}
      {filteredItems.length === 0 ? (
        <div className="py-16 text-center max-w-md mx-auto">
          <div className="mx-auto w-11 h-11 rounded-full bg-[#F5E7E4]/75 flex items-center justify-center text-[#B5546C]/70">
            <BookHeart className="w-5 h-5" />
          </div>
          <h2 className="mt-4 font-serif text-2xl font-normal text-[#594048]/80">
            {vault.length === 0 ? 'Your vault is empty' : 'Nothing here yet'}
          </h2>
          <p className="mt-2 text-sm text-[#9C7380]/80 leading-relaxed">
            {vault.length === 0
              ? 'Save a kind text from a friend, a lyric that steadies you, or a note from yourself for harder days.'
              : 'Try another category or add a new comfort item.'}
          </p>
          <button
            type="button"
            onClick={handleOpenAdd}
            disabled={sampleMode}
            title={sampleMode ? 'Adding items is disabled in preview mode' : undefined}
            className="mt-6 min-h-[46px] inline-flex items-center gap-2 px-6 py-2.5 rounded-full text-sm font-medium text-[#FFFDFB] bg-[#B5546C] hover:bg-[#8C3B50] transition-colors whitespace-nowrap disabled:bg-[#D7BCC4] disabled:text-[#FFFDFB]/85 disabled:hover:bg-[#D7BCC4] disabled:cursor-not-allowed"
          >
            <Plus className="w-4 h-4" />
            Add comfort item
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filteredItems.map((item) => {
            const addedDate = new Date(item.createdAt).toLocaleDateString('en-US', {
              month: 'short',
              day: 'numeric',
              year: 'numeric',
            });
            const isConfirming = confirmDeleteId === item.id;

            return (
              <article
                key={item.id}
                className="rounded-3xl bg-[#FFFDFB]/85 shadow-[0_2px_12px_rgba(59,38,45,0.035)] p-6 flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-baseline gap-x-2.5 text-xs">
                        <span className="font-medium text-[#8C3B50]">
                          {VAULT_KIND_META[item.kind].label}
                        </span>
                        <span className="text-[#9C7380] tabular-nums">{addedDate}</span>
                      </div>
                      <h2 className="mt-1.5 font-serif text-xl font-normal text-[#3B262D] leading-snug">
                        {item.title}
                      </h2>
                    </div>

                    {!isConfirming && (
                      <div className="flex items-center shrink-0 -mr-2 -mt-1">
                        <button
                          type="button"
                          onClick={() => handleOpenEdit(item)}
                          disabled={sampleMode}
                          title={sampleMode ? 'Editing is disabled in preview mode' : `Edit ${item.title}`}
                          className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-full text-[#785D66] hover:bg-[#F8EDEB] hover:text-[#3B262D] transition-colors disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-[#785D66] disabled:cursor-not-allowed"
                          aria-label={`Edit ${item.title}`}
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (!sampleMode) setConfirmDeleteId(item.id);
                          }}
                          disabled={sampleMode}
                          title={sampleMode ? 'Deleting is disabled in preview mode' : `Remove ${item.title}`}
                          className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-full text-[#785D66] hover:bg-[#F8EDEB] hover:text-[#8C3B50] transition-colors disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-[#785D66] disabled:cursor-not-allowed"
                          aria-label={`Remove ${item.title}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>

                  <p className="mt-3 text-sm sm:text-[15px] text-[#594048] leading-relaxed whitespace-pre-wrap">
                    {item.body}
                  </p>
                </div>

                {(item.link || (isConfirming && !sampleMode)) && (
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    {item.link ? (
                      <a
                        href={item.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#B5546C] hover:text-[#8C3B50] transition-colors"
                      >
                        Open link
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    ) : (
                      <span />
                    )}

                    {isConfirming && !sampleMode && (
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-[#8C3B50]">Remove?</span>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="min-h-[34px] px-3 py-1 rounded-full text-xs font-medium text-[#785D66] hover:text-[#3B262D]"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await onDeleteVaultItem(item.id);
                            setConfirmDeleteId(null);
                          }}
                          className="min-h-[34px] px-3.5 py-1 rounded-full text-xs font-medium text-[#FFFDFB] bg-[#8C3B50] hover:bg-[#6E2C3E]"
                        >
                          Delete
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* Modal Overlay for Adding / Editing Vault Items */}
      <ComfortVaultItemModal
        open={modalOpen}
        editingItem={editingItem}
        onClose={() => {
          setModalOpen(false);
          setEditingItem(null);
        }}
        onSave={handleSave}
      />
    </div>
  );
}
