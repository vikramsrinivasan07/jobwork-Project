import { Link, NavLink, Route, Routes } from 'react-router-dom';
import Dashboard from './pages/Dashboard';
import GuidePage from './pages/GuidePage';
import NewOrderPage from './pages/NewOrderPage';
import OrderDetailPage from './pages/OrderDetailPage';
import OrdersPage from './pages/OrdersPage';

export default function App() {
  return (
    <>
      <a className="skip-link" href="#content">Skip to content</a>
      <header className="topbar">
        <div className="topbar-inner">
          <Link to="/" className="brand">Job Work Tracker</Link>
          <nav aria-label="Main">
            <NavLink to="/" end>Dashboard</NavLink>
            <NavLink to="/orders" end>Orders</NavLink>
            <NavLink to="/orders/new">New order</NavLink>
            <NavLink to="/guide">How it works</NavLink>
          </nav>
        </div>
      </header>
      <div id="content" className="container">
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/orders" element={<OrdersPage />} />
          <Route path="/orders/new" element={<NewOrderPage />} />
          <Route path="/orders/:id" element={<OrderDetailPage />} />
          <Route path="/guide" element={<GuidePage />} />
          <Route path="*" element={<main><h1>Page not found</h1><Link to="/">Back to dashboard</Link></main>} />
        </Routes>
      </div>
    </>
  );
}
