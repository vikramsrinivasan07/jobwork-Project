import { useState, type FormEvent } from 'react';
import type { ReturnInput } from '../types';
import { parseQty, RETURN_FIELDS, today, validateReturn, type ReturnField } from '../validation';
import { Field } from './Field';

interface Props {
  pending: number;
  onSubmit: (input: ReturnInput) => Promise<void>;
  onCancel: () => void;
}

const LABELS: Record<ReturnField, string> = {
  accepted: 'Accepted', rejected: 'Rejected', rework: 'Rework', scrap: 'Scrap',
};

export function ReturnForm({ pending, onSubmit, onCancel }: Props) {
  const [values, setValues] = useState<Record<ReturnField, string>>({ accepted: '', rejected: '', rework: '', scrap: '' });
  const [date, setDate] = useState(today());
  const [step, setStep] = useState<'edit' | 'confirm'>('edit');
  const [busy, setBusy] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const { errors, total, remaining, valid } = validateReturn(values, pending, date);
  const nums = Object.fromEntries(RETURN_FIELDS.map((f) => [f, parseQty(values[f]) ?? 0])) as Record<ReturnField, number>;

  function review(e: FormEvent) {
    e.preventDefault();
    if (valid) setStep('confirm');
  }

  async function confirm() {
    setBusy(true);
    setServerError(null);
    try {
      await onSubmit({ returnDate: date, ...nums });
    } catch (err) {
      setServerError((err as Error).message);
      setBusy(false);
    }
  }

  if (step === 'confirm') {
    return (
      <section className="panel form" aria-labelledby="confirm-title">
        <h3 id="confirm-title">Confirm return</h3>
        <p>You are recording a return dated <strong>{date}</strong>:</p>
        <ul className="summary-list">
          {RETURN_FIELDS.map((f) => <li key={f}>{LABELS[f]}: <strong>{nums[f]}</strong></li>)}
          <li>Total returned: <strong>{total}</strong></li>
          <li>Pending after this return: <strong>{remaining}</strong></li>
        </ul>
        <p className="muted">Returns cannot be edited afterwards. Mistakes are fixed with a reversal entry.</p>
        {serverError && <p className="error-text" role="alert">{serverError}</p>}
        <div className="actions">
          <button type="button" className="btn btn-primary" onClick={confirm} disabled={busy} autoFocus>
            {busy ? 'Saving…' : 'Confirm and save return'}
          </button>
          <button type="button" className="btn" onClick={() => setStep('edit')} disabled={busy}>Back</button>
        </div>
      </section>
    );
  }

  return (
    <form className="panel form" onSubmit={review} noValidate aria-labelledby="return-title">
      <h3 id="return-title">Record return</h3>
      <p className="muted">{pending} pieces are currently pending with the subcontractor.</p>
      <div className="form-grid">
        <Field id="return-date" label="Return date" type="date" value={date} max={today()}
               onChange={(e) => setDate(e.target.value)} error={errors.date} />
        {RETURN_FIELDS.map((f, i) => (
          <Field key={f} id={`ret-${f}`} label={LABELS[f]} inputMode="numeric" placeholder="0" value={values[f]}
                 autoFocus={i === 0} onChange={(e) => setValues({ ...values, [f]: e.target.value })} error={errors[f]} />
        ))}
      </div>
      <p className={remaining < 0 ? 'error-text' : ''} aria-live="polite">
        Pending after this return: <strong>{remaining}</strong>
      </p>
      {errors.total && total > 0 && <p className="error-text" role="alert">{errors.total}</p>}
      <div className="actions">
        <button type="submit" className="btn btn-primary" disabled={!valid}>Review return</button>
        <button type="button" className="btn" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}
