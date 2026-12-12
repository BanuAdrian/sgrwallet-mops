export const DEFAULT_VOUCHER_FILTERS = {
  status: 'ALL',
  store: 'ALL',
  sortBy: 'ADDED_DESC',
  search: ''
};

export const STATUS_FILTER_OPTIONS = [
  { value: 'ALL', label: 'Toate' },
  { value: 'AVAILABLE', label: 'Disponibile' },
  { value: 'USED', label: 'Folosite' },
  { value: 'EXPIRED', label: 'Expirate' }
];

export const SORT_OPTIONS = [
  { value: 'ADDED_DESC', label: 'Cele mai noi' },
  { value: 'EXPIRY_ASC', label: 'Expiră curând' },
  { value: 'EXPIRY_DESC', label: 'Expiră mai târziu' },
  { value: 'AMOUNT_DESC', label: 'Valoare: mare → mic' },
  { value: 'AMOUNT_ASC', label: 'Valoare: mic → mare' },
  { value: 'STORE_ASC', label: 'Magazin (A–Z)' }
];

export function isVoucherExpired(voucher, now = Date.now()) {
  return Boolean(voucher?.expired)
    || Boolean(voucher?.expiryDate && new Date(voucher.expiryDate).getTime() <= now);
}

export function getVoucherStatus(voucher, now = Date.now()) {
  if (voucher?.used) {
    return 'USED';
  }
  if (isVoucherExpired(voucher, now)) {
    return 'EXPIRED';
  }
  return 'AVAILABLE';
}

export function getUniqueStores(vouchers) {
  const seen = new Map();
  for (const voucher of vouchers) {
    const rawName = voucher?.storeName?.trim();
    if (!rawName) {
      continue;
    }
    const key = rawName.toLocaleLowerCase('ro');
    if (!seen.has(key)) {
      seen.set(key, rawName);
    }
  }
  return Array.from(seen.values()).sort((a, b) => a.localeCompare(b, 'ro', { sensitivity: 'base' }));
}

export function hasActiveFilters(filters) {
  return filters.status !== DEFAULT_VOUCHER_FILTERS.status
    || filters.store !== DEFAULT_VOUCHER_FILTERS.store
    || filters.sortBy !== DEFAULT_VOUCHER_FILTERS.sortBy
    || filters.search.trim() !== '';
}

function parseTimestamp(value) {
  if (!value) {
    return null;
  }
  const timestamp = new Date(value).getTime();
  return Number.isNaN(timestamp) ? null : timestamp;
}

function compareNullableTimestamps(first, second, direction) {
  if (first === null && second === null) {
    return 0;
  }
  if (first === null) {
    return 1;
  }
  if (second === null) {
    return -1;
  }
  return direction === 'ASC' ? first - second : second - first;
}

export function filterAndSortVouchers(vouchers, filters = DEFAULT_VOUCHER_FILTERS, now = Date.now()) {
  const {
    status = DEFAULT_VOUCHER_FILTERS.status,
    store = DEFAULT_VOUCHER_FILTERS.store,
    sortBy = DEFAULT_VOUCHER_FILTERS.sortBy,
    search = ''
  } = filters;

  const normalizedStore = store.trim().toLocaleLowerCase('ro');
  const normalizedSearch = search.trim().toLocaleLowerCase('ro');

  const indexed = vouchers
    .map((voucher, index) => ({ voucher, index }))
    .filter(({ voucher }) => {
      if (status !== 'ALL' && getVoucherStatus(voucher, now) !== status) {
        return false;
      }
      if (store !== 'ALL') {
        const voucherStore = (voucher.storeName || '').trim().toLocaleLowerCase('ro');
        if (voucherStore !== normalizedStore) {
          return false;
        }
      }
      if (normalizedSearch) {
        const haystack = `${voucher.storeName || ''} ${voucher.voucherCode || ''}`.toLocaleLowerCase('ro');
        if (!haystack.includes(normalizedSearch)) {
          return false;
        }
      }
      return true;
    });

  indexed.sort((left, right) => {
    let diff = 0;
    const a = left.voucher;
    const b = right.voucher;

    switch (sortBy) {
      case 'EXPIRY_ASC':
        diff = compareNullableTimestamps(parseTimestamp(a.expiryDate), parseTimestamp(b.expiryDate), 'ASC');
        break;
      case 'EXPIRY_DESC':
        diff = compareNullableTimestamps(parseTimestamp(a.expiryDate), parseTimestamp(b.expiryDate), 'DESC');
        break;
      case 'AMOUNT_DESC':
        diff = Number(b.amount) - Number(a.amount);
        break;
      case 'AMOUNT_ASC':
        diff = Number(a.amount) - Number(b.amount);
        break;
      case 'STORE_ASC':
        diff = (a.storeName || '').localeCompare(b.storeName || '', 'ro', { sensitivity: 'base' });
        break;
      case 'ADDED_DESC':
      default:
        diff = compareNullableTimestamps(parseTimestamp(a.addedDate), parseTimestamp(b.addedDate), 'DESC');
        break;
    }

    return diff !== 0 ? diff : left.index - right.index;
  });

  return indexed.map(({ voucher }) => voucher);
}

export function formatExpiryDate(expiryDate) {
  const timestamp = parseTimestamp(expiryDate);
  if (timestamp === null) {
    return '';
  }
  const date = new Date(timestamp);
  const day = String(date.getUTCDate()).padStart(2, '0');
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const year = date.getUTCFullYear();
  return `${day}.${month}.${year}`;
}
