import { useState, type FormEvent } from 'react';
import type { DispatchInput } from '../types';
import { today, validateDispatch } from '../validation';
import { Field } from './Field';

interface Props {
  remaining: number;
  onSubmit: (input: DispatchInput) => Promise<void>;
  onCancel: () => void;
}

export function DispatchForm({ remaining, onSubmit, onCancel }: Props) {
  const [dcNumber, setDc] = useState('');
  const [date, setDate] = useState(today());
  const [quantity, setQty] = useState('');
  const [attempted, setAttempted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const { errors, valid } = validateDispatch({ dcNumber, date, quantity }, remaining);
  const show = (k: keyof typeof errors) => (attempted || (k === 'quantity' && quantity !== '') ? errors[k] : undefined);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setAttempted(true);
    if (!valid) return;
    setBusy(true);
    setServerError(null);
    try {
      await onSubmit({ dcNumber: dcNumber.trim(), dispatchDate: date, quantity: Number(quantity) });
    } catch (err) {
      setServerError((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <form className="panel form" onSubmit={submit} noValidate aria-labelledby="dispatch-title">
      <h3 id="dispatch-title">Dispatch material</h3>
      <p className="muted">{remaining} pieces remain to be dispatched on this order.</p>
      <div className="form-grid">
        <Field id="dc" label="Delivery challan (DC) number" value={dcNumber} maxLength={40}
               onChange={(e) => setDc(e.target.value)} error={show('dcNumber')} autoFocus />
        <Field id="dispatch-date" label="Dispatch date" type="date" value={date} max={today()}
               onChange={(e) => setDate(e.target.value)} error={show('date')} />
        <Field id="dispatch-qty" label="Quantity" inputMode="numeric" value={quantity}
               onChange={(e) => setQty(e.target.value)} error={show('quantity')}
               hint={`Maximum ${remaining}`} />
      </div>
      {serverError && <p className="error-text" role="alert">{serverError}</p>}
      <div className="actions">
        <button type="submit" className="btn btn-primary" disabled={busy}>{busy ? 'Saving…' : 'Save dispatch'}</button>
        <button type="button" className="btn" onClick={onCancel} disabled={busy}>Cancel</button>
      </div>
    </form>
  );
}
