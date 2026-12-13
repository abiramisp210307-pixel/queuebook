import { useState } from 'react';
import { Link } from 'react-router-dom';
import useFetch from '../services/useFetch';
import api, { errorText } from '../services/api';
import { useAuth } from '../services/auth';
import BookingCard from '../components/BookingCard';
import { Alert, Empty, Loaded, PageHead } from '../components/UI';
import { statusOf } from '../services/format';

export default function Dashboard() {
  const { user, setUser } = useAuth();
  const state = useFetch('/bookings/mine', 15000);
  const [form, setForm] = useState({ name: user.name, phone: user.phone, currentPassword: '', password: '' });
  const [message, setMessage] = useState({ kind: 'info', text: '' });
  const field = (key) => ({ value: form[key], onChange: (e) => setForm({ ...form, [key]: e.target.value }) });

  async function save(e) {
    e.preventDefault();
    try {
      const { data } = await api.put('/users/me', form);
      setUser(data.user);
      setForm({ ...form, currentPassword: '', password: '' });
      setMessage({ kind: 'success', text: 'Profile saved' });
    } catch (err) {
      setMessage({ kind: 'error', text: errorText(err) });
    }
  }

  return (
    <>
      <PageHead title={`Hello, ${user.name}`}>Your bookings and queue positions.</PageHead>
      <div className="wrap section">
        <Loaded state={state}>
          {(list) => {
            const count = (s) => list.filter((b) => statusOf(b) === s).length;
            const upcoming = list.filter((b) => ['confirmed', 'waitlisted'].includes(statusOf(b))).sort((a, b) => new Date(a.startsAt) - new Date(b.startsAt));
            return (
              <>
                <div className="stats">
                  <div className="stat"><b>{count('confirmed')}</b>Upcoming</div>
                  <div className="stat"><b>{count('waitlisted')}</b>Waiting</div>
                  <div className="stat"><b>{count('completed')}</b>Completed</div>
                  <div className="stat"><b>{count('cancelled')}</b>Cancelled</div>
                </div>
                <h2>Coming up</h2>
                {!upcoming.length && <Empty>Nothing booked yet. <Link to="/services">Browse services</Link> or <Link to="/events">events</Link>.</Empty>}
                <div className="grid">{upcoming.slice(0, 3).map((b) => <BookingCard key={b._id} booking={b} />)}</div>
                <p><Link to="/my-bookings">See all bookings and history →</Link></p>
              </>
            );
          }}
        </Loaded>
        <form className="card form narrow" onSubmit={save}>
          <h2>Your profile</h2>
          <Alert kind={message.kind}>{message.text}</Alert>
          <label>Name<input required {...field('name')} /></label>
          <label>Phone<input {...field('phone')} /></label>
          <label>Current password (only to change it)<input type="password" autoComplete="current-password" {...field('currentPassword')} /></label>
          <label>New password<input type="password" minLength="8" autoComplete="new-password" {...field('password')} /></label>
          <button className="btn">Save</button>
        </form>
      </div>
    </>
  );
}
