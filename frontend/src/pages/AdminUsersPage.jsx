import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../services/api';

const auditActionLabels = {
  USER_BLOCKED: 'Utilizator blocat',
  USER_UNBLOCKED: 'Utilizator deblocat',
  MANAGER_APPROVED: 'Manager aprobat',
  USER_DELETED: 'Utilizator șters'
};

function AdminUsersPage() {
  const [search, setSearch] = useState('');
  const [users, setUsers] = useState([]);
  const [auditHistory, setAuditHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [auditLoading, setAuditLoading] = useState(true);
  const [busyUserId, setBusyUserId] = useState(null);
  const [error, setError] = useState('');
  const [auditError, setAuditError] = useState('');
  const navigate = useNavigate();

  const loadUsers = useCallback(async (query = '') => {
    setLoading(true);
    setError('');
    try {
      const response = await api.get('/admin/users', { params: { search: query } });
      setUsers(response.data);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Utilizatorii nu au putut fi încărcați.');
    } finally {
      setLoading(false);
    }
  }, []);

  const loadAuditHistory = useCallback(async () => {
    setAuditLoading(true);
    setAuditError('');
    try {
      const response = await api.get('/admin/audit-logs');
      setAuditHistory(response.data);
    } catch (requestError) {
      setAuditError(requestError.response?.data?.message || 'Istoricul acțiunilor nu a putut fi încărcat.');
    } finally {
      setAuditLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUsers();
    loadAuditHistory();
  }, [loadAuditHistory, loadUsers]);

  const searchUsers = (event) => {
    event.preventDefault();
    loadUsers(search.trim());
  };

  const toggleBlock = async (user) => {
    setBusyUserId(user.id);
    setError('');
    try {
      const response = await api.patch(`/admin/users/${user.id}/block`);
      setUsers((currentUsers) => currentUsers.map((item) => (
        item.id === user.id ? response.data : item
      )));
      await loadAuditHistory();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Statusul utilizatorului nu a putut fi schimbat.');
    } finally {
      setBusyUserId(null);
    }
  };

  const approveManager = async (user) => {
    setBusyUserId(user.id);
    setError('');
    try {
      const response = await api.patch(`/admin/users/${user.id}/approve`);
      setUsers((currentUsers) => currentUsers.map((item) => (
        item.id === user.id ? response.data : item
      )));
      await loadAuditHistory();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Cererea managerului nu a putut fi aprobată.');
    } finally {
      setBusyUserId(null);
    }
  };

  const deleteUser = async (user) => {
    if (!window.confirm(`Sigur dorești să ștergi utilizatorul ${user.name}?`)) {
      return;
    }
    setBusyUserId(user.id);
    setError('');
    try {
      await api.delete(`/admin/users/${user.id}`);
      setUsers((currentUsers) => currentUsers.filter((item) => item.id !== user.id));
      await loadAuditHistory();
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
    <main className="wallet-app">
      <header className="wallet-header">
        <Link className="wallet-brand" to="/dashboard">SGR<span>Wallet</span></Link>
        <button type="button" className="wallet-signout" onClick={signOut}>Ieșire</button>
      </header>
      <div className="wallet-main">
        <section className="admin-users-heading">
          <div>
            <p className="wallet-eyebrow">ADMINISTRARE</p>
            <h1>Utilizatori</h1>
          </div>
          <form className="admin-users-search" onSubmit={searchUsers}>
            <label>
              Caută după nume sau email
              <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} />
            </label>
            <button type="submit">Caută</button>
          </form>
        </section>

        {error && <p className="error" role="alert">{error}</p>}
        <div className="admin-users-table-wrap">
          <table className="admin-users-table">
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
              {loading ? (
                <tr><td colSpan="5">Se încarcă utilizatorii...</td></tr>
              ) : users.length === 0 ? (
                <tr><td colSpan="5">Nu există utilizatori pentru această căutare.</td></tr>
              ) : users.map((user) => (
                <tr key={user.id}>
                  <td>
                    <strong>{user.name}</strong>
                    {user.storeName && <small className="admin-user-store">{user.storeName}</small>}
                  </td>
                  <td>{user.email}</td>
                  <td>{user.role}</td>
                  <td><span className={`admin-user-status ${user.status.toLowerCase()}`}>{user.status}</span></td>
                  <td>
                    <div className="admin-user-actions">
                      {user.status === 'PENDING' && (
                        <button
                          type="button"
                          disabled={busyUserId === user.id}
                          onClick={() => approveManager(user)}
                        >
                          Aprobă
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={busyUserId === user.id || user.status === 'PENDING'}
                        onClick={() => toggleBlock(user)}
                      >
                        {user.status === 'BLOCKED' ? 'Deblochează' : 'Blochează'}
                      </button>
                      <button
                        type="button"
                        className="admin-user-delete"
                        disabled={busyUserId === user.id}
                        onClick={() => deleteUser(user)}
                      >
                        Șterge
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <section className="admin-audit-history">
          <h2>Istoric acțiuni administrative</h2>
          {auditError && <p className="error" role="alert">{auditError}</p>}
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
                {auditLoading ? (
                  <tr><td colSpan="5">Se încarcă istoricul...</td></tr>
                ) : auditHistory.length === 0 ? (
                  <tr><td colSpan="5">Nu există acțiuni administrative înregistrate.</td></tr>
                ) : auditHistory.map((entry) => (
                  <tr key={entry.id}>
                    <td>{auditActionLabels[entry.action] || entry.action}</td>
                    <td>{entry.adminUserEmail}</td>
                    <td>{entry.targetUserEmail}</td>
                    <td>{entry.details}</td>
                    <td>{new Date(entry.timestamp).toLocaleString('ro-RO')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </main>
  );
}

export default AdminUsersPage;
