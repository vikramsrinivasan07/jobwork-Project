import { describe, expect, it } from 'vitest';
import { parseQty, today, validateDispatch, validateReturn } from '../validation';

const blank = { accepted: '', rejected: '', rework: '', scrap: '' };

describe('validateReturn', () => {
  it('computes live remaining pending', () => {
    const r = validateReturn({ ...blank, accepted: '30', scrap: '5' }, 50, today());
    expect(r.total).toBe(35);
    expect(r.remaining).toBe(15);
    expect(r.valid).toBe(true);
  });

  it('blocks a total above pending', () => {
    const r = validateReturn({ ...blank, accepted: '40', rejected: '11' }, 50, today());
    expect(r.valid).toBe(false);
    expect(r.remaining).toBe(-1);
    expect(r.errors.total).toMatch(/more than the 50 pieces pending/);
  });

  it('blocks empty, negative, decimal and non-numeric input', () => {
    expect(validateReturn(blank, 50, today()).valid).toBe(false);
    expect(validateReturn({ ...blank, accepted: '-3' }, 50, today()).errors.accepted).toBeDefined();
    expect(validateReturn({ ...blank, accepted: '2.5' }, 50, today()).errors.accepted).toBeDefined();
    expect(validateReturn({ ...blank, accepted: 'abc' }, 50, today()).errors.accepted).toBeDefined();
  });
});

describe('validateDispatch', () => {
  const base = { dcNumber: 'DC-1', date: today(), quantity: '10' };
  it('accepts a valid dispatch', () => expect(validateDispatch(base, 10).valid).toBe(true));
  it('blocks quantity above remaining', () => {
    expect(validateDispatch({ ...base, quantity: '11' }, 10).errors.quantity).toMatch(/Only 10/);
  });
  it('requires a DC number and a positive quantity', () => {
    expect(validateDispatch({ ...base, dcNumber: ' ' }, 10).errors.dcNumber).toBeDefined();
    expect(validateDispatch({ ...base, quantity: '0' }, 10).errors.quantity).toBeDefined();
  });
});

describe('parseQty', () => {
  it('treats blank as 0 and rejects junk', () => {
    expect(parseQty('')).toBe(0);
    expect(parseQty(' 12 ')).toBe(12);
    expect(parseQty('1e3')).toBeNull();
  });
});
