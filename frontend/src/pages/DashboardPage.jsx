import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import VoucherList from '../components/VoucherList';
import MonthlyLeaderboard from '../components/MonthlyLeaderboard';

const MonthlyVoucherChart = lazy(() => import('../components/MonthlyVoucherChart'));

const emptyVoucher = {
  storeName: '',
  voucherCode: '',
  amount: '',
  issuedAt: '',
  expiresAt: ''
};

function calculateExpiryDate(issueDate) {
  if (!issueDate) {
    return '';
  }

  const expiryDate = new Date(`${issueDate}T00:00:00Z`);
  if (Number.isNaN(expiryDate.getTime())) {
    return '';
  }

  expiryDate.setUTCFullYear(expiryDate.getUTCFullYear() + 1);
  return expiryDate.toISOString().slice(0, 10);
}

function DashboardPage() {
  const [voucher, setVoucher] = useState(emptyVoucher);
  const [voucherSource, setVoucherSource] = useState('MANUAL');
  const [addMode, setAddMode] = useState('MANUAL');
  const [vouchers, setVouchers] = useState([]);
  const [monthlyTotals, setMonthlyTotals] = useState([]);
  const [voucherTotals, setVoucherTotals] = useState({
    totalAmount: 0,
    totalSaved: 0,
    storeTotals: []
  });
  const [monthlyLeaderboard, setMonthlyLeaderboard] = useState([]);
  const [message, setMessage] = useState('');
  const [listError, setListError] = useState('');
  const [error, setError] = useState('');
  const [scanError, setScanError] = useState('');
  const [scanning, setScanning] = useState(false);
  const [scanPreview, setScanPreview] = useState(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [pendingVoucherId, setPendingVoucherId] = useState(null);
  const [activeTab, setActiveTab] = useState('vouchers');
  const navigate = useNavigate();
  const fileInputRef = useRef(null);
  const addModalCloseRef = useRef(null);
  const addModalTriggerRef = useRef(null);
  const scanControllerRef = useRef(null);
  const scanRequestIdRef = useRef(0);
  const accountEmail = localStorage.getItem('sgr_email') || 'Utilizator';
  const accountInitial = accountEmail.charAt(0).toUpperCase();

  const refreshVoucherTotals = useCallback(async () => {
    const response = await api.get('/vouchers/totals');
    setVoucherTotals(response.data);
  }, []);

  const refreshMonthlyTotals = useCallback(async () => {
    const response = await api.get('/vouchers/monthly-totals');
    setMonthlyTotals(response.data || []);
  }, []);

  const refreshMonthlyLeaderboard = useCallback(async () => {
    const response = await api.get('/leaderboard/monthly');
    setMonthlyLeaderboard(response.data || []);
  }, []);

  useEffect(() => {
    api.get('/vouchers')
      .then((response) => setVouchers(response.data || []))
      .catch(() => setListError('Bonurile nu au putut fi încărcate.'));
    refreshVoucherTotals()
      .catch(() => setListError('Totalurile bonurilor nu au putut fi încărcate.'));
    refreshMonthlyTotals()
      .catch(() => setListError('Graficul lunar nu a putut fi încărcat.'));
    refreshMonthlyLeaderboard()
      .catch(() => setListError('Clasamentul lunar nu a putut fi încărcat.'));
  }, [refreshMonthlyLeaderboard, refreshMonthlyTotals, refreshVoucherTotals]);

  useEffect(() => {
    if (!showAddModal) {
      return undefined;
    }

    const previousBodyOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    addModalCloseRef.current?.focus();
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') {
        closeAddModal();
      }
    };
    window.addEventListener('keydown', closeOnEscape);

    return () => {
      window.removeEventListener('keydown', closeOnEscape);
      document.body.style.overflow = previousBodyOverflow;
      addModalTriggerRef.current?.focus();
    };
  }, [showAddModal]);

  const closeAddModal = () => {
    scanRequestIdRef.current += 1;
    scanControllerRef.current?.abort();
    scanControllerRef.current = null;
    setScanning(false);
    setShowAddModal(false);
    setError('');
    setScanError('');
  };

  const openManualModal = (event) => {
    addModalTriggerRef.current = event.currentTarget;
    setVoucher({ ...emptyVoucher });
    setVoucherSource('MANUAL');
    setAddMode('MANUAL');
    setScanPreview(null);
    setError('');
    setScanError('');
    setMessage('');
    setShowAddModal(true);
  };

  const openFilePicker = (event) => {
    addModalTriggerRef.current = event.currentTarget;
    fileInputRef.current?.click();
  };

  const scanVoucher = async (file) => {
    if (!file) {
      setScanError('Selectează mai întâi o fotografie cu bonul.');
      return;
    }

    scanControllerRef.current?.abort();
    const controller = new AbortController();
    const requestId = scanRequestIdRef.current + 1;
    scanRequestIdRef.current = requestId;
    scanControllerRef.current = controller;

    setScanning(true);
    setScanError('');
    setError('');
    setMessage('');
    const formData = new FormData();
    formData.append('file', file);
    const timeout = setTimeout(() => controller.abort(), 60000);

    try {
      const response = await fetch(
        `${import.meta.env.VITE_OCR_URL || 'http://localhost:8000/api'}/scan-voucher`,
        { method: 'POST', body: formData, signal: controller.signal }
      );
      if (!response.ok) {
        throw new Error('Cererea OCR a eșuat.');
      }
      const data = await response.json();
      if (requestId !== scanRequestIdRef.current) {
        return;
      }
      setScanPreview(data);
      setVoucher({
        storeName: data.store_name || '',
        voucherCode: data.barcode_number || '',
        amount: data.voucher_value ?? '',
        issuedAt: data.print_date || '',
        expiresAt: calculateExpiryDate(data.print_date)
      });
      setVoucherSource('OCR');
    } catch (scanError) {
      if (requestId !== scanRequestIdRef.current) {
        return;
      }
      setScanError(scanError.name === 'AbortError'
        ? 'Timpul de scanare a expirat. Încearcă din nou cu o fotografie mai clară.'
        : 'Scanarea nu a reușit. Verifică dacă serviciul OCR este pornit.');
    } finally {
      clearTimeout(timeout);
      if (requestId === scanRequestIdRef.current) {
        scanControllerRef.current = null;
        setScanning(false);
      }
    }
  };

  const handleImageSelected = (event) => {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = '';
    if (!file) {
      return;
    }

    setVoucher({ ...emptyVoucher });
    setVoucherSource('MANUAL');
    setAddMode('OCR');
    setScanPreview(null);
    setScanError('');
    setError('');
    setMessage('');
    setShowAddModal(true);
    scanVoucher(file);
  };

  const signOut = () => {
    localStorage.removeItem('sgr_token');
    localStorage.removeItem('sgr_role');
    localStorage.removeItem('sgr_email');
    navigate('/', { replace: true });
  };

  const handleDashboardTabKeyDown = (event) => {
    let nextTab;
    if (event.key === 'ArrowRight') {
      nextTab = activeTab === 'vouchers' ? 'statistics' : 'vouchers';
    } else if (event.key === 'ArrowLeft') {
      nextTab = activeTab === 'vouchers' ? 'statistics' : 'vouchers';
    } else if (event.key === 'Home') {
      nextTab = 'vouchers';
    } else if (event.key === 'End') {
      nextTab = 'statistics';
    }

    if (nextTab) {
      event.preventDefault();
      setActiveTab(nextTab);
      document.getElementById(`wallet-tab-${nextTab}`)?.focus();
    }
  };

  const updateIssuedAt = (event) => {
    const issuedAt = event.target.value;
    setVoucher((previous) => ({
      ...previous,
      issuedAt,
      expiresAt: calculateExpiryDate(issuedAt)
    }));
  };

  const addVoucher = async (event) => {
    event.preventDefault();
    setMessage('');
    setError('');
    try {
      const response = await api.post('/vouchers', { ...voucher, source: voucherSource });
      setMessage('Bonul a fost adăugat cu succes.');
      setVouchers((previous) => [response.data, ...previous]);
      refreshVoucherTotals()
        .catch(() => setListError('Bonul a fost salvat, dar totalurile nu s-au putut actualiza.'));
      refreshMonthlyTotals()
        .catch(() => setListError('Bonul a fost salvat, dar graficul lunar nu s-a putut actualiza.'));
      refreshMonthlyLeaderboard()
        .catch(() => setListError('Bonul a fost salvat, dar clasamentul nu s-a putut actualiza.'));
      setVoucher({ ...emptyVoucher });
      setVoucherSource('MANUAL');
      setShowAddModal(false);
    } catch (err) {
      const serverMessage = err.response?.data?.message;
      if (serverMessage) {
        setError(serverMessage);
      } else if (!err.response) {
        setError('Serverul (http://localhost:8080) nu răspunde. Verifică dacă PostgreSQL și Spring Boot sunt pornite.');
      } else {
        setError(`Bonul nu a putut fi adăugat (HTTP ${err.response.status}).`);
      }
    }
  };

  const markVoucherUsed = async (voucherId) => {
    setMessage('');
    setListError('');
    setPendingVoucherId(voucherId);
    try {
      const response = await api.patch(`/vouchers/${voucherId}/used`);
      setVouchers((previous) => previous.map((item) => (
        item.id === voucherId ? response.data : item
      )));
      setMessage('Bonul a fost marcat ca folosit.');
      refreshVoucherTotals()
        .catch(() => setListError('Bonul a fost marcat ca folosit, dar totalurile nu s-au putut actualiza.'));
      return true;
    } catch (err) {
      const serverMessage = err.response?.data?.message;
      setListError(serverMessage || `Bonul nu a putut fi marcat ca folosit${err.response
        ? ` (HTTP ${err.response.status}).`
        : '.'}`);
      return false;
    } finally {
      setPendingVoucherId(null);
    }
  };

  return (
    <main className="wallet-app">
      <header className="wallet-header">
        <span className="wallet-brand">SGR<span>Wallet</span></span>
        <div className="wallet-account">
          <span className="wallet-account-initial" aria-hidden="true">{accountInitial}</span>
          <span className="wallet-account-email">{accountEmail}</span>
          {localStorage.getItem('sgr_role')?.toUpperCase() === 'ADMIN' && (
            <button type="button" className="wallet-signout" onClick={() => navigate('/admin/users')}>
              Utilizatori
            </button>
          )}
          <button type="button" className="wallet-signout" onClick={signOut}>Ieșire</button>
        </div>
      </header>

      <div className="wallet-main">
        <section className="wallet-welcome">
          <div>
            <p className="wallet-eyebrow">PORTOFEL SGR</p>
            <h1>{activeTab === 'vouchers' ? 'Bonurile tale' : 'Statistici & Clasament'}</h1>
          </div>
        </section>

        <div
          className="wallet-dashboard-tabs"
          role="tablist"
          aria-label="Secțiuni dashboard"
          onKeyDown={handleDashboardTabKeyDown}
        >
          <button
            type="button"
            id="wallet-tab-vouchers"
            role="tab"
            tabIndex={activeTab === 'vouchers' ? 0 : -1}
            aria-selected={activeTab === 'vouchers'}
            aria-controls="wallet-panel-vouchers"
            className={`wallet-dashboard-tab ${activeTab === 'vouchers' ? 'active' : ''}`}
            onClick={() => setActiveTab('vouchers')}
          >
            Bonuri
          </button>
          <button
            type="button"
            id="wallet-tab-statistics"
            role="tab"
            tabIndex={activeTab === 'statistics' ? 0 : -1}
            aria-selected={activeTab === 'statistics'}
            aria-controls="wallet-panel-statistics"
            className={`wallet-dashboard-tab ${activeTab === 'statistics' ? 'active' : ''}`}
            onClick={() => setActiveTab('statistics')}
          >
            Statistici &amp; Clasament
          </button>
        </div>

        <input
          ref={fileInputRef}
          className="wallet-file-input"
          type="file"
          accept="image/*"
          capture="environment"
          onChange={handleImageSelected}
          aria-label="Selectează sau fotografiază bonul"
        />

        <section
          id="wallet-panel-vouchers"
          role="tabpanel"
          aria-labelledby="wallet-tab-vouchers"
          hidden={activeTab !== 'vouchers'}
        >
          {(message || listError) && (
            <div className="wallet-alerts" aria-live="polite">
              {message && <p className="success">{message}</p>}
              {listError && <p className="error">{listError}</p>}
            </div>
          )}
          <VoucherList
            vouchers={vouchers}
            onMarkUsed={markVoucherUsed}
            onScanClick={openFilePicker}
            onManualClick={openManualModal}
            pendingVoucherId={pendingVoucherId}
            totalAmount={voucherTotals.totalAmount}
            totalSaved={voucherTotals.totalSaved}
            storeTotals={voucherTotals.storeTotals}
          />
        </section>

        <section
          id="wallet-panel-statistics"
          role="tabpanel"
          aria-labelledby="wallet-tab-statistics"
          hidden={activeTab !== 'statistics'}
        >
          <div className="wallet-statistics-grid">
            <Suspense fallback={<p>Se încarcă graficul lunar...</p>}>
              <MonthlyVoucherChart totals={monthlyTotals} />
            </Suspense>
            <MonthlyLeaderboard entries={monthlyLeaderboard} />
          </div>
        </section>
        {showAddModal && (
          <div
            className="wallet-modal-backdrop"
            onClick={(event) => {
              if (event.target === event.currentTarget) {
                closeAddModal();
              }
            }}
          >
            <section
              className="wallet-add-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="add-modal-title"
            >
              <div className="wallet-modal-heading">
                <div>
                  <p>{addMode === 'OCR' ? 'BON NOU · SCANARE' : 'BON NOU · INTRODUCERE MANUALĂ'}</p>
                  <h2 id="add-modal-title">
                    {scanning
                      ? 'Se citește bonul...'
                      : addMode === 'OCR'
                        ? 'Verifică datele citite'
                        : 'Adaugă manual'}
                  </h2>
                </div>
                <button
                  ref={addModalCloseRef}
                  className="wallet-modal-close"
                  type="button"
                  onClick={closeAddModal}
                  aria-label="Închide formularul"
                >
                  ×
                </button>
              </div>

              {scanning ? (
                <div className="wallet-ocr-loading" role="status">
                  <span className="wallet-loading-spinner" aria-hidden="true" />
                  <strong>Se extrag datele din fotografie</strong>
                  <span>Poate dura câteva secunde.</span>
                </div>
              ) : (
                <>
                  {scanError && <p className="error wallet-modal-error" role="alert">{scanError}</p>}
                  {error && <p className="error wallet-modal-error" role="alert">{error}</p>}
                  {scanPreview && (
                    <p className="wallet-scan-note">Verifică datele extrase și corectează-le dacă este nevoie.</p>
                  )}
                  {scanError && (
                    <button
                      className="wallet-retry-scan"
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                    >
                      Alege altă fotografie
                    </button>
                  )}
                  <form onSubmit={addVoucher} className="wallet-form">
                    <div className="wallet-fields">
                      <label className="wallet-field field-wide">
                        Magazin *
                        <input required name="storeName" placeholder="ex.: Lidl, Kaufland, Carrefour"
                          value={voucher.storeName}
                          onChange={(event) => setVoucher({ ...voucher, storeName: event.target.value })} />
                      </label>
                      <label className="wallet-field field-wide">
                        Valoare (RON) *
                        <input type="number" min="0.01" step="0.01" required name="amount"
                          placeholder="ex.: 0,50" value={voucher.amount}
                          onChange={(event) => setVoucher({ ...voucher, amount: event.target.value })} />
                      </label>
                      <label className="wallet-field">
                        Data emiterii
                        <input type="date" name="issuedAt" value={voucher.issuedAt}
                          onChange={updateIssuedAt} />
                      </label>
                      <label className="wallet-field">
                        Data expirării *
                        <input type="date" required name="expiresAt" value={voucher.expiresAt}
                          onChange={(event) => setVoucher({ ...voucher, expiresAt: event.target.value })} />
                      </label>
                      <label className="wallet-field field-wide">
                        Codul de bare *
                        <input required name="voucherCode" placeholder="Introdu codul de sub bare"
                          value={voucher.voucherCode}
                          onChange={(event) => setVoucher({ ...voucher, voucherCode: event.target.value })} />
                      </label>
                    </div>
                    <button className="wallet-primary-button">
                      {voucherSource === 'OCR' ? 'Confirmă și salvează bonul' : 'Salvează bonul'}
                    </button>
                  </form>
                </>
              )}
            </section>
          </div>
        )}

        <footer className="wallet-footer">SGRWallet · Bonurile tale, la îndemână</footer>
      </div>
    </main>
  );
}

export default DashboardPage;
