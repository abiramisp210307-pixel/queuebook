import { useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../services/auth';
import { errorText } from '../services/api';
import { Alert } from '../components/UI';

export default function Login() {
  const { user, login } = useAuth();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const { state } = useLocation();

  if (user) return <Navigate to={user.role === 'admin' ? '/admin' : state?.from || '/dashboard'} replace />;

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await login(form);
    } catch (err) {
      setError(errorText(err));
      setBusy(false);
    }
  }
  const field = (key) => ({ value: form[key], onChange: (e) => setForm({ ...form, [key]: e.target.value }) });

  return (
    <div className="wrap section narrow">
      <form className="card form" onSubmit={submit}>
        <h1>Log in</h1>
        <p>Customers and admins use the same form.</p>
        <Alert>{error}</Alert>
        <label>Email<input type="email" required autoComplete="email" {...field('email')} /></label>
        <label>Password<input type="password" required autoComplete="current-password" {...field('password')} /></label>
        <button className="btn" disabled={busy}>{busy ? 'Please wait…' : 'Log in'}</button>
        <p>New here? <Link to="/register" state={state}>Create an account</Link></p>
      </form>
    </div>
  );
}
