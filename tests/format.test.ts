import { describe, it, expect } from 'vitest';
import {
  formatPrice,
  calculateDiscount,
  isValidIsoDate,
  formatTimeRemaining,
} from '@/lib/format';

describe('Format Utilities', () => {
  it('formats zero price or isFree as "Free"', () => {
    expect(formatPrice(0)).toBe('Free');
    expect(formatPrice(19.99, 'USD', true)).toBe('Free');
  });

  it('never turns a missing or null price into zero automatically', () => {
    expect(formatPrice(null)).toBe('N/A');
    expect(formatPrice(undefined)).toBe('N/A');
    expect(formatPrice(NaN)).toBe('N/A');
  });

  it('formats USD and CAD currencies correctly', () => {
    expect(formatPrice(14.99, 'USD')).toBe('$14.99');
    expect(formatPrice(19.99, 'CAD')).toBe('CA$19.99');
    expect(formatPrice(9.99, 'EUR')).toBe('EUR 9.99');
  });

  it('calculates discount percentage accurately with rounding', () => {
    expect(calculateDiscount(59.99, 14.99)).toBe(75);
    expect(calculateDiscount(19.99, 0)).toBe(100);
    expect(calculateDiscount(10, 10)).toBe(0);
    expect(calculateDiscount(null, 5)).toBe(null);
    expect(calculateDiscount(10, null)).toBe(null);
  });

  it('validates ISO 8601 dates', () => {
    expect(isValidIsoDate('2026-10-29T15:00:00.000Z')).toBe(true);
    expect(isValidIsoDate('invalid-date')).toBe(false);
    expect(isValidIsoDate(null)).toBe(false);
  });

  it('evaluates expiration time remaining and urgency', () => {
    const past = new Date(Date.now() - 10000).toISOString();
    expect(formatTimeRemaining(past).isExpired).toBe(true);

    const soon = new Date(Date.now() + 12 * 3600 * 1000).toISOString();
    expect(formatTimeRemaining(soon).isUrgent).toBe(true);

    const later = new Date(Date.now() + 5 * 24 * 3600 * 1000).toISOString();
    expect(formatTimeRemaining(later).isUrgent).toBe(false);
  });
});
