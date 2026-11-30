import { useState, type FormEvent } from 'react';

interface Props {
  label: string;
  onSubmit: (reason: string) => Promise<void>;
  onCancel: () => void;
}

export function ReversalForm({ label, onSubmit, onCancel }: Props) {
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!reason.trim()) { setError('Enter a reason for the reversal.'); return; }
    setBusy(true);
    setError(null);
    try { await onSubmit(reason.trim()); } catch (err) { setError((err as Error).message); setBusy(false); }
  }

  return (
    <form className="reversal-form" onSubmit={submit} noValidate>
      <label htmlFor="reversal-reason">Reason for reversing {label}</label>
      <input id="reversal-reason" value={reason} maxLength={255} autoFocus onChange={(e) => setReason(e.target.value)}
             aria-invalid={error ? true : undefined} aria-describedby={error ? 'reversal-err' : undefined} />
      {error && <small id="reversal-err" className="error-text" role="alert">{error}</small>}
      <div className="actions">
        <button type="submit" className="btn btn-primary" disabled={busy}>{busy ? 'Saving…' : 'Add reversal entry'}</button>
        <button type="button" className="btn" onClick={onCancel} disabled={busy}>Cancel</button>
      </div>
    </form>
  );
}
