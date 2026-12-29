import { useEffect, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';

interface ConfirmationModalProps {
  isOpen: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  confirmTone?: 'primary' | 'danger' | 'amber';
  defaultActorName: string;
  requireReason?: boolean;
  showReasonField?: boolean;
  reasonPlaceholder?: string;
  isSubmitting?: boolean;
  error?: string | null;
  onConfirm: (payload: { actorName: string; reason: string }) => Promise<void>;
  onClose: () => void;
}

const CONFIRM_STYLES: Record<NonNullable<ConfirmationModalProps['confirmTone']>, string> = {
  primary: 'bg-slate-900 text-white hover:bg-slate-800',
  danger: 'bg-red-600 text-white hover:bg-red-700',
  amber: 'bg-amber-600 text-white hover:bg-amber-700',
};

export function ConfirmationModal({
  isOpen,
  title,
  description,
  confirmLabel,
  confirmTone = 'primary',
  defaultActorName,
  requireReason = false,
  showReasonField = false,
  reasonPlaceholder = 'Enter reason or optional note…',
  isSubmitting = false,
  error,
  onConfirm,
  onClose,
}: ConfirmationModalProps) {
  const [actorName, setActorName] = useState<string>(defaultActorName);
  const [reason, setReason] = useState<string>('');
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setActorName(defaultActorName);
      setReason('');
      setLocalError(null);
    }
  }, [isOpen, defaultActorName]);

  if (!isOpen) return null;

  const handleSubmit = async (e: FormEvent<HTMLFormElement>): Promise<void> => {
    e.preventDefault();
    const trimmedActor = actorName.trim();
    const trimmedReason = reason.trim();

    if (!trimmedActor) {
      setLocalError('Actor name is required for the audit log.');
      return;
    }
    if (requireReason && trimmedReason.length < 3) {
      setLocalError('Please provide a hold reason (at least 3 characters).');
      return;
    }

    setLocalError(null);
    await onConfirm({ actorName: trimmedActor, reason: trimmedReason });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[1px]">
      <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white shadow-lg">
        <div className="flex items-start justify-between border-b border-slate-100 px-6 py-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">{title}</h2>
            <p className="mt-1 text-sm text-slate-500">{description}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4 px-6 py-4">
          <div>
            <label htmlFor="modal-actor" className="block text-sm font-medium text-slate-700">
              Actor name
            </label>
            <input
              id="modal-actor"
              type="text"
              value={actorName}
              onChange={(e) => setActorName(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:ring-1 focus:ring-slate-900 focus:outline-none"
              placeholder="Who is performing this action?"
              required
            />
          </div>

          {(showReasonField || requireReason) && (
            <div>
              <label htmlFor="modal-reason" className="block text-sm font-medium text-slate-700">
                {requireReason ? 'Hold reason (required)' : 'Note / reason (optional)'}
              </label>
              <textarea
                id="modal-reason"
                rows={3}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:ring-1 focus:ring-slate-900 focus:outline-none"
                placeholder={reasonPlaceholder}
                required={requireReason}
              />
            </div>
          )}

          {(localError || error) && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
              {localError || error}
            </div>
          )}

          <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className={`rounded-lg px-4 py-2 text-sm font-medium disabled:opacity-50 ${CONFIRM_STYLES[confirmTone]}`}
            >
              {isSubmitting ? 'Saving…' : confirmLabel}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
