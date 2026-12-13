import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../services/auth';
import { Loader } from './UI';

// Blocks pages for visitors who are not logged in (or have the wrong role).
// The server checks this again, so this is only for a friendly experience.
export default function Protected({ role, children }) {
  const { user, ready } = useAuth();
  const location = useLocation();
  if (!ready) return <Loader />;
  if (!user) return <Navigate to="/login" state={{ from: location.pathname + location.search }} replace />;
  if (role && user.role !== role) return <Navigate to="/" replace />;
  return children;
}
