import { NavLink } from 'react-router-dom';

export default function AdminNav() {
  return (
    <div className="tabs wrap">
      <NavLink to="/admin" end>Overview</NavLink>
      <NavLink to="/admin/services">Services</NavLink>
      <NavLink to="/admin/events">Events</NavLink>
      <NavLink to="/admin/bookings">Bookings</NavLink>
    </div>
  );
}
