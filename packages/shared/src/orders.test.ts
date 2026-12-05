import { describe, expect, it } from 'vitest';
import {
  ORDER_STATUSES,
  ORDER_TRANSITIONS,
  canTransition,
  isCustomerCancellable,
} from './orders.js';

describe('order lifecycle', () => {
  it('allows the happy path in order', () => {
    expect(canTransition('pending_payment', 'confirmed')).toBe(true);
    expect(canTransition('confirmed', 'processing')).toBe(true);
    expect(canTransition('processing', 'shipped')).toBe(true);
    expect(canTransition('shipped', 'out_for_delivery')).toBe(true);
    expect(canTransition('out_for_delivery', 'delivered')).toBe(true);
  });

  it('blocks skipping steps and leaving final states', () => {
    expect(canTransition('confirmed', 'delivered')).toBe(false);
    expect(canTransition('shipped', 'cancelled')).toBe(false);
    expect(ORDER_TRANSITIONS.cancelled).toHaveLength(0);
    expect(ORDER_TRANSITIONS.refunded).toHaveLength(0);
  });

  it('only targets known statuses', () => {
    for (const targets of Object.values(ORDER_TRANSITIONS)) {
      for (const t of targets) expect(ORDER_STATUSES).toContain(t);
    }
  });

  it('lets customers cancel only before shipping', () => {
    expect(isCustomerCancellable('processing')).toBe(true);
    expect(isCustomerCancellable('shipped')).toBe(false);
  });
});
