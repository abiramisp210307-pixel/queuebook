import { Link } from 'react-router-dom';
import { Modal, Badge } from './UI';
import { dateTime, money, statusOf } from '../services/format';

export default function Confirmation({ booking, onClose }) {
  const waiting = booking.status === 'waitlisted';
  return (
    <Modal title={waiting ? 'You are on the waiting list' : 'Booking details'} onClose={onClose}>
      <p className="ref">{booking.reference}</p>
      <dl>
        <dt>Item</dt><dd>{booking.title}</dd>
        <dt>When</dt><dd>{dateTime(booking.startsAt)}</dd>
        <dt>Quantity</dt><dd>{booking.quantity}</dd>
        <dt>Amount</dt><dd>{money(booking.amount)}</dd>
        <dt>Status</dt><dd><Badge status={statusOf(booking)} /></dd>
        {waiting && <><dt>Position</dt><dd>#{booking.queuePosition}</dd></>}
        <dt>Booked at</dt><dd>{dateTime(booking.createdAt)}</dd>
      </dl>
      {waiting && <p>You will be confirmed automatically, in order, when places become free.</p>}
      <p><small>Payment is made at the venue. QueueBook does not take online payments.</small></p>
      <Link className="btn" to="/my-bookings" onClick={onClose}>Go to My Bookings</Link>
    </Modal>
  );
}
