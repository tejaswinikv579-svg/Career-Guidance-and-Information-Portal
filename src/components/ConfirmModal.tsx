import { X } from 'lucide-react';

interface ConfirmModalProps {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmModal({
  open,
  title,
  message,
  confirmLabel = 'Delete',
  onConfirm,
  onCancel,
}: ConfirmModalProps) {
  if (!open) return null;

  return (
    <div
      className="cgp-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
      onClick={onCancel}
    >
      <div className="cgp-modal-panel cgp-modal-panel-sm p-4" onClick={(e) => e.stopPropagation()}>
        <div className="d-flex align-items-start justify-content-between gap-3 mb-3">
          <h3 id="confirm-modal-title" className="h5 fw-bold mb-0">
            {title}
          </h3>
          <button
            type="button"
            className="btn btn-sm btn-light p-1"
            onClick={onCancel}
            aria-label="Close confirmation dialog"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        <p className="text-secondary mb-4">{message}</p>
        <div className="d-flex justify-content-end gap-2">
          <button type="button" className="btn-cgp-secondary" onClick={onCancel}>
            Cancel
          </button>
          <button type="button" className="btn btn-danger fw-semibold px-3" onClick={onConfirm}>
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
