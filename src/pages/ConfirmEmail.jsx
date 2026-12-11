import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api, errorText } from '../api.js';

export default function ConfirmEmail() {
  const [params] = useSearchParams();
  const token = params.get('token');
  const [state, setState] = useState(token ? 'loading' : 'error');
  const [message, setMessage] = useState(token ? '' : 'لینک نامعتبر است.');
  const ran = useRef(false); // the token is single-use; avoid a double call in dev

  useEffect(() => {
    if (!token || ran.current) return;
    ran.current = true;
    (async () => {
      try {
        // Even if the server sent a login token, it is ignored: a token only comes from the login page.
        const r = await api('/api/auth/confirm-email', { method: 'POST', body: { token }, auth: false });
        setMessage(r?.message || 'ایمیل شما تایید شد.');
        setState('ok');
      } catch (err) {
        setMessage(errorText(err));
        setState('error');
      }
    })();
  }, [token]);

  return (
    <>
      <h1>تایید ایمیل</h1>
      {state === 'loading' && <p>در حال تایید...</p>}
      {state === 'ok' && (
        <p className="success">
          {message} اکنون می‌توانید <Link to="/login">وارد شوید</Link>.
        </p>
      )}
      {state === 'error' && <p className="error">{message}</p>}
    </>
  );
}
