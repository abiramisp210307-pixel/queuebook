import { useState } from 'react';
import useFetch from '../services/useFetch';
import api, { errorText } from '../services/api';
import BookingCard from '../components/BookingCard';
import Confirmation from '../components/Confirmation';
import { Alert, Empty, Loaded, PageHead } from '../components/UI';
import { statusOf } from '../services/format';

export default function MyBookings() {
  const state = useFetch('/bookings/mine', 15000);
  const [filter, setFilter] = useState('all');
  const [viewing, setViewing] = useState(null);
  const [error, setError] = useState('');

  async function cancel(b) {
    if (!window.confirm(`Cancel booking ${b.reference}?`)) return;
    setError('');
    try {
      await api.patch(`/bookings/${b._id}/cancel`);
    } catch (err) {
      setError(errorText(err));
    }
    state.reload();
  }

  return (
    <>
      <PageHead title="My bookings">Full history, newest first.</PageHead>
      <div className="wrap section">
        <div className="tabs">
          {['all', 'confirmed', 'waitlisted', 'completed', 'cancelled'].map((s) => (
            <button key={s} className={filter === s ? 'active' : ''} onClick={() => setFilter(s)}>{s === 'waitlisted' ? 'Waiting list' : s}</button>
          ))}
        </div>
        <Alert>{error}</Alert>
        <Loaded state={state}>
          {(list) => {
            const shown = list.filter((b) => filter === 'all' || statusOf(b) === filter);
            if (!shown.length) return <Empty>No bookings here.</Empty>;
            return <div className="grid">{shown.map((b) => <BookingCard key={b._id} booking={b} onCancel={cancel} onView={setViewing} />)}</div>;
          }}
        </Loaded>
      </div>
      {viewing && <Confirmation booking={viewing} onClose={() => setViewing(null)} />}
    </>
  );
}
