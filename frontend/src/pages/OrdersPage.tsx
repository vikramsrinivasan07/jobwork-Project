import { Link } from 'react-router-dom';
import OrdersExplorer from '../components/OrdersExplorer';

export default function OrdersPage() {
  return (
    <main>
      <header className="page-head">
        <h1>Orders</h1>
        <Link className="btn btn-primary" to="/orders/new">New order</Link>
      </header>
      <OrdersExplorer />
    </main>
  );
}
