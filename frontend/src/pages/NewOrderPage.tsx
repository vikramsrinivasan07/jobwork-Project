import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api';
import { CreateOrderForm } from '../components/CreateOrderForm';
import type { CreateOrderInput } from '../types';

export default function NewOrderPage() {
  const navigate = useNavigate();

  async function create(input: CreateOrderInput) {
    const res = await api.createOrder(input);
    navigate(`/orders/${res.order.id}`, {
      state: { flash: `Order ${res.order.orderNo} created. Next step: dispatch material to ${res.order.subcontractor}.` },
    });
  }

  return (
    <main>
      <p><Link to="/">← Dashboard</Link></p>
      <h1>Create order</h1>
      <p className="muted">Step 1 of the job work flow. After saving you will go to the order, where you dispatch material and later record returns.</p>
      <CreateOrderForm onSubmit={create} onCancel={() => navigate('/')} />
    </main>
  );
}
