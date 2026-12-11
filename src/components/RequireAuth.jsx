import { Navigate } from 'react-router-dom';
import { useAuth } from '../auth.jsx';

// Wrap a page with this to make it available only to logged-in users.
// customerOnly: administrators are sent to the admin panel instead (they have no cart, orders, etc.).
export default function RequireAuth({ children, customerOnly = false }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (customerOnly && user.role === 'Admin') return <Navigate to="/admin" replace />;
  return children;
}
