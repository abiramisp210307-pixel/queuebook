import { Link } from 'react-router-dom';
import useFetch from '../services/useFetch';
import { Loaded, Empty } from '../components/UI';
import { dateTime, money } from '../services/format';

export default function Home() {
  const services = useFetch('/services');
  const events = useFetch('/events');
  return (
    <>
      <section className="hero">
        <div className="wrap hero-grid">
          <div>
            <h1>Skip the line. Keep your place.</h1>
            <p>Book appointments and event tickets online. Every request is served strictly in the order it arrives.</p>
            <div className="row">
              <Link className="btn accent" to="/services">Book an appointment</Link>
              <Link className="btn light" to="/events">Browse events</Link>
            </div>
          </div>
          {/* Illustration of a queue */}
          <ol className="queue-art" aria-label="Example queue">
            <li><b>1</b><span>Asha</span><em className="badge confirmed">confirmed</em></li>
            <li><b>2</b><span>Rahul</span><em className="badge confirmed">confirmed</em></li>
            <li><b>3</b><span>Meera</span><em className="badge waitlisted">next in line</em></li>
          </ol>
        </div>
      </section>
      <section className="section wrap">
        <div className="row between"><h2>Popular services</h2><Link to="/services">View all →</Link></div>
        <Loaded state={services}>
          {(list) => (list.length ? (
            <div className="grid">
              {list.slice(0, 3).map((s) => (
                <article className="card" key={s._id}>
                  <span className="tag">{s.category}</span>
                  <h3>{s.name}</h3>
                  <p>{money(s.price)} · {s.duration} min</p>
                  <Link className="btn" to={`/book?service=${s._id}`}>Book now</Link>
                </article>
              ))}
            </div>
          ) : <Empty>No services yet.</Empty>)}
        </Loaded>
      </section>
      <section className="section wrap">
        <div className="row between"><h2>Upcoming events</h2><Link to="/events">View all →</Link></div>
        <Loaded state={events}>
          {(list) => (list.length ? (
            <div className="grid">
              {list.slice(0, 3).map((e) => (
                <article className="card" key={e._id}>
                  <span className="tag">{e.category}</span>
                  <h3>{e.title}</h3>
                  <p>{dateTime(e.startsAt)}<br />{e.venue}</p>
                  <p><strong>{money(e.price)}</strong></p>
                  <Link className="btn" to="/events">Get tickets</Link>
                </article>
              ))}
            </div>
          ) : <Empty>No upcoming events yet.</Empty>)}
        </Loaded>
      </section>
      <section className="section wrap">
        <h2 className="center">How it works</h2>
        <div className="grid">
          {[['1. Choose', 'Pick a service and time slot, or an event.'],
            ['2. Book', 'Get a unique booking reference at once.'],
            ['3. Track', 'If it is full, join the waiting list and watch your position.']].map(([t, d]) => (
            <div className="card" key={t}><h3>{t}</h3><p>{d}</p></div>
          ))}
        </div>
      </section>
      <section className="section wrap center">
        <h2>Ready to book?</h2>
        <Link className="btn" to="/register">Create a free account</Link>
      </section>
    </>
  );
}
