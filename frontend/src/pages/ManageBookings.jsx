import { useState } from 'react';
import useFetch from '../services/useFetch';
import api, { errorText } from '../services/api';
import AdminNav from '../components/AdminNav';
import { Alert, Badge, Empty, Loaded, PageHead } from '../components/UI';
import { dateTime, statusOf } from '../services/format';

export default function ManageBookings() {
  const [view, setView] = useState('all'); // "all" or "waiting"
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const url = view === 'waiting' ? '/admin/waiting-list' : `/admin/bookings?status=${status}&search=${encodeURIComponent(search)}`;
  const state = useFetch(url, 20000);

  async function cancel(b) {
    if (!window.confirm(`Cancel booking ${b.reference}?`)) return;
    setError('');
    try { await api.patch(`/bookings/${b._id}/cancel`); } catch (err) { setError(errorText(err)); }
    state.reload();
  }

  return (
    <>
      <PageHead title="Manage bookings">View bookings and monitor waiting lists.</PageHead>
      <AdminNav />
      <div className="wrap section">
        <div className="tabs">
          <button className={view === 'all' ? 'active' : ''} onClick={() => setView('all')}>All bookings</button>
          <button className={view === 'waiting' ? 'active' : ''} onClick={() => setView('waiting')}>Waiting list</button>
        </div>
        {view === 'all' && (
          <div className="filters">
            <input placeholder="Search reference or title" aria-label="Search bookings" value={search} onChange={(e) => setSearch(e.target.value)} />
            <select aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="">All statuses</option><option value="confirmed">Confirmed</option><option value="waitlisted">Waiting list</option><option value="cancelled">Cancelled</option>
            </select>
          </div>
        )}
        <Alert>{error}</Alert>
        <Loaded state={state}>
          {(list) => (list.length ? (
            <div className="table-wrap"><table>
              <thead><tr>{view === 'waiting' && <th>Position</th>}<th>Reference</th><th>Customer</th><th>Item</th><th>When</th><th>Qty</th><th>Status</th><th>Action</th></tr></thead>
              <tbody>
                {list.map((b) => (
                  <tr key={b._id}>
                    {view === 'waiting' && <td>#{b.queuePosition}</td>}
                    <td className="mono">{b.reference}</td>
                    <td>{b.user?.name}<br /><small>{b.user?.email}</small></td>
                    <td>{b.title}</td><td>{dateTime(b.startsAt)}</td><td>{b.quantity}</td>
                    <td><Badge status={statusOf(b)} /></td>
                    <td>{['confirmed', 'waitlisted'].includes(statusOf(b)) && <button className="btn small danger" onClick={() => cancel(b)}>Cancel</button>}</td>
                  </tr>
                ))}
              </tbody>
            </table></div>
          ) : <Empty>Nothing to show.</Empty>)}
        </Loaded>
      </div>
    </>
  );
}
