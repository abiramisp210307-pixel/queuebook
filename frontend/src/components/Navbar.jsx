import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../services/auth';
import logo from '../assets/logo.svg';

export default function Navbar() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false); // mobile menu
  const { pathname } = useLocation();
  const navigate = useNavigate();
  useEffect(() => { setOpen(false); }, [pathname]);

  const links = [['/', 'Home'], ['/services', 'Services'], ['/events', 'Events'], ['/about', 'About'], ['/contact', 'Contact']];
  if (user?.role === 'customer') links.push(['/dashboard', 'Dashboard'], ['/my-bookings', 'My Bookings']);
  if (user?.role === 'admin') links.push(['/admin', 'Admin']);

  return (
    <nav className="navbar">
      <div className="wrap row between">
        <Link to="/" className="brand"><img src={logo} alt="" />QueueBook</Link>
        <button className="menu-btn" onClick={() => setOpen(!open)} aria-label="Menu" aria-expanded={open}>☰</button>
        <div className={`nav-links ${open ? 'open' : ''}`}>
          {links.map(([to, label]) => <NavLink key={to} to={to} end={to === '/'}>{label}</NavLink>)}
          {user ? (
            <button className="btn small light" onClick={() => { logout(); navigate('/'); }}>Log out</button>
          ) : (
            <>
              <NavLink to="/login">Log in</NavLink>
              <Link className="btn small accent" to="/register">Sign up</Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}
