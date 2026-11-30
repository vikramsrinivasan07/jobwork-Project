import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../api';
import { EmptyState, ErrorState, Loading } from './StateViews';
import { OverdueFlag, StatusBadge } from './Badges';
import { day, num } from '../format';
import { STATUS_LABEL, type OrderStatus, type OrderSummary } from '../types';
import { useAsync } from '../useAsync';

export type Filter = 'ALL' | 'ACTIVE' | OrderStatus | 'OVERDUE';

const TABS: { key: Filter; label: string }[] = [
  { key: 'ALL', label: 'All' },
  { key: 'ACTIVE', label: 'Not closed' },
  { key: 'OPEN', label: STATUS_LABEL.OPEN },
  { key: 'PARTIALLY_DISPATCHED', label: STATUS_LABEL.PARTIALLY_DISPATCHED },
  { key: 'IN_PROCESS', label: STATUS_LABEL.IN_PROCESS },
  { key: 'PARTIALLY_RETURNED', label: STATUS_LABEL.PARTIALLY_RETURNED },
  { key: 'CLOSED', label: STATUS_LABEL.CLOSED },
  { key: 'OVERDUE', label: 'Overdue' },
];

export const matches = (o: OrderSummary, f: Filter) =>
  f === 'ALL' || (f === 'OVERDUE' ? o.overdue : f === 'ACTIVE' ? o.status !== 'CLOSED' : o.status === f);

type SortKey = 'orderNo' | 'subcontractor' | 'quantity' | 'pending' | 'expectedReturnDate' | 'status';
const COLUMNS: { key: SortKey; label: string }[] = [
  { key: 'orderNo', label: 'Order' },
  { key: 'subcontractor', label: 'Subcontractor' },
  { key: 'quantity', label: 'Ordered' },
  { key: 'pending', label: 'Pending' },
  { key: 'expectedReturnDate', label: 'Due' },
  { key: 'status', label: 'Status' },
];
const sortValue = (o: OrderSummary, k: SortKey): string | number =>
  k === 'pending' ? o.reconciliation.pending : k === 'status' ? STATUS_LABEL[o.status] : o[k];

/** Status tabs (with live counts) + search + sortable table. The selected tab lives in the URL (?status=CLOSED). */
export default function OrdersExplorer() {
  const orders = useAsync(api.listOrders, []);
  const [params, setParams] = useSearchParams();
  const raw = params.get('status');
  const filter: Filter = TABS.some((t) => t.key === raw) ? (raw as Filter) : 'ALL';
  const [search, setSearch] = useState('');
  const [sortKey, setSortKey] = useState<SortKey>('expectedReturnDate');
  const [asc, setAsc] = useState(true);

  const all = orders.data ?? [];
  const counts = useMemo(
    () => Object.fromEntries(TABS.map((t) => [t.key, all.filter((o) => matches(o, t.key)).length])) as Record<Filter, number>,
    [all],
  );

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return all
      .filter((o) => matches(o, filter) &&
        (!q || [o.orderNo, o.subcontractor, o.item, o.process].some((s) => s.toLowerCase().includes(q))))
      .sort((a, b) => {
        const x = sortValue(a, sortKey), y = sortValue(b, sortKey);
        const c = typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y));
        return asc ? c : -c;
      });
  }, [all, filter, search, sortKey, asc]);

  function pick(f: Filter) {
    const p = new URLSearchParams(params);
    if (f === 'ALL') p.delete('status'); else p.set('status', f);
    setParams(p);
  }
  function toggleSort(k: SortKey) {
    if (k === sortKey) setAsc(!asc); else { setSortKey(k); setAsc(true); }
  }
  const tabLabel = TABS.find((t) => t.key === filter)!.label;

  return (
    <section aria-label="Orders">
      <div className="tabs" role="group" aria-label="Filter orders by status">
        {TABS.map((t) => (
          <button key={t.key} type="button" className={`tab${t.key === filter ? ' tab-active' : ''}`}
                  aria-pressed={t.key === filter} onClick={() => pick(t.key)}>
            <span>{t.label}</span>
            <span className="tab-count">{orders.data ? counts[t.key] : '–'}</span>
          </button>
        ))}
      </div>

      <div className="toolbar">
        <div className="field">
          <label htmlFor="search">Search</label>
          <input id="search" type="search" placeholder="Order no, subcontractor, item, process" value={search}
                 onChange={(e) => setSearch(e.target.value)} />
        </div>
      </div>

      {orders.loading && !orders.data ? <Loading label="Loading orders…" /> :
       orders.error ? <ErrorState message={orders.error} onRetry={orders.reload} /> :
       all.length === 0 ? (
         <EmptyState title="No job work orders yet">
           <p className="muted">Create the first order to start tracking material sent to a subcontractor.</p>
           <Link className="btn btn-primary" to="/orders/new">Create order</Link>
         </EmptyState>
       ) : (
         <>
           <h2 className="result-title" aria-live="polite">{tabLabel}: {rows.length} {rows.length === 1 ? 'order' : 'orders'}</h2>
           {rows.length === 0 ? (
             <EmptyState title={`No orders match “${tabLabel}”${search ? ` and “${search}”` : ''}`}>
               <button type="button" className="btn" onClick={() => { setSearch(''); pick('ALL'); }}>Show all orders</button>
             </EmptyState>
           ) : (
             <div className="table-wrap">
               <table>
                 <caption className="sr-only">Job work orders, sortable by column</caption>
                 <thead>
                   <tr>
                     {COLUMNS.map((c) => (
                       <th key={c.key} scope="col" aria-sort={c.key === sortKey ? (asc ? 'ascending' : 'descending') : 'none'}>
                         <button type="button" className="th-btn" onClick={() => toggleSort(c.key)}>
                           {c.label}<span aria-hidden="true">{c.key === sortKey ? (asc ? ' ▲' : ' ▼') : ''}</span>
                         </button>
                       </th>
                     ))}
                   </tr>
                 </thead>
                 <tbody>
                   {rows.map((o) => (
                     <tr key={o.id} className={o.overdue ? 'row-overdue' : undefined}>
                       <td><Link to={`/orders/${o.id}`}>{o.orderNo}</Link><div className="muted small">{o.item} · {o.process}</div></td>
                       <td>{o.subcontractor}</td>
                       <td className="num">{num(o.quantity)}</td>
                       <td className="num">{num(o.reconciliation.pending)}</td>
                       <td>{day(o.expectedReturnDate)}{o.overdue && <div><OverdueFlag /></div>}</td>
                       <td><StatusBadge status={o.status} /></td>
                     </tr>
                   ))}
                 </tbody>
               </table>
             </div>
           )}
         </>
       )}
    </section>
  );
}
