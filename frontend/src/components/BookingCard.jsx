import { Badge } from './UI';
import { dateTime, money, statusOf } from '../services/format';

export default function BookingCard({ booking, onCancel, onView }) {
  const status = statusOf(booking);
  return (
    <article className={`card booking ${status}`}>
      <div className="row between"><Badge status={status} /><small className="mono">{booking.reference}</small></div>
      <h3>{booking.title}</h3>
      <p>{dateTime(booking.startsAt)}</p>
      <p>{booking.type === 'ticket' ? `${booking.quantity} ticket(s)` : 'Appointment'} · {money(booking.amount)}</p>
      {status === 'waitlisted' && <p className="queue">Queue position: <strong>#{booking.queuePosition}</strong></p>}
      <div className="row">
        {onView && <button className="btn small ghost" onClick={() => onView(booking)}>View confirmation</button>}
        {onCancel && ['confirmed', 'waitlisted'].includes(status) && <button className="btn small danger" onClick={() => onCancel(booking)}>Cancel</button>}
      </div>
    </article>
  );
}
