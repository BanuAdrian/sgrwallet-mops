import { useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';

function ManagerRegistrationPage() {
  const [form, setForm] = useState({
    storeName: '',
    representativeName: '',
    email: '',
    phone: '',
    password: ''
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const updateField = (event) => {
    setForm({ ...form, [event.target.name]: event.target.value });
  };

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);
    try {
      const { data } = await api.post('/auth/register-manager', form);
      setSuccess(data.message || 'Cererea a fost trimisă și așteaptă aprobarea unui administrator.');
      setForm({
        storeName: '',
        representativeName: '',
        email: '',
        phone: '',
        password: ''
      });
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Cererea nu a putut fi trimisă. Încearcă din nou.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="auth-layout">
      <section className="auth-panel">
        <p className="eyebrow">SGRWallet</p>
        <h1>Cerere cont magazin</h1>
        <p className="muted">Trimite datele magazinului pentru aprobarea unui administrator.</p>
        {success && <p className="success" role="status">{success}</p>}
        <form onSubmit={submit} className="form-card">
          {error && <p className="error" role="alert">{error}</p>}
          <label>
            Nume magazin
            <input name="storeName" required maxLength="160" value={form.storeName}
              onChange={updateField} />
          </label>
          <label>
            Nume reprezentant
            <input name="representativeName" required maxLength="120" value={form.representativeName}
              onChange={updateField} />
          </label>
          <label>
            Email
            <input type="email" name="email" required value={form.email} onChange={updateField} />
          </label>
          <label>
            Telefon
            <input type="tel" name="phone" required maxLength="32" value={form.phone}
              onChange={updateField} />
          </label>
          <label>
            Parolă
            <input type="password" name="password" minLength="8" maxLength="72" required
              value={form.password} onChange={updateField} />
          </label>
          <button disabled={loading}>{loading ? 'Se trimite cererea...' : 'Trimite cererea'}</button>
        </form>
        <p className="switch-link">Ai deja cont? <Link to="/">Autentifică-te</Link></p>
        <p className="switch-link">Vrei un cont personal? <Link to="/register">Înregistrează-te</Link></p>
      </section>
    </main>
  );
}

export default ManagerRegistrationPage;
