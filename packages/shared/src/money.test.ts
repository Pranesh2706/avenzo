import { describe, expect, it } from 'vitest';
import { formatINR, paiseToRupees, percentOf, rupeesToPaise } from './money.js';

describe('money helpers', () => {
  it('converts rupees to integer paise without float drift', () => {
    expect(rupeesToPaise(0.1 + 0.2)).toBe(30);
    expect(rupeesToPaise(499.5)).toBe(49950);
  });

  it('formats with Indian digit grouping', () => {
    expect(formatINR(12345600)).toBe('₹1,23,456');
    expect(formatINR(49950)).toBe('₹499.5');
  });

  it('rejects non-integer paise', () => {
    expect(() => paiseToRupees(10.5)).toThrow(TypeError);
  });

  it('rounds percentages to the nearest paisa', () => {
    expect(percentOf(99999, 10)).toBe(10000);
    expect(() => percentOf(100, 120)).toThrow(RangeError);
  });
});
