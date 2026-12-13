import useFetch from '../services/useFetch';
import AdminNav from '../components/AdminNav';
import { Empty, Loaded, PageHead } from '../components/UI';
import { money } from '../services/format';

export default function AdminDashboard() {
  const state = useFetch('/admin/analytics', 20000);
  const messages = useFetch('/admin/messages');

  return (
    <>
      <PageHead title="Admin dashboard">Bookings, capacity and cancellations at a glance.</PageHead>
      <AdminNav />
      <div className="wrap section">
        <Loaded state={state}>
          {(d) => {
            const max = Math.max(1, ...d.days.map((x) => x.count));
            return (
              <>
                <div className="stats">
                  {[[d.totalBookings, 'Total bookings'], [d.confirmed, 'Confirmed'], [d.waitlisted, 'Waiting'], [d.cancelled, 'Cancelled'],
                    [d.availableSlots, 'Free appointment places'], [d.availableTickets, 'Free tickets'], [d.customers, 'Customers'], [money(d.revenue) === 'Free' ? '₹0' : money(d.revenue), 'Value of confirmed']].map(([value, label]) => (
                    <div className="stat" key={label}><b>{value}</b>{label}</div>
                  ))}
                </div>
                <div className="two">
                  <div className="card">
                    <h3>Bookings in the last 7 days</h3>
                    <div className="bars">
                      {d.days.map((x) => (
                        <div key={x.date}><span>{x.count}</span><i style={{ height: `${(x.count / max) * 140}px` }} /><small>{x.date.slice(5)}</small></div>
                      ))}
                    </div>
                  </div>
                  <div className="card">
                    <h3>Ticket sales by event</h3>
                    {!d.eventFill.length && <Empty>No upcoming events.</Empty>}
                    {d.eventFill.map((e) => (
                      <div className="meter" key={e.title}>
                        <div className="row between"><span>{e.title}</span><small>{e.booked}/{e.capacity}{e.waiting ? ` · ${e.waiting} waiting` : ''}</small></div>
                        <div><i style={{ width: `${Math.min(100, (e.booked / e.capacity) * 100)}%` }} /></div>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            );
          }}
        </Loaded>
        <div className="card">
          <h3>Contact messages</h3>
          <Loaded state={messages}>
            {(list) => (list.length ? list.map((m) => <p key={m._id}><strong>{m.name}</strong> ({m.email}): {m.message}</p>) : <Empty>No messages yet.</Empty>)}
          </Loaded>
        </div>
      </div>
    </>
  );
}
