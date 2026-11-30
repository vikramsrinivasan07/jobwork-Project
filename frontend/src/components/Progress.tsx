import type { OrderDetail } from '../types';

type StepState = 'done' | 'partial' | 'todo';
const WORD: Record<StepState, string> = { done: 'Done', partial: 'In progress', todo: 'Not yet' };

/** Four-step journey of an order. State is spelled out in words, not just colour. */
export function Stepper({ detail }: { detail: OrderDetail }) {
  const o = detail.order, r = o.reconciliation;
  const processed = r.accepted + r.rejected + r.rework + r.scrap;
  const closed = o.status === 'CLOSED';
  const steps: { title: string; state: StepState; note: string }[] = [
    { title: 'Order created', state: 'done', note: `${r.ordered} pieces ordered` },
    { title: 'Material dispatched', state: r.dispatched === 0 ? 'todo' : r.dispatched === r.ordered ? 'done' : 'partial',
      note: `${r.dispatched} of ${r.ordered} sent` },
    { title: 'Material returned', state: processed === 0 ? 'todo' : closed ? 'done' : 'partial',
      note: `${processed} back, ${r.pending} still with subcontractor` },
    { title: 'Order closed', state: closed ? 'done' : 'todo', note: closed ? 'Everything accounted for' : 'When nothing is pending' },
  ];
  return (
    <ol className="stepper" aria-label="Order progress">
      {steps.map((s) => (
        <li key={s.title} className={`step step-${s.state}`}>
          <span className="step-mark" aria-hidden="true">{s.state === 'done' ? '✓' : s.state === 'partial' ? '◐' : '○'}</span>
          <span className="step-title">{s.title}</span>
          <span className="step-state">{WORD[s.state]}</span>
          <span className="muted small">{s.note}</span>
        </li>
      ))}
    </ol>
  );
}

export function nextStepText(d: OrderDetail): string {
  const o = d.order, r = o.reconciliation;
  switch (o.status) {
    case 'OPEN':
      return `Nothing has been sent yet. Choose “Dispatch material” to send up to ${d.remainingToDispatch} pieces to ${o.subcontractor} with a delivery challan number.`;
    case 'PARTIALLY_DISPATCHED':
      return `${r.dispatched} of ${o.quantity} pieces are sent. Dispatch the remaining ${d.remainingToDispatch}, or choose “Record return” when pieces come back.`;
    case 'IN_PROCESS':
      return `All ${o.quantity} pieces are with ${o.subcontractor}. Choose “Record return” when they come back. Returns can arrive in several batches.`;
    case 'PARTIALLY_RETURNED':
      return d.remainingToDispatch > 0
        ? `${r.pending} pieces are still with ${o.subcontractor} and ${d.remainingToDispatch} have not been dispatched yet. The order closes when everything is dispatched and nothing is pending.`
        : `${r.pending} pieces are still with ${o.subcontractor}. Record the next return. The order closes when pending reaches 0.`;
    case 'CLOSED':
      return 'This order is closed: every piece was dispatched and has come back as accepted, rejected, rework or scrap.';
  }
}

export function NextStep({ detail }: { detail: OrderDetail }) {
  return (
    <div className="next-step" role="note">
      <strong>What to do next</strong>
      <p>{nextStepText(detail)}</p>
    </div>
  );
}
