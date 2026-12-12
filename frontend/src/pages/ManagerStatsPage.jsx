import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';

function formatMonth(month) {
  const [year, monthNumber] = month.split('-').map(Number);
  return new Intl.DateTimeFormat('ro-RO', {
    month: 'short',
    timeZone: 'UTC'
  }).format(new Date(Date.UTC(year, monthNumber - 1, 1)));
}

function formatVoucherCount(count, action) {
  const noun = count === 1 ? 'bon' : 'bonuri';
  const verb = count === 1
    ? (action === 'salvate' ? 'salvat' : 'reciclat')
    : action;
  return `${count} ${noun} ${verb}`;
}

function formatCurrency(value) {
  return `${Number(value).toLocaleString('ro-RO', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })} RON`;
}

function formatDateTime(value) {
  return new Intl.DateTimeFormat('ro-RO', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Europe/Bucharest'
  }).format(new Date(value));
}

function ManagerStatsPage() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    api.get('/manager/statistics')
      .then((response) => setStats(response.data))
      .catch((requestError) => {
        setError(requestError.response?.data?.message || 'Statisticile magazinului nu au putut fi încărcate.');
      })
      .finally(() => setLoading(false));
  }, []);

  const signOut = () => {
    localStorage.removeItem('sgr_token');
    localStorage.removeItem('sgr_role');
    localStorage.removeItem('sgr_email');
    navigate('/', { replace: true });
  };

  const recycledRate = stats?.totalVouchers > 0
    ? Math.round((stats.recycledVouchers / stats.totalVouchers) * 100)
    : 0;
  const notRecycledVouchers = stats
    ? Math.max(stats.totalVouchers - stats.recycledVouchers, 0)
    : 0;
  const ringCircumference = 2 * Math.PI * 48;
  const monthlyTrends = stats?.monthlyTrends || [];
  const monthlyMax = Math.max(
    1,
    ...monthlyTrends.flatMap(({ addedVouchers, recycledVouchers }) => [
      addedVouchers,
      recycledVouchers
    ])
  );
  const hasMonthlyActivity = monthlyTrends.some(
    ({ addedVouchers, recycledVouchers }) => addedVouchers > 0 || recycledVouchers > 0
  );
  const monthlyChartDescription = monthlyTrends
    .map(({ month, addedVouchers, recycledVouchers }) => (
      `${month}: ${formatVoucherCount(addedVouchers, 'salvate')}, ${formatVoucherCount(recycledVouchers, 'reciclate')}`
    ))
    .join('; ');
  const recentVouchers = stats?.recentVouchers || [];

  return (
    <main className="manager-dashboard">
      <header className="manager-header">
        <div className="manager-header-brand">
          <span className="manager-brand-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none">
              <path d="M4 10v10h16V10M3 10l2-6h14l2 6M3 10a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0" />
            </svg>
          </span>
          <span>SGR <strong>Wallet</strong></span>
        </div>
        <div className="manager-account">
          <span>{localStorage.getItem('sgr_email')}</span>
          <button type="button" onClick={signOut}>Ieșire</button>
        </div>
      </header>

      <div className="manager-content">
        {loading ? (
          <div className="manager-state" role="status">
            <span className="manager-spinner" aria-hidden="true" />
            Se încarcă statisticile...
          </div>
        ) : error ? (
          <p className="error manager-error" role="alert">{error}</p>
        ) : (
          <>
            <section className="manager-welcome">
              <p className="manager-eyebrow">DASHBOARD MANAGER</p>
              <h1>{stats.storeName}</h1>
              <p>Statistici despre bonurile salvate și reciclate în aplicație.</p>
            </section>

            <section className="manager-stats-grid" aria-label="Statistici magazin">
              <article className="manager-stat-card saved">
                <div className="manager-stat-icon" aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none">
                    <path d="M6 3h9l4 4v14H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z" />
                    <path d="M14 3v5h5M8 13h8m-8 4h8" />
                  </svg>
                </div>
                <p className="manager-stat-value">{stats.totalVouchers}</p>
                <h2>Bonuri salvate</h2>
                <p className="manager-stat-note">Total înregistrat pentru magazinul tău</p>
              </article>

              <article className="manager-stat-card recycled">
                <div className="manager-stat-icon" aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none">
                    <path d="m7 7 3-4 3 4m-3-4v8m5-2 5 1 1 5m-6-6 4 7m-6 1-4 3-5-3m9 0H5m2-9-3 3v5" />
                  </svg>
                </div>
                <p className="manager-stat-value">{stats.recycledVouchers}</p>
                <h2>Bonuri reciclate</h2>
                <p className="manager-stat-note">Bonuri marcate ca folosite de clienți</p>
              </article>

              <article className="manager-stat-card value">
                <div className="manager-stat-icon" aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none">
                    <path d="M12 2v20m5-15H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
                  </svg>
                </div>
                <p className="manager-stat-value currency">{formatCurrency(stats.totalValue || 0)}</p>
                <h2>Valoare totală</h2>
                <p className="manager-stat-note">Valoarea tuturor bonurilor salvate</p>
              </article>

              <article className="manager-stat-card average">
                <div className="manager-stat-icon" aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none">
                    <path d="M4 19V5m0 14h16M8 15l3-4 3 2 5-7" />
                  </svg>
                </div>
                <p className="manager-stat-value currency">{formatCurrency(stats.averageValue || 0)}</p>
                <h2>Valoare medie</h2>
                <p className="manager-stat-note">Valoarea medie a unui bon</p>
              </article>

              <article className="manager-stat-card customers">
                <div className="manager-stat-icon" aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none">
                    <path d="M16 21v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2m5-10a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm8-7.5a4 4 0 0 1 0 7.7m5 10.3v-2a4 4 0 0 0-3-3.9" />
                  </svg>
                </div>
                <p className="manager-stat-value">{stats.uniqueCustomers || 0}</p>
                <h2>Clienți unici</h2>
                <p className="manager-stat-note">Clienți care au adăugat cel puțin un bon</p>
              </article>

              <article className="manager-stat-card active">
                <div className="manager-stat-icon" aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none">
                    <rect x="3" y="5" width="18" height="16" rx="2" />
                    <path d="M16 3v4M8 3v4M3 10h18m-13 5 2 2 4-4" />
                  </svg>
                </div>
                <p className="manager-stat-value">{stats.activeDays || 0}</p>
                <h2>Zile active</h2>
                <p className="manager-stat-note">Zile cu bonuri adăugate în ultimele 6 luni</p>
              </article>
            </section>

            <section className="manager-monthly-card" aria-labelledby="manager-monthly-title">
              <header className="manager-monthly-header">
                <div>
                  <p className="manager-eyebrow">TENDINȚĂ</p>
                  <h2 id="manager-monthly-title">Evoluția bonurilor</h2>
                  <p>Salvări după data adăugării și reciclări după data marcării ca folosite.</p>
                </div>
                <div className="manager-monthly-legend" aria-label="Legendă grafic">
                  <span><i className="added" aria-hidden="true" />Bonuri salvate</span>
                  <span><i className="recycled" aria-hidden="true" />Bonuri reciclate</span>
                </div>
              </header>

              {hasMonthlyActivity ? (
                <div
                  className="manager-monthly-chart"
                  role="img"
                  aria-label={`Evoluția bonurilor în ultimele 6 luni: ${monthlyChartDescription}`}
                >
                  {monthlyTrends.map(({ month, addedVouchers, recycledVouchers }) => (
                    <div className="manager-month-column" key={month}>
                      <div className="manager-month-bars">
                        <span
                          className="manager-month-bar added"
                          title={formatVoucherCount(addedVouchers, 'salvate')}
                          style={{ height: `${(addedVouchers / monthlyMax) * 100}%` }}
                        />
                        <span
                          className="manager-month-bar recycled"
                          title={formatVoucherCount(recycledVouchers, 'reciclate')}
                          style={{ height: `${(recycledVouchers / monthlyMax) * 100}%` }}
                        />
                      </div>
                      <span className="manager-month-label">{formatMonth(month)}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="manager-monthly-empty">Nu există activitate în ultimele 6 luni.</p>
              )}
            </section>

            <section className="manager-overview-card" aria-labelledby="manager-overview-title">
              <div className="manager-overview-copy">
                <p className="manager-eyebrow">ACTIVITATEA MAGAZINULUI</p>
                <h2 id="manager-overview-title">Rata de reciclare</h2>
                <p>
                  Proporția bonurilor salvate care au fost marcate ca folosite de clienți.
                </p>
              </div>

              <div
                className="manager-recycling-chart"
                role="img"
                aria-label={`Rata de reciclare: ${recycledRate}%`}
              >
                <svg viewBox="0 0 120 120" aria-hidden="true">
                  <circle className="manager-ring-track" cx="60" cy="60" r="48" />
                  <circle
                    className="manager-ring-progress"
                    cx="60"
                    cy="60"
                    r="48"
                    strokeDasharray={`${(recycledRate / 100) * ringCircumference} ${ringCircumference}`}
                  />
                </svg>
                <span>{recycledRate}%</span>
              </div>

              <div className="manager-overview-legend" aria-label="Defalcarea bonurilor">
                <div>
                  <span className="manager-legend-dot recycled" aria-hidden="true" />
                  <span>Reciclate</span>
                  <strong>{stats.recycledVouchers}</strong>
                </div>
                <div>
                  <span className="manager-legend-dot not-recycled" aria-hidden="true" />
                  <span>Nereciclate</span>
                  <strong>{notRecycledVouchers}</strong>
                </div>
              </div>
            </section>

            <section className="manager-recent-card" aria-labelledby="manager-recent-title">
              <header className="manager-recent-header">
                <div>
                  <p className="manager-eyebrow">ULTIMA ACTIVITATE</p>
                  <h2 id="manager-recent-title">Bonuri adăugate recent</h2>
                </div>
                <span>Ultimele {recentVouchers.length} bonuri</span>
              </header>
              {recentVouchers.length === 0 ? (
                <p className="manager-recent-empty">Nu există bonuri înregistrate pentru acest magazin.</p>
              ) : (
                <ul className="manager-recent-list">
                  {recentVouchers.map((voucher, index) => (
                    <li key={`${voucher.addedDate}-${index}`}>
                      <div className="manager-recent-icon" aria-hidden="true">
                        <svg viewBox="0 0 24 24" fill="none">
                          <path d="M6 3h9l4 4v14H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z" />
                          <path d="M14 3v5h5M8 13h8m-8 4h5" />
                        </svg>
                      </div>
                      <div className="manager-recent-date">
                        <strong>{formatCurrency(voucher.value)}</strong>
                        <time dateTime={voucher.addedDate}>{formatDateTime(voucher.addedDate)}</time>
                      </div>
                      <span className={`manager-recent-status ${voucher.recycled ? 'recycled' : 'pending'}`}>
                        {voucher.recycled ? 'Reciclat' : 'Nereciclat'}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </>
        )}
      </div>
    </main>
  );
}

export default ManagerStatsPage;
