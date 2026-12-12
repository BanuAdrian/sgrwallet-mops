import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';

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
            </section>
          </>
        )}
      </div>
    </main>
  );
}

export default ManagerStatsPage;
