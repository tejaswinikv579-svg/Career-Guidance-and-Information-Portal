import { SearchX, AlertCircle, CheckCircle2, Info } from 'lucide-react';

export function LoadingState({ message = 'Loading portal content...' }: { message?: string }) {
  return (
    <div className="d-flex flex-column align-items-center justify-content-center py-5 text-center" role="status">
      <div className="spinner-border text-primary mb-3" style={{ width: '2rem', height: '2rem' }} aria-hidden="true" />
      <p className="text-secondary mb-0">{message}</p>
    </div>
  );
}

export function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
}: {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div className="cgp-card text-center align-items-center justify-content-center py-5">
      <div
        className="mb-3 d-inline-flex align-items-center justify-content-center rounded-3"
        style={{ width: 52, height: 52, backgroundColor: 'var(--cgp-surface-lavender)', color: 'var(--cgp-purple)' }}
      >
        <SearchX size={24} aria-hidden="true" />
      </div>
      <h3 className="h5 fw-bold mb-2">{title}</h3>
      <p className="text-secondary mb-3" style={{ maxWidth: '46ch' }}>
        {description}
      </p>
      {actionLabel && onAction && (
        <button type="button" className="btn-cgp-secondary" onClick={onAction}>
          {actionLabel}
        </button>
      )}
    </div>
  );
}

export function InlineNotice({
  variant = 'info',
  children,
  className = '',
}: {
  variant?: 'info' | 'warning' | 'success' | 'danger';
  children: React.ReactNode;
  className?: string;
}) {
  const variantClass =
    variant === 'warning'
      ? 'cgp-notice-warn'
      : variant === 'success'
      ? 'cgp-notice-success'
      : variant === 'danger'
      ? 'cgp-notice-danger'
      : '';

  const Icon =
    variant === 'success'
      ? CheckCircle2
      : variant === 'danger' || variant === 'warning'
      ? AlertCircle
      : Info;

  return (
    <div className={`cgp-notice ${variantClass} d-flex align-items-start gap-2 ${className}`} role="status">
      <Icon size={18} className="flex-shrink-0 mt-1" aria-hidden="true" />
      <div>{children}</div>
    </div>
  );
}
