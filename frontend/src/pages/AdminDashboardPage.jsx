import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import api from '../services/api';

const auditActionLabels = {
  USER_BLOCKED: 'Utilizator blocat',
  USER_UNBLOCKED: 'Utilizator deblocat',
  MANAGER_APPROVED: 'Manager aprobat',
  USER_DELETED: 'Utilizator șters'
};

function formatAuditTimestamp(timestamp) {
  const date = new Date(timestamp);
  return Number.isNaN(date.getTime()) ? 'Dată indisponibilă' : date.toLocaleString('ro-RO');
}

function AdminDashboardPage() {
  const [users, setUsers] = useState([]);
  const [auditHistory, setAuditHistory] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [busyUserId, setBusyUserId] = useState(null);
  const [error, setError] = useState('');
  const [auditError, setAuditError] = useState('');
  const navigate = useNavigate();
  const location = useLocation();
  const activeTab = location.pathname === '/admin/users'
    ? 'users'
    : location.pathname === '/admin/audit'
      ? 'audit'
      : 'dashboard';
  const adminEmail = localStorage.getItem('sgr_email') || 'Administrator';

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [usersResponse, auditResponse] = await Promise.all([
        api.get('/admin/users'),
        api.get('/admin/audit-logs')
      ]);
      setUsers(usersResponse.data);
      setAuditHistory(auditResponse.data);
      setAuditError('');
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Dashboardul de administrare nu a putut fi încărcat.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const refreshAuditHistory = async () => {
    setAuditError('');
    try {
      const response = await api.get('/admin/audit-logs');
      setAuditHistory(response.data);
    } catch (requestError) {
      setAuditError(requestError.response?.data?.message || 'Istoricul acțiunilor nu a putut fi actualizat.');
    }
  };

  const pendingManagers = useMemo(
    () => users.filter((user) => user.role?.toUpperCase() === 'MANAGER'
      && user.status?.toUpperCase() === 'PENDING'),
    [users]
  );
  const managerCount = users.filter((user) => user.role?.toUpperCase() === 'MANAGER').length;
  const recentAuditHistory = auditHistory.slice(0, 5);
  const normalizedSearch = searchTerm.trim().toLowerCase();
  const visibleUsers = users.filter((user) => (
    [user.name, user.email, user.role, user.status, user.storeName]
      .some((value) => value?.toLowerCase().includes(normalizedSearch))
  ));

  const approveManager = async (user) => {
    setBusyUserId(user.id);
    setError('');
    try {
      const response = await api.patch(`/admin/users/${user.id}/approve`);
      setUsers((currentUsers) => currentUsers.map((currentUser) => (
        currentUser.id === user.id ? response.data : currentUser
      )));
      await refreshAuditHistory();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Cererea managerului nu a putut fi aprobată.');
    } finally {
      setBusyUserId(null);
    }
  };

  const rejectManager = async (user) => {
    if (!window.confirm(`Sigur dorești să respingi cererea lui ${user.email}?`)) {
      return;
    }
    setBusyUserId(user.id);
    setError('');
    try {
      await api.delete(`/admin/users/${user.id}`);
      setUsers((currentUsers) => currentUsers.filter((currentUser) => currentUser.id !== user.id));
      await refreshAuditHistory();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Cererea managerului nu a putut fi respinsă.');
    } finally {
      setBusyUserId(null);
    }
  };

  const toggleBlock = async (user) => {
    setBusyUserId(user.id);
    setError('');
    try {
      const response = await api.patch(`/admin/users/${user.id}/block`);
      setUsers((currentUsers) => currentUsers.map((currentUser) => (
        currentUser.id === user.id ? response.data : currentUser
      )));
      await refreshAuditHistory();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Statusul utilizatorului nu a putut fi schimbat.');
    } finally {
      setBusyUserId(null);
    }
  };

  const deleteUser = async (user) => {
    if (!window.confirm(`Sigur dorești să ștergi utilizatorul ${user.name || user.email}?`)) {
      return;
    }
    setBusyUserId(user.id);
    setError('');
    try {
      await api.delete(`/admin/users/${user.id}`);
      setUsers((currentUsers) => currentUsers.filter((currentUser) => currentUser.id !== user.id));
      await refreshAuditHistory();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Utilizatorul nu a putut fi șters.');
    } finally {
      setBusyUserId(null);
    }
  };

  const signOut = () => {
    localStorage.removeItem('sgr_token');
    localStorage.removeItem('sgr_role');
    localStorage.removeItem('sgr_email');
    navigate('/', { replace: true });
  };

  return (
    <main className="admin-dashboard-app">
      <header className="admin-dashboard-header">
        <div className="admin-dashboard-header-inner">
          <Link className="admin-dashboard-brand" to="/admin">
            <span className="admin-dashboard-brand-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none">
                <path d="M12 3 19 6v5c0 4.5-2.8 7.7-7 10-4.2-2.3-7-5.5-7-10V6l7-3Z" />
                <path d="m9 12 2 2 4-4" />
              </svg>
            </span>
            <span>
              <strong>Admin Portal</strong>
              <small>SGRWallet · System Management</small>
            </span>
          </Link>
          <div className="admin-dashboard-account">
            <span title={adminEmail}>{adminEmail}</span>
            <button type="button" onClick={signOut} aria-label="Deconectare">
              Ieșire
            </button>
          </div>
        </div>
      </header>

      <div className="admin-dashboard-main">
        <section className="admin-dashboard-welcome">
          <div>
            <p className="admin-dashboard-eyebrow">PANOU DE CONTROL</p>
            <h1>Bun venit, administrator</h1>
            <p>Monitorizează utilizatorii, cererile managerilor și activitatea platformei.</p>
          </div>
        </section>

        <nav className="admin-dashboard-nav" aria-label="Navigare administrare">
          <div className="admin-dashboard-tabs" role="tablist" aria-label="Secțiuni admin">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'dashboard'}
              aria-controls="admin-panel-dashboard"
              onClick={() => navigate('/admin')}
            >
              Dashboard
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'users'}
              aria-controls="admin-panel-users"
              onClick={() => navigate('/admin/users')}
            >
              Utilizatori
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'audit'}
              aria-controls="admin-panel-audit"
              onClick={() => navigate('/admin/audit')}
            >
              Loguri audit
            </button>
          </div>
        </nav>

        {error && <p className="error admin-dashboard-error" role="alert">{error}</p>}
        {auditError && <p className="error admin-dashboard-error" role="alert">{auditError}</p>}

        {loading ? (
          <div className="admin-dashboard-loading" role="status">Se încarcă consola de administrare...</div>
        ) : (
          <>
            <section
              id="admin-panel-dashboard"
              role="tabpanel"
              aria-label="Dashboard"
              hidden={activeTab !== 'dashboard'}
              className="admin-dashboard-panel"
            >
              <div className="admin-dashboard-stats">
                <article className="admin-dashboard-stat users">
                  <span className="admin-dashboard-stat-icon" aria-hidden="true">
                    <svg viewBox="0 0 24 24" fill="none">
                      <path d="M16 20v-1.5a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4V20m7-9a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm7-7.5a4 4 0 0 1 0 7.8m2 3.2a4 4 0 0 1 4 4V20" />
                    </svg>
                  </span>
                  <span className="admin-dashboard-stat-label">Total utilizatori</span>
                  <strong>{users.length}</strong>
                </article>
                <article className="admin-dashboard-stat managers">
                  <span className="admin-dashboard-stat-icon" aria-hidden="true">
                    <svg viewBox="0 0 24 24" fill="none">
                      <path d="M3 21h18M5 21V7l7-4 7 4v14M9 10h.01M15 10h.01M9 14h.01M15 14h.01M10 21v-3h4v3" />
                    </svg>
                  </span>
                  <span className="admin-dashboard-stat-label">Manageri</span>
                  <strong>{managerCount}</strong>
                </article>
                <article className="admin-dashboard-stat pending">
                  <span className="admin-dashboard-stat-icon" aria-hidden="true">
                    <svg viewBox="0 0 24 24" fill="none">
                      <circle cx="12" cy="12" r="9" />
                      <path d="M12 7v5l3 2" />
                    </svg>
                  </span>
                  <span className="admin-dashboard-stat-label">Cereri în așteptare</span>
                  <strong>{pendingManagers.length}</strong>
                </article>
              </div>

              <div className="admin-dashboard-content-grid">
                <section className="admin-dashboard-card admin-pending-card">
                  <div className="admin-dashboard-card-heading">
                    <div>
                      <p className="admin-dashboard-eyebrow">APROBĂRI</p>
                      <h2>Cereri manageri</h2>
                    </div>
                    <span className="admin-dashboard-count">{pendingManagers.length}</span>
                  </div>
                  {pendingManagers.length === 0 ? (
                    <p className="admin-dashboard-empty">Nu există cereri de manager în așteptare.</p>
                  ) : (
                    <ul className="admin-pending-list">
                      {pendingManagers.map((user) => (
                        <li key={user.id}>
                          <div className="admin-pending-user">
                            <strong>{user.name || user.email}</strong>
                            <span>{user.email}</span>
                            {user.storeName && <small>{user.storeName}</small>}
                          </div>
                          <div className="admin-pending-actions">
                            <button
                              type="button"
                              disabled={busyUserId === user.id}
                              onClick={() => approveManager(user)}
                            >
                              Aprobă
                            </button>
                            <button
                              type="button"
                              className="reject"
                              disabled={busyUserId === user.id}
                              onClick={() => rejectManager(user)}
                            >
                              Respinge
                            </button>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>

                <section className="admin-dashboard-card admin-recent-audit">
                  <div className="admin-dashboard-card-heading">
                    <div>
                      <p className="admin-dashboard-eyebrow">ACTIVITATE</p>
                      <h2>Acțiuni recente</h2>
                    </div>
                    <button type="button" onClick={() => navigate('/admin/audit')}>Vezi toate</button>
                  </div>
                  {recentAuditHistory.length === 0 ? (
                    <p className="admin-dashboard-empty">Nu există activitate administrativă înregistrată.</p>
                  ) : (
                    <ul className="admin-audit-list">
                      {recentAuditHistory.map((entry) => (
                        <li key={entry.id}>
                          <span className="admin-audit-marker" aria-hidden="true" />
                          <div>
                            <strong>{auditActionLabels[entry.action] || entry.action}</strong>
                            <span>{entry.targetUserEmail}</span>
                          </div>
                          <time dateTime={entry.timestamp}>{formatAuditTimestamp(entry.timestamp)}</time>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              </div>
            </section>

            <section
              id="admin-panel-users"
              role="tabpanel"
              aria-label="Utilizatori"
              hidden={activeTab !== 'users'}
              className="admin-dashboard-panel"
            >
              <section className="admin-dashboard-card admin-users-panel">
                <div className="admin-users-panel-heading">
                  <div>
                    <p className="admin-dashboard-eyebrow">CONTURI ȘI ACCES</p>
                    <h2>Administrare utilizatori</h2>
                  </div>
                  <label className="admin-users-search">
                    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                      <circle cx="10.8" cy="10.8" r="6.8" />
                      <path d="m16 16 4.5 4.5" />
                    </svg>
                    <input
                      type="search"
                      aria-label="Caută după nume, email sau rol"
                      placeholder="Caută utilizatori..."
                      value={searchTerm}
                      onChange={(event) => setSearchTerm(event.target.value)}
                    />
                  </label>
                </div>
                <div className="admin-users-table-wrap">
                  <table className="admin-users-table" aria-label="Utilizatori platformă">
                    <thead>
                      <tr>
                        <th>Nume</th>
                        <th>Email</th>
                        <th>Rol</th>
                        <th>Status</th>
                        <th>Acțiuni</th>
                      </tr>
                    </thead>
                    <tbody>
                      {visibleUsers.length === 0 ? (
                        <tr>
                          <td colSpan="5">
                            {users.length === 0
                              ? 'Nu există utilizatori.'
                              : 'Nu există utilizatori pentru această căutare.'}
                          </td>
                        </tr>
                      ) : visibleUsers.map((user) => {
                        const isPendingManager = user.role?.toUpperCase() === 'MANAGER'
                          && user.status?.toUpperCase() === 'PENDING';
                        const isActive = user.status?.toUpperCase() === 'ACTIVE';
                        const isCurrentAdmin = user.email?.trim().toLowerCase()
                          === adminEmail.trim().toLowerCase();
                        return (
                          <tr key={user.id}>
                            <td>
                              <strong>{user.name || '—'}</strong>
                              {user.storeName && <small className="admin-user-store">{user.storeName}</small>}
                            </td>
                            <td>{user.email}</td>
                            <td>{user.role}</td>
                            <td>
                              <span className={`admin-user-status ${user.status.toLowerCase()}`}>
                                {user.status}
                              </span>
                            </td>
                            <td>
                              {isCurrentAdmin ? (
                                <span className="admin-self-account-label">Contul tău</span>
                              ) : (
                                <div className="admin-user-actions">
                                  {isPendingManager ? (
                                    <button
                                      type="button"
                                      disabled={busyUserId === user.id}
                                      onClick={() => approveManager(user)}
                                    >
                                      Aprobă
                                    </button>
                                  ) : (
                                    <button
                                      type="button"
                                      disabled={busyUserId === user.id}
                                      onClick={() => toggleBlock(user)}
                                    >
                                      {isActive ? 'Blochează' : 'Deblochează'}
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    className="admin-user-delete"
                                    disabled={busyUserId === user.id}
                                    onClick={() => deleteUser(user)}
                                  >
                                    Șterge
                                  </button>
                                </div>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </section>
            </section>

            <section
              id="admin-panel-audit"
              role="tabpanel"
              aria-label="Loguri audit"
              hidden={activeTab !== 'audit'}
              className="admin-dashboard-panel"
            >
              <section className="admin-dashboard-card admin-audit-table-card">
                <div className="admin-dashboard-card-heading">
                  <div>
                    <p className="admin-dashboard-eyebrow">SECURITATE ȘI TRANSPARENȚĂ</p>
                    <h2>Istoric acțiuni administrative</h2>
                  </div>
                </div>
                <div className="admin-users-table-wrap">
                  <table className="admin-users-table" aria-label="Istoric acțiuni administrative">
                    <thead>
                      <tr>
                        <th>Acțiune</th>
                        <th>Administrator</th>
                        <th>Utilizator vizat</th>
                        <th>Detalii</th>
                        <th>Data</th>
                      </tr>
                    </thead>
                    <tbody>
                      {auditHistory.length === 0 ? (
                        <tr><td colSpan="5">Nu există acțiuni administrative înregistrate.</td></tr>
                      ) : auditHistory.map((entry) => (
                        <tr key={entry.id}>
                          <td>{auditActionLabels[entry.action] || entry.action}</td>
                          <td>{entry.adminUserEmail}</td>
                          <td>{entry.targetUserEmail}</td>
                          <td>{entry.details}</td>
                          <td>{formatAuditTimestamp(entry.timestamp)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            </section>
          </>
        )}
      </div>
    </main>
  );
}

export default AdminDashboardPage;
