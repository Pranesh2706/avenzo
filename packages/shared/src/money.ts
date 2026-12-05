/**
 * All money in Avenzo is stored as integer paise (1 rupee = 100 paise).
 * Integers avoid floating point errors such as 0.1 + 0.2 !== 0.3.
 */

const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 2,
  minimumFractionDigits: 0,
});

/** ₹499.50 -> 49950 */
export function rupeesToPaise(rupees: number): number {
  if (!Number.isFinite(rupees)) throw new RangeError('Amount must be a finite number');
  return Math.round(rupees * 100);
}

/** 49950 -> 499.5 */
export function paiseToRupees(paise: number): number {
  assertPaise(paise);
  return paise / 100;
}

/** 4995000 -> "₹49,950" (Indian digit grouping) */
export function formatINR(paise: number): string {
  return inrFormatter.format(paiseToRupees(paise));
}

/** Percentage of an amount, rounded to the nearest paisa. */
export function percentOf(paise: number, percent: number): number {
  assertPaise(paise);
  if (percent < 0 || percent > 100) throw new RangeError('Percent must be between 0 and 100');
  return Math.round((paise * percent) / 100);
}

export function assertPaise(value: number): void {
  if (!Number.isSafeInteger(value)) {
    throw new TypeError(`Money must be an integer number of paise, got ${value}`);
  }
}
