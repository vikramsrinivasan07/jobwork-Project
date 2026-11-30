import { useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { api } from '../api';
import { OverdueFlag, StatusBadge } from '../components/Badges';
import { DispatchForm } from '../components/DispatchForm';
import { NextStep, Stepper } from '../components/Progress';
import { ReturnForm } from '../components/ReturnForm';
import { ReversalForm } from '../components/ReversalForm';
import { ErrorState, Loading, SuccessBanner } from '../components/StateViews';
import { day, money, num } from '../format';
import type { DispatchInput, OrderDetail, ReturnInput, TimelineEntry } from '../types';
import { useAsync } from '../useAsync';

type Panel = null | 'dispatch' | 'return';

function describe(e: TimelineEntry): string {
  if (e.type === 'DISPATCH') return `${e.quantity! > 0 ? '+' : ''}${e.quantity} pieces sent`;
  return `Accepted ${e.accepted} · Rejected ${e.rejected} · Rework ${e.rework} · Scrap ${e.scrap}`;
}

export default function OrderDetailPage() {
  const { id } = useParams();
  const state = useAsync(() => api.getOrder(id!), [id]);
  const [panel, setPanel] = useState<Panel>(null);
  const [reversing, setReversing] = useState<TimelineEntry | null>(null);
  const location = useLocation();
  const [success, setSuccess] = useState<string | null>((location.state as { flash?: string } | null)?.flash ?? null);

  function applied(detail: OrderDetail, message: string) {
    state.setData(detail);
    setPanel(null);
    setReversing(null);
    setSuccess(message);
  }

  if (state.loading && !state.data) return <main><Loading label="Loading order…" /></main>;
  if (state.error && !state.data) {
    return <main><Link to="/orders">← All orders</Link><ErrorState message={state.error} onRetry={state.reload} /></main>;
  }
  const d = state.data!;
  const o = d.order;
  const r = o.reconciliation;
  const processed = r.accepted + r.rejected + r.rework + r.scrap;
  const sentPct = Math.round((r.dispatched / o.quantity) * 100);
  const donePct = Math.round((processed / o.quantity) * 100);

  return (
    <main>
      <p><Link to="/orders">← All orders</Link></p>
      <header className="page-head">
        <div>
          <h1>{o.orderNo}</h1>
          <p className="muted">{o.item} · {o.process} · {o.subcontractor}</p>
        </div>
        <div className="head-flags">
          <StatusBadge status={o.status} />
          {o.overdue && <OverdueFlag />}
        </div>
      </header>

      <dl className="meta">
        <div><dt>Ordered</dt><dd>{num(o.quantity)} pcs</dd></div>
        <div><dt>Rate</dt><dd>{money(o.ratePerPiece)} / pc</dd></div>
        <div><dt>Expected return</dt><dd>{day(o.expectedReturnDate)}</dd></div>
      </dl>

      <div className="progress-block">
        <div className="progress" role="progressbar" aria-label="Pieces returned against ordered"
             aria-valuemin={0} aria-valuemax={o.quantity} aria-valuenow={processed}
             aria-valuetext={`${processed} of ${o.quantity} returned, ${r.dispatched} dispatched`}>
          <div className="progress-sent" style={{ width: `${sentPct}%` }} />
          <div className="progress-done" style={{ width: `${donePct}%` }} />
        </div>
        <p className="muted small">{r.dispatched} of {o.quantity} dispatched ({sentPct}%) · {processed} returned ({donePct}%)</p>
      </div>

      <Stepper detail={d} />
      <NextStep detail={d} />

      {success && <SuccessBanner message={success} onDismiss={() => setSuccess(null)} />}
      {state.error && <ErrorState message={state.error} onRetry={state.reload} />}

      <section className="panel" aria-labelledby="recon-title">
        <h2 id="recon-title">Reconciliation</h2>
        <dl className="recon">
          <div><dt>Sent</dt><dd>{num(r.dispatched)}</dd></div>
          <div><dt>Accepted</dt><dd>{num(r.accepted)}</dd></div>
          <div><dt>Rejected</dt><dd>{num(r.rejected)}</dd></div>
          <div><dt>Rework</dt><dd>{num(r.rework)}</dd></div>
          <div><dt>Scrap</dt><dd>{num(r.scrap)}</dd></div>
          <div className="recon-pending"><dt>Pending</dt><dd>{num(r.pending)}</dd></div>
        </dl>
        <p className="muted small">
          {r.accepted} + {r.rejected} + {r.rework} + {r.scrap} + {r.pending} = {r.accepted + r.rejected + r.rework + r.scrap + r.pending}
          {' '}({r.balanced && r.accepted + r.rejected + r.rework + r.scrap + r.pending === r.dispatched ? '✓ matches' : '✗ does not match'} {r.dispatched} sent)
        </p>
      </section>

      <div className="actions">
        <button type="button" className="btn btn-primary" disabled={d.remainingToDispatch === 0 || panel === 'dispatch'}
                onClick={() => { setPanel('dispatch'); setReversing(null); setSuccess(null); }}>Dispatch material</button>
        <button type="button" className="btn btn-primary" disabled={r.pending === 0 || panel === 'return'}
                onClick={() => { setPanel('return'); setReversing(null); setSuccess(null); }}>Record return</button>
      </div>

      {panel === 'dispatch' && (
        <DispatchForm remaining={d.remainingToDispatch} onCancel={() => setPanel(null)}
          onSubmit={async (input: DispatchInput) => {
            applied(await api.dispatch(o.id, input), `Dispatched ${input.quantity} pieces on ${input.dcNumber.toUpperCase()}.`);
          }} />
      )}
      {panel === 'return' && (
        <ReturnForm pending={r.pending} onCancel={() => setPanel(null)}
          onSubmit={async (input: ReturnInput) => {
            applied(await api.recordReturn(o.id, input), 'Return recorded. Reconciliation updated.');
          }} />
      )}

      <section aria-labelledby="timeline-title">
        <h2 id="timeline-title">History</h2>
        <p className="muted small">Read-only. Entries are never edited or deleted; mistakes are corrected with a reversal.</p>
        {d.timeline.length === 0 ? (
          <p className="muted">Nothing has been dispatched or returned yet.</p>
        ) : (
          <ol className="timeline">
            {d.timeline.map((e) => {
              const isReversal = e.reversalOfId !== null;
              const kind = e.type === 'DISPATCH' ? 'Dispatch' : 'Return';
              return (
                <li key={`${e.type}-${e.id}`} className={`tl-item${isReversal ? ' tl-reversal' : ''}${e.reversed ? ' tl-reversed' : ''}`}>
                  <div className="tl-head">
                    <strong>{isReversal ? `Reversal of ${kind.toLowerCase()} #${e.reversalOfId}` : `${kind} #${e.id}`}</strong>
                    {e.dcNumber && <span className="badge">DC {e.dcNumber}</span>}
                    {e.reversed && <span className="badge">Reversed</span>}
                    <span className="muted small">{day(e.date)}</span>
                  </div>
                  <div>{describe(e)}</div>
                  {e.reason && <div className="muted small">Reason: {e.reason}</div>}
                  {!isReversal && !e.reversed && (
                    <button type="button" className="btn btn-link" onClick={() => { setReversing(e); setPanel(null); setSuccess(null); }}
                            aria-label={`Reverse ${kind.toLowerCase()} #${e.id}`}>Reverse…</button>
                  )}
                  {reversing && reversing.type === e.type && reversing.id === e.id && (
                    <ReversalForm label={`${kind.toLowerCase()} #${e.id}`} onCancel={() => setReversing(null)}
                      onSubmit={async (reason) => {
                        applied(await api.reverse(o.id, { entryType: e.type, entryId: e.id, reason }),
                          `${kind} #${e.id} reversed. A new reversal entry was added to the history.`);
                      }} />
                  )}
                </li>
              );
            })}
          </ol>
        )}
      </section>
    </main>
  );
}
