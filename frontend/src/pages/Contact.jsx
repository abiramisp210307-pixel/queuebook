import { useState } from 'react';
import api, { errorText } from '../services/api';
import { Alert, PageHead } from '../components/UI';

const blank = { name: '', email: '', message: '' };

export default function Contact() {
  const [form, setForm] = useState(blank);
  const [result, setResult] = useState({ kind: 'info', text: '' });
  const [busy, setBusy] = useState(false);
  const field = (key) => ({ value: form[key], onChange: (e) => setForm({ ...form, [key]: e.target.value }) });

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    try {
      const { data } = await api.post('/contact', form);
      setResult({ kind: 'success', text: data.message });
      setForm(blank);
    } catch (err) {
      setResult({ kind: 'error', text: errorText(err) });
    }
    setBusy(false);
  }

  return (
    <>
      <PageHead title="Contact us">Send a question to the QueueBook team.</PageHead>
      <div className="wrap section narrow">
        <form className="card form" onSubmit={submit}>
          <Alert kind={result.kind}>{result.text}</Alert>
          <label>Name<input required maxLength="80" {...field('name')} /></label>
          <label>Email<input type="email" required {...field('email')} /></label>
          <label>Message<textarea rows="5" required maxLength="1000" {...field('message')} /></label>
          <button className="btn" disabled={busy}>{busy ? 'Sending…' : 'Send message'}</button>
        </form>
      </div>
    </>
  );
}
