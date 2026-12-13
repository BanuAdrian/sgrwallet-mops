import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../services/api';

function LoginPage() {
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    setLoading(true);

    try {
      const { data } = await api.post('/auth/login', form);
      localStorage.setItem('sgr_token', data.token);
      localStorage.setItem('sgr_role', data.role);
      localStorage.setItem('sgr_email', data.email);
      const role = data.role?.toUpperCase();
      navigate(role === 'ADMIN'
        ? '/admin'
        : role === 'MANAGER'
          ? '/manager/statistics'
          : '/dashboard');
    } catch (error) {
      setError(error.response?.data?.message || 'Adresa de e-mail sau parola sunt incorecte.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="auth-layout">
      <section className="auth-panel">
        <p className="eyebrow">SGRWallet</p>
        <h1>Bine ai revenit</h1>
        <p className="muted">Autentifică-te pentru a-ți gestiona bonurile SGR.</p>
        <form onSubmit={submit} className="form-card">
          {error && <p className="error">{error}</p>}
          <label>
            E-mail
            <input type="email" required value={form.email}
              onChange={(event) => setForm({ ...form, email: event.target.value })} />
          </label>
          <label>
            Parolă
            <input type="password" required value={form.password}
              onChange={(event) => setForm({ ...form, password: event.target.value })} />
          </label>
          <button disabled={loading}>{loading ? 'Se autentifică...' : 'Autentificare'}</button>
        </form>
        <p className="switch-link">Nu ai cont? <Link to="/register">Creează unul</Link></p>
        <p className="switch-link">Ai un magazin? <Link to="/register-manager">Solicită un cont manager</Link></p>
      </section>
    </main>
  );
}

export default LoginPage;
