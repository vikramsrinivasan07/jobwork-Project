import type {
  CreateOrderInput, DashboardSummary, DispatchInput, OrderDetail, OrderSummary, ReturnInput, ReversalInput,
} from './types';

// Empty in dev (Vite proxy forwards /api). Set VITE_API_URL for a deployed backend, e.g. https://api.example.com
const API_BASE = ((import.meta.env.VITE_API_URL as string | undefined) ?? '').replace(/\/$/, '');

export class ApiError extends Error {
  constructor(public status: number, message: string, public fieldErrors: Record<string, string> = {}) {
    super(message);
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API_BASE}/api${path}`, {
      ...init,
      headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
    });
  } catch {
    throw new ApiError(0, 'Cannot reach the server. Check that the backend is running, then retry.');
  }
  if (!res.ok) {
    let message = `Request failed (${res.status}).`;
    let fieldErrors: Record<string, string> = {};
    try {
      const body = await res.json();
      message = body.message ?? message;
      fieldErrors = body.fieldErrors ?? {};
    } catch { /* non-JSON error body */ }
    throw new ApiError(res.status, message, fieldErrors);
  }
  return res.json() as Promise<T>;
}

const post = <T,>(path: string, body: unknown) => request<T>(path, { method: 'POST', body: JSON.stringify(body) });

export const api = {
  summary: () => request<DashboardSummary>('/orders/summary'),
  listOrders: () => request<OrderSummary[]>('/orders'),
  getOrder: (id: number | string) => request<OrderDetail>(`/orders/${id}`),
  createOrder: (input: CreateOrderInput) => post<OrderDetail>('/orders', input),
  dispatch: (id: number, input: DispatchInput) => post<OrderDetail>(`/orders/${id}/dispatches`, input),
  recordReturn: (id: number, input: ReturnInput) => post<OrderDetail>(`/orders/${id}/returns`, input),
  reverse: (id: number, input: ReversalInput) => post<OrderDetail>(`/orders/${id}/reversals`, input),
};
