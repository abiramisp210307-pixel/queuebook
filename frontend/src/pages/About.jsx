import { PageHead } from '../components/UI';

export default function About() {
  return (
    <>
      <PageHead title="About QueueBook">One place for appointments and tickets, with a fair queue.</PageHead>
      <div className="wrap section grid">
        <div className="card"><h3>First come, first served</h3><p>The server records the order of every request. Nobody can jump ahead, and seats are never oversold.</p></div>
        <div className="card"><h3>Automatic waiting list</h3><p>When a place is released, the next person in line is confirmed automatically.</p></div>
        <div className="card"><h3>Clear cancellation rule</h3><p>Confirmed bookings can be cancelled until shortly before the start time. Waiting list entries can be left any time before it starts.</p></div>
      </div>
    </>
  );
}
