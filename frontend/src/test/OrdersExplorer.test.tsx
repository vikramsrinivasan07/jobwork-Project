import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import OrdersExplorer from '../components/OrdersExplorer';
import type { OrderStatus, OrderSummary } from '../types';

vi.mock('../api', () => ({ api: { listOrders: vi.fn() } }));
import { api } from '../api';

function order(id: number, status: OrderStatus, overdue: boolean, pending: number): OrderSummary {
  return {
    id, orderNo: `JW-0000${id}`, subcontractor: id === 2 ? 'Apex Machining' : 'Precision Turners', item: `Item ${id}`,
    process: 'Milling', quantity: 100, ratePerPiece: 10, expectedReturnDate: '2026-01-10', status, overdue,
    reconciliation: { ordered: 100, dispatched: 100, accepted: 0, rejected: 0, rework: 0, scrap: 0, pending, balanced: true },
    createdAt: '2026-01-01T00:00:00',
  };
}

const DATA = [order(1, 'OPEN', false, 0), order(2, 'PARTIALLY_RETURNED', true, 40), order(3, 'CLOSED', false, 0)];

function renderPage() {
  return render(<MemoryRouter initialEntries={['/orders']}><OrdersExplorer /></MemoryRouter>);
}

describe('OrdersExplorer', () => {
  beforeEach(() => { vi.mocked(api.listOrders).mockResolvedValue(DATA); });

  it('shows a count on every status tab and filters when a tab is clicked', async () => {
    const user = userEvent.setup();
    renderPage();
    expect(await screen.findByRole('link', { name: 'JW-00001' })).toBeInTheDocument();

    expect(screen.getByRole('button', { name: /^All 3/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Not closed 2/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Closed 1/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Overdue 1/ })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /^Closed/ }));
    expect(screen.getByRole('link', { name: 'JW-00003' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'JW-00001' })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /^Overdue/ }));
    const table = screen.getByRole('table');
    expect(within(table).getByRole('link', { name: 'JW-00002' })).toBeInTheDocument();
    expect(within(table).getByText(/Overdue/)).toBeInTheDocument();   // text flag, not colour only
    expect(screen.queryByRole('link', { name: 'JW-00003' })).not.toBeInTheDocument();
  });

  it('searches and shows an empty state with a way back', async () => {
    const user = userEvent.setup();
    renderPage();
    await screen.findByRole('link', { name: 'JW-00001' });
    await user.type(screen.getByLabelText('Search'), 'apex');
    expect(screen.getByRole('link', { name: 'JW-00002' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'JW-00001' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /^Closed/ }));
    expect(screen.getByText(/No orders match/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /show all orders/i }));
    expect(screen.getByRole('link', { name: 'JW-00002' })).toBeInTheDocument();
  });

  it('shows an error with retry', async () => {
    const user = userEvent.setup();
    vi.mocked(api.listOrders).mockRejectedValueOnce(new Error('Cannot reach the server.')).mockResolvedValueOnce(DATA);
    renderPage();
    expect(await screen.findByRole('alert')).toHaveTextContent(/cannot reach the server/i);
    await user.click(screen.getByRole('button', { name: /retry/i }));
    expect(await screen.findByRole('link', { name: 'JW-00001' })).toBeInTheDocument();
  });
});
