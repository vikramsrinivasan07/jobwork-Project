import { Link } from 'react-router-dom';
import { api } from '../api';
import OrdersExplorer from '../components/OrdersExplorer';
import { ErrorState } from '../components/StateViews';
import { num } from '../format';
import { useAsync } from '../useAsync';

export default function Dashboard() {
  const summary = useAsync(api.summary, []);
  const s = summary.data;
  return (
    <main>
      <header className="page-head">
        <div>
          <h1>Dashboard</h1>
          <p className="muted">Material sent to subcontractors, what has come back, and what is still pending.</p>
        </div>
        <Link className="btn btn-primary" to="/orders/new">New order</Link>
      </header>

      <section aria-label="Summary" className="cards">
        {summary.error ? <ErrorState message={summary.error} onRetry={summary.reload} /> : (
          <>
            <Link className="card" to="/?status=ACTIVE">
              <span className="card-label">Open orders</span>
              <span className="card-value">{s ? num(s.openOrders) : '–'}</span>
              <span className="muted small">Not closed yet</span>
            </Link>
            <Link className="card card-alert" to="/?status=OVERDUE">
              <span className="card-label">Overdue orders</span>
              <span className="card-value">{s ? num(s.overdueOrders) : '–'}</span>
              <span className="muted small">Past due date and not closed</span>
            </Link>
            <Link className="card" to="/?status=ACTIVE">
              <span className="card-label">Pieces with subcontractors</span>
              <span className="card-value">{s ? num(s.piecesWithSubcontractors) : '–'}</span>
              <span className="muted small">Sent and not yet returned</span>
            </Link>
          </>
        )}
      </section>

      <OrdersExplorer />
    </main>
  );
}
