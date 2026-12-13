import { useState } from 'react';
import useFetch from '../services/useFetch';
import api, { errorText } from '../services/api';
import AdminNav from '../components/AdminNav';
import { Alert, Loaded, Modal, PageHead } from '../components/UI';
import { dateTime, money } from '../services/format';

const blank = { name: '', category: '', duration: 30, price: 0, description: '' };

export default function ManageServices() {
  const services = useFetch('/services');
  const [form, setForm] = useState(blank);
  const [editing, setEditing] = useState(null);
  const [scheduling, setScheduling] = useState(null);
  const [error, setError] = useState('');
  const field = (key) => ({ value: form[key], onChange: (e) => setForm({ ...form, [key]: e.target.value }) });
  const reset = () => { setForm(blank); setEditing(null); };

  async function run(action) {
    setError('');
    try { await action(); services.reload(); return true; } catch (err) { setError(errorText(err)); return false; }
  }
  async function save(e) {
    e.preventDefault();
    if (await run(() => (editing ? api.put(`/services/${editing}`, form) : api.post('/services', form)))) reset();
  }

  return (
    <>
      <PageHead title="Manage services">Add services and set appointment schedules.</PageHead>
      <AdminNav />
      <div className="wrap section">
        <form className="card form cols" onSubmit={save}>
          <h3>{editing ? 'Edit service' : 'Add a service'}</h3>
          <label>Name<input required {...field('name')} /></label>
          <label>Category<input required {...field('category')} /></label>
          <label>Duration (minutes)<input type="number" min="5" max="480" required {...field('duration')} /></label>
          <label>Price (₹)<input type="number" min="0" required {...field('price')} /></label>
          <label className="wide">Description<textarea required {...field('description')} /></label>
          <div className="row"><button className="btn">{editing ? 'Save changes' : 'Add service'}</button>{editing && <button type="button" className="btn ghost" onClick={reset}>Stop editing</button>}</div>
        </form>
        <Alert>{error}</Alert>
        <Loaded state={services}>
          {(list) => (
            <div className="table-wrap"><table>
              <thead><tr><th>Name</th><th>Category</th><th>Duration</th><th>Price</th><th>Actions</th></tr></thead>
              <tbody>
                {list.map((s) => (
                  <tr key={s._id}>
                    <td>{s.name}</td><td>{s.category}</td><td>{s.duration} min</td><td>{money(s.price)}</td>
                    <td className="row">
                      <button className="btn small" onClick={() => setScheduling(s)}>Schedule</button>
                      <button className="btn small ghost" onClick={() => { setEditing(s._id); setForm({ name: s.name, category: s.category, duration: s.duration, price: s.price, description: s.description }); window.scrollTo(0, 0); }}>Edit</button>
                      <button className="btn small danger" onClick={() => window.confirm(`Delete "${s.name}"? Future bookings will be cancelled.`) && run(() => api.delete(`/services/${s._id}`))}>Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table></div>
          )}
        </Loaded>
      </div>
      {scheduling && <Schedule service={scheduling} onClose={() => setScheduling(null)} />}
    </>
  );
}

// Pop-up window to add, resize and remove time slots for one service
function Schedule({ service, onClose }) {
  const slots = useFetch(`/slots?service=${service._id}`);
  const [startsAt, setStartsAt] = useState('');
  const [capacity, setCapacity] = useState(1);
  const [error, setError] = useState('');

  async function run(action) {
    setError('');
    try { await action(); slots.reload(); } catch (err) { setError(errorText(err)); }
  }

  return (
    <Modal title={`Schedule: ${service.name}`} onClose={onClose}>
      <form className="filters" onSubmit={(e) => { e.preventDefault(); run(() => api.post('/slots', { service: service._id, startsAt: new Date(startsAt).toISOString(), capacity })); }}>
        <input type="datetime-local" required aria-label="Start" value={startsAt} onChange={(e) => setStartsAt(e.target.value)} />
        <input className="qty" type="number" min="1" required aria-label="Capacity" value={capacity} onChange={(e) => setCapacity(e.target.value)} />
        <button className="btn">Add slot</button>
      </form>
      <Alert>{error}</Alert>
      <Loaded state={slots}>
        {(list) => (
          <ul className="list">
            {list.map((s) => (
              <li key={s._id} className="row between">
                <span>{dateTime(s.startsAt)} · {s.bookedCount}/{s.capacity} booked{s.waitingCount ? ` · ${s.waitingCount} waiting` : ''}</span>
                <span className="row">
                  <button className="btn small ghost" onClick={() => { const n = window.prompt('New capacity', s.capacity); if (n) run(() => api.put(`/slots/${s._id}`, { capacity: Number(n) })); }}>Capacity</button>
                  <button className="btn small danger" onClick={() => window.confirm('Remove this slot? Its bookings will be cancelled.') && run(() => api.delete(`/slots/${s._id}`))}>Remove</button>
                </span>
              </li>
            ))}
          </ul>
        )}
      </Loaded>
    </Modal>
  );
}
