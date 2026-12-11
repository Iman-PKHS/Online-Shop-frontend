import { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../auth.jsx';

// The role stored in the browser is only a hint, so ask the server (/api/me) for the truth.
export default function RequireAdmin({ children }) {
  const { user } = useAuth();
  const [state, setState] = useState('loading');

  useEffect(() => {
    if (!user) return;
    api('/api/me')
      .then((m) => setState(m.role === 'Admin' ? 'yes' : 'no'))
      .catch(() => setState('no'));
  }, [user?.userId]);

  if (!user) return <Navigate to="/login" replace />;
  if (state === 'loading') return <p className="muted">در حال بررسی دسترسی...</p>;
  if (state === 'no') return <Navigate to="/" replace />;
  return children;
}
