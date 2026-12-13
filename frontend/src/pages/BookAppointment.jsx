import { useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import useFetch from '../services/useFetch';
import api, { errorText } from '../services/api';
import { useAuth } from '../services/auth';
import { Alert, Empty, Loaded, PageHead } from '../components/UI';
import Confirmation from '../components/Confirmation';
import { day, money, time } from '../services/format';

export default function BookAppointment() {
  const [params, setParams] = useSearchParams();
  const serviceId = params.get('service') || '';
  const [date, setDate] = useState('');
  const [onlyFree, setOnlyFree] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');
  const [done, setDone] = useState(null);
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  // A chosen date covers the whole day in the visitor's own time zone
  let url = `/slots?service=${serviceId}`;
  if (date) {
    const from = new Date(`${date}T00:00:00`);
    url += `&from=${from.toISOString()}&to=${new Date(from.getTime() + 86400000).toISOString()}`;
  }
  const services = useFetch('/services');
  const slots = useFetch(url, 15000);

  async function book(slot) {
    if (!user) return navigate('/login', { state: { from: location.pathname + location.search } });
    setBusy(slot._id);
    setError('');
    try {
      const { data } = await api.post('/bookings', { type: 'appointment', resourceId: slot._id });
      setDone(data);
      slots.reload();
    } catch (err) {
      setError(errorText(err));
    }
    setBusy('');
  }

  return (
    <>
      <PageHead title="Book an appointment">Availability updates every 15 seconds.</PageHead>
      <div className="wrap section">
        <div className="filters">
          <select aria-label="Service" value={serviceId} onChange={(e) => setParams(e.target.value ? { service: e.target.value } : {})}>
            <option value="">All services</option>
            {services.data?.map((s) => <option key={s._id} value={s._id}>{s.name}</option>)}
          </select>
          <input type="date" aria-label="Date" value={date} onChange={(e) => setDate(e.target.value)} />
          <label className="check"><input type="checkbox" checked={onlyFree} onChange={(e) => setOnlyFree(e.target.checked)} /> Only free slots</label>
        </div>
        <Alert>{error}</Alert>
        {user?.role === 'admin' && <Alert kind="info">Log in as a customer to book.</Alert>}
        <Loaded state={slots}>
          {(list) => {
            const shown = list.filter((s) => !onlyFree || (s.bookedCount < s.capacity && !s.waitingCount));
            if (!shown.length) return <Empty>No appointment slots match.</Empty>;
            return (
              <div className="grid">
                {shown.map((s) => {
                  const left = s.waitingCount ? 0 : Math.max(s.capacity - s.bookedCount, 0);
                  return (
                    <article className="card" key={s._id}>
                      <span className={`badge ${left ? 'confirmed' : 'waitlisted'}`}>{left ? `${left} left` : `Full · ${s.waitingCount} waiting`}</span>
                      <h3>{time(s.startsAt)}</h3>
                      <p>{day(s.startsAt)}</p>
                      <p>{s.service?.name} · {money(s.service?.price)}</p>
                      <button className="btn" disabled={busy === s._id || user?.role === 'admin'} onClick={() => book(s)}>
                        {busy === s._id ? 'Booking…' : left ? 'Book' : 'Join waiting list'}
                      </button>
                    </article>
                  );
                })}
              </div>
            );
          }}
        </Loaded>
      </div>
      {done && <Confirmation booking={done} onClose={() => setDone(null)} />}
    </>
  );
}
