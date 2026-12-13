import { useEffect } from 'react';
import { Link, Route, Routes, useLocation } from 'react-router-dom';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import ServerCheck from './components/ServerCheck';
import Protected from './components/Protected';
import Home from './pages/Home';
import About from './pages/About';
import Services from './pages/Services';
import Events from './pages/Events';
import BookAppointment from './pages/BookAppointment';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import MyBookings from './pages/MyBookings';
import AdminDashboard from './pages/AdminDashboard';
import ManageServices from './pages/ManageServices';
import ManageEvents from './pages/ManageEvents';
import ManageBookings from './pages/ManageBookings';
import Contact from './pages/Contact';

export default function App() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  const customer = (page) => <Protected role="customer">{page}</Protected>;
  const admin = (page) => <Protected role="admin">{page}</Protected>;

  return (
    <>
      <Navbar />
      <main>
        <ServerCheck />
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/about" element={<About />} />
          <Route path="/services" element={<Services />} />
          <Route path="/events" element={<Events />} />
          <Route path="/book" element={<BookAppointment />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/dashboard" element={customer(<Dashboard />)} />
          <Route path="/my-bookings" element={customer(<MyBookings />)} />
          <Route path="/admin" element={admin(<AdminDashboard />)} />
          <Route path="/admin/services" element={admin(<ManageServices />)} />
          <Route path="/admin/events" element={admin(<ManageEvents />)} />
          <Route path="/admin/bookings" element={admin(<ManageBookings />)} />
          <Route path="*" element={<div className="wrap section center"><h1>Page not found</h1><Link className="btn" to="/">Go home</Link></div>} />
        </Routes>
      </main>
      <Footer />
    </>
  );
}
