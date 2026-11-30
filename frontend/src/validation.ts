// Pure validation helpers. The backend re-validates all of this independently.

export const today = () => new Date().toISOString().slice(0, 10);

/** Empty string counts as 0; anything that is not a whole non-negative number is invalid (null). */
export function parseQty(value: string): number | null {
  const v = value.trim();
  if (v === '') return 0;
  return /^\d{1,7}$/.test(v) ? Number(v) : null;
}

export type ReturnField = 'accepted' | 'rejected' | 'rework' | 'scrap';
export const RETURN_FIELDS: ReturnField[] = ['accepted', 'rejected', 'rework', 'scrap'];

export interface ReturnValidation {
  errors: Partial<Record<ReturnField | 'total' | 'date', string>>;
  total: number;
  remaining: number;
  valid: boolean;
}

export function validateReturn(
  values: Record<ReturnField, string>, pending: number, date: string,
): ReturnValidation {
  const errors: ReturnValidation['errors'] = {};
  let total = 0;
  for (const f of RETURN_FIELDS) {
    const n = parseQty(values[f]);
    if (n === null) errors[f] = 'Enter a whole number, 0 or more.';
    else total += n;
  }
  const remaining = pending - total;
  if (Object.keys(errors).length === 0) {
    if (total === 0) errors.total = 'Enter at least one piece.';
    else if (total > pending) errors.total = `Total ${total} is ${total - pending} more than the ${pending} pieces pending.`;
  }
  if (!date) errors.date = 'Choose the return date.';
  else if (date > today()) errors.date = 'Return date cannot be in the future.';
  return { errors, total, remaining, valid: Object.keys(errors).length === 0 };
}

export interface DispatchValues { dcNumber: string; date: string; quantity: string }

export function validateDispatch(v: DispatchValues, remaining: number) {
  const errors: Partial<Record<'dcNumber' | 'date' | 'quantity', string>> = {};
  if (!v.dcNumber.trim()) errors.dcNumber = 'Enter the delivery challan number.';
  else if (v.dcNumber.trim().length > 40) errors.dcNumber = 'Challan number is limited to 40 characters.';
  if (!v.date) errors.date = 'Choose the dispatch date.';
  else if (v.date > today()) errors.date = 'Dispatch date cannot be in the future.';
  const q = parseQty(v.quantity);
  if (v.quantity.trim() === '' || q === null || q < 1) errors.quantity = 'Enter a whole number of at least 1.';
  else if (q > remaining) errors.quantity = `Only ${remaining} pieces remain to dispatch.`;
  return { errors, valid: Object.keys(errors).length === 0 };
}

export function validateNewOrder(v: {
  subcontractor: string; item: string; process: string; quantity: string; ratePerPiece: string; expectedReturnDate: string;
}) {
  const errors: Partial<Record<keyof typeof v, string>> = {};
  if (!v.subcontractor.trim()) errors.subcontractor = 'Enter the subcontractor name.';
  if (!v.item.trim()) errors.item = 'Enter the item.';
  if (!v.process.trim()) errors.process = 'Enter the process.';
  const q = parseQty(v.quantity);
  if (v.quantity.trim() === '' || q === null || q < 1) errors.quantity = 'Enter a whole number of at least 1.';
  const rate = Number(v.ratePerPiece);
  if (v.ratePerPiece.trim() === '' || !Number.isFinite(rate) || rate <= 0) errors.ratePerPiece = 'Enter a rate above 0.';
  if (!v.expectedReturnDate) errors.expectedReturnDate = 'Choose the expected return date.';
  return { errors, valid: Object.keys(errors).length === 0 };
}
