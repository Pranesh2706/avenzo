import { describe, expect, it } from 'vitest';
import { discountPercent, slugify, stockLevel } from './catalog.js';

describe('slugify', () => {
  it('makes clean URL slugs', () => {
    expect(slugify("Women's Party Dresses!")).toBe('womens-party-dresses');
    expect(slugify('  Café  Crème  ')).toBe('cafe-creme');
    expect(slugify('8 GB · 128 GB')).toBe('8-gb-128-gb');
  });
});

describe('stockLevel', () => {
  it('classifies stock', () => {
    expect(stockLevel(0, 5)).toBe('out');
    expect(stockLevel(3, 5)).toBe('low');
    expect(stockLevel(12, 5)).toBe('in');
  });
});

describe('discountPercent', () => {
  it('rounds down and ignores bad compare-at prices', () => {
    expect(discountPercent(429000, 520000)).toBe(17);
    expect(discountPercent(500, 500)).toBe(0);
    expect(discountPercent(500, null)).toBe(0);
  });
});
