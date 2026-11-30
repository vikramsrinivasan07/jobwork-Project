export type OrderStatus = 'OPEN' | 'PARTIALLY_DISPATCHED' | 'IN_PROCESS' | 'PARTIALLY_RETURNED' | 'CLOSED';

export interface Reconciliation {
  ordered: number;
  dispatched: number;
  accepted: number;
  rejected: number;
  rework: number;
  scrap: number;
  pending: number;
  balanced: boolean;
}

export interface OrderSummary {
  id: number;
  orderNo: string;
  subcontractor: string;
  item: string;
  process: string;
  quantity: number;
  ratePerPiece: number;
  expectedReturnDate: string;
  status: OrderStatus;
  overdue: boolean;
  reconciliation: Reconciliation;
  createdAt: string;
}

export interface TimelineEntry {
  id: number;
  type: 'DISPATCH' | 'RETURN';
  date: string;
  createdAt: string;
  dcNumber: string | null;
  quantity: number | null;
  accepted: number | null;
  rejected: number | null;
  rework: number | null;
  scrap: number | null;
  reversalOfId: number | null;
  reversed: boolean;
  reason: string | null;
}

export interface OrderDetail {
  order: OrderSummary;
  remainingToDispatch: number;
  timeline: TimelineEntry[];
}

export interface DashboardSummary {
  totalOrders: number;
  openOrders: number;
  overdueOrders: number;
  piecesWithSubcontractors: number;
  statusCounts: Record<OrderStatus, number>;
}

export interface CreateOrderInput {
  subcontractor: string;
  item: string;
  process: string;
  quantity: number;
  ratePerPiece: number;
  expectedReturnDate: string;
}
export interface DispatchInput { dcNumber: string; dispatchDate: string; quantity: number }
export interface ReturnInput { returnDate: string; accepted: number; rejected: number; rework: number; scrap: number }
export interface ReversalInput { entryType: 'DISPATCH' | 'RETURN'; entryId: number; reason: string }

export const STATUS_LABEL: Record<OrderStatus, string> = {
  OPEN: 'Open',
  PARTIALLY_DISPATCHED: 'Partially dispatched',
  IN_PROCESS: 'In process',
  PARTIALLY_RETURNED: 'Partially returned',
  CLOSED: 'Closed',
};
