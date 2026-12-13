import { useEffect, useMemo, useRef, useState } from 'react';
import Barcode from 'react-barcode';
import PropTypes from 'prop-types';
import VoucherFilters from './VoucherFilters';
import {
  DEFAULT_VOUCHER_FILTERS,
  filterAndSortVouchers,
  formatExpiryDate,
  getUniqueStores,
  isVoucherExpired
} from '../utils/voucherFilters';

function getStoreBrand(storeName) {
  const name = storeName.toLowerCase();
  if (name.includes('lidl')) return 'lidl';
  if (name.includes('carrefour')) return 'carrefour';
  if (name.includes('kaufland')) return 'kaufland';
  return 'default';
}

function VoucherList({
  vouchers,
  onMarkUsed,
  onScanClick,
  onManualClick,
  pendingVoucherId,
  totalAmount,
  totalSaved,
  storeTotals
}) {
  const [selectedVoucher, setSelectedVoucher] = useState(null);
  const [filters, setFilters] = useState(DEFAULT_VOUCHER_FILTERS);
  const closeButtonRef = useRef(null);
  const returnFocusRef = useRef(null);
  const availableCount = vouchers.filter((voucher) => !voucher.used && !isVoucherExpired(voucher)).length;
  const stores = useMemo(() => getUniqueStores(vouchers), [vouchers]);
  const visibleVouchers = useMemo(
    () => filterAndSortVouchers(vouchers, filters),
    [vouchers, filters]
  );

  const resetFilters = () => {
    setFilters(DEFAULT_VOUCHER_FILTERS);
  };

  useEffect(() => {
    if (!selectedVoucher) {
      return undefined;
    }

    closeButtonRef.current?.focus();
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') {
        setSelectedVoucher(null);
      }
    };
    window.addEventListener('keydown', closeOnEscape);

    return () => {
      window.removeEventListener('keydown', closeOnEscape);
      returnFocusRef.current?.focus();
    };
  }, [selectedVoucher]);

  const openVoucher = (voucher, event) => {
    returnFocusRef.current = event.currentTarget;
    setSelectedVoucher(voucher);
  };

  const markSelectedUsed = async () => {
    const wasMarked = await onMarkUsed(selectedVoucher.id);
    if (wasMarked) {
      setSelectedVoucher(null);
    }
  };

  return (
    <>
      <section className="wallet-summary-card" aria-label="Rezumat portofel">
        <div className="wallet-summary-top">
          <div className="wallet-summary-metric wallet-balance">
            <span>Sold disponibil</span>
            <strong>{Number(totalAmount).toFixed(2)} <small>RON</small></strong>
            <p className="wallet-available-count">
              <strong>{availableCount}</strong>
              {availableCount === 1 ? ' bon disponibil' : ' bonuri disponibile'}
            </p>
          </div>
          <div className="wallet-summary-metric wallet-total-saved">
            <span>Total economisit</span>
            <strong>{Number(totalSaved).toFixed(2)} <small>RON</small></strong>
          </div>
        </div>

        {storeTotals.length > 0 && (
          <div className="wallet-store-totals" aria-label="Totaluri active pe magazin">
            {storeTotals.map(({ storeName, totalAmount: storeTotal }) => (
              <span key={storeName}>{storeName}: {Number(storeTotal).toFixed(2)} RON</span>
            ))}
          </div>
        )}

        <div className="wallet-summary-actions">
          <button type="button" className="wallet-scan-action" onClick={onScanClick}>
            <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M4 7h3l1.5-2h7L17 7h3a1 1 0 0 1 1 1v11H3V8a1 1 0 0 1 1-1Z" />
              <circle cx="12" cy="13" r="3.5" />
            </svg>
            Scanează bon
          </button>
          <button type="button" className="wallet-manual-action" onClick={onManualClick}>
            <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="m14 5 5 5M4 20l4.5-1 10-10a2.1 2.1 0 0 0-3-3l-10 10L4 20Z" />
            </svg>
            Adaugă manual
          </button>
        </div>
      </section>

      {vouchers.length === 0 ? (
        <div className="wallet-empty">
          <p>Nu ai bonuri salvate încă.</p>
          <span>Scanează un bon sau adaugă-l manual.</span>
        </div>
      ) : (
        <>
          <VoucherFilters
            filters={filters}
            stores={stores}
            onChange={setFilters}
            onReset={resetFilters}
          />

          {visibleVouchers.length === 0 ? (
            <div className="wallet-empty wallet-empty-filtered">
              <p>Niciun bon nu corespunde filtrelor selectate.</p>
              <button
                type="button"
                className="wallet-filter-reset"
                onClick={resetFilters}
              >
                Resetează filtrele
              </button>
            </div>
          ) : (
            <ul className="wallet-voucher-list" aria-label="Lista bonurilor">
              {visibleVouchers.map((voucher) => {
                const isPending = pendingVoucherId === voucher.id;
                const expired = isVoucherExpired(voucher);
                const disabled = voucher.used || expired || isPending;
                const formattedExpiry = formatExpiryDate(voucher.expiryDate);
                return (
                  <li className="wallet-voucher-item" key={voucher.id}>
                    <button
                      className={`wallet-voucher-open ${voucher.used ? 'used' : expired ? 'expired' : ''}`}
                      type="button"
                      disabled={disabled}
                      onClick={(event) => openVoucher(voucher, event)}
                      aria-label={`Afișează bonul de la ${voucher.storeName}, ${Number(voucher.amount).toFixed(2)} RON`}
                    >
                      <span className={`wallet-store-logo ${getStoreBrand(voucher.storeName)}`} aria-hidden="true">
                        {voucher.storeName.charAt(0).toUpperCase()}
                      </span>
                      <span className="wallet-voucher-info">
                        <strong>{voucher.storeName}</strong>
                        <span className="wallet-voucher-meta">
                          <span className={`wallet-voucher-state ${voucher.used ? 'used' : expired ? 'expired' : 'available'}`}>
                            {voucher.used ? 'Folosit' : expired ? 'Expirat' : 'Disponibil'}
                          </span>
                          {formattedExpiry && (
                            <span className="wallet-voucher-expiry">
                              Expiră: {formattedExpiry}
                            </span>
                          )}
                        </span>
                      </span>
                      <strong className="wallet-voucher-amount">
                        {Number(voucher.amount).toFixed(2)} <small>RON</small>
                      </strong>
                      {!disabled && (
                        <span className="wallet-voucher-actions" aria-hidden="true">
                          <svg viewBox="0 0 24 24" fill="none">
                            <path d="M3 5v14m3-14v14m3-14v14m3-14v14m3-14v14m3-14v14m3-14v14" />
                          </svg>
                          <span>›</span>
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}

      {selectedVoucher && (
        <div
          className="wallet-modal-backdrop"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              setSelectedVoucher(null);
            }
          }}
        >
          <section
            className="wallet-voucher-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="voucher-modal-title"
          >
            <div className="wallet-modal-heading">
              <div>
                <p>GATA PENTRU SCANARE</p>
                <h2 id="voucher-modal-title">{selectedVoucher.storeName}</h2>
              </div>
              <button
                ref={closeButtonRef}
                className="wallet-modal-close"
                type="button"
                onClick={() => setSelectedVoucher(null)}
                aria-label="Închide codul de bare"
              >
                ×
              </button>
            </div>
            <p className="wallet-modal-amount">
              {Number(selectedVoucher.amount).toFixed(2)} <span>RON</span>
            </p>
            <div
              className="wallet-modal-barcode"
              role="img"
              aria-label={`Cod de bare pentru bonul ${selectedVoucher.voucherCode}`}
            >
              <Barcode
                value={selectedVoucher.voucherCode}
                format="CODE128"
                width={1.6}
                height={100}
                displayValue={false}
                margin={0}
              />
            </div>
            <p className="wallet-modal-code">{selectedVoucher.voucherCode}</p>
            <p className="wallet-modal-hint">Mărește luminozitatea ecranului și prezintă codul la cititor.</p>
            <button
              className="wallet-mark-used"
              type="button"
              disabled={pendingVoucherId === selectedVoucher.id}
              onClick={markSelectedUsed}
            >
              {pendingVoucherId === selectedVoucher.id ? 'Se actualizează...' : 'Am folosit acest bon'}
            </button>
          </section>
        </div>
      )}
    </>
  );
}

VoucherList.propTypes = {
  vouchers: PropTypes.arrayOf(PropTypes.shape({
    id: PropTypes.oneOfType([PropTypes.number, PropTypes.string]).isRequired,
    storeName: PropTypes.string.isRequired,
    voucherCode: PropTypes.string.isRequired,
    amount: PropTypes.oneOfType([PropTypes.number, PropTypes.string]).isRequired,
    expiryDate: PropTypes.string,
    addedDate: PropTypes.string,
    used: PropTypes.bool.isRequired,
    expired: PropTypes.bool
  })).isRequired,
  onMarkUsed: PropTypes.func.isRequired,
  onScanClick: PropTypes.func.isRequired,
  onManualClick: PropTypes.func.isRequired,
  pendingVoucherId: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
  totalAmount: PropTypes.oneOfType([PropTypes.number, PropTypes.string]).isRequired,
  totalSaved: PropTypes.oneOfType([PropTypes.number, PropTypes.string]).isRequired,
  storeTotals: PropTypes.arrayOf(PropTypes.shape({
    storeName: PropTypes.string.isRequired,
    totalAmount: PropTypes.oneOfType([PropTypes.number, PropTypes.string]).isRequired
  })).isRequired
};

export default VoucherList;
