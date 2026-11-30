import { STATUS_LABEL, type OrderStatus } from '../types';

export function StatusBadge({ status }: { status: OrderStatus }) {
  return <span className={`badge status-${status.toLowerCase()}`}>{STATUS_LABEL[status]}</span>;
}

/** Overdue is conveyed by icon + text + a heavier border, never colour alone. */
export function OverdueFlag() {
  return (
    <span className="badge badge-overdue">
      <span aria-hidden="true">⚠</span> Overdue
    </span>
  );
}
