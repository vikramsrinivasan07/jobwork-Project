import { useState, type FormEvent } from 'react';
import type { CreateOrderInput } from '../types';
import { validateNewOrder } from '../validation';
import { Field } from './Field';

interface Props {
  onSubmit: (input: CreateOrderInput) => Promise<void>;
  onCancel: () => void;
}

export function CreateOrderForm({ onSubmit, onCancel }: Props) {
  const [v, setV] = useState({ subcontractor: '', item: '', process: '', quantity: '', ratePerPiece: '', expectedReturnDate: '' });
  const [attempted, setAttempted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const { errors, valid } = validateNewOrder(v);
  const err = (k: keyof typeof v) => (attempted ? errors[k] : undefined);
  const set = (k: keyof typeof v) => (e: { target: { value: string } }) => setV({ ...v, [k]: e.target.value });

  async function submit(e: FormEvent) {
    e.preventDefault();
    setAttempted(true);
    if (!valid) return;
    setBusy(true);
    setServerError(null);
    try {
      await onSubmit({
        subcontractor: v.subcontractor.trim(), item: v.item.trim(), process: v.process.trim(),
        quantity: Number(v.quantity), ratePerPiece: Number(v.ratePerPiece), expectedReturnDate: v.expectedReturnDate,
      });
    } catch (e2) {
      setServerError((e2 as Error).message);
      setBusy(false);
    }
  }

  return (
    <form className="panel form" onSubmit={submit} noValidate aria-labelledby="create-title">
      <h3 id="create-title">New job work order</h3>
      <div className="form-grid">
        <Field id="o-sub" label="Subcontractor" value={v.subcontractor} onChange={set('subcontractor')} error={err('subcontractor')} maxLength={120} autoFocus />
        <Field id="o-item" label="Item" value={v.item} onChange={set('item')} error={err('item')} maxLength={120} />
        <Field id="o-process" label="Process" value={v.process} onChange={set('process')} error={err('process')} maxLength={120} />
        <Field id="o-qty" label="Quantity" inputMode="numeric" value={v.quantity} onChange={set('quantity')} error={err('quantity')} />
        <Field id="o-rate" label="Rate per piece (₹)" inputMode="decimal" value={v.ratePerPiece} onChange={set('ratePerPiece')} error={err('ratePerPiece')} />
        <Field id="o-due" label="Expected return date" type="date" value={v.expectedReturnDate} onChange={set('expectedReturnDate')} error={err('expectedReturnDate')} />
      </div>
      {serverError && <p className="error-text" role="alert">{serverError}</p>}
      <div className="actions">
        <button type="submit" className="btn btn-primary" disabled={busy}>{busy ? 'Saving…' : 'Create order'}</button>
        <button type="button" className="btn" onClick={onCancel} disabled={busy}>Cancel</button>
      </div>
    </form>
  );
}
