import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import useFetch from '../services/useFetch';
import api, { errorText } from '../services/api';
import { useAuth } from '../services/auth';
import { Alert, Empty, Loaded, PageHead } from '../components/UI';
import Confirmation from '../components/Confirmation';
import { dateTime, money } from '../services/format';

export default function Events() {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [qty, setQty] = useState({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');
  const [done, setDone] = useState(null);
  const state = useFetch('/events', 15000);
  const { user } = useAuth();
  const navigate = useNavigate();

  async function book(event) {
    if (!user) return navigate('/login', { state: { from: '/events' } });
    setBusy(event._id);
    setError('');
    try {
      const { data } = await api.post('/bookings', { type: 'ticket', resourceId: event._id, quantity: Number(qty[event._id] || 1) });
      setDone(data);
      state.reload();
    } catch (err) {
      setError(errorText(err));
    }
    setBusy('');
  }

  return (
    <>
      <PageHead title="Events and tickets">Up to 10 tickets per booking.</PageHead>
      <div className="wrap section">
        <Alert>{error}</Alert>
        <Loaded state={state}>
          {(events) => {
            const categories = [...new Set(events.map((e) => e.category))];
            const shown = events.filter((e) => (!category || e.category === category) && `${e.title} ${e.venue}`.toLowerCase().includes(search.toLowerCase()));
            return (
              <>
                <div className="filters">
                  <input placeholder="Search events or venues" aria-label="Search events" value={search} onChange={(e) => setSearch(e.target.value)} />
                  <select aria-label="Category" value={category} onChange={(e) => setCategory(e.target.value)}>
                    <option value="">All categories</option>
                    {categories.map((c) => <option key={c}>{c}</option>)}
                  </select>
                </div>
                {!shown.length && <Empty>No upcoming events found.</Empty>}
                <div className="grid">
                  {shown.map((e) => {
                    const left = e.waitingCount ? 0 : Math.max(e.capacity - e.bookedCount, 0);
                    return (
                      <article className="card" key={e._id}>
                        <span className="tag">{e.category}</span>
                        <h3>{e.title}</h3>
                        <p>{e.description}</p>
                        <p>{dateTime(e.startsAt)}<br />{e.venue}</p>
                        <p><strong>{money(e.price)}</strong> · <span className={`badge ${left ? 'confirmed' : 'waitlisted'}`}>{left ? `${left} left` : `Sold out · ${e.waitingCount} waiting`}</span></p>
                        <div className="row">
                          <input className="qty" type="number" min="1" max="10" aria-label="Number of tickets" value={qty[e._id] ?? 1} onChange={(ev) => setQty({ ...qty, [e._id]: ev.target.value })} />
                          <button className="btn" disabled={busy === e._id || user?.role === 'admin'} onClick={() => book(e)}>
                            {busy === e._id ? 'Booking…' : left >= Number(qty[e._id] || 1) ? 'Book tickets' : 'Join waiting list'}
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </>
            );
          }}
        </Loaded>
      </div>
      {done && <Confirmation booking={done} onClose={() => setDone(null)} />}
    </>
  );
}
