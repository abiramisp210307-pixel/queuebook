import { useState } from 'react';
import useFetch from '../services/useFetch';
import api, { errorText } from '../services/api';
import AdminNav from '../components/AdminNav';
import { Alert, Loaded, PageHead } from '../components/UI';
import { dateTime, money } from '../services/format';

const blank = { title: '', category: '', venue: '', startsAt: '', price: 0, capacity: 50, description: '' };
// Turns a saved date into the local format that <input type="datetime-local"> needs
const toInput = (d) => new Date(new Date(d).getTime() - new Date(d).getTimezoneOffset() * 60000).toISOString().slice(0, 16);

export default function ManageEvents() {
  const events = useFetch('/events');
  const [form, setForm] = useState(blank);
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState('');
  const field = (key) => ({ value: form[key], onChange: (e) => setForm({ ...form, [key]: e.target.value }) });
  const reset = () => { setForm(blank); setEditing(null); };

  async function run(action) {
    setError('');
    try { await action(); events.reload(); return true; } catch (err) { setError(errorText(err)); return false; }
  }
  async function save(e) {
    e.preventDefault();
    const body = { ...form, startsAt: new Date(form.startsAt).toISOString() };
    if (await run(() => (editing ? api.put(`/events/${editing}`, body) : api.post('/events', body)))) reset();
  }
  function edit(ev) {
    setEditing(ev._id);
    setForm({ title: ev.title, category: ev.category, venue: ev.venue, startsAt: toInput(ev.startsAt), price: ev.price, capacity: ev.capacity, description: ev.description });
    window.scrollTo(0, 0);
  }

  return (
    <>
      <PageHead title="Manage events and tickets">Create events and set ticket quantities.</PageHead>
      <AdminNav />
      <div className="wrap section">
        <form className="card form cols" onSubmit={save}>
          <h3>{editing ? 'Edit event' : 'Create an event'}</h3>
          <label>Title<input required {...field('title')} /></label>
          <label>Category<input required {...field('category')} /></label>
          <label>Venue<input required {...field('venue')} /></label>
          <label>Date and time<input type="datetime-local" required {...field('startsAt')} /></label>
          <label>Ticket price (₹)<input type="number" min="0" required {...field('price')} /></label>
          <label>Total tickets<input type="number" min="1" required {...field('capacity')} /></label>
          <label className="wide">Description<textarea required {...field('description')} /></label>
          <div className="row"><button className="btn">{editing ? 'Save changes' : 'Create event'}</button>{editing && <button type="button" className="btn ghost" onClick={reset}>Stop editing</button>}</div>
        </form>
        <Alert>{error}</Alert>
        <Loaded state={events}>
          {(list) => (
            <div className="table-wrap"><table>
              <thead><tr><th>Event</th><th>When</th><th>Price</th><th>Booked</th><th>Waiting</th><th>Actions</th></tr></thead>
              <tbody>
                {list.map((ev) => (
                  <tr key={ev._id}>
                    <td>{ev.title}</td><td>{dateTime(ev.startsAt)}</td><td>{money(ev.price)}</td><td>{ev.bookedCount}/{ev.capacity}</td><td>{ev.waitingCount}</td>
                    <td className="row">
                      <button className="btn small ghost" onClick={() => edit(ev)}>Edit</button>
                      <button className="btn small danger" onClick={() => window.confirm(`Delete "${ev.title}"? Bookings will be cancelled.`) && run(() => api.delete(`/events/${ev._id}`))}>Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table></div>
          )}
        </Loaded>
      </div>
    </>
  );
}
