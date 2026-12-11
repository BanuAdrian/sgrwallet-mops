import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../services/api';

function RegisterPage() {
  const [form, setForm] = useState({
    email: '', password: '', confirmPassword: ''
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    if (form.password !== form.confirmPassword) {
      setError('Parolele nu coincid.');
      return;
    }
    setLoading(true);
    try {
      await api.post('/auth/register', {
        email: form.email,
        password: form.password
      });
      navigate('/', { state: { registered: true } });
    } catch (error) {
      setError(error.response?.data?.message || 'Înregistrarea a eșuat. Încearcă din nou.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="auth-layout">
      <section className="auth-panel">
        <p className="eyebrow">SGRWallet</p>
        <h1>Creează un cont</h1>
        <p className="muted">Gestionează-ți toate bonurile SGR într-un singur loc.</p>
        <form onSubmit={submit} className="form-card">
          {error && <p className="error">{error}</p>}
          <label>
            E-mail
            <input type="email" required value={form.email}
              onChange={(event) => setForm({ ...form, email: event.target.value })} />
          </label>
          <label>
            Parolă
            <input type="password" minLength="8" required value={form.password}
              onChange={(event) => setForm({ ...form, password: event.target.value })} />
          </label>
          <label>
            Confirmă parola
            <input type="password" minLength="8" required value={form.confirmPassword}
              onChange={(event) => setForm({ ...form, confirmPassword: event.target.value })} />
          </label>
          <button disabled={loading}>{loading ? 'Se creează contul...' : 'Creează contul'}</button>
        </form>
        <p className="switch-link">Ai deja cont? <Link to="/">Autentifică-te</Link></p>
        <p className="switch-link">Reprezinți un magazin? <Link to="/register-manager">Solicită un cont magazin</Link></p>
      </section>
    </main>
  );
}

export default RegisterPage;
