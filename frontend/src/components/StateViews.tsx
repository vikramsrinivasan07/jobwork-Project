import type { ReactNode } from 'react';

export function Loading({ label = 'Loading…' }: { label?: string }) {
  return (
    <div className="state" role="status" aria-live="polite">
      <span className="spinner" aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="state state-error" role="alert">
      <p><strong>Something went wrong.</strong> {message}</p>
      <button type="button" className="btn" onClick={onRetry}>Retry</button>
    </div>
  );
}

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="state">
      <p><strong>{title}</strong></p>
      {children}
    </div>
  );
}

export function SuccessBanner({ message, onDismiss }: { message: string; onDismiss: () => void }) {
  return (
    <div className="banner banner-success" role="status">
      <span>✓ {message}</span>
      <button type="button" className="btn btn-link" onClick={onDismiss}>Dismiss</button>
    </div>
  );
}
