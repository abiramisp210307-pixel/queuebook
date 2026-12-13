import { useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../services/auth';
import { errorText } from '../services/api';
import { Alert } from '../components/UI';

export default function Register() {
  const { user, register } = useAuth();
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', confirm: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const { state } = useLocation();

  if (user) return <Navigate to={state?.from || '/dashboard'} replace />;

  async function submit(e) {
    e.preventDefault();
    if (form.password !== form.confirm) return setError('The two passwords do not match');
    setBusy(true);
    setError('');
    try {
      await register(form);
    } catch (err) {
      setError(errorText(err));
      setBusy(false);
    }
  }
  const field = (key) => ({ value: form[key], onChange: (e) => setForm({ ...form, [key]: e.target.value }) });

  return (
    <div className="wrap section narrow">
      <form className="card form" onSubmit={submit}>
        <h1>Create account</h1>
        <Alert>{error}</Alert>
        <label>Full name<input required maxLength="80" autoComplete="name" {...field('name')} /></label>
        <label>Email<input type="email" required autoComplete="email" {...field('email')} /></label>
        <label>Phone (optional)<input type="tel" maxLength="20" autoComplete="tel" {...field('phone')} /></label>
        <label>Password (8+ characters)<input type="password" required minLength="8" maxLength="72" autoComplete="new-password" {...field('password')} /></label>
        <label>Confirm password<input type="password" required autoComplete="new-password" {...field('confirm')} /></label>
        <button className="btn" disabled={busy}>{busy ? 'Please wait…' : 'Sign up'}</button>
        <p>Have an account? <Link to="/login" state={state}>Log in</Link></p>
      </form>
    </div>
  );
}
