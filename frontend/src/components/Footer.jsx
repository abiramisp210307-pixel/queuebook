import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer>
      <div className="wrap row between">
        <div><strong>QueueBook</strong><p>Fair booking. First come, first served.</p></div>
        <div className="row"><Link to="/services">Services</Link><Link to="/events">Events</Link><Link to="/about">About</Link><Link to="/contact">Contact</Link></div>
      </div>
      <div className="wrap"><small>© {new Date().getFullYear()} QueueBook</small></div>
    </footer>
  );
}
