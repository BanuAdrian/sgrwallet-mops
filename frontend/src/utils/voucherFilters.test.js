import { describe, expect, it } from 'vitest';
import {
  DEFAULT_VOUCHER_FILTERS,
  filterAndSortVouchers,
  formatExpiryDate,
  getUniqueStores,
  getVoucherStatus,
  hasActiveFilters,
  isVoucherExpired
} from './voucherFilters';

const NOW = new Date('2026-06-15T12:00:00Z').getTime();

const sampleVouchers = [
  {
    id: 1,
    storeName: 'Lidl',
    voucherCode: 'SGR-LIDL-001',
    amount: 10.5,
    addedDate: '2026-06-10T10:00:00Z',
    expiryDate: '2026-08-01T23:59:59Z',
    used: false
  },
  {
    id: 2,
    storeName: 'Kaufland',
    voucherCode: 'SGR-KAUF-002',
    amount: 25.0,
    addedDate: '2026-06-14T10:00:00Z',
    expiryDate: '2026-07-01T23:59:59Z',
    used: false
  },
  {
    id: 3,
    storeName: 'Carrefour',
    voucherCode: 'SGR-CARR-003',
    amount: 5.0,
    addedDate: '2026-06-05T10:00:00Z',
    expiryDate: '2026-09-15T23:59:59Z',
    used: true
  },
  {
    id: 4,
    storeName: 'Lidl',
    voucherCode: 'SGR-LIDL-EXP',
    amount: 15.0,
    addedDate: '2026-05-01T10:00:00Z',
    expiryDate: '2026-06-01T23:59:59Z',
    used: false
  }
];

describe('voucherFilters utilities (US-07)', () => {
  it('detects voucher status for available, used, expired by date, and expired flag', () => {
    expect(getVoucherStatus(sampleVouchers[0], NOW)).toBe('AVAILABLE');
    expect(getVoucherStatus(sampleVouchers[2], NOW)).toBe('USED');
    expect(getVoucherStatus(sampleVouchers[3], NOW)).toBe('EXPIRED');
    expect(isVoucherExpired({ expiryDate: '2026-06-15T12:00:00Z' }, NOW)).toBe(true);
    expect(getVoucherStatus({ used: false, expired: true, expiryDate: '2099-01-01T00:00:00Z' }, NOW)).toBe('EXPIRED');
  });

  it('extracts sorted unique stores ignoring case and whitespace', () => {
    const stores = getUniqueStores([
      { storeName: 'Lidl' },
      { storeName: '  lidl ' },
      { storeName: 'Carrefour' },
      { storeName: 'Kaufland' },
      { storeName: '' }
    ]);

    expect(stores).toEqual(['Carrefour', 'Kaufland', 'Lidl']);
  });

  it('filters vouchers by status', () => {
    expect(
      filterAndSortVouchers(sampleVouchers, { ...DEFAULT_VOUCHER_FILTERS, status: 'AVAILABLE' }, NOW)
        .map((voucher) => voucher.id)
    ).toEqual([2, 1]);

    expect(
      filterAndSortVouchers(sampleVouchers, { ...DEFAULT_VOUCHER_FILTERS, status: 'USED' }, NOW)
        .map((voucher) => voucher.id)
    ).toEqual([3]);

    expect(
      filterAndSortVouchers(sampleVouchers, { ...DEFAULT_VOUCHER_FILTERS, status: 'EXPIRED' }, NOW)
        .map((voucher) => voucher.id)
    ).toEqual([4]);
  });

  it('filters vouchers by store and search query', () => {
    expect(
      filterAndSortVouchers(sampleVouchers, { ...DEFAULT_VOUCHER_FILTERS, store: 'Lidl' }, NOW)
        .map((voucher) => voucher.id)
    ).toEqual([1, 4]);

    expect(
      filterAndSortVouchers(sampleVouchers, { ...DEFAULT_VOUCHER_FILTERS, search: 'kauf-002' }, NOW)
        .map((voucher) => voucher.id)
    ).toEqual([2]);

    expect(
      filterAndSortVouchers(
        sampleVouchers,
        { ...DEFAULT_VOUCHER_FILTERS, store: 'Lidl', status: 'AVAILABLE' },
        NOW
      ).map((voucher) => voucher.id)
    ).toEqual([1]);
  });

  it('sorts vouchers by expiry date, amount, store name, and added date', () => {
    expect(
      filterAndSortVouchers(sampleVouchers, { ...DEFAULT_VOUCHER_FILTERS, sortBy: 'EXPIRY_ASC' }, NOW)
        .map((voucher) => voucher.id)
    ).toEqual([4, 2, 1, 3]);

    expect(
      filterAndSortVouchers(sampleVouchers, { ...DEFAULT_VOUCHER_FILTERS, sortBy: 'EXPIRY_DESC' }, NOW)
        .map((voucher) => voucher.id)
    ).toEqual([3, 1, 2, 4]);

    expect(
      filterAndSortVouchers(sampleVouchers, { ...DEFAULT_VOUCHER_FILTERS, sortBy: 'AMOUNT_DESC' }, NOW)
        .map((voucher) => voucher.id)
    ).toEqual([2, 4, 1, 3]);

    expect(
      filterAndSortVouchers(sampleVouchers, { ...DEFAULT_VOUCHER_FILTERS, sortBy: 'AMOUNT_ASC' }, NOW)
        .map((voucher) => voucher.id)
    ).toEqual([3, 1, 4, 2]);

    expect(
      filterAndSortVouchers(sampleVouchers, { ...DEFAULT_VOUCHER_FILTERS, sortBy: 'STORE_ASC' }, NOW)
        .map((voucher) => voucher.id)
    ).toEqual([3, 2, 1, 4]);
  });

  it('places vouchers without expiry date at the end when sorting by expiry', () => {
    const withMissingExpiry = [
      { id: 10, storeName: 'Mega', amount: 3, used: false },
      { id: 11, storeName: 'Lidl', amount: 4, expiryDate: '2026-07-01T00:00:00Z', used: false }
    ];

    expect(
      filterAndSortVouchers(withMissingExpiry, { ...DEFAULT_VOUCHER_FILTERS, sortBy: 'EXPIRY_ASC' }, NOW)
        .map((voucher) => voucher.id)
    ).toEqual([11, 10]);
  });

  it('tracks active filters and formats expiry date in dd.MM.yyyy UTC', () => {
    expect(hasActiveFilters(DEFAULT_VOUCHER_FILTERS)).toBe(false);
    expect(hasActiveFilters({ ...DEFAULT_VOUCHER_FILTERS, store: 'Lidl' })).toBe(true);
    expect(hasActiveFilters({ ...DEFAULT_VOUCHER_FILTERS, sortBy: 'AMOUNT_DESC' })).toBe(true);
    expect(formatExpiryDate('2026-12-31T23:59:59Z')).toBe('31.12.2026');
    expect(formatExpiryDate(null)).toBe('');
  });
});
